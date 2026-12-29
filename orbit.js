/* Orbit storyboard 1 -> self-contained Orbit project and animated glTF binary.
   Runs entirely in the browser. No eval, external model links or dependencies. */
(function(root) {
'use strict'
const PI=Math.PI, rad=PI/180, kinds='earth moon sun mars saturn meteor dna atom blood city ridge sea gear bottle wave'.split(' ')
const zero=[0,0,0],one=[1,1,1]
function check(ok,error){if(!ok)throw new Error(error)}
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
function fields(o,allowed,path){
 check(object(o),path+' cần là một đối tượng JSON.')
 for(const k of Object.keys(o))check(allowed.split(' ').includes(k),path+' · không hỗ trợ trường '+k.slice(0,50)+'.')
}
function number(n,l,h,path){
 check(Number.isFinite(n)&&n>=l&&n<=h,path+' cần là số từ '+l+' đến '+h+'.')
 return n
}
function vector(v,l,h,path){
 check(Array.isArray(v)&&v.length===3,path+' cần mảng [x,y,z].')
 return v.map(x=>number(x,l,h,path))
}
function color(s,path){
 check(typeof s==='string'&&/^#[\da-f]{6}$/i.test(s),path+' cần dạng #RRGGBB.')
 return s
}
function str(s,n,path){check(typeof s==='string'&&s.length<=n,path+' cần chuỗi tối đa '+n+' ký tự.');return s}
function opts(s,list,path){check(list.includes(s),path+' chọn '+list.join(', ')+'.');return s}
function quaternion(deg){
 const [x,y,z]=deg.map(n=>n*rad/2)
 const a=Math.sin(x),b=Math.sin(y),c=Math.sin(z),i=Math.cos(x),j=Math.cos(y),k=Math.cos(z)
 return [a*j*k+i*b*c,i*b*k-a*j*c,i*j*c+a*b*k,i*j*k-a*b*c]
}
function surface(shape){
 const p=[],normal=[],faces=[]
 function add(v,n){p.push(...v);normal.push(...n)}
 function grid(nx,ny,fn){
  const start=p.length/3
  for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
   fn(2*PI*x/nx,y/ny)
   const a=start+y*(nx+1)+x,b=a+nx+1
   if(x<nx&&y<ny)faces.push(a,a+1,b,b,a+1,b+1)
  }
 }
 if(shape==='box'){
  for(let i=0;i<3;i++)for(const sign of [-1,1]){
   const n=[0,0,0],base=p.length/3;n[i]=sign
   for(let [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    let a=n.map(x=>x*.5);a[(i+1)%3]=s*sign*.5;a[(i+2)%3]=t*.5;add(a,n)
   }
   faces.push(base,base+1,base+2,base,base+2,base+3)
  }
 }else if(shape==='sphere'){
  grid(24,14,(u,t)=>{
   const v=PI*(t-.5),n=[Math.sin(u)*Math.cos(v),Math.sin(v),Math.cos(u)*Math.cos(v)]
   add(n.map(x=>x*.5),n)
  })
 }else if(shape==='ring'){
  grid(32,10,(u,t)=>{
   const v=2*PI*t,r=.42+.08*Math.cos(v)
   add([r*Math.cos(u),r*Math.sin(u),.5*Math.sin(v)],[Math.cos(v)*Math.cos(u),Math.cos(v)*Math.sin(u),.16*Math.sin(v)].map((x,i,a)=>x/Math.hypot(...a)))
  })
 }else{
  const cone=shape==='cone'
  grid(28,1,(u,t)=>{
   const r=cone?.5*(1-t):.5,n=[Math.sin(u),cone?.5:0,Math.cos(u)]
   add([r*Math.sin(u),t-.5,r*Math.cos(u)],n.map(x=>x/Math.hypot(...n)))
  })
  for(const sign of (cone?[-1]:[-1,1])){
   const base=p.length/3,n=[0,sign,0]
   add([0,sign*.5,0],n)
   for(let i=0;i<=28;i++){
    const a=sign*i*PI/14;add([.5*Math.sin(a),sign*.5,.5*Math.cos(a)],n)
    if(i)faces.push(base,base+i,base+i+1)
   }
  }
 }
 return {p,normal,faces}
}
function build(parts,dur,label,budget){
 const out={asset:{version:'2.0',generator:'Orbit Video Director'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],buffers:[],bufferViews:[],accessors:[]}
 const chunks=[],geo=new Map(),meshes=new Map(),anim={channels:[],samplers:[]}
 let bytes=0,count=0
 function accessor(values,n,indices=false){
  const data=indices?new Uint16Array(values):new Float32Array(values)
  const bufferView=out.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:data.byteLength})-1
  chunks.push([bytes,new Uint8Array(data.buffer)])
  bytes+=Math.ceil(data.byteLength/4)*4
  const low=Array(n).fill(Infinity),high=low.map(()=>-Infinity)
  data.forEach((v,i)=>{const j=i%n;low[j]=Math.min(low[j],v);high[j]=Math.max(high[j],v)})
  return out.accessors.push({bufferView,componentType:indices?5123:5126,type:n===1?'SCALAR':'VEC'+n,count:data.length/n,min:low,max:high})-1
 }
 function mesh(shape,hex,metal,glow){
  const key=[shape,hex,metal,glow].join('/')
  if(meshes.has(key))return meshes.get(key)
  if(!geo.has(shape)){
   const {p,normal,faces}=surface(shape)
   geo.set(shape,{attributes:{POSITION:accessor(p,3),NORMAL:accessor(normal,3)},indices:accessor(faces,1,true)})
  }
  const rgb=hex.slice(1).match(/../g).map(s=>Math.pow(parseInt(s,16)/255,2.2))
  const material=out.materials.push({pbrMetallicRoughness:{baseColorFactor:[...rgb,1],roughnessFactor:.53-metal*.2,metallicFactor:metal*.8},emissiveFactor:rgb.map(x=>x*(glow+.035*metal))})-1
  const index=out.meshes.push({primitives:[{...geo.get(shape),material}]})-1
  meshes.set(key,index)
  return index
 }
 function track(node,path,times,values,n){
  const sampler=anim.samplers.push({input:accessor(times,1),output:accessor(values,n),interpolation:'LINEAR'})-1
  anim.channels.push({sampler,target:{node,path}})
 }
 function nodes(list,depth,at){
  check(Array.isArray(list)&&list.length>0&&depth<=6,at+' cần mảng không trống, tối đa 6 tầng.')
  return list.map((p,index)=>{
   const path=at+'['+index+']'
   check(++count<=100&&++budget.parts<=800,'Tối đa 100 phần mỗi cảnh và 800 phần mỗi dự án.')
   fields(p,'shape pos rot size to spin color metal glow children',path)
   const shape=opts(p.shape,['group','box','sphere','cylinder','cone','ring'],path+'.shape')
   const translation=vector(p.pos??zero,-100,100,path+'.pos'),rot=vector(p.rot??zero,-3600,3600,path+'.rot')
   const scale=vector(p.size??one,.001,100,path+'.size')
   const node={translation,rotation:quaternion(rot),scale}
   const id=out.nodes.push(node)-1
   if(shape==='group'){
    node.children=nodes(p.children,depth+1,path+'.children')
   }else{
    check(!Object.hasOwn(p,'children'),path+' · chỉ group mới chứa children.')
    node.mesh=mesh(shape,color(p.color??'#D7ECFF',path+'.color'),number(p.metal??0,0,1,path+'.metal'),number(p.glow??0,0,1,path+'.glow'))
   }
   if(p.to!==undefined)track(id,'translation',[0,dur],[...translation,...vector(p.to,-100,100,path+'.to')],3)
   if(p.spin!==undefined){
    const speed=vector(p.spin,-360,360,path+'.spin'),frames=Math.max(1,Math.ceil(dur*Math.max(...speed.map(Math.abs))/45))
    const times=[],values=[]
    for(let f=0;f<=frames;f++){
     const t=f/frames*dur
     times.push(t);values.push(...quaternion(rot.map((x,k)=>x+speed[k]*t)))
    }
    track(id,'rotation',times,values,4)
   }
   return id
  })
 }
 out.scenes[0].nodes=nodes(parts,1,label+'.parts')
 if(anim.channels.length)out.animations=[anim]
 out.buffers=[{byteLength:bytes}]
 const json=new TextEncoder().encode(JSON.stringify(out)),len=Math.ceil(json.length/4)*4
 const buf=new Uint8Array(28+len+bytes),view=new DataView(buf.buffer)
 function put(offset,...values){values.forEach((x,i)=>view.setUint32(offset+4*i,x,true))}
 put(0,0x46546c67,2,buf.length,len,0x4e4f534a)
 buf.fill(32,20,20+len);buf.set(json,20)
 put(20+len,bytes,0x004e4942)
 for(const [offset,data] of chunks)buf.set(data,28+len+offset)
 budget.bytes+=buf.length
 check(budget.bytes<=22*1024*1024,'Mô hình quá nặng. Hãy giảm số phần chuyển động hoặc chia dự án.')
 let bin=''
 for(let i=0;i<buf.length;i+=16384)bin+=String.fromCharCode(...buf.subarray(i,i+16384))
 return 'data:model/gltf-binary;base64,'+btoa(bin)
}
function compile(input){
 let src=input
 if(typeof src==='string'){
  check(src.length<=1024*1024,'JSON tối đa 1 MB.')
  const raw=src.trim().replace(/^\x60{3}(?:json)?\s*/i,'').replace(/\s*\x60{3}$/,'')
  try{src=JSON.parse(raw)}catch(e){throw Error('JSON chưa hợp lệ. '+e.message)}
 }
 fields(src,'orbit name style ratio voice sub music scenes','Dự án')
 check(src.orbit===1,'Cần trường "orbit" bằng 1. Hãy gửi SKILL.md kèm yêu cầu.')
 const styled=src.style!==undefined
 if(styled)opts(src.style,['studio-v1'],'style')
 const voice=src.voice??true,sub=src.sub??true
 check(typeof voice==='boolean'&&typeof sub==='boolean','voice và sub cần true hoặc false.')
 const q={version:1,name:str(src.name??'Video mới',65,'name'),ratio:opts(src.ratio??(styled?'9:16':'16:9'),['16:9','9:16','1:1'],'ratio'),voice,sub,fade:true,music:opts(src.music??'calm',['space','calm','off'],'music'),level:25,volume:100,files:{},song:null}
 if(styled){q.style=src.style;q.fade=false}
 check(Array.isArray(src.scenes)&&src.scenes.length>=1&&src.scenes.length<=60,'Cần mảng scenes chứa 1–60 cảnh.')
 const budget={parts:0,bytes:0}
 let ticks=0
 q.scenes=src.scenes.map((s,i)=>{
  const path='Cảnh '+(i+1)
  fields(s,'kind title text dur cam color zoom parts'+(styled?' layout accent':''),path)
  const kind=opts(s.kind,[...kinds,'model'],path+'.kind')
  const dur=number(s.dur,1,120,path+'.dur')
  check(Number.isInteger(dur*10),path+'.dur chỉ được có 1 số thập phân.')
  ticks+=dur*10
  check(ticks<=6000,'Tổng thời lượng vượt 600 giây.')
  const c={kind,dur,title:str(s.title??'',85,path+'.title'),text:str(s.text??'',600,path+'.text'),cam:opts(s.cam??'in',['in','out','orbit','pan','still'],path+'.cam'),color:color(s.color??'#72CDFF',path+'.color'),zoom:number(s.zoom??100,45,205,path+'.zoom'),x:0,y:0,speed:1,yaw:0,light:100,fit:false,fx:true}
  if(styled){
   c.layout=opts(s.layout??'dark',['dark','paper'],path+'.layout')
   c.accent=str(s.accent??'',42,path+'.accent')
  }
  if(kind==='model'){
   const id=crypto.randomUUID()
   q.files[id]={id,type:'glb',name:c.title||'Mô hình '+(i+1),data:build(s.parts,dur,path,budget)}
   c.kind='glb';c.asset=id
  }else check(s.parts===undefined,path+' · đổi kind thành "model" để dùng parts.')
  return c
 })
 return q
}
root.OrbitDirector=Object.freeze({compile})
})(globalThis)
