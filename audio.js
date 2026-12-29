export const rate=32000
let context,source,cache=new Map()
const samples=new Map()
export function activate(){
 context??=new AudioContext({sampleRate:rate})
 if(context.state==='suspended')context.resume()
 return context
}
export function silence(){if(source){source.stop();source=null}}
export function playMix(mix,t=0){
 silence()
 if(!mix)return
 const ctx=activate()
 source=ctx.createBufferSource()
 source.buffer=mix;source.connect(ctx.destination);source.start(0,t)
}
export async function voiceFor(text,post){
 if(!text.trim())return null
 if(!cache.has(text)){
  const r=await post('/api/speak',{text})
  const audio=await activate().decodeAudioData(await r.arrayBuffer())
  if(cache.size>65)cache.delete(cache.keys().next().value)
  cache.set(text,audio)
 }
 return cache.get(text)
}
// Original four-chord pad with soft plucked harmonics; fixed phase for reproducible mixes.
async function music(p){
 if(p.music==='off')return null
 const key=p.music==='file'?p.song.id:p.music
 if(samples.has(key))return samples.get(key)
 if(samples.size>3)samples.clear()
 if(p.music==='file'){
  const decoded=await activate().decodeAudioData(await (await fetch(p.song.data)).arrayBuffer())
  samples.set(key,decoded);return decoded
 }
 const track=new AudioBuffer({numberOfChannels:1,length:rate*16,sampleRate:rate}),out=track.getChannelData(0)
 const score=p.music==='space'?[[38,45,53,57],[34,41,50,53],[41,48,52,57],[36,43,50,55]]:[[41,48,57,60],[36,43,52,55],[38,45,53,57],[34,41,50,53]]
 const {sin,PI}=Math
 for(let j=0;j<4;j++){
  for(let a=0;a<4;a++){
   let f=2*PI*440*2**((score[j][a]-69)/12)
   for(let i=0;i<rate*6;i++){
    let t=i/rate,k=(j*rate*4+i)%out.length
    out[k]+=.12*(sin(f*t)+.38*sin(1.003*f*t)+.15*sin(f*2*t))*sin(PI*t/6)**2
    if(a>0)out[(k+Math.floor(rate*a*.87))%out.length]+=.065*sin(f*2*t)*Math.exp(-t*2.2)*Math.min(t*21,1)
   }
  }
 }
 samples.set(key,track);return track
}
export async function mixAudio(p,post,report){
 const voices=[]
 for(let [i,c] of p.scenes.entries()){
  if(p.voice&&c.text)report('Đang đọc cảnh '+(i+1)+' / '+p.scenes.length)
  const v=p.voice?await voiceFor(c.text,post):null
  c.spoken=v?.duration||0
  if(v)c.dur=Math.max(c.dur,Math.ceil((v.duration+.32)*10)/10)
  voices.push(v)
 }
 const total=p.scenes.reduce((a,c)=>a+c.dur,0)
 if(total>600.01)throw Error('Tổng thời lượng vượt quá 10 phút. Hãy chia thành dự án ngắn hơn.')
 const song=await music(p)
 if(!song&&!voices.some(Boolean))return null
 const audio=new OfflineAudioContext(1,Math.round(total*rate),rate)
 function insert(buffer,at,volume,loop=false){
  const src=audio.createBufferSource(),gain=audio.createGain()
  src.buffer=buffer;src.loop=loop;gain.gain.value=volume
  if(loop){
   gain.gain.setValueAtTime(0,0);gain.gain.linearRampToValueAtTime(volume,.28)
   gain.gain.setValueAtTime(volume,Math.max(.29,total-.87));gain.gain.linearRampToValueAtTime(0,total)
  }
  src.connect(gain);gain.connect(audio.destination);src.start(at)
 }
 if(song)insert(song,0,p.level/100,true)
 let at=0
 voices.forEach((v,i)=>{if(v)insert(v,at+.13,p.volume/100*.86);at+=p.scenes[i].dur})
 return audio.startRendering()
}
export function toWav(buf){
 if(!buf)return new Blob()
 const size=buf.length*2,arr=new ArrayBuffer(size+44),data=new DataView(arr)
 const format=(k,s)=>[...s].forEach((x,i)=>data.setUint8(k+i,x.charCodeAt()))
 const u32=(k,x)=>data.setUint32(k,x,true),u16=(k,x)=>data.setUint16(k,x,true)
 format(0,'RIFF');u32(4,size+36);format(8,'WAVEfmt ');u32(16,16);u16(20,1);u16(22,1)
 u32(24,rate);u32(28,rate*2);u16(32,2);u16(34,16);format(36,'data');u32(40,size)
 let a=buf.getChannelData(0)
 for(let i=0;i<a.length;i++)u16(44+i*2,Math.max(-1,Math.min(1,a[i]))*32767)
 return new Blob([arr],{type:'audio/wav'})
}
