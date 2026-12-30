// Local, constrained replay queries. Never retain a prompt or send it off device.
globalThis.ReplayCoach=(()=>{
 function answer(drill,rep,query){
   const {spec,paths}=drill,{event,end,last,trial,target}=rep
   const words=query.trim().toLowerCase()
   const at=Math.min(rep.at,last.tick),frame=trial.frames[at]
   const name=i=>paths[i].n+([11,12,15].includes(i)?' left':[13,14,16].includes(i)?' right':'')
   const fact=(tick,id,observed,estimate='')=>({tick,id,observed,estimate})
   const missing=()=>fact(at,null,'This replay can answer questions about coverage, separation, pressure, timing and the outcome. It cannot establish intent or predict real games.')
   if(!words||/probabil|odds|predict|nfl|think|intent|percent|weather|injur/.test(words))return missing()
   const checks=[[/intercept|picked off/,'interception'],[/sack/,'sack'],[/incomplete|incompletion/,'incomplete'],[/\b(caught|catch|completion|complete)\b/,'catch'],[/handoff/,'handoff']]
   for(const [re,type] of checks)if(re.test(words)&&!event(type))return fact(last.tick,null,'The replay has no '+type+' event. Recorded result · '+Drill.outcome(rep)+'.')
   if(/coverage|cover [03]|man free|safet|blitz/.test(words)){
     const tick=Math.min(at,66)
     const dy=trial.frames[tick].positions[20][1]-trial.frames[0].positions[20][1]
     const move=dy<0?'toward the line':'downfield'
     return fact(tick,20,'The call was '+spec.defense+(spec.mask?' with disguise':'')+'. FS moved '+Math.abs(dy).toFixed(1)+' yd '+move+'.',
       {'Cover 0':'Both safeties rush. Check for an immediate outlet.','Cover 3':'The corners and free safety split the deep field into thirds. Check underneath.','Man free':'One safety protects deep. Watch how the other defenders follow individual routes.'}[spec.defense])
   }
   if(/pressure|rush|sack|late/.test(words)||words==='cue'&&rep.choice==='hold'){
     const rush=defenseIds.filter(i=>paths[i].rushing)
     const first=trial.frames.find(f=>f.tick<=at&&nearest(f.positions[5],f.positions,rush).gap<=3)
     const f=first||frame,near=nearest(f.positions[5],f.positions,rush)
     return fact(f.tick,near.defender,name(near.defender)+' was '+near.gap.toFixed(2)+' yd from the QB.'+(first?' First rush inside 3 yd.':' No rusher came within 3 yd by the decision.'),'Three yards is a warning threshold. A blocker can still slow the rush.')
   }
   if(/separation|open|space/.test(words)){
     const requested=words.match(/\b(x|y|z|h|rb)\b/)?.[1].toUpperCase()
     const id=requested?6+Drill.names.indexOf(requested):event('throw')?target:10
     const near=nearest(frame.positions[id],frame.positions,defenseIds)
     return fact(at,near.defender,name(id)+' was '+near.gap.toFixed(2)+' yd from '+name(near.defender)+', the nearest defender.','Check whether the ball must travel past another defender. Separation only measures space at this instant.')
   }
   if(/cue|result|outcome|throw|timing|why.*(miss|pick|catch|complet|intercept)|handoff|caught|tackle|fake/.test(words)){
     const e=event('interception')||event('catch')||event('incomplete')||event('fake')||event('handoff')||end
     const f=trial.frames[e.tick]
     if(event('bat'))return fact(e.tick,event('bat').actor,name(event('bat').actor)+' batted down the pass.','Check the rusher between the release point and the receiver.')
     if(e.type==='incomplete')return fact(e.tick,target,name(target)+' was '+distance(f.positions[target],f.ball).toFixed(2)+' yd from the ball. Catch radius is '+(event('contest')?'0.95 yd under tight coverage':'1.4 yd')+'.','The pass projects straight ahead from release. Try throwing after the route break.')
     if(e.type==='interception')return fact(e.tick,e.actor,name(e.actor)+' reached the low pass intended for '+name(target)+'.','An aware, unblocked defender had the ball in reach before a catch. Try a different lane or earlier release.')
     if(e.type==='catch')return fact(e.tick,target,name(target)+' caught the ball '+e.spot[1].toFixed(1)+' yd from the line.','Compare this spot with the final gain. Yards after the catch depend on pursuit.')
     return fact(e.tick,e.actor,e.reason+'. '+Drill.outcome(rep)+'.')
   }
   return missing()
 }
 return {answer}
})()
