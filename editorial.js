// A single canvas layout for the Orbit preview, browser export and CLI.
const clamp=x=>Math.min(1,Math.max(0,x))
function textBlock(g,txt,cx,cy,width,height,size,color,italic=false,weight=800){
 const words=txt.trim().split(/\s+/)
 if(!words[0])return
 let lines
 do{
  g.font=weight+' '+size+'px Orbit, sans-serif'
  lines=[]
  for(const word of words){
   const last=lines.length-1
   if(last>=0&&g.measureText(lines[last]+' '+word).width<=width)lines[last]+=' '+word
   else lines.push(word)
  }
  if(lines.length<=2&&lines.length*size*1.26<=height&&lines.every(l=>g.measureText(l).width<=width))break
  size*=.94
 }while(size>4)
 // Balance centered lines, avoiding a single short word on the last line.
 if(lines.length===2){
  let best=Infinity
  for(let i=1;i<words.length;i++){
   const pair=[words.slice(0,i).join(' '),words.slice(i).join(' ')]
   const [a,b]=pair.map(line=>g.measureText(line).width)
   const cost=Math.abs(a-b)+( /[,.;!?]$/.test(words[i-1])?0:size*2)
   if(Math.max(a,b)<=width&&cost<best){lines=pair;best=cost}
  }
 }
 g.fillStyle=color
 g.textAlign='center';g.textBaseline='alphabetic'
 for(const [i,line] of lines.entries()){
  g.save()
  g.translate(cx,cy+(i-(lines.length-1)/2)*size*1.26)
  if(italic)g.transform(1,0,-.17,1,0,0)
  g.fillText(line,0,size*.33,width)
  g.restore()
 }
}
function caption(c,t){
 const words=c.text.trim().split(/\s+/)
 const n=Math.ceil(words.length/9)
 const i=Math.min(n-1,Math.floor(clamp((t-.13)/(c.spoken||c.dur-.22))*n))
 return words.slice(Math.round(i*words.length/n),Math.round((i+1)*words.length/n)).join(' ')
}
export function compose(g,c,t,sub,drawPane){
 const {width:w,height:h}=g.canvas,s=Math.min(w,h),wide=w>h,portrait=h>w,paper=c.layout==='paper'
 const pw=Math.round(w*(wide?.425:portrait?.825:.76)),ph=Math.round(h*(wide?.78:portrait?.486:.50))
 const x=Math.round(wide?w*.521:(w-pw)/2),y=Math.round(h*(wide?.11:.276))
 const radius=s*.052
 const dark='#101012',ink=paper?'#191918':'#ffffff'
 g.save()
 g.fillStyle=paper?'#f8f6f0':dark;g.fillRect(0,0,w,h)
 if(paper){
  const gap=s/17
  g.lineWidth=Math.max(1,s*.00135);g.strokeStyle='#6c675c1b'
  g.beginPath()
  for(let x=w/2%gap;x<w;x+=gap){g.moveTo(x,0);g.lineTo(x,h)}
  for(let y=h/2%gap;y<h;y+=gap){g.moveTo(0,y);g.lineTo(w,y)}
  g.stroke()
 }else{
  for(const [cx,cy,r,a] of [[.93,.23,.82,'#ff691836'],[.04,.69,.72,'#ff64122e']]){
   const grad=g.createRadialGradient(cx*w,cy*h,0,cx*w,cy*h,s*r)
   grad.addColorStop(0,a);grad.addColorStop(1,'#ec580000')
   g.fillStyle=grad;g.fillRect(0,0,w,h)
  }
 }
 function frame(){
  g.beginPath();g.roundRect(x,y,pw,ph,radius)
 }
 frame()
 g.save()
 g.shadowColor=paper?'#40302035':'#0009';g.shadowBlur=.045*s;g.shadowOffsetY=.017*s
 g.fillStyle=paper?'#fff':'#14151c';g.fill()
 g.restore()
 g.save();g.clip();g.translate(x,y)
 drawPane(pw,ph,paper)
 g.restore()
 frame();g.lineWidth=s*(paper?.01:.0028)
 g.strokeStyle=paper?'#fff':'#ffffff30';g.stroke()
 const cx=w*(wide?.27:.5),tw=w*(wide?.414:.85)
 const center=h*(wide?.398:portrait?.157:.148),gap=h*(wide?.083:portrait?.035:.048)
 const dy=(1-clamp(t/.32))**3*.014*s
 const head=c.title.trim(),accent=(c.accent||'').trim(),both=!!(head&&accent)
 const size=s*(wide?.095:portrait?.094:.067)
 const maxH=both?gap*1.89:gap*3.7
 textBlock(g,head,cx,center-(both?gap:0)+dy,tw,maxH,size,ink)
 textBlock(g,accent,cx,center+(both?gap:0)+dy,tw*.97,maxH,size*1.06,paper?'#d54b04':'#ff792c',true)
 if(sub&&c.text.trim()){
  const cy=h*(wide?.696:portrait?.842:.861)
  textBlock(g,caption(c,t),cx,cy,w*(wide?.38:.808),h*(wide?.23:.127),s*(portrait?.047:.041),ink,false,700)
 }
 g.restore()
}
