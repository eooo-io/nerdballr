;(()=>{
 const modal=el('practice'),canvas=el('prCanvas'),role=el('prRole'),pace=el('prPace'),callBox=el('prCall')
 const camera=el('prCam')
 for(const mode of Stadium.modes)camera.add(new Option(mode))
 camera.onchange=paint
 const mark=el('prMark'),choiceBox=el('prChoices'),seek=el('prSeek'),alt=el('prAlt')
 const {names,choices,label,sec,outcome}=Drill
 const pick=list=>list[Math.floor(Math.random()*list.length)]
 let spec,drill,stage,tick,clip,report,request,serial=0,tags=[],labels=true,live=false
 let cited=null
 function clearCoach(){
   cited=null
   el('filmQuery').value=el('filmAnswer').textContent=''
   el('filmCompare').textContent=report&&clip!==report.own?'Return to my call':'Compare alternative'
 }
 function explain(query){
   const evidence=ReplayCoach.answer(drill,clip,query)
   cited=evidence.id
   scrub(evidence.tick)
   el('filmAnswer').textContent='Recorded · '+sec(tick)+' · '+evidence.observed+(evidence.estimate?' Coaching note · '+evidence.estimate:'')
 }
 for(const button of document.querySelectorAll('#filmCoach .coachKeys:first-of-type button')){
   button.onclick=()=>explain(button.textContent==='Show cue'?'cue':button.textContent)
 }
 el('askFilm').onsubmit=e=>{e.preventDefault();explain(el('filmQuery').value);el('filmQuery').value=''}
 el('filmAngle').onclick=()=>{
   camera.value=camera.value==='Behind QB'?'Tactical':'Behind QB'
   paint()
 }
 el('filmCompare').onclick=()=>{
   const reps=[report.own,...report.alternatives]
   const index=clip===report.own?Math.max(1,reps.findIndex((r,i)=>i>0&&r.choice===clip.choice&&!!r.event('catch')!==!!clip.event('catch'))):0
   alt.value=index
   reviewClip(reps[index],false)
   explain('cue')
 }
 const playing=()=>['reading','finish','replay'].includes(stage)
 function cancel(){
   serial++
   cancelAnimationFrame(request)
 }
 function animate(end,speed,done){
   cancel()
   const id=serial,from=tick,start=performance.now()
   function step(now){
     if(id!==serial)return
     tick=Math.min(end,from+Math.floor(Math.max(0,now-start)*.06*speed))
     paint()
     if(tick>=end)done()
     else request=requestAnimationFrame(step)
   }
   request=requestAnimationFrame(step)
 }
 function usable(){
   return stage==='frozen'||stage==='reading'&&tick>=drill.earliest&&tick<=drill.latest
 }
 function paint(){
   if(!modal.open||!clip)return
   el('filmAngle').textContent=camera.value==='Behind QB'?'Tactical view':'Behind QB'
   const review=stage==='review'||stage==='replay'
   const {paths}=drill,frame=clip.trial.frames[tick]
   const view=fieldView(canvas,[0,7])
   if(!view||!frame)return
   const {pt,u,c,g,path,W}=view
   const focus=spec.role==='lb'?18:spec.role==='rb'?10:5
   if(camera.value!=='Tactical'){
     Stadium.paint(g,W,view.H,camera.value,clip.trial,tick,paths,focus,labels,tags,review?(cited??(clip===report.own?report.feedback.key:-1)):+mark.value)
   }else{
   const decision=review||stage==='finish'
   const target=names.includes(clip.choice)?clip.target:-1
   if(spec.role==='qb'&&!decision){
     for(let i=6;i<=10;i++)path(paths[i].pts,'#c2fbe483',1.6,true)
   }
   if(review){
     const history=clip.trial.frames.slice(0,tick+1)
     path(history.map(f=>f.ball),'#ffdc74',2)
     path(history.map(f=>f.positions[target<0?focus:target]),'#caff66',2,true)
   }
   const at=time=>PlayEngine.frameAt(clip.trial,time)
   const release=clip.at/60
   tags=[]
   paintPlayers(pt,u,{c,g,zoom:1,paths,t:tick/60,pos:(_,i,time=tick/60)=>at(time).positions[i],
     selected:decision&&target>=0?target:focus,hits:tags,labelsOn:labels,pass:time=>['',at(time).ball],call:[8,release,release+.7],
     metricLabel:(i,text)=>W<630?paths[i].n:text})
   function ring(i,color){
     if(i<0||i==null)return
     g.beginPath();g.arc(...pt(...frame.positions[i]),Math.max(10,u),0,tau)
     g.strokeStyle=color;g.lineWidth=2.2;g.stroke()
   }
   if(spec.role==='qb')ring(+mark.value,'#8cdfff')
   if(review)ring(cited??(clip===report.own?report.feedback.key:-1),'#ffae71')
   }
   el('prClock').textContent=sec(tick)
   if(review)seek.value=tick
   if(stage==='reading'||stage==='frozen'){
     for(const b of choiceBox.children)b.disabled=!usable()
     el('prEarlier').disabled=tick<=drill.earliest
     el('prLater').disabled=tick>=drill.latest
   }
   const status={ready:'Pre-snap',reading:'Read',frozen:'Your call',finish:'Committed',review:'Review',replay:'Replay'}
   el('prStage').textContent=status[stage]
   const flag=review?label(clip.choice)+' · '+sec(clip.at):stage==='finish'?label(clip.choice):spec.role==='qb'?spec.call+' · 1st & 10':spec.role==='rb'?'Inside zone':'Watch the exchange'
   el('prFlag').textContent=flag
 }
 function update(){
   const ready=stage==='ready',review=stage==='review'||stage==='replay'
   el('prReview').hidden=!review
   el('prControls').hidden=review
   el('prStart').disabled=!ready
   el('prStart').textContent=ready?'▶ Snap':stage==='frozen'?'Paused':stage==='finish'?'In play':'Reading'
   el('prCallRow').hidden=el('prMarkRow').hidden=spec.role!=='qb'
   el('prStep').hidden=stage!=='frozen'
   callBox.disabled=pace.disabled=!ready
   mark.disabled=stage==='finish'
   el('prReplay').textContent=stage==='replay'?'Ⅱ Pause':'↻ Replay'
   for(const b of choiceBox.children)b.disabled=!usable()
   const tip={qb:'Read the safeties. Tap a receiver or their button to throw. Tap a defender to mark them.',rb:'Follow the guards. Pick the left, middle or right lane when the back takes the handoff.',lb:'You’re the middle linebacker. Watch the QB and back. Choose your first step from the exchange.'}
   el('prInstruction').textContent=stage==='finish'?'Watch the result…':(ready&&pace.value==='freeze'?'The play will pause for your decision. ':'')+tip[spec.role]
   paint()
 }
 function reset(shuffle=false){
   cancel();tick=0;stage='ready';live=false;report=null
   clearCoach()
   if(shuffle){
     const previous=spec
     const defense=pick(['Cover 3','Man free','Cover 0'].filter(v=>v!==previous?.defense))
     spec={role:role.value,call:callBox.value,seed:pick([7,13,21,42]),defense,mask:pick([false,true]),look:pick(['run','pass','fake'].filter(v=>v!==previous?.look))}
   }
   spec={...spec,call:callBox.value,role:role.value}
   if(spec.role==='lb')spec.defense='Cover 3'
   drill=Drill.build(spec);clip=drill.preview
   mark.replaceChildren(new Option('No defender marked',-1))
   for(let i=11;i<22;i++){
     const q=drill.paths[i]
     const side=[11,12,15].includes(i)?' left':[13,14,16].includes(i)?' right':''
     mark.add(new Option(q.n+side+' · '+titles[q.n],i))
   }
   choiceBox.replaceChildren()
   choiceBox.dataset.role=spec.role
   choices[spec.role].forEach((key,i)=>{
     const btn=document.createElement('button')
     btn.textContent=(i+1)+' · '+label(key)
     btn.onclick=()=>commit(key)
     choiceBox.append(btn)
   })
   el('practiceTitle').textContent={qb:'Read the defense',rb:'Find the lane',lb:'Read the offense'}[spec.role]
   el('prVerdict').textContent=el('prAdvice').textContent=el('prExplain').textContent=''
   alt.replaceChildren()
   update()
 }
 function start(){
   if(stage!=='ready'&&stage!=='frozen')return
   live=stage==='frozen'||pace.value!=='freeze'
   canvas.tabIndex=0;canvas.focus({preventScroll:true})
   stage='reading';update()
   const end=live?drill.latest:drill.freeze
   animate(end,pace.value==='slow'?.5:1,()=>{
     if(!live||spec.role!=='qb'){stage='frozen';update()}
     else commit('hold')
   })
 }
 function adjust(dir){
   if(stage!=='frozen')return
   tick=clamp(tick+dir*3,drill.earliest,drill.latest)
   paint()
 }
 function commit(key){
   if(!usable())return
   cancel()
   stage='finish'
   report=Drill.review(drill,key,tick,+mark.value)
   clip=report.own
   update()
   animate(clip.last.tick,pace.value==='slow'?.5:1,finish)
 }
 function finish(){
   stage='review'
   const {feedback,own,alternatives}=report
   const coverage=spec.role==='qb'?spec.defense+(spec.mask?' · disguised':'')+' · ':''
   el('prVerdict').textContent=coverage+feedback.title+(own.event('throw')?' · '+outcome(own):'')
   el('prAdvice').textContent=[feedback.cue,feedback.detail,feedback.cover,feedback.compare].filter(Boolean).join(' ')
   alt.replaceChildren(...[own,...alternatives].map((rep,i)=>new Option((!i?'Your call · ':'')+label(rep.choice)+' · '+sec(rep.at)+' · '+outcome(rep),i)))
   el('prVerdict').dataset.own=el('prVerdict').textContent
   reviewClip(own,false)
 }
 function reviewClip(rep,fromSnap){
   cancel();clip=rep;stage='review'
   clearCoach()
   el('prAdvice').hidden=rep!==report.own
   if(rep!==report.own)el('prVerdict').textContent='Simulated alternative · '+outcome(rep)
   else el('prVerdict').textContent=el('prVerdict').dataset.own
   seek.max=rep.last.tick
   tick=fromSnap?0:rep.last.tick
   const at=Math.min(rep.at,rep.last.tick)
   const note=rep===report.own?'Your call':'Alternative'
   el('prExplain').textContent=note+' · '+label(rep.choice)+' at '+sec(at)+' → '+outcome(rep)+'. '+(rep.event('sack')&&rep.at>=rep.last.tick?'The rush arrived before the throw.':'')+(report.feedback.key!=null&&rep===report.own?' Orange marks the key defender until you select a coaching cue.':'')
   el('prCue').textContent='Decision'
   update()
   if(fromSnap)replay()
 }
 function replay(){
   if(stage==='replay'){cancel();stage='review';update();return}
   if(tick===clip.last.tick)tick=0
   stage='replay';update()
   animate(clip.last.tick,.5,()=>{stage='review';update()})
 }
 function scrub(next){
   cancel();stage='review';tick=clamp(next,0,clip.last.tick);update()
 }
 el('prStart').onclick=el('prResume').onclick=start
 el('prRetry').onclick=el('prReset').onclick=()=>reset()
 el('prNew').onclick=el('prNext').onclick=()=>reset(true)
 el('prEarlier').onclick=()=>adjust(-1)
 el('prLater').onclick=()=>adjust(1)
 el('prReplay').onclick=replay
 el('prCue').onclick=()=>scrub(clip.at)
 seek.oninput=()=>scrub(+seek.value)
 alt.onchange=()=>reviewClip([report.own,...report.alternatives][+alt.value],true)
 pace.onchange=update
 role.onchange=()=>reset(true)
 callBox.onchange=()=>reset()
 mark.onchange=paint
 function setLabels(on){
   labels=on
   el('prLabels').setAttribute('aria-pressed',String(on))
   el('prLabels').textContent=on?'Labels on':'Labels off'
   paint()
 }
 el('prLabels').onclick=()=>setLabels(!labels)
 canvas.onclick=e=>{
   if(spec.role!=='qb'||!['frozen','reading','ready'].includes(stage))return
   const rect=canvas.getBoundingClientRect()
   const x=(e.clientX-rect.left)*canvas.clientWidth/rect.width,y=(e.clientY-rect.top)*canvas.clientHeight/rect.height
   const hit=tags.filter(q=>q.i>=6&&Math.abs(q.x-x)<=q.w+3&&Math.abs(q.y-y)<=q.h+3).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]
   if(!hit)return
   if(hit.i>=11){mark.value=+mark.value===hit.i?-1:hit.i;paint()}
   else if(usable())commit(names[hit.i-6])
 }
 document.addEventListener('keydown',e=>{
   if(!modal.open||e.code==='Space'&&e.target.matches('button'))return
   if(e.target.matches('input,select')||e.ctrlKey||e.metaKey||e.altKey)return
   if(e.code==='Space'&&!e.repeat){
     if(stage==='review'||stage==='replay')replay()
     else if(stage==='ready'||stage==='frozen')start()
     else return
   }else if(['ArrowRight','ArrowLeft'].includes(e.key)){
     const delta=e.key==='ArrowRight'?1:-1
     if(stage==='review'||stage==='replay')scrub(tick+delta)
     else adjust(delta)
   }else if(!e.repeat&&choices[spec.role][+e.key-1])commit(choices[spec.role][+e.key-1])
   else return
   e.preventDefault()
 })
 el('practiceOpen').onclick=()=>{
   stop();draw()
   if(!spec)spec={role:'qb',call:'Flood',defense:'Cover 3',mask:false,look:'run',seed:7}
   modal.showModal()
   document.body.classList.add('inPair')
   reset();setLabels(labelsOn);modal.scrollTop=0
 }
 el('practiceOpen').disabled=false
 el('prExit').onclick=()=>modal.close()
 modal.onclose=()=>{clearCoach();cancel();document.body.classList.remove('inPair')}
 new ResizeObserver(paint).observe(canvas)
})()
