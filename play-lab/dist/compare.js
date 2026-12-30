;(()=>{
 const modal=el('compare'),timeline=el('pairTime'),play=el('pairGo'),track=el('track')
 const sources=[el('sourceA'),el('sourceB')],delays=[el('delayA'),el('delayB')]
 const canvases=[el('fieldA'),el('fieldB')],colors=['#caff66','#6bdefd']
 const {sec}=Comparison,pins=new Map()
 let pair,records,current,seed,focus,tick=0,running=false,request,start,origin,pace=1,showLabels=true
 const timeOf=side=>Math.min(tick,side.last.tick)
 function pause(){
   running=false
   cancelAnimationFrame(request)
   play.textContent=pair&&tick===pair.duration?'↻ Replay':'▶ Play both'
 }
 function seek(next){
   tick=clamp(next,0,pair.duration)
   pause();paint()
 }
 function animate(now){
   if(!running)return
   tick=Math.min(pair.duration,origin+Math.floor(Math.max(0,now-start)*.06*pace))
   if(tick===pair.duration)pause()
   paint()
   if(running)request=requestAnimationFrame(animate)
 }
 play.onclick=()=>{
   if(running)return pause()
   if(tick===pair.duration)tick=0
   origin=tick;start=performance.now();running=true;play.textContent='Ⅱ Pause'
   request=requestAnimationFrame(animate)
 }
 timeline.oninput=()=>seek(+timeline.value)
 el('priorFrame').onclick=()=>seek(tick-1)
 el('nextFrame').onclick=()=>seek(tick+1)
 el('pairReset').onclick=()=>seek(0)
 el('pairRate').onclick=()=>{
   origin=tick;start=performance.now()
   pace=pace===1?.5:pace===.5?.25:1
   el('pairRate').textContent=pace+'×'
 }
 el('leavePair').onclick=()=>modal.close()
 modal.onclose=()=>{pause();document.body.classList.remove('inPair')}
 function view(which){
   el('fields').dataset.view=which
   for(const btn of el('views').children)btn.setAttribute('aria-pressed',String(btn.dataset.view===which))
   paint()
 }
 for(const btn of el('views').children)btn.onclick=()=>view(btn.dataset.view)
 for(const id of ['ghost','closer','pairLabels'])el(id).onclick=()=>{
   el(id).setAttribute('aria-pressed',String(!pressed(id)))
   showLabels=pressed('pairLabels')
   el('pairLabels').textContent=showLabels?'Labels on':'Labels off'
   el('closer').textContent=pressed('closer')?'Zoom out':'Zoom in'
   paint()
 }
 track.onchange=()=>{focus=+track.value;paint()}
 el('reveal').onclick=()=>{if(pair.first)seek(pair.first.tick)}
 function drawSide(side,other,index,read,center){
   const canvas=canvases[index]
   const scale=canvas.clientWidth<300?.6:1
   const W=canvas.clientWidth/scale,H=canvas.clientHeight/scale
   const c={clientWidth:W,clientHeight:H}
   if(!W||!H)return
   const g=canvas.getContext('2d'),k=Math.min(devicePixelRatio,2)*scale
   if(canvas.width!==Math.round(W*k)||canvas.height!==Math.round(H*k)){canvas.width=Math.round(W*k);canvas.height=Math.round(H*k)}
   g.setTransform(k,0,0,k,0,0)
   const z=pressed('closer')?1.65:1
   const u=Math.min((W-14)/54,(H-36)/39)*z
   const pt=(x,y,h=0)=>[W/2+(x-center[0])*u,H/2+12-(y-center[1]+h*.32)*u]
   function path(points,color,width,dashed=false){
     g.beginPath();g.setLineDash(dashed?[5,4]:[])
     for(const q of points)g.lineTo(...pt(...q))
     g.lineWidth=width;g.strokeStyle=color;g.stroke();g.setLineDash([])
   }
   g.fillStyle='#0c211f';g.fillRect(0,0,W,H)
   for(let y=-35;y<=55;y+=5){
     g.fillStyle=y%10?'#16483e':'#184e43';g.fillRect(...pt(-26.66,y+5),53.32*u,5*u+.5)
     path([[-26.66,y],[26.66,y]],y===0?'#62cdff':y===10?'#ffe26e':'#ffffff44',y===0||y===10?2:1,y===10)
     for(let j=1;j<5;j++)for(const x of [-25.9,-3,3,25.9])path([[x-.35,y+j],[x+.35,y+j]],'#ffffff70',1)
   }
   g.textAlign='center';g.textBaseline='middle'
   for(const x of [-1,1]){
     path([[26.66*x,-35],[26.66*x,55]],'#fff9',2)
     g.font='bold '+Math.max(9,u*1.7)+'px system-ui';g.fillStyle='#fff4'
     for(let y=-20;y<=40;y+=10)g.fillText(50-Math.abs(10-y),...pt(22*x,y+1.4))
   }
   function trail(s,color,dash){
     const frames=s.trial.frames.slice(0,timeOf(s)+1)
     path(frames.map(f=>f.positions[focus]),color,3,dash)
     path(frames.map(f=>f.ball),dash?'#fff9':'#ffce65',2,dash)
   }
   if(pressed('ghost'))trail(other,colors[1-index],true)
   trail(side,colors[index],false)
   const time=read.frame.tick/60
   paintPlayers(pt,u,{c,g,zoom:z,paths:side.paths,t:time,pos:(_,i,when=time)=>side.pos(_,i,when),
     selected:focus,hits:[],labelsOn:showLabels,pass:at=>['',side.at(at).ball],call:side.call,
     metricLabel:(i,label)=>W<560?side.paths[i].n:label})
 }
 function paint(){
   if(!modal.open||!pair)return
   const {sides,first}=pair
   const receiver=focus>=6&&focus<=10?focus:sides[0].target
   const reads=sides.map(side=>Comparison.measure(side,tick,receiver))
   const center=pressed('closer')?[0,1].map(j=>(reads[0].frame.positions[focus][j]+reads[1].frame.positions[focus][j])/2):[0,7]
   const name=sides[0].paths[receiver].n
   el('moveTitle').textContent=sides[0].paths[focus].n+' from start'
   el('gapTitle').textContent=name+' separation'
   el('windowTitle').textContent=name+' window'
   for(let i=0;i<2;i++){
     const side=sides[i],read=reads[i],end=read.frame.dead
     const phase=read.phase+(end?' · '+sec(side.last.tick):'')
     const status=el(i?'phaseB':'phaseA')
     status.textContent=phase+(tick>side.last.tick?' · held':'')
     drawSide(side,sides[1-i],i,read,center)
     const travel=distance(read.frame.positions[focus],side.trial.frames[0].positions[focus])
     const cells=[travel.toFixed(1)+' yd',read.gap.toFixed(1)+' yd',read.pressure,read.window,phase]
     cells.forEach((v,j)=>{el('reads').rows[j+1].cells[i+1].textContent=v})
   }
   for(const row of el('reads').tBodies[0].rows)row.classList.toggle('different',row.cells[1].textContent!==row.cells[2].textContent)
   timeline.value=tick
   timeline.setAttribute('aria-valuetext',sec(tick))
   el('pairClock').textContent=sec(tick)+' / '+sec(pair.duration)
   el('priorFrame').disabled=tick===0
   el('nextFrame').disabled=tick===pair.duration
   el('prediction').textContent=!first?'No difference in player or ball movement.':tick>=first.tick?'First difference · '+sec(first.tick)+' · '+first.label:'Predict the first difference. Watch '+sides[0].paths[focus].n+' and the ball.'
 }
 function rebuild(){
   pause()
   try{
     const rows=sources.map((source,i)=>({...records[+source.value],release:Math.round(+delays[i].value*100)}))
     pair=Comparison.pair(...rows,seed)
     el('pairError').textContent=''
   }catch{
     el('pairError').textContent='That variation could not be loaded. Restored the original on both sides.'
     sources.forEach((s,i)=>{s.value=0;delays[i].value=(records[0].release/100).toFixed(2)})
     pair=Comparison.pair(records[0],records[0],seed)
   }
   const diff=pair.changes
   el('diffTitle').textContent=diff.length?diff.length+' change'+(diff.length>1?'s':'')+' · '+diff[0]:'Identical inputs · A and B match'
   el('diffList').replaceChildren(...diff.map(line=>{const div=document.createElement('div');div.textContent=line;return div}))
   el('reveal').disabled=!pair.first
   timeline.max=pair.duration
   seek(0)
 }
 function pick(i){
   const row=records[+sources[i].value]
   delays[i].value=(row.release/100).toFixed(2)
 }
 sources.forEach((s,i)=>s.onchange=()=>{pick(i);rebuild()})
 delays.forEach((field,i)=>field.onchange=()=>{
   if(!field.value||!field.checkValidity()){
     field.value=(pair.sides[i].row.release/100).toFixed(2)
     el('pairError').textContent='Choose a release from 0.60 to 3.10 seconds.'
     return
   }
   rebuild()
 })
 function populate(pin=false){
   const play=current.parent.play,run=play==='Inside zone'
   const original={...current,name:'Original · '+current.parent.defense,doc:Variation.blank()}
   records=[original,current]
   const savedPin=pins.get(play)
   if(savedPin)records.push(savedPin)
   let saved=[]
   try{saved=Designer.saved().filter(row=>row?.version===1&&row.parent?.play===play)}catch{}
   records.push(...saved)
   for(const [i,s] of sources.entries()){
     s.replaceChildren(...records.map((row,j)=>new Option(row.name+(j>1?' · '+row.parent.defense:''),j)))
     s.value=i?1:savedPin?2:0
     pick(i)
     delays[i].parentElement.hidden=run
   }
   if(!savedPin&&!run&&!Object.keys(current.doc.edits).length&&current.doc.target===8){
     const demo={...current,name:'Timing example',release:+current.release===165?120:165}
     records.push(demo)
     for(const source of sources)source.add(new Option(demo.name,records.length-1))
     sources[1].value=records.length-1;pick(1)
   }
   rebuild()
   if(pin)el('pairError').textContent='A pinned for '+play+'. Return to the lab, edit this play, then reopen Compare.'
 }
 el('pinA').onclick=()=>{
   if(pins.has(current.parent.play))pins.delete(current.parent.play)
   else pins.set(current.parent.play,{...structuredClone(current),name:'Pinned draft'})
   const pinned=pins.has(current.parent.play)
   el('pinA').textContent=pinned?'Unpin A':'Pin current as A'
   populate(pinned)
 }
 el('compareOpen').onclick=()=>{
   stop();draw()
   seed=+el('simSeed').value
   current={version:1,name:'Current draft',parent:{play:p.value,defense:d.value,mask:pressed('mask'),seed},doc:Designer.snapshot(),release:timing.value}
   el('pairInfo').textContent='PLAY LAB / '+p.value.toUpperCase()+' · LOCKED SEED '+seed
   el('pinA').textContent=pins.has(p.value)?'Unpin A':'Pin current as A'
   track.replaceChildren(...paths.map((q,i)=>new Option('Track '+q.n+([11,12,15].includes(i)?' L':[13,14,16].includes(i)?' R':''),i)))
   focus=selected>=0?selected:runPlay?10:current.doc.target;track.value=focus
   showLabels=labelsOn;el('pairLabels').setAttribute('aria-pressed',String(showLabels))
   el('pairLabels').textContent=showLabels?'Labels on':'Labels off'
   el('diff').open=false
   document.body.classList.add('inPair')
   modal.showModal()
   populate()
   view(innerWidth<680?'A':'both')
   modal.scrollTop=0
   if(innerHeight<=520&&innerWidth>=680)el("fields").scrollIntoView({block:"start"})
 }
 el('compareOpen').hidden=false
 new ResizeObserver(paint).observe(el('fields'))
})()
