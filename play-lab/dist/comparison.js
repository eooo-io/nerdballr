// Both records are immutable snapshots. Only the shared seed comes from the lab.
globalThis.Comparison=(()=>{
 const sec=tick=>(tick/60).toFixed(2)+' s'
 function build(row,seed){
   const {play,defense,mask}=row.parent
   const runPlay=play==='Inside zone'
   const {paths,carrier}=authorPlay(runPlay?'Singleback':'Trips right',play,defense,'Nickel 4-2-5')
   if(mask){paths[20].pts[0]=[10,12];paths[21].pts[0]=[-10,12]}
   const target=Variation.apply(row.doc,paths,runPlay)
   const release=Number(row.release)/100
   const trial=PlayEngine.simulate({version:1,play,defense,seed,disguise:mask,paths,target,release})
   const action=trial.events.find(e=>e.type==='throw'||e.type==='handoff')
   const when=(action?.tick??Math.round(release*60))/60
   const call=runPlay?[10,when-.08,when]:[target,when,when+(action?.duration||45)/60]
   const at=time=>PlayEngine.frameAt(trial,time)
   const pos=(_,i,time)=>at(time).positions[i]
   const last=trial.frames.at(-1)
   return {row,paths,trial,carrier,runPlay,call,target,at,pos,last,action}
 }
 const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y)
 function firstDifference(A,B){
   for(let i=0;i<=Math.max(A.last.tick,B.last.tick);i++){
     const a=A.trial.frames[i],b=B.trial.frames[i]
     if(!a||!b)return {tick:i,label:'one play has ended'}
     const player=a.positions.findIndex((xy,j)=>!same(xy,b.positions[j]))
     if(player>=0)return {tick:i,label:A.paths[player].n+' position'}
     if(a.owner!==b.owner)return {tick:i,label:'ball possession'}
     if(!same(a.ball,b.ball))return {tick:i,label:'ball flight'}
     if(a.dead!==b.dead)return {tick:i,label:'end of play'}
   }
   return null
 }
 function changes(A,B){
   const lines=[]
   function diff(label,a,b){
     if(!same(a,b))lines.push(label+' · '+a+' → '+b)
   }
   const name=i=>A.paths[i].n+([11,12,15].includes(i)?' L':[13,14,16].includes(i)?' R':'')
   diff('Defense',A.row.parent.defense,B.row.parent.defense)
   diff('Disguise',A.row.parent.mask?'on':'off',B.row.parent.mask?'on':'off')
   if(!A.runPlay){
     diff('Release',(A.row.release/100).toFixed(2)+' s',(B.row.release/100).toFixed(2)+' s')
     diff('Target',name(A.target),name(B.target))
   }
   function task(e){
     if(e.route)return 'path '+e.route.map(x=>'('+x.join(', ')+')').join(' → ')
     if(e.task?.startsWith('man'))return 'cover '+name(+e.task.slice(3))
     if(e.task?.startsWith('block'))return 'block '+name(+e.task.slice(5))
     return ({rush:'blitz',zone:'zone drop'})[e.task]||'original'
   }
   for(let i=0;i<22;i++){
     const x=A.row.doc.edits[i]||{},y=B.row.doc.edits[i]||{}
     const id=name(i)
     diff(id+' start (yd)',A.paths[i].pts[0].join(', '),B.paths[i].pts[0].join(', '))
     diff(id+' assignment',task(x),task(y))
     diff(id+' speed',(x.pace||1)*100+'%',(y.pace||1)*100+'%')
     diff(id+' motion',(x.motion||0)+' yd/s',(y.motion||0)+' yd/s')
   }
   return lines
 }
 function pair(left,right,seed){
   if(left.parent.play!==right.parent.play)throw Error('Choose the same play for both sides.')
   const A=build(structuredClone(left),seed),B=build(structuredClone(right),seed)
   return {sides:[A,B],duration:Math.max(A.last.tick,B.last.tick),first:firstDifference(A,B),changes:changes(A,B)}
 }
 function measure(side,tick,focus){
   const frame=side.trial.frames[Math.min(tick,side.last.tick)]
   const {paths,runPlay,target,action,trial}=side
   const time=frame.tick/60
   const data=readField(time,{space:true,windows:true,pressure:true},{...side,selected:focus})
   const gap=nearest(frame.positions[focus],frame.positions,defenseIds).gap
   const released=action&&frame.tick>=action.tick
   const terminal=trial.events.at(-1)
   const caught=trial.events.some(e=>e.type==='catch'&&e.tick<=frame.tick)
   const sack=frame.dead&&terminal.type==='sack'
   const phase=frame.dead?({tackle:(caught?'Caught · ':'')+'Tackle '+frame.ball[1].toFixed(1)+' yd',interception:'Intercepted',sack:'Sacked',incomplete:'Incomplete',out:'Out of bounds','missed-exchange':'Missed exchange','clip-end':caught?'Caught · still live':'Still live'})[terminal.type]:
      !frame.tick?'Ready':frame.tick<20?'Snap':caught?'Caught by '+paths[target].n:released?runPlay?'Handoff':'Pass to '+paths[target].n:'QB has ball'
   const pressure=data.pressure
   const window=data.windows[focus]
   return {frame,gap,phase,pressure:released?'Released':pressure?pressure.level+' · '+pressure.gap.toFixed(1)+' yd':'No rush',
     window:runPlay?'Run':paths[focus].blocking?'Blocking':sack?'Sacked':window?window.grade+(released?' at throw':''):'—'}
 }
 return {pair,measure,sec}
})()
