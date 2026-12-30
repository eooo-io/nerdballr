globalThis.PlayEngine=(()=>{
// Fixed-tick pilot. World positions are yards, +y is downfield.
// This module has no browser dependencies. Authoring passes in a complete snapshot.
const Hz=60, dt=1/Hz
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const plus=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1]]
const delta=(a,b)=>[a[0]-b[0],a[1]-b[1]]
function bounded(v,max){
 const scale=Math.min(1,max/(Math.hypot(...v)||1))
 return v.map(x=>x*scale)
}
function move(actor,goal,cap){
 const wanted=bounded(delta(goal,actor.p).map(x=>x*5),cap)
 const v=plus(actor.v,bounded(delta(wanted,actor.v),actor.accel*dt))
 return {...actor,p:plus(actor.p,v,dt),v}
}
function route(a){
 const pts=a.plan.pts
 if(a.next<pts.length-1 && dist(a.p,pts[a.next])<1.1)a.next++
 return pts[a.next]
}
function frameAt(trace,seconds){
 if(!Number.isFinite(seconds))throw RangeError('Finite replay time required')
 return trace.frames[Math.min(trace.frames.length-1,Math.max(0,Math.round(seconds*trace.hz+1e-9)))]
}
function simulate(config){
 const {version,seed,play,defense,paths,release=2.24,aimOffset=0,disguise=false,target=8,decision={}}=structuredClone(config)
 if(version!==1||!Number.isSafeInteger(seed)||!['Flood','Inside zone'].includes(play)||
    !['Cover 3','Man free','Cover 0'].includes(defense)||paths.length!==22||
    !Number.isFinite(release)||release<.6||release>3.1||!Number.isFinite(aimOffset))throw Error('Unsupported pilot input')
 let state=seed>>>0
 const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
 const run=play==='Inside zone'
 const {action,at=Infinity,lane,read,fake=false}=decision
 let scrambling=false
 if(!run&&(!Number.isInteger(target)||target<6||target>10||paths[target].blocking))throw Error('Choose an eligible receiver')
 const events=[],frames=[]
 let players=paths.map((plan,id)=>({
   id,plan,p:plan.pts[0].slice(),v:[plan.motion||0,0],next:1,
   speed:(id<5?4.6:id===5?4.5:id<11?7.3:plan.rushing?6.6:7.6)*(.95+random()*.1)*(plan.pace||1),
   accel:18+4*random(),reaction:5+Math.floor(random()*8),shed:56+Math.floor(random()*90)
 }))
 const blocks=new Map(),assignments=new Map()
 const snap=players[2].p.slice()
 let owner=2,ball=[...snap,.4],flight=null,dead=false
 const releaseTick=Math.round(release*Hz)
 function emit(tick,type,actor,reason){
   events.push({tick,type,actor,reason,spot:ball.slice(0,2)})
 }
 function finish(tick,type,actor,reason){
   emit(tick,type,actor,reason);dead=true
 }
 function record(tick){
   frames.push({tick,owner,ball:ball.slice(),positions:players.map(a=>a.p.slice()),dead})
 }
 if(disguise){
   if(!paths[20].placed)players[20].p=[10,12]
   if(!paths[21].placed)players[21].p=[-10,12]
   emit(0,'disguise',20,'Show two deep safeties until the snap')
 }
 record(0)
 for(let tick=1;tick<=4*Hz&&!dead;tick++){
   const qb=players[5]
   const holding=(owner===5&&!scrambling)||tick<20
   // One blocker per rusher. Engagement ends permanently after the shed tick.
   const occupied=new Set()
   for(const [id,b] of blocks){
     if(tick-b.start>=players[id].shed){
       emit(tick,'shed',id,'Beat blocker '+b.guard)
       blocks.delete(id);players[id].free=true
     }else occupied.add(b.guard)
   }
   for(const a of players.slice(11)){
     if((!a.plan.rushing&&!players.some(b=>b.plan.protect===a.id))||a.free||blocks.has(a.id)||!holding)continue
     const guard=players.slice(0,11).filter(b=>(b.id<5||b.plan.protect!=null)&&
         (b.plan.protect==null||b.plan.protect===a.id)&&!occupied.has(b.id)&&dist(a.p,b.p)<1.9)
       .sort((b,c)=>dist(a.p,b.p)-dist(a.p,c.p)||b.id-c.id)[0]
     if(guard){
       blocks.set(a.id,{start:tick,guard:guard.id});occupied.add(guard.id)
       emit(tick,'engage',a.id,'Met blocker '+guard.id)
     }
   }
   // Decisions observe the previous state. No defender can see a future offensive frame.
   const next=players.map(a=>{
     const id=a.id
     let goal,cap=a.speed
     if(id<5||a.plan.protect!=null){
       const block=[...blocks].find(([,b])=>b.guard===id)
       goal=block?plus(players[block[0]].p,[0,-.8]):a.plan.protect!=null?plus(players[a.plan.protect].p,[0,-.8]):route(a)
       if(block)cap=run||fake&&tick<=44?2:1.2
     }else if(id===5){
       if(scrambling){goal=[action==='left'?-10:10,6];cap=7}
       else if(fake&&tick<=44)goal=[0,-3.8]
       else goal=a.plan.custom?route(a):run?(tick<=54?[0,-3.8]:[-3,-5]):[0,-7.5]
     }else if(id===10&&(run||fake&&tick<=44)&&holding){
       goal=[0,-3.8]
     }else if(id<11){
       if(id===10&&run&&lane!=null&&tick>at){
         return move(a,[lane*(a.p[1]<1?4.5:8),a.p[1]<1?1:18],cap)
       }
       if(id===10&&(run||fake&&tick<=44)&&!a.plan.custom)a.next=Math.max(a.next,3)
       goal=route(a)
     }else if(tick<=a.reaction){
       goal=a.p
     }else if(blocks.has(id)){
       const guard=players[blocks.get(id).guard]
       goal=plus(guard.p,[0,run||fake&&tick<=44?1.1:.4]);cap=1.1
     }else if(id===18&&read&&tick>at&&tick<=at+42){
       // The linebacker commits to the learner's first step before recovering.
       goal=read==='run'?players[10].p:read==='fake'?[5,6]:[0,12]
     }else if(scrambling&&tick>at+a.reaction){
       goal=plus(qb.p,qb.v,.2)
     }else if(owner>=6&&owner<11&&tick>events.findLast(e=>e.type==='catch'||e.type==='handoff').tick+a.reaction){
       const runner=players[owner]
       goal=plus(runner.p,runner.v,Math.min(.5,dist(a.p,runner.p)/14))
     }else if(a.plan.rushing){
       goal=qb.p
     }else if(flight&&tick>flight.start+a.reaction){
       goal=flight.to
     }else if(a.plan.custom){
       goal=route(a)
     }else if(a.plan.mark!=null||(!a.plan.zone&&defense!=='Cover 3'&&id>=15&&id<=19)){
       const mark=players[a.plan.mark??(id-9)]
       goal=plus(plus(mark.p,mark.v,.1),[.5,.75])
     }else{
       const zone=a.plan.pts.at(-1)
       const near=players.slice(6,11).filter(b=>dist(zone,b.p)<6)
         .sort((b,c)=>dist(zone,b.p)-dist(zone,c.p)||b.id-c.id)[0]
       const prev=assignments.get(id)
       if(prev!==near?.id){
         if(prev!=null)emit(tick,'zone-release',id,'Released '+prev)
         if(near)emit(tick,'zone-pickup',id,'Matched '+near.id)
         assignments.set(id,near?.id)
       }
       goal=near?plus(zone,delta(near.p,zone),.75):zone
     }
     return move(a,goal,cap)
   })
   players=next
   if(tick<20){
     owner=null
     const k=tick/20
     ball=[...players[5].p.map((x,j)=>snap[j]+(x-snap[j])*k),.4+k]
   }else{
     if(fake&&tick===44)emit(tick,'fake',5,'QB kept the ball through the mesh')
     if(tick===20){owner=5;ball=[...players[5].p,1.4];emit(tick,'snap',5,'QB received snap')}
     if(owner!=null)ball=[...players[owner].p,1.4]
     const contact=owner==null?null:players.slice(11).find(a=>!blocks.has(a.id)&&dist(a.p,ball)<1.05)
     if(Math.abs(ball[0])>=26+2/3)finish(tick,'out',owner,'Crossed the sideline')
     else if(contact)finish(tick,owner===5&&(!scrambling||ball[1]<0)?'sack':'tackle',contact.id,'Reached the ball carrier')
     else if(run&&owner===5&&tick>=44&&dist(players[5].p,players[10].p)<.68){
       owner=10;ball=[...players[10].p,1.4];emit(tick,'handoff',10,'Back reached the exchange point')
     }else if(run&&owner===5&&tick>68){
       finish(tick,'missed-exchange',5,'Back missed the exchange')
     }else if(!run&&tick===releaseTick&&owner===5&&action==='away'){
       owner=null
       flight={start:tick,from:ball.slice(0,2),to:[30,4],duration:62,discard:true}
       emit(tick,'discard',5,'Threw toward the sideline')
     }else if(!run&&tick===releaseTick&&owner===5&&(action==='left'||action==='right')){
       scrambling=true
       emit(tick,'scramble',5,'Tucked the ball')
     }else if(!run&&tick===releaseTick&&owner===5&&action!=='hold'){
       const receiver=players[target]
       const duration=Math.max(22,Math.round(dist(receiver.p,players[5].p)*Hz/23))
       const to=plus(receiver.p,receiver.v,duration*dt)
       to[0]+=aimOffset
       flight={start:tick,from:ball.slice(0,2),to,duration}
       owner=null;emit(tick,'throw',5,'Led '+receiver.plan.n+' using current velocity')
       Object.assign(events.at(-1),{to,duration})
     }else if(flight){
       const k=(tick-flight.start)/flight.duration
       ball=[...plus(flight.from,delta(flight.to,flight.from),k),1.4+14*k*(1-k)]
       const pick=players.slice(11).find(a=>ball[2]<=2.6&&dist(a.p,ball)<.8)
       if(Math.abs(ball[0])>=26+2/3)finish(tick,flight.discard?'throwaway':'out',null,'Throw crossed the sideline')
       else if(pick&&!flight.discard){
         owner=pick.id;ball=[...pick.p,1.4];finish(tick,'interception',pick.id,'Defender reached the low throw')
       }else if(k>=1){
         if(dist(players[target].p,ball)<=1.4){
           owner=target;ball=[...players[target].p,1.4];emit(tick,'catch',target,paths[target].n+' reached the pass')
         }else finish(tick,'incomplete',null,'Throw outside receiving reach')
         flight=null
       }
     }
   }
   if(tick===4*Hz&&!dead)finish(tick,'clip-end',owner,'Still live when the four-second clip ended')
   record(tick)
 }
 return {version,seed,hz:Hz,frames,events}
}

return {simulate,frameAt}
})()
