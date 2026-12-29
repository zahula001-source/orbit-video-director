"""Render an Orbit JSON storyboard locally. The page can only load bundled files."""
import argparse
import base64
import io
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import wave

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
MODULES = ROOT / 'node_modules'
THREE = MODULES / 'three'
ORIGIN = 'https://orbit.invalid/'
FILES = {f: ROOT / f for f in ('orbit.js', 'engine.js', 'editorial.js', 'audio.js')}
for name in ('three.module.min.js', 'three.core.min.js'):
    FILES['vendor/' + name] = THREE / 'build' / name
for name in ('loaders/GLTFLoader.js', 'utils/BufferGeometryUtils.js'):
    FILES['vendor/' + name] = THREE / 'examples/jsm' / name
for subset in ('latin', 'latin-ext', 'vietnamese'):
    font = f'manrope-{subset}-wght-normal.woff2'
    FILES['vendor/' + font] = MODULES / '@fontsource-variable/manrope/files' / font

HTML = """<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">
<script type="importmap">{"imports":{"three":"/vendor/three.module.min.js"}}</script>
<script src="orbit.js"></script><canvas></canvas>"""
HTML += '<style>' + ''.join(
    "@font-face{font-family:Orbit;src:url('/" + f + "');font-weight:200 800}"
    for f in FILES if f.endswith('.woff2')) + '</style>'


def local_only(route):
    url = route.request.url
    if url == ORIGIN:
        return route.fulfill(content_type='text/html', body=HTML)
    if url.startswith(ORIGIN) and url[len(ORIGIN):] in FILES:
        path = FILES[url[len(ORIGIN):]]
        mime = 'font/woff2' if path.suffix == '.woff2' else 'text/javascript'
        return route.fulfill(path=path, content_type=mime)
    route.abort()


INIT = """async ([input, size, withVoice])=>{
 const q=OrbitDirector.compile(input)
 const available=['glb','dna','atom','blood','city','ridge','sea','gear','bottle']
 const extra=q.scenes.find(c=>!available.includes(c.kind))
 if(extra)throw Error(extra.kind+' needs Orbit 3D textures. Use model for standalone video.')
 const {ready,importFile,draw}=await import('./engine.js')
 const {mixAudio,toWav}=await import('./audio.js')
 await ready(false)
 for(const file of Object.values(q.files))await importFile(file)
 const canvas=document.querySelector('canvas')
 canvas.width=q.ratio==='16:9'?size*16/9:size
 canvas.height=q.ratio==='9:16'?size*16/9:size
 const skip=q.voice&&!withVoice&&q.scenes.some(c=>c.text)
 q.voice=q.voice&&withVoice
 async function speak(url,{text}){
  const s=await window.synthesize(text)
  return new Response(Uint8Array.from(atob(s),x=>x.charCodeAt(0)))
 }
 const mix=await mixAudio(q,speak,()=>{})
 let sound=''
 if(mix){
  const bytes=new Uint8Array(await toWav(mix).arrayBuffer())
  for(let i=0;i<bytes.length;i+=16384)sound+=String.fromCharCode(...bytes.subarray(i,i+16384))
  sound=btoa(sound)
 }
 window.frameAt=(t)=>{
  let index=0
  while(index<q.scenes.length-1&&t>=q.scenes[index].dur-1e-6)t-=q.scenes[index++].dur
  const c=q.scenes[index],dt=Math.max(0,t)
  const fade=q.fade?Math.max(0,index?1-dt/.22:0,index<q.scenes.length-1?1-(c.dur-dt)/.22:0):0
  draw(canvas,c,dt,{style:q.style,sub:q.sub&&c.title!==c.text,fade})
  return canvas.toDataURL('image/jpeg',.95).split(',')[1]
 }
 return {skip,sound,duration:q.scenes.reduce((sum,c)=>sum+c.dur,0)}
}"""


def piper(model):
    try:
        from piper_tts import PiperVoice
    except ImportError:
        from piper import PiperVoice
    voice = PiperVoice.load(model)

    def synthesize(text):
        buffer = io.BytesIO()
        with wave.open(buffer, 'wb') as dst:
            voice.synthesize_wav(text, dst)
        return base64.b64encode(buffer.getvalue()).decode('ascii')
    return synthesize


def encode(page, args, info, folder):
    audio = []
    if info['sound']:
        path = folder / 'audio.wav'
        path.write_bytes(base64.b64decode(info.pop('sound')))
        audio = ['-f', 'wav', '-i', str(path), '-c:a', 'aac', '-b:a', '128k']
    movie = folder / 'video.mp4'
    cmd = ['ffmpeg', '-nostdin', '-v', 'error', '-n', '-f', 'image2pipe',
           '-framerate', str(args.fps), '-c:v', 'mjpeg', '-i', 'pipe:0', *audio,
           '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p',
           '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
           '-colorspace', 'bt709', '-movflags', '+faststart', str(movie)]
    count = int(info['duration'] * args.fps + .5)
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
        try:
            for i in range(count):
                frame = page.evaluate('t=>frameAt(t)', i / args.fps)
                proc.stdin.write(base64.b64decode(frame))
                if (i+1) % (args.fps * 5) == 0:
                    print(f'{i+1}/{count}', flush=True)
            proc.stdin.close()
            if proc.wait():
                raise RuntimeError('FFmpeg failed')
        except BaseException:
            proc.kill()
            raise
    with movie.open('rb') as src, args.output.open('xb') as dst:
        shutil.copyfileobj(src, dst)
    print(f'{count} frames | {info["duration"]:.1f}s | {args.output}')


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('input', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument('--size', type=int, choices=[540, 720, 1080], default=720)
    cli.add_argument('--fps', type=int, choices=[24, 30, 60], default=30)
    cli.add_argument('--browser', choices=['chrome', 'msedge', 'chromium'], default='chrome')
    cli.add_argument('--voice-model', type=Path, help='Optional local Piper model (.onnx with adjacent .onnx.json)')
    args = cli.parse_args()
    if args.output.suffix.lower() != '.mp4' or args.output.exists():
        cli.error('Choose a new .mp4 path')
    if not args.input.is_file() or args.input.stat().st_size > 1048576:
        cli.error('Expected a JSON file up to 1 MB')
    if not shutil.which('ffmpeg'):
        cli.error('FFmpeg required on PATH')
    if not all(path.is_file() for path in FILES.values()):
        cli.error('Missing files. Run npm ci --ignore-scripts in the kit directory.')
    data = args.input.read_text(encoding='utf-8-sig')
    with tempfile.TemporaryDirectory(dir=args.output.parent) as folder, sync_playwright() as app:
        channel = None if args.browser == 'chromium' else args.browser
        browser = app.chromium.launch(channel=channel, headless=True, args=['--enable-webgl'])
        try:
            page = browser.new_page(service_workers='block')
            page.route('**/*', local_only)
            page.goto(ORIGIN)
            if args.voice_model:
                page.expose_function('synthesize', piper(args.voice_model))
            info = page.evaluate(INIT, [data, args.size, bool(args.voice_model)])
            if info['skip']:
                print('No Piper model supplied. Rendering without narration.', file=sys.stderr)
            encode(page, args, info, Path(folder))
        finally:
            browser.close()


if __name__ == '__main__':
    try:
        main()
    except Exception as exc:
        sys.exit(str(exc))
