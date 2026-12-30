globalThis.Skills=(()=>{
 const topics=['Coverage','Open receiver','Blitz','Protection','Running lane','Defensive correction','Audible','Two-minute drill']
 const levels=['Rookie','Starter','Veteran','Pro','Coordinator']
 const limits=[0,20,12,8,5]
 const fresh=()=>topics.map(()=>({wins:0,total:0,level:0,streak:0}))
 function record(stats,index,level,correct){
   const row=stats[index]
   row.total++
   if(correct)row.wins++
   row.streak=correct&&row.level===level?row.streak+1:0
   if(row.streak>=3&&row.level<4){row.level++;row.streak=0}
 }
 function suggest(stats){
   const score=r=>(r.wins+1)/(r.total+2)+r.level*.1
   return stats.reduce((a,b,i)=>score(b)<score(stats[a])?i:a,0)
 }
 function question(index,level,seed){
   const defense=['Cover 3','Man free','Cover 0'][seed%3]
   const look=['pass','run','fake'][Math.floor(seed/3)%3]
   const role=index===4?'rb':index===5?'lb':'qb'
   const spec={role,defense:role==='lb'?'Cover 3':defense,look,seed,call:level<2?'Flood':Drill.calls[Math.floor(seed/9)%3],mask:level>=2}
   const d=Drill.build(spec),tick=Math.min(d.latest,d.freeze+(role==='qb'&&level>=3?seed%16:0))
   const pos=d.preview.trial.frames[tick].positions
   const rush=defenseIds.filter(i=>d.paths[i].rushing)
   const gap=i=>nearest(pos[i],pos,defenseIds).gap
   let prompt,answers,key,hint,why,focus=5,rep=d.preview
   switch(index){
    case 0:
     prompt='Which coverage did the defense settle into?'
     answers=['Cover 3','Man free','Cover 0'];key=defense
     hint='Look at both corners and safeties. Watch who drops deep, follows a receiver or rushes.'
     why=key==='Cover 3'?'Both corners and the free safety defend deep thirds.':key==='Cover 0'?'Both safeties rush. Nobody stays deep to help.':'One deep safety helps defenders following individual receivers.'
     focus=20;break
    case 1:{
     answers=Drill.names.slice(0,level<2?3:5)
     prompt='Which listed target has the most space to the nearest defender right now?'
     const sorted=answers.map((name,i)=>[name,gap(i+6),i+6]).sort((a,b)=>b[1]-a[1])
     key=sorted[0][0];focus=sorted[0][2]
     hint='Compare the shortest distance from each receiver to an orange jersey.'
     why=sorted.map(([name,n])=>name+' '+n.toFixed(2)+' yd').join(' · ')+'. Space alone does not guarantee a clear throwing lane.'
     rep=d.make(key,tick);break
    }
    case 2:
     prompt='How many defenders are rushing the quarterback?'
     answers=level<2?['Four','Six']:['Three','Four','Five','Six'];key=rush.length===6?'Six':'Four'
     hint='Start with the defensive line, then check whether the safeties attack.'
     why='Rush assignments · '+rush.map(i=>d.paths[i].n).join(', ')+'.';focus=rush.at(-1);break
    case 3:
     prompt='Five linemen each take one rusher. How many extra blockers are needed to match the rush?'
     answers=['None','One','Two'];key=answers[Math.max(0,rush.length-5)]
     hint='Count rushers first. One blocker can engage only one defender.'
     why=rush.length+' rushers against five blockers. Even with enough bodies, a blocker can lose the matchup.'
     focus=rush.at(-1);break
    case 4:{
     prompt='Which cut gets the most yards on this handoff?'
     answers=Drill.choices.rb
     const cuts=answers.map(a=>d.make(a,tick)).sort((a,b)=>b.last.ball[1]-a.last.ball[1])
     rep=cuts[0];key=rep.choice;focus=10
     hint='Look for a gap between the guards and the first free tackler.'
     why='Simulated finishes · '+cuts.map(c=>c.choice+' '+c.last.ball[1].toFixed(2)+' yd').join(', ')+'. Even the best cut can lose yards.'
     break
    }
    case 5:
     prompt='You’re the middle linebacker. Which first step corrects a bad read?'
     answers=['Close on the back','Drop deep','Stay under the crossing route']
     key=answers[['run','pass','fake'].indexOf(look)]
     hint='Follow the ball through the exchange. A fake has a handoff motion but the QB keeps it.'
     why=look==='run'?'The back took possession. Attack the run.':look==='pass'?'The QB dropped back without a handoff. Protect the middle.':'The QB faked the exchange. Stay between him and the crossing receiver.'
     focus=18;rep=d.make(look,tick);break
    case 6:
     prompt='On the next snap against this look, which audible fits the coverage?'
     answers=['Quick slants vs pressure','Flood a zone','Crossers vs man']
     key=answers[['Cover 0','Cover 3','Man free'].indexOf(defense)]
     hint='Match a quick release to a blitz, multiple route depths to zone, or crossing routes to man.'
     why=defense+' · '+(defense==='Cover 0'?'Beat the extra rushers with a quick release.':defense==='Cover 3'?'Make one zone defender choose between routes at different depths.':'Force a trailing defender to navigate traffic.')+' This is a coaching rule, not a guaranteed result.'
     focus=20;break
    case 7:{
     const seconds=4+seed%14,timeout=level>=2&&seed%2===0,down=level>=3&&seed%4===0?4:2
     prompt=seconds+' seconds left, '+down+(down===4?'th':'nd')+' down, '+(timeout?'one timeout':'no timeouts')+'. You need a field goal. After this inbounds tackle, getting set takes 9 s. The kick needs 3 s. Save the timeout if possible. What now?'
     answers=['Hurry to kick','Call timeout and kick','No time or downs left']
     key=answers[down===4?2:seconds>=12?0:timeout?1:2]
     hint='An inbounds tackle keeps the clock running. Check downs before adding setup and kick time.'
     why=down===4?'A fourth-down stop short of the line gives the opponent possession.':seconds>=12?'You have the 12 seconds needed.':timeout?'Stop the clock to set up the kick.':'The clock runs out before the kick.'
     prompt=prompt.replace('this inbounds tackle','an inbounds tackle short of the sticks')
     break
    }
   }
   const shift=seed%answers.length
   return {d,tick,rep,prompt,answers:answers.slice(shift).concat(answers.slice(0,shift)),key,hint,why,focus}
 }
 return {topics,levels,limits,fresh,record,suggest,question}
})()
