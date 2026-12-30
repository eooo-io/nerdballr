// Decisions are integer ticks. The preview and every branch share a roster and seed.
globalThis.Drill=(()=>{
 const calls=['Flood','Slants','Stick']
 const names=['X','Z','Y','H','RB']
 const choices={
   qb:[...names,'left','right','away'],
   rb:['Left gap','Middle','Right gap'],
   lb:['run','pass','fake']
 }
 const labels={left:'Scramble left',right:'Scramble right',away:'Throw away',run:'Run',pass:'Pass',fake:'Play action',hold:'Held the ball'}
 const label=key=>labels[key]||key
 const sec=t=>(t/60).toFixed(2)+' s'
 const yd=n=>n.toFixed(1)+' yd'
 function build(spec){
   const {role,defense,seed,mask,call,look}=spec
   const run=role==='rb'||role==='lb'&&look==='run',fake=role==='lb'&&look==='fake'
   const formation=role==='qb'?'Trips right':'Singleback'
   const concept=role==='qb'?call:run||fake?'Inside zone':'Flood'
   const {paths}=authorPlay(formation,concept,defense,'Nickel 4-2-5')
   if(role==='lb'){
     paths[18].pts=[[0,3],[0,4]]
     paths[18].zone=true
     paths[8].pts=[[6,0],[6,4],[0,7],[-8,8]]
   }
   const options={version:1,seed,paths,disguise:mask,play:run?'Inside zone':'Flood',defense}
   const make=(choice,at)=>{
     const qb=role==='qb'
     const target=names.includes(choice)?names.indexOf(choice)+6:8
     const decision={fake,at,action:qb?choice:null}
     if(role==='lb'&&choice!=='hold')decision.read=choice
     if(role==='rb'&&choice!=='hold')decision.lane=choices.rb.indexOf(choice)-1
     const release=qb?at/60:fake?2.0:1.4
     const trial=PlayEngine.simulate({...options,target,release,decision})
     const last=trial.frames.at(-1),end=trial.events.at(-1)
     const event=type=>trial.events.find(e=>e.type===type)
     return {trial,last,end,event,choice,at,target}
   }
   const preview=make('hold',186)
   const earliest=role==='qb'?36:role==='rb'?(preview.event('handoff')?.tick||44):48
   const latest=Math.min(preview.last.tick-1,role==='qb'?186:role==='rb'?earliest+18:77)
   const freeze=Math.min(latest,role==='qb'?72:role==='rb'?earliest:55)
   return {spec,make,paths,preview,earliest,freeze,latest}
 }
 function outcome(rep){
   const {event,end,last}=rep
   const gain=yd(last.ball[1])
   if(event('catch'))return 'Completion · '+gain+(last.ball[1]>=10?' · first down':'')
   if(event('discard'))return 'Throwaway · down used'
   if(end.type==='interception')return 'Intercepted'
   if(end.type==='sack')return 'Sack · '+gain
   if(end.type==='incomplete'||end.type==='out'&&last.owner==null)return 'Incomplete'
   if(end.type==='missed-exchange')return 'Missed handoff'
   return (end.type==='clip-end'?'Clip ended':end.type==='out'?'Out of bounds':'Tackle')+' · '+gain
 }
 function evidence(drill,rep,marked){
   const {spec,paths}=drill,{at,choice,trial,target,event,end}=rep
   const frame=trial.frames[Math.min(at,rep.last.tick)],points=frame.positions
   const rush=defenseIds.filter(i=>paths[i].rushing)
   const pressure=nearest(points[5],points,rush)
   const defender=i=>paths[i].n+([11,12,15].includes(i)?' left':[13,14,16].includes(i)?' right':'')
   const cover=spec.defense==='Cover 3'?'Three defenders drop deep. Look underneath them.':spec.defense==='Cover 0'?'Both safeties rush. Look for a quick throw.':'Man coverage with a deep safety. Look for a receiver cutting away from his marker.'
   if(spec.role==='lb'){
     const cue={run:'The ball left the QB’s hands for the back. Close downhill.',fake:'The back crossed the QB, but the QB kept the ball. Stay under the crossing route.',pass:'The QB dropped straight back. Protect the middle.'}[spec.look]
     return {title:(choice===spec.look?'Correct read':'Look again')+' · '+label(spec.look),cue,detail:'Your middle linebacker committed to '+label(choice).toLowerCase()+' for 0.70 s. Watch the ball at the exchange.'}
   }
   if(spec.role==='rb'){
     const near=nearest(points[10],points,defenseIds)
     return {title:choice+' · '+outcome(rep),cue:defender(near.defender)+' was '+yd(near.gap)+' from you at the cut.',detail:'Watch the guard on each side of the center. Compare where the first unblocked defender meets you.'}
   }
   const rushCue=defender(pressure.defender)+' was '+yd(pressure.gap)+' from the QB.'
   if(choice==='hold')return {title:end.type==='sack'?'Too late · sack':'Decision time expired',cue:rushCue,detail:cover+' Try the earlier release below.'}
   if(!event('throw')){
     const tight=pressure.gap<3
     const detail=choice==='away'?'You gave up the down to avoid contact. This drill assumes a legal discard.': 'After you tuck the ball, defenders pursue the QB. Compare the opposite edge.'
     return {title:(tight?'Pressure close':'Room to throw')+' · '+label(choice),cue:rushCue,detail}
   }
   if(event('bat')){
     const key=event('bat').actor
     return {key,title:'Pass batted down',cue:rushCue,detail:defender(key)+' reached the ball at '+sec(end.tick)+'. Check the throwing lane above the line.',cover}
   }
   const near=nearest(points[target],points,defenseIds)
   const caught=event('catch'),pick=event('interception')
   const arrival=caught||pick||end
   const finish=trial.frames[arrival.tick]
   const closest=nearest(finish.ball,finish.positions,defenseIds)
   const key=pick?.actor??closest.defender
   const mark=marked>=11?(marked===key?'Your mark was closest. ':'You marked '+defender(marked)+'. '):''
   let title=caught?(closest.gap<1.5?'Tight completion':'Found the window'):pick?'Defender in the lane':end.type==='clip-end'?'Ball still in flight':'Missed connection'
   let detail=mark+defender(key)+' was '+yd(closest.gap)+' from the ball at '+sec(arrival.tick)+'. '
   if(pick)detail+='The defender reached the throw before '+choice+'.'
   else if(caught)detail+=caught.spot[1]>=10?'The catch cleared the yellow line.':'The catch was short of the yellow line. Check the room to run.'
   else if(end.type!=='clip-end')detail+=choice+' was '+yd(distance(finish.ball,finish.positions[target]))+' from the projected pass. '+(event('contest')?'Tight coverage reduced the catch radius.':'The QB leads the current direction, so check the route break.')
   return {title,cue:choice+' had '+yd(near.gap)+' of separation from '+defender(near.defender)+' at release. '+rushCue,detail,key,cover}
 }
 function review(drill,choice,at,mark){
   const {spec,make,earliest,latest}=drill
   const own=choice==='hold'?{...drill.preview,at:Math.min(drill.preview.last.tick,186)}:make(choice,at)
   const feedback=evidence(drill,own,mark)
   const alternatives=[]
   const add=(name,tick)=>alternatives.push(make(name,tick))
   if(spec.role==='qb'){
     const when=choice==='hold'?Math.max(earliest,latest-24):at
     for(const name of choices.qb)if(name!==choice)add(name,when)
     if(names.includes(choice)){
       if(at-15>=earliest)add(choice,at-15)
       if(at+15<=latest)add(choice,at+15)
     }
   }else for(const name of choices[spec.role])if(name!==choice)add(name,at)
   const times=alternatives.filter(r=>r.choice===choice)
   const timing=times.find(r=>!!r.event('catch')!==!!own.event('catch'))||times.at(-1)
   const other=alternatives.filter(r=>r.choice!==choice&&r.event('catch')).sort((x,y)=>y.last.ball[1]-x.last.ball[1])[0]
   if(spec.role==='qb'){
     const example=other||timing
     if(example)feedback.compare='Same defense · '+example.choice+' at '+sec(example.at)+' produced '+outcome(example).toLowerCase()+'.'
     else feedback.compare='No completion among these sampled alternatives. Try a different release or audible.'
   }
   if(timing){
     const delta=timing.at<at?'earlier':'later'
     const comparison='To '+choice+' 0.25 s '+delta+' → '+outcome(timing)+'.'
     feedback.compare=comparison+(!own.event('catch')&&other?' '+feedback.compare:'')
   }
   return {own,feedback,alternatives}
 }
 return {build,review,choices,label,sec,outcome,calls,names}
})()
