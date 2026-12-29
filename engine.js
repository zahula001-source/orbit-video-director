import {compose} from './editorial.js'
import * as T from 'three'
import {GLTFLoader} from '/vendor/loaders/GLTFLoader.js'
export const names={earth:'Trái Đất',saturn:'Sao Thổ',moon:'Mặt Trăng',mars:'Sao Hỏa',sun:'Mặt Trời',meteor:'Thiên thạch',dna:'Chuỗi ADN',atom:'Nguyên tử',blood:'Hồng cầu',city:'Đô thị',ridge:'Núi non',sea:'Đại dương',gear:'Bánh răng',bottle:'Nước hoa',wave:'Chữ động'}
export const colors={earth:'#69caff',mars:'#ff8158',moon:'#a5c4f0',saturn:'#ffc580',sun:'#ffae44',meteor:'#ff9752',blood:'#fc455b',city:'#9c8aff',ridge:'#7fdacc',sea:'#75baff',dna:'#5ee0f7',gear:'#83b7d8',bottle:'#eda976',atom:'#66c7ff',wave:'#b29aff',glb:'#b29aff',photo:'#caacff'}
const {cos,sin,PI,max,min,pow,sqrt}=Math,tau=PI*2
function rng(seed=27){return ()=>((seed=Math.imul(16807,seed)>>>0)/4294967296)}
const clamp=(x,l=0,h=1)=>min(h,max(l,x))
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
const rgb=(c,k)=>c+Math.round(clamp(k)*255).toString(16).padStart(2,'0')
function halo(x,y,r,c,k=1,ctx=g){
 const grad=ctx.createRadialGradient(x,y,0,x,y,r)
 grad.addColorStop(0,rgb(c,k));grad.addColorStop(.28,rgb(c,k*.54));grad.addColorStop(1,rgb(c,0))
 ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2)
}
let g,W,H,S
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
const camera=new T.PerspectiveCamera(42,1,.05,110)
const loader=new T.TextureLoader(),maps={},models=new Map(),backdrops=new Map()
const planets=['earth','moon','mars','sun','saturn','meteor']
export async function ready(textures=true){
 if(textures)await Promise.all(['earth_daymap','earth_nightmap','earth_clouds','mars','sun','moon','saturn','saturn_ring_alpha','stars_milky_way'].map(async name=>{
  const texture=await loader.loadAsync('/assets/'+name+(name.endsWith('alpha')?'.png':'.jpg'))
  if(name==='saturn_ring_alpha')texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4;maps[name]=texture
 }))
 await Promise.all([document.fonts.load('800 60px Orbit','Trái Đất'),document.fonts.load('600 30px Orbit','Hành tinh')])
}
export async function importFile(file){
 const id=file.id
 if(models.has(id))return models.get(id)
 let m
 if(file.type==='photo'){
  const image=new Image();image.src=file.data;await image.decode();m={image}
 } else{
  const mgr=new T.LoadingManager()
  mgr.setURLModifier(url=>{if(!/^(blob:|data:)/.test(url))throw Error('GLB cần nhúng sẵn toàn bộ chất liệu.');return url})
  const loader=new GLTFLoader(mgr)
  const data=await (await fetch(file.data)).arrayBuffer()
  if(new DataView(data).getUint32(0,true)!==0x46546c67)throw Error('Tệp cần ở định dạng GLB.')
  const glb=await loader.parseAsync(data,'')
  const box=new T.Box3().setFromObject(glb.scene),dim=box.getSize(new T.Vector3())
  if(!dim.length())throw Error('Mô hình trống')
  const center=box.getCenter(new T.Vector3()),scale=2.4/max(dim.x,dim.y,dim.z)
  m=base()
  const holder=new T.Group()
  holder.add(glb.scene);holder.position.copy(center).multiplyScalar(-scale);holder.scale.setScalar(scale);m.obj.add(holder)
  if(glb.animations.length){
   const mixer=new T.AnimationMixer(glb.scene)
   mixer.clipAction(glb.animations[0]).play()
   m.step=(t)=>mixer.setTime(t)
  }
 }
 models.set(id,m);return m
}
export function discardUnused(files){
 for(const [key,m] of models)if(!names[key]&&!files[key]){
  m.obj?.traverse(o=>{o.geometry?.dispose();if(o.material)for(let a of [].concat(o.material)){for(let x of Object.values(a))if(x?.isTexture)x.dispose();a.dispose()}})
  models.delete(key)
 }
}
function base(){
 const world=new T.Scene(),obj=new T.Group()
 const key=new T.DirectionalLight(0xfff4e5,2.4),rim=new T.DirectionalLight(0x8fcfff,3)
 key.position.set(-3,4,3);rim.position.set(4,2,-3)
 world.add(obj,key,rim,new T.HemisphereLight(0xd1e4ff,0x5a5870,1.22))
 return {world,obj,key,rim,tint:[],step(){}}
}
function add(obj,geo,mat,x=0,y=0,z=0){
 const mesh=new T.Mesh(geo,mat.isMaterial?mat:new T.MeshStandardMaterial({color:mat,roughness:.42,metalness:.16}))
 mesh.position.set(x,y,z);obj.add(mesh);return mesh
}
const ball=(r=.1)=>new T.SphereGeometry(r,28,18)
const flat=color=>new T.MeshBasicMaterial({color})
function path(obj,pts,r,mat,closed=false){
 return add(obj,new T.TubeGeometry(new T.CatmullRomCurve3(pts,closed),pts.length*2,r,8,closed),mat)
}
function glow(obj,color,size){
 const b=canvas(128,128);halo(64,64,64,color,1,b.getContext('2d'))
 const texture=new T.CanvasTexture(b);texture.colorSpace=T.SRGBColorSpace
 const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,blending:T.AdditiveBlending,depthWrite:false}))
 sprite.scale.setScalar(size);obj.add(sprite);return sprite
}
function planet(m,kind){
 const isEarth=['meteor','earth'].includes(kind)
 const id=isEarth?'earth_daymap':kind
 const {obj}=m
 const shader=new T.ShaderMaterial({
  uniforms:{day:{value:maps[id]},clouds:{value:maps.earth_clouds},night:{value:maps.earth_nightmap},uTime:{value:0},rimColor:{value:new T.Color()},intensity:{value:1}},
  vertexShader:`varying vec2 v; varying vec3 n,p;
  void main(){v=uv;n=normalize(normalMatrix*normal);vec4 x=modelViewMatrix*vec4(position,1.);p=-x.xyz;gl_Position=projectionMatrix*x;}`,
  fragmentShader:`varying vec2 v;varying vec3 n,p; uniform sampler2D day,clouds,night;
   uniform float uTime,intensity;uniform vec3 rimColor;
   void main(){
    vec3 normal=normalize(n),view=normalize(p), sun=normalize(vec3(-.84,.54,.24));
    float d=dot(normal,sun),rim=pow(1.-clamp(dot(normal,view),0.,1.),2.2);
    vec3 color=texture2D(day,v).rgb;
    ${isEarth?`
     float cloud=texture2D(clouds,v+vec2(uTime*.003,0.)).r;
     vec3 dark=texture2D(night,v).rgb;
     float sea=smoothstep(.02,.22,color.b-color.r);
     color=mix(color*vec3(.72,.94,1.3),vec3(1.),cloud*.94);
     color+=vec3(.73,.94,1.)*sea*pow(max(0.,dot(reflect(-sun,normal),view)),45.)*.58;
     color=color*(.075+1.29*pow(max(d,0.),.64))+vec3(.008,.02,.055);
     color+=dark*vec3(1.55,1.03,.65)*(1.-smoothstep(-.36,.08,d));
     color+=vec3(.06,.29,.56)*smoothstep(-.27,.4,d)*(rim+.29);
    `:kind==='sun'?`color=pow(color,vec3(1.8))*vec3(1.6,1.13,.67)+vec3(.44,.14,.02);`:`
     color*=.094+1.34*pow(max(d,0.),.60);
    `}
    color+=rim*mix(vec3(.08),sqrt(rimColor)*1.42,smoothstep(-.44,.73,d));
    gl_FragColor=vec4(color*intensity,1.);
   }`
 })
 const body=add(obj,new T.SphereGeometry(1.18,100,70),shader)
 body.rotation.z=.18
 if(kind==='saturn'){
  const ring=new T.RingGeometry(1.38,2.32,180,5)
  const p=ring.attributes.position,u=ring.attributes.uv
  for(let i=0;i<p.count;i++)u.setXY(i,(Math.hypot(p.getX(i),p.getY(i))-1.38)/.94,.5)
  const disk=add(obj,ring,new T.MeshBasicMaterial({side:T.DoubleSide,map:maps.saturn_ring_alpha,transparent:true,opacity:.95,depthWrite:false}))
  disk.rotation.order='ZXY';disk.rotation.x=1.27;disk.rotation.z=.34;body.rotation.z=.34
 }
 if(kind==='meteor'){
  const meteor=new T.Group();obj.add(meteor)
  add(meteor,new T.DodecahedronGeometry(.14,1),0x5d2115)
  glow(meteor,'#ff9044',.8)
  const r=rng()
  for(let j=0;j<75;j++){
   const s=glow(meteor,j%3?'#ff8d2e':'#fff7da',.1+r()*.25)
   const f=r();s.position.set(f*1.3+r()*.1,f*.8+r()*.2-.12,.02+r()*.1);s.material.opacity=1-f
  }
  m.meteor=meteor
 }
 m.step=(t,p,c)=>{
  body.rotation.y=-1.65+t*.075+c.yaw*PI/180
  shader.uniforms.uTime.value=t;shader.uniforms.rimColor.value.set(c.color)
  if(m.meteor){m.meteor.position.set(2.3-1.79*p,1.34-.99*p,1.04);m.meteor.rotation.z=sin(8*t)*.012}
 }
}
function biomedical(m,kind){
 const {obj}=m,R=rng()
 if(kind==='dna'){
  let pt=(i,a=0)=>new T.Vector3(.62*cos(i*.36+a),i*.107,.62*sin(i*.36+a))
  const strand=new T.MeshStandardMaterial({color:0x55cfff,roughness:.23,metalness:.26})
  m.tint.push(strand)
  for(let a of [0,PI]){
   const mat=a?0xff8e64:strand
   path(obj,Array.from({length:43},(_,i)=>pt(i-21,a)),.048,mat)
   for(let i=-20;i<=20;i+=2){
    const v=pt(i,a);add(obj,ball(.098),mat,...v.toArray())
    path(obj,[v,new T.Vector3(0,v.y,0)],.042,a?0xffd3b8:0xa3dfff)
   }
  }
  m.step=t=>{obj.rotation.z=-.59;obj.rotation.y+=t*.36}
 }else if(kind==='atom'){
  for(let i=0;i<36;i++){
   const v=new T.Vector3(R()-.5,R()-.5,R()-.5).normalize().multiplyScalar(i<28?.29:.12)
   add(obj,ball(.117),i%2?0xff8050:0x518aff,...v.toArray())
  }
  let points=[]
  for(let j=0;j<4;j++){
   const shell=new T.Group();obj.add(shell);shell.rotation.order='ZXY';shell.rotation.z=j*PI/4;shell.rotation.x=1.15
   add(shell,new T.TorusGeometry(1.27,.009,10,128),flat(0x93ddff))
   const atom=add(shell,ball(.068),flat(0xffffff));glow(atom,'#35beff',.64);points.push(atom)
  }
  m.step=t=>{points.forEach((s,i)=>s.position.set(1.27*cos(t*1.7+i*2),1.27*sin(t*1.7+i*2),0));obj.rotation.y+=t*.17}
 }else{
  const cell=new T.SphereGeometry(.43,36,28),pts=cell.attributes.position
  for(let i=0;i<pts.count;i++){let y=pts.getY(i)/.43;pts.setY(i,.43*y*(1.08-.88*y*y))}
  cell.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({color:0xcb1025,roughness:.33})
  let list=[]
  for(let i=0;i<68;i++){
   const a=R()*tau,r=.55+R()*1.97
   list.push([add(obj,cell,mat,r*cos(a),r*sin(a),0),R(),R()])
  }
  add(obj,new T.CylinderGeometry(3,3,26,64,1,true),new T.MeshStandardMaterial({color:0x741426,side:T.BackSide})).rotation.x=PI/2
  m.world.fog=new T.FogExp2(0x360212,.18)
  m.step=t=>{for(let [s,q,j] of list){s.position.z=-11+((q*16+t*1.9)%16);s.rotation.set(q*tau+t*.32,j*4,q*2+t*.48)}}
 }
}
function land(m,kind){
 const {obj,world}=m,R=rng(687)
 world.fog=new T.FogExp2(kind==='city'?0x523869:kind==='sea'?0xffb895:0xffb0a2,kind==='city'?.062:.069)
 m.key.position.set(-4,3,-3);m.rim.position.set(0,2,4);m.rim.intensity=.34
 if(kind==='city'){
  const windows=canvas(128,256),k=windows.getContext('2d')
  k.fillStyle='#151734';k.fillRect(0,0,128,256)
  for(let y=0;y<252;y+=9)for(let x=2;x<128;x+=8){
   k.fillStyle=R()>.86?(R()>.55?'#ffdba9':'#90cafa'):'#24274f';k.fillRect(x,y,5,5)
  }
  const tex=new T.CanvasTexture(windows);tex.colorSpace=T.SRGBColorSpace
  const b=new T.BoxGeometry(),mats=[0xffffff,0xcffaff,0x9888cb].map(color=>new T.MeshBasicMaterial({map:tex,color}))
  for(let i=0;i<230;i++){
   let h=.7+R()*3.7,z=R()*20-17,x=R()*21-10.5
   if(z>0)h*=.58
   add(obj,b,mats[i%3],x,-2.15+h*.5,z).scale.set(.44+R()*.56,h,.57+R()*.7)
  }
  for(let i=0;i<9;i++)add(obj,b,mats[1],0,i*.66-2,-2).scale.set(1.37-i*.12,.66,1.27-i*.11)
  add(obj,b,flat('#fde5fc'),0,3.75,-2).scale.set(.025,1.12,.025)
  glow(obj,'#ff4f6f',.43).position.set(0,4.32,-2)
 }else{
  const sea=kind==='sea'
  const mesh=new T.PlaneGeometry(48,38,186,152);mesh.rotateX(-PI/2)
  const p=mesh.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i)
   const f=(v)=>sin(x*v+sin(z*v*.94))*cos(z*v*1.34+sin(x*v*.91))
   const h=.62*f(.65)+.29*f(1.29)+.17*f(2.47)+.11*f(4.06)+.054*f(8)+.06*R()
   p.setY(i,sea?.12*h+.05*sin(z*3+x):1.95*h+min(1,Math.abs(x*.22))*1.1)
  }
  mesh.computeVertexNormals()
  let field=add(obj,mesh,new T.MeshPhongMaterial({color:sea?0x246896:0x376676,flatShading:true,specular:sea?0xffd8c6:0x4d9b99,shininess:sea?32:4}),0,sea?-.94:-1.34,-12)
  if(sea)m.step=t=>{field.position.z=-12+sin(t*.41)*.65;field.position.y=-.94+cos(t*.8)*.07}
 }
}
function studio(m,kind){
 const {obj,tint}=m
 const metal=new T.MeshStandardMaterial({color:0xa4bfd2,roughness:.27,metalness:.45})
 tint.push(metal)
 if(kind==='gear'){
  const wheels=[]
  for(let n=0;n<2;n++){
   const wheel=new T.Group();wheel.position.x=n?.77:-.77;obj.add(wheel)
   const f=new T.Shape(),hole=new T.Path()
   for(let j=0;j<64;j++){
    let a=tau*j/64,r=(j%4===0||j%4===3)?.679:.816
    f[j?'lineTo':'moveTo'](cos(a)*r,sin(a)*r)
   }
   hole.absarc(0,0,.45,0,tau,true);f.holes.push(hole)
   add(wheel,new T.ExtrudeGeometry(f,{depth:.18,bevelThickness:.018,bevelSize:.016,bevelSegments:3}),metal,0,0,-.09)
   for(let j=0;j<3;j++) add(wheel,new T.BoxGeometry(.115,.97,.159),metal).rotation.z=PI*j/3
   add(wheel,new T.CylinderGeometry(.25,.25,.23,48),metal).rotation.x=PI/2
   add(wheel,new T.CylinderGeometry(.144,.144,.32,6),0x414759).rotation.x=PI/2
   wheels.push(wheel)
  }
  m.step=t=>{obj.rotation.z=.39;wheels[0].rotation.z=t*.49;wheels[1].rotation.z=-t*.49+.196}
 }else{
  const pts=[[0,-1],[.52,-1],[.61,-.95],[.615,-.7],[.615,.32],[.59,.4],[.23,.57],[.21,.7],[0,.7]].map(v=>new T.Vector2(...v))
  add(obj,new T.LatheGeometry(pts,80),new T.MeshPhysicalMaterial({color:0x54322c,clearcoat:1,roughness:.17,metalness:.15}))
  for(let [r,y,h] of [[.35,.86,.42],[.63,-.98,.06],[.62,.22,.019],[.23,.61,.07],[.62,-.72,.02]]){
   add(obj,new T.CylinderGeometry(r,r,h,80),metal,0,y)
  }
  add(obj,new T.CylinderGeometry(1.42,1.45,.38,80),0x272635,0,-1.2)
  add(obj,new T.CylinderGeometry(1.43,1.43,.028,80),metal,0,-1.1)
  add(obj,new T.TorusGeometry(.187,.018,15,60),metal,0,-.23,.61)
  add(obj,new T.OctahedronGeometry(.121),metal,0,-.23,.61)
  m.step=t=>{obj.rotation.y+=.36*sin(t*.88);obj.rotation.x=.12}
 }
}
function model(c){
 let key=c.asset||c.kind
 if(!models.has(key)){
  let m=base()
  if(planets.includes(key))planet(m,key)
  else if(['dna','atom','blood'].includes(key))biomedical(m,key)
  else if(['ridge','sea','city'].includes(key))land(m,key)
  else studio(m,key)
  models.set(key,m)
 }
 return models.get(key)
}
function backdrop(c,t){
 const space=planets.includes(c.kind),r=rng(),land=['city','sea','ridge'].includes(c.kind)
 const cache=[W,H,c.kind,c.color,c.fx].join(',')
 if(backdrops.has(cache)){g.drawImage(backdrops.get(cache),0,0);return}
 const ctx=g,b=canvas(W,H);g=b.getContext('2d')
 g.fillStyle='#03050d';g.fillRect(0,0,W,H)
 if(space||c.kind==='wave'){
  let im=maps.stars_milky_way.image
  g.globalAlpha=c.fx?.64:.25
  g.drawImage(im,im.width*.24,im.height*.31,im.width*.48,im.height*.38,0,0,W,H)
  g.globalAlpha=1;g.globalCompositeOperation='screen'
  halo(W*.13,H*.17,W*.49,c.color,.19)
  halo(W*.81,H*.69,W*.43,'#7450c8',.16)
  for(let i=0;i<(c.fx?1750:320);i++){
   let x=W*r(),y=H*r(),size=(.18+pow(r(),8)*1.15)*S/700
   g.fillStyle=rgb('#ddecff',.22+r()*.65);g.beginPath();g.arc(x,y,size,0,tau);g.fill()
   if(i%50===0&&c.fx)halo(x,y,S*.009,'#89ccff',.5)
  }
  g.globalCompositeOperation='source-over'
 } else if(land){
  const gradient=g.createLinearGradient(0,0,0,H*.65)
  gradient.addColorStop(0,'#151337');gradient.addColorStop(.34,c.color);gradient.addColorStop(.66,c.kind==='city'?'#fe7892':'#ffc795');gradient.addColorStop(1,'#fcb6ac')
  g.fillStyle=gradient;g.fillRect(0,0,W,H)
  halo(.61*W,.41*H,.4*S,'#ffd893')
  g.fillStyle='#fff3d2';g.beginPath();g.arc(.61*W,.41*H,S*.067,0,tau);g.fill()
  for(let i=0;i<35;i++){g.fillStyle='#fbdace20';g.fillRect(W*r(),H*(r()*.2+.24),r()*S*.45,S*r()*.009)}
 }else{
  halo(.54*W,.45*H,S*.86,c.color,.4);halo(.14*W,.5*H,.78*S,'#3e488f',.29)
 }
 if(backdrops.size>=5)backdrops.delete(backdrops.keys().next().value)
 backdrops.set(cache,b);g=ctx;g.drawImage(b,0,0)
}
function wrap(text,width){
 const lines=['']
 for(let word of text.trim().split(/\s+/)){
  const last=lines.length-1
  if(g.measureText((lines[last]+' '+word).trim()).width<=width)lines[last]=(lines[last]+' '+word).trim()
  else lines.push(word)
 }
 return lines
}
function labels(c,p,t,sub){
 const center=W<H||c.kind==='wave',x=center?W/2:W*.061,big=c.kind==='wave'
 const caption=sub&&!!c.text.trim()
 const h=big?H*.47:H-(center?.17:.115)*H-(caption?S*.09:0)
 let grad=g.createLinearGradient(0,H*.46,0,H)
 grad.addColorStop(0,'#02030c00');grad.addColorStop(1,'#020410d9')
 if(c.title||caption){g.fillStyle=grad;g.fillRect(0,H*.46,W,H*.54)}
 g.textAlign=center?'center':'left';g.textBaseline='alphabetic'
 g.shadowBlur=S*.014;g.shadowColor='#000c';g.fillStyle='#fff'
 if(c.title){
  const title=c.title.trim(),width=W*(center?.86:.82)
  let size=S*(center?.083:.082)
  g.font='800 '+size+'px Orbit'
  let lines=wrap(title,width)
  while(size>S*.023&&(lines.length>2||lines.some(l=>g.measureText(l).width>width))){size*=.91;g.font='800 '+size+'px Orbit';lines=wrap(title,width)}
  let y=h-size*1.19*(lines.length-1)
  g.fillStyle=c.color;g.fillRect(x-(center?S*.045:0),y-size*1.12,S*.09,S*.007)
  g.fillStyle='#fff'
  lines.forEach((l,j)=>g.fillText(l,x,y+size*1.19*j,width))
 }
 if(caption){
  const words=c.text.trim().split(/\s+/),n=Math.ceil(words.length/(center?10:14)),stride=Math.ceil(words.length/n)
  const start=min(n-1,Math.floor(clamp((t-.13)/(c.spoken||c.dur-.22))*n))*stride
  let size=S*(center?.043:.04)
  g.font='600 '+size+'px Orbit'
  let lines=wrap(words.slice(start,start+stride).join(' '),W*.86)
  while(lines.length>2&&size>.02*S){size*=.9;g.font='600 '+size+'px Orbit';lines=wrap(words.slice(start,start+stride).join(' '),W*.86)}
  lines.forEach((l,j)=>g.fillText(l,x,H*(center?.88:.94)-(lines.length-1-j)*size*1.34,W*.87))
 }
 g.shadowBlur=0
}
export function draw(canvas,c,t,opts={}){
 g=canvas.getContext('2d',{alpha:false});W=canvas.width;H=canvas.height;S=min(W,H)
 const styled=opts.style==='studio-v1'&&!opts.clean
 if(styled){
  compose(g,c,t,opts.sub,(w,h,paper)=>{
   W=w;H=h;S=min(w,h)
   drawScene(c,t,true,paper)
  })
  if(canvas.id==='preview'){canvas.dataset.paneW=W/canvas.width;canvas.dataset.paneH=H/canvas.height}
  W=canvas.width;H=canvas.height;S=min(W,H)
 }else{
  if(canvas.id==='preview'){delete canvas.dataset.paneW;delete canvas.dataset.paneH}
  drawScene(c,t,false,false)
  if(!opts.clean)labels(c,clamp(t/c.dur),t,opts.sub)
 }
 if(opts.fade>0){g.fillStyle=rgb('#04050a',opts.fade);g.fillRect(0,0,W,H)}
}
function drawScene(c,t,styled,paper){
 const p=clamp(t/c.dur),a=p*p*(3-2*p)
 const z=(c.zoom/100)*(c.cam==='in'?1+.24*a:c.cam==='out'?1.22-.22*a:1)
 const pan=(c.cam==='pan'?(a-.5)*.36:0)+c.x/100,vertical=c.y/100
 const dx=W*pan,dy=H*vertical,u=t*c.speed
 const whiteStage=paper&&['glb','gear','bottle','atom','dna','photo'].includes(c.kind)
 if(whiteStage){
  const grad=g.createLinearGradient(0,0,0,H)
  grad.addColorStop(0,'#ffffff');grad.addColorStop(1,'#f0f2f5')
  g.fillStyle=grad;g.fillRect(0,0,W,H)
  if(c.kind!=='photo'){
   g.save();g.translate(W/2+dx,.88*H+dy);g.scale(1,.13)
   halo(0,0,S*.35,'#243142',.19);g.restore()
  }
 }else backdrop(c,u)
 if(c.kind==='photo'){
  const b=models.get(c.asset)?.image
  if(b){const k=(c.fit?min:max)(W/b.width,H/b.height)*z;g.drawImage(b,(W-b.width*k)/2+dx,(H-b.height*k)/2+dy,b.width*k,b.height*k)}
 }else if(c.kind==='wave'){
  g.save();g.globalCompositeOperation='screen'
  for(let i=0;i<74;i++){
   g.strokeStyle=rgb(c.color,.18+.13*cos(i*.23));g.lineWidth=S*.0015;g.beginPath()
   for(let x=0;x<=W+4;x+=4)g.lineTo(x,H*.54+dy+S*z*(.22*sin(5*(x-dx)/W+u*.54+i*.023)+.05*sin(9*(x-dx)/W+i*.072-u*.39)+.0028*i))
   g.stroke()
  }
  g.restore()
 }else{
  const m=model(c),space=planets.includes(c.kind),land=['ridge','sea','city'].includes(c.kind)
  const focus=!styled&&space&&W>H&&c.kind!=='saturn'?.56:.5
  const cy=styled?.5:space?.457:land?.5:.45,cx=focus
  const span=land?3.6:c.kind==='saturn'?(W>H?4.03:4.95):c.kind==='earth'?3.18:c.kind==='meteor'?4.42:3.72
  const dist=span/(2*Math.tan(PI*42/360))
  camera.position.set(0,0,dist)
  camera.aspect=W/H;camera.zoom=z*S/H
  camera.setViewOffset(W,H,W*(.5-cx)-dx,H*(.5-cy)-dy,W,H)
  camera.updateProjectionMatrix()
  m.obj.rotation.set(0,(space?0:c.yaw*PI/180)+(c.cam==='orbit'?(a-.5)*(land?.46:1.32):0),0)
  for(let mat of m.tint)mat.color.set(c.color)
  m.rim.color.set(c.color);m.step(u,p,c)
  if(space&&c.fx){
   let rad=1.18*S*z/Math.sqrt(span*span-1.18**2*4*Math.tan(PI*42/360)**2)
   let x=cx*W+dx,y=cy*H+dy
   g.globalCompositeOperation='screen'
   let glow=g.createRadialGradient(x,y,rad*.94,x,y,rad*(c.kind==='sun'?1.94:1.43))
   glow.addColorStop(0,rgb(c.color,.98));glow.addColorStop(.21,rgb(c.color,.24));glow.addColorStop(1,rgb(c.color,0))
   g.fillStyle=glow;g.fillRect(0,0,W,H)
   if(c.kind!=='sun'){
    const xp=x-.802*rad,yp=y-.598*rad
    halo(xp,yp,.62*rad,c.color,.83);halo(xp,yp,.26*rad,'#dceaff',1);halo(xp,yp,.099*rad,'#ffffff',1)
   }
   g.globalCompositeOperation='source-over'
  }
  if(renderer.domElement.width!==W||renderer.domElement.height!==H)renderer.setSize(W,H,false)
  renderer.render(m.world,camera)
  g.save();g.filter=c.light===100?'none':'brightness('+c.light+'%)'
  g.drawImage(renderer.domElement,0,0);g.restore()
 }
 if(c.fx&&!whiteStage&&!planets.includes(c.kind)&&!['sea','ridge','city','photo'].includes(c.kind)){
  const R=rng()
  for(let i=0;i<65;i++){
   const x=(R()+u*.012)%1,y=(R()+u*.025)%1
   halo(W*x,H*y,S*(.002+R()*.011),c.color,.25+R()*.48)
  }
 }

}
