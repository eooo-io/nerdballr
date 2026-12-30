const [f,p,d,r,v,m,h,c,s,go,back,speed,note,clock]='f p d r v m h c s go back speed note time'.split(' ').map(id=>document.getElementById(id))
const g=c.getContext('2d'),tau=Math.PI*2
let labelsOn=true
let a=-.21,b=.84,t=0,run=false,rate=1,paths=[],drag
const labCam=document.getElementById('labCam')
for(const mode of Stadium.modes)labCam.add(new Option(mode))
labCam.onchange=draw
function draw(){
 let W=c.clientWidth,H=c.clientHeight,k=Math.min(devicePixelRatio,2)
 if(c.width!==Math.round(W*k)||c.height!==Math.round(H*k)){c.width=Math.round(W*k);c.height=Math.round(H*k)}
 g.setTransform(k,0,0,k,0,0);g.fillStyle='#0c211f';g.fillRect(0,0,W,H)
 const perspective=trial&&!window.Designer?.active&&labCam.value!=='Tactical'
 if(perspective){
   startLayers(null,0,0)
   el("flight").textContent=trialBall(t)[0]
   drawExperiment(()=>[0,0],()=>{})
   Stadium.paint(g,W,H,labCam.value,trial,PlayEngine.frameAt(trial,t).tick,paths,selected<0?5:selected,labelsOn,hits,-1,zoom)
 }else{
 let A=Math.cos(a),B=Math.sin(a),F=Math.sin(b),u=zoom*Math.min((W-24)/(49*Math.abs(A)+37*Math.abs(B)),(H-62)/(F*(49*Math.abs(B)+37*Math.abs(A))))
 function pt(x,y,z=0){y-=7;return [W/2+panX*W+u*(x*A-y*B),H/2+panY*H-4-u*((x*B+y*A)*F+z*Math.cos(b))]}
 function line(points,color,width=1,fill=false){g.beginPath();points.forEach(q=>g.lineTo(...q));g.strokeStyle=g.fillStyle=color;g.lineWidth=width;fill?g.fill():g.stroke()}
 for(let y=-50;y<60;y+=5)line([pt(-26.66,y),pt(26.66,y),pt(26.66,y+5),pt(-26.66,y+5)],y%10?'#16483e':'#184e43',1,true)
 window.Designer?.project(pt)
 startLayers(pt,u,F)
 g.textAlign='center';g.textBaseline='middle'
 for(let y=-45;y<56;y++){
 if(y%5===0)line([pt(-26.6,y),pt(26.6,y)],y?'#ffffff42':'#63cffd',y?1:2)
 else for(let x of [-26,-3.1,3.1,26])line([pt(x-.36,y),pt(x+.36,y)],'#ffffff80')
 if(y%10===0)for(let side of [-1,1]){g.save();g.translate(...pt(side*21,y));g.scale(1,F);g.rotate(-a+side*Math.PI/2);g.fillStyle='#ffffff55';g.font='900 '+u*2.35+'px Arial';g.fillText(50-Math.abs(10-y),0,0);g.restore()}
 }
 for(let x of [-26.6,26.6])line([pt(x,-50),pt(x,60)],'#ecfff5',3)
 g.save();g.setLineDash([9,5]);line([pt(-26.6,+yards.value),pt(26.6,+yards.value)],'#ffe563',2);g.restore()
 g.save();if(selected>=0)g.globalAlpha=.22
 if(r.classList.contains('on')) paths.slice(5,11).forEach(({pts},j)=>{
 const i=j-1;if(i<0&&carrier!==5)return
 let T=pts.map(q=>pt(...q)),[x,y]=T.at(-1),[X,Y]=T.at(-2),ang=Math.atan2(y-Y,x-X),col=['#b5efec','#f5fbff','#ffdb62','#caff66','#78dfff'][i]||'#fff'
 line(T,col,2.4);line([-.5,.5].map(e=>[x-10*Math.cos(ang+e),y-10*Math.sin(ang+e)]).concat([[x,y]]),col,1,true)
 })
 g.restore()
 if(trial)drawExperiment(pt,line)
 drawLayers(pt,u,F)
 window.Minds?.overlay(pt,line,u)
 if(selected>=0&&!window.Designer?.active)highlight(pt,u)
 renderPlay(pt,u)
 window.Minds?.bodies(pt,line)
 window.Designer?.paint(pt,line)
 }
 window.Minds?.render()
 clock.value=t.toFixed(2);s.value=t*100;go.textContent=run?'Ⅱ Pause':t===clipLength?'▶ Replay':t?'▶ Resume':'▶ Snap'
}
let clipLength=4,last
function tick(now){if(!run)return;t=Math.min(clipLength,t+(now-last)*rate/1000);last=now;if(t===clipLength)run=false;draw();if(run)frame=requestAnimationFrame(tick)}
let frame
function stop(){run=false;cancelAnimationFrame(frame)}
go.onclick=()=>{if(run)stop();else{if(t===clipLength)t=0;run=true;last=performance.now();frame=requestAnimationFrame(tick)}draw()}
back.onclick=()=>{stop();t=0;draw()}
s.oninput=()=>{stop();t=s.value/100;draw()}
speed.onclick=()=>{rate=rate===1?.5:rate===.5?.25:1;speed.textContent=rate+'× speed'}


