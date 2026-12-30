const layers={heat:false,windows:false,space:false,pressure:false}
const layerButtons=document.querySelectorAll('[data-layer]')
let reading=null
const palette={Open:'#65edff',Tight:'#ffe178',Blocked:'#ff928a'}
const formatGap=n=>n.toFixed(1)+' yd'
function setLayer(name,on){
 layers[name]=on
 document.querySelector('[data-layer="'+name+'"]').setAttribute('aria-pressed',String(on))
}
for(const button of layerButtons)button.onclick=()=>{
 const name=button.dataset.layer
 setLayer(name,!layers[name]);draw()
}
document.querySelector('#clearLayers').onclick=()=>{
 for(const key of Object.keys(layers))setLayer(key,false)
 draw()
}
function timeAfterThrow(trace,tick){return trace.events.some(e=>e.type==='throw'&&e.tick<=tick)}
function startLayers(pt,u,F){
 const active=Object.values(layers).some(Boolean)
 reading=active?analyze(t,layers):null
 const panel=document.querySelector('#liveReads')
 panel.hidden=!active
 if(!active)return
 const {current,focus,gaps,pressure,windows}=reading
 const set=(key,text)=>{
   const item=document.querySelector('#read-'+key)
   item.hidden=!layers[key]
   if(layers[key]&&item.textContent!==text)item.textContent=text
 }
 set('heat','Heat · Orange marks defenders nearby. Red shows the densest areas.')
 const w=windows[focus]
 set('windows',trial&&trial.frames.at(-1).tick/trial.hz<=t+.005&&trial.events.at(-1).type==='sack'?'Sacked before release':w?(t<.32?'Snap preview':t>=call[1]?'At release':'Throw now')+' · '+paths[focus].n+' '+w.grade.toLowerCase()+' · '+formatGap(w.arrival)+(trial?' estimated at lead point':' at arrival')+(w.lane<2?' · '+paths[w.threat].n+' near lane':''):'Windows · Run called. Choose a pass to compare targets.')
 const near=gaps[focus]
 set('space',near?paths[focus].n+' separation · '+formatGap(near.gap)+' to '+paths[near.defender].n:'Separation · Labels show yards to the nearest defender.')
 const frame=trial&&PlayEngine.frameAt(trial,t)
 const after=frame?.minds&&!runPlay&&timeAfterThrow(trial,frame.tick)
 const rushers=after?frame.minds.filter((_,i)=>paths[i].rushing):[]
 set('pressure',after?'Ball away · '+rushers.filter(m=>m.detected!=null).length+' of '+rushers.length+' rushers recognized release.'+(pt?' Arrows show movement.':''):pressure?'QB · '+pressure.level+' · '+paths[pressure.defender].n+' '+formatGap(pressure.gap)+(pressure.closing?' and closing':''):paths.some(q=>q.rushing)?'Pressure · Ball released. Scrub back to the QB.':'Pressure · No rushers assigned.')
 if(!pt||!layers.heat)return
 g.save()
 g.beginPath()
 for(const xy of [[-26.6,-40],[26.6,-40],[26.6,55],[-26.6,55]])g.lineTo(...pt(...xy))
 g.closePath();g.clip()
 for(const i of defenseIds){
   const [x,y]=pt(...current[i])
   g.save();g.translate(x,y);g.scale(u,u*F)
   const grad=g.createRadialGradient(0,0,0,0,0,6)
   grad.addColorStop(0,'rgba(255,60,37,.82)')
   grad.addColorStop(.33,'rgba(255,77,22,.58)')
   grad.addColorStop(.65,'rgba(255,163,48,.32)')
   grad.addColorStop(1,'rgba(255,180,48,0)')
   g.fillStyle=grad;g.fillRect(-6,-6,12,12);g.restore()
 }
 g.restore()
}
function drawLayers(pt,u,F){
 if(!reading)return
 const {current,pressure,focus,gaps,windows,origin}=reading
 const xy=id=>pt(...current[id])
 function segment(from,to,color,width,dash=[]){
   g.beginPath();g.setLineDash(dash);g.moveTo(...from);g.lineTo(...to)
   g.strokeStyle='#04121ad0';g.lineWidth=width+2;g.stroke()
   g.strokeStyle=color;g.lineWidth=width;g.stroke()
 }
 function ring(center,radius,color,dashed=false){
   g.beginPath();g.setLineDash(dashed?[4,4]:[])
   g.ellipse(...center,radius,radius*F,0,0,tau)
   g.fillStyle=color+'28';g.fill()
   g.strokeStyle=color;g.lineWidth=2;g.stroke()
 }
 g.save()
 if(layers.space){
   for(const key of Object.keys(gaps)){
     const near=gaps[key]
     segment(xy(+key),xy(near.defender),'#e5f7ff',+key===focus?2.3:1.2,[2,4])
   }
 }
 if(layers.pressure&&trial&&!runPlay&&timeAfterThrow(trial,PlayEngine.frameAt(trial,t).tick)){
   const f=PlayEngine.frameAt(trial,t)
   for(const id of defenseIds.filter(i=>paths[i].rushing)){
     const m=f.minds[id],pos=f.positions[id]
     const tip=pt(pos[0]+m.v[0]*.5,pos[1]+m.v[1]*.5)
     const [x,y]=xy(id),angle=Math.atan2(tip[1]-y,tip[0]-x)
     const color=m.detected==null?'#ffc391':'#70e1ff'
     ring([x,y],u*.95,color,true)
     if(Math.hypot(x-tip[0],y-tip[1])<6)continue
     segment([x,y],tip,color,2)
     for(const k of [-.56,.56])segment(tip,[tip[0]-6*Math.cos(angle+k),tip[1]-6*Math.sin(angle+k)],color,2)
   }
 }else if(pressure){
   const color=pressure.gap<2?'#ff7468':pressure.gap<4?'#ffbd70':'#c3affe'
   ring(xy(5),u*2,color,true)
   for(const id of pressure.rush){
     const [x,y]=xy(id),[X,Y]=xy(5),theta=Math.atan2(Y-y,X-x)
     const length=Math.min(Math.hypot(X-x,Y-y)*.74,u*2.7)
     const tip=[x+length*Math.cos(theta),y+length*Math.sin(theta)]
     const strong=id===pressure.defender
     segment([x,y],tip,strong?color:'#d2b7ff',strong?3:1.6)
     for(const k of [-.56,.56])segment(tip,[tip[0]-6*Math.cos(theta+k),tip[1]-6*Math.sin(theta+k)],color,2)
   }
 }
 for(const key of Object.keys(windows)){
   const w=windows[key],main=+key===focus,spot=pt(...w.end),color=palette[w.grade]
   const radius=Math.max(9,Math.min(47,1.5*u))
   if(main)segment(pt(...origin),spot,color,2.4,[7,5])
   ring(spot,radius,color,w.grade==='Tight')
   if(w.grade==='Blocked'){
     for(const sign of [-1,1])segment([spot[0]-6,spot[1]-6*sign],[spot[0]+6,spot[1]+6*sign],color,2)
   }
   if(main&&w.lane<2)ring(pt(...w.intercept),5,'#ff887d')
 }
 g.restore()
}
function metricLabel(i,base){
 if(!reading)return base
 const w=reading.windows[i],gap=reading.gaps[i]
 if(!w&&!gap)return base
 return paths[i].n+(gap?' '+gap.gap.toFixed(1)+'y':'')+(w?' '+w.grade:'')
}
document.querySelector('#explainLayers').onclick=()=>{
 guide.open=true
 guide.querySelector('[aria-controls=lesson]').click()
 guide.querySelector('summary').focus({preventScroll:true})
 guide.scrollIntoView({block:'nearest'})
}