r.onclick=()=>{r.classList.toggle('on');draw()}
v.onclick=()=>{a=0;b=Math.PI/2;draw()}
m.onclick=()=>{a+=Math.PI;draw()}
let tap
let zoom=1,panX=0,panY=0
const minus=document.getElementById('minus'),plus=document.getElementById('plus'),scaleButton=document.getElementById('scale')
const clamp=(x,low,high)=>Math.max(low,Math.min(high,x))
// Express pan as a fraction of the canvas so rotation of the phone preserves framing.
function reframe(value,x=0,y=0,dx=0,dy=0){
 const next=clamp(value,.75,4), ratio=next/zoom
 const limit=next*.5
 panX=clamp(x+(panX-x)*ratio+dx,-limit,limit)
 panY=clamp(y+(panY-y)*ratio+dy,-limit,limit)
 zoom=next
 scaleButton.textContent=Math.round(zoom*100)+'%'
 minus.disabled=zoom<=.75
 plus.disabled=zoom>=4
 draw()
}
function resetZoom(){panX=panY=0;reframe(1)}
scaleButton.onclick=resetZoom
h.onclick=()=>{a=-.21;b=.84;resetZoom()}
plus.onclick=()=>reframe(zoom*1.25)
minus.onclick=()=>reframe(zoom/1.25)
function point(e){
 const rect=c.getBoundingClientRect()
 return [(e.clientX-rect.left)/rect.width-.5,(e.clientY-rect.top+4)/rect.height-.5]
}
c.addEventListener('wheel',e=>{
 e.preventDefault()
 reframe(zoom*Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1)*.002,-.3,.3)),...point(e))
},{passive:false})
const fingers=new Map()
function pair(){
 const [[x,y],[X,Y]]=fingers.values()
 return [(x+X)/2,(y+Y)/2,Math.max(4,Math.hypot((x-X)*c.clientWidth,(y-Y)*c.clientHeight))]
}
c.onpointerdown=e=>{
 if(fingers.size>=2||e.button!==0)return
 c.setPointerCapture(e.pointerId)
 fingers.set(e.pointerId,point(e))
 tap=fingers.size===1?{id:e.pointerId,x:e.clientX,y:e.clientY,i:hit(e)}:null
 drag=fingers.size===1?[e.clientX,e.clientY,a,b]:null
}
c.onpointermove=e=>{
 if(!fingers.has(e.pointerId))return
 if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<7)return
 tap=null
 const before=fingers.size===2?pair():null
 fingers.set(e.pointerId,point(e))
 if(before){
   const [x,y,length]=before,[X,Y,L]=pair()
   reframe(zoom*L/length,x,y,X-x,Y-y)
 }else if(drag){
   a=drag[2]+(e.clientX-drag[0])*.009
   b=clamp(drag[3]+(e.clientY-drag[1])*.006,.4,Math.PI/2)
   draw()
 }
}
c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{
 if(!fingers.delete(e.pointerId))return
 drag=null
 if(tap && tap.id===e.pointerId && e.type==='pointerup' && Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<7){
   choose(tap.i===selected?-1:tap.i)
 }
 tap=null
}
window.addEventListener('DOMContentLoaded',()=>{window.onresize=draw;new ResizeObserver(draw).observe(c)})
