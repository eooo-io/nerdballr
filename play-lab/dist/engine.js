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
const length=v=>Math.hypot(...v)
const unit=v=>{const n=length(v)||1;return [v[0]/n,v[1]/n]}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]
const cone=1.22
// Circular bodies and a narrower head-height obstruction model, in yards.
const radius=id=>(id<5||id>=11&&id<=14) ? .43 : .32
function sight(actor,point,players,ignore=-1){
 const dx=point[0]-actor.p[0],dy=point[1]-actor.p[1],d2=dx*dx+dy*dy
 if(d2<.09)return true
 if(d2>45*45||dx*actor.face[0]+dy*actor.face[1]<.344*Math.sqrt(d2))return false
 for(const b of players){
   if(b.id===actor.id||b.id===ignore)continue
   const x=b.p[0]-actor.p[0],y=b.p[1]-actor.p[1]
   const f=(x*dx+y*dy)/d2
   if(f<=0||f>=1)continue
   if((point[2]??1.8)*f+1.8*(1-f)>2.05)continue
   if((x-dx*f)**2+(y-dy*f)**2<.095)return false
 }
 return true
}
function move(a,goal,cap){
 const speed=length(a.v)
 const effort=Math.max(speed/a.speed,a.engaged!=null ? .86 : 0)
 const energy=Math.min(1,Math.max(.5,a.energy+dt*(effort>.55?-.055*effort:.065)))
 const wanted=bounded(delta(goal,a.p).map(x=>x*5),cap*energy)
 const accel=a.accel*energy
 // Brake before reversing. Limit lateral acceleration independently at speed.
 let change=delta(wanted,a.v)
 if(speed>2){
   const axis=unit(a.v),along=dot(axis,change)
   change=plus(bounded(plus(change,axis,-along),accel*dt*.72),axis,along)
 }
 const v=plus(a.v,bounded(change,accel*dt))
 const p=plus(a.p,v,dt)
 const look=a.look||goal
 const offset=delta(look,a.p)
 let face=a.face
 if(length(offset)>.08){
   const angle=Math.atan2(face[1],face[0])
   const turn=Math.atan2(offset[1],offset[0])-angle
   const next=angle+Math.max(-.155,Math.min(.155,Math.atan2(Math.sin(turn),Math.cos(turn))))
   face=[Math.cos(next),Math.sin(next)]
 }
 a.v=v;a.p=p;a.face=face;a.energy=energy
 return a
}
// Resolve closing velocity at contact. Never teleport a player to clear overlap.
function collisions(players,owner){
 for(let i=0;i<players.length;i++){
   const a=players[i]
   for(let j=i+1;j<players.length;j++){
     const b=players[j]
     if(i===owner&&j>=11||a.engaged===j)continue
     const x=b.p[0]-a.p[0],y=b.p[1]-a.p[1],r=radius(i)+radius(j)
     if(Math.abs(x)>r||Math.abs(y)>r||x*x+y*y>=r*r)continue
     const axis=unit([x,y]),inward=dot(delta(a.v,b.v),axis)
     if(inward<=0)continue
     const impulse=Math.min(inward*.5,12*dt)
     a.v=plus(a.v,axis,-impulse);b.v=plus(b.v,axis,impulse)
     a.contact=j;b.contact=i
   }
 }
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
function flightTicks(origin,point,velocity){
 // Solve the lead distance for a nominal horizontal speed of 25 yd/s.
 let t=dist(origin,point)/25
 for(let i=0;i<4;i++)t=dist(origin,plus(point,velocity,t))/25
 return Math.max(12,Math.round(t*Hz))
}
function passHeight(k,seconds){
 // A high release and a chest-height target, with gravity in yards/s².
 return 2.05-.65*k+5.36*seconds**2*k*(1-k)
}
function simulate(config){
 const {trace=false,version,seed,play,defense,paths,release=2.24,aimOffset=0,disguise=false,target=8,decision={}}=structuredClone(config)
 if(version!==1||!Number.isSafeInteger(seed)||!['Flood','Inside zone'].includes(play)||
    !['Cover 3','Man free','Cover 0'].includes(defense)||paths.length!==22||
    !Number.isFinite(release)||release<.6||release>3.1||!Number.isFinite(aimOffset))throw Error('Unsupported pilot input')
 let state=seed>>>0
 const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
 const run=play==='Inside zone'
 const {action,at=Infinity,lane,read,fake=false}=decision
 let scrambling=false,released=null,signal=null,transfer=Infinity
 if(!run&&(!Number.isInteger(target)||target<6||target>10||paths[target].blocking))throw Error('Choose an eligible receiver')
 const events=[],frames=[]
 let players=paths.map((plan,id)=>({
   id,plan,face:[0,id>=11?-1:1],energy:1,state:'Set',engaged:null,detected:null,cue:null,contact:null,
   p:plan.pts[0].slice(),v:[plan.motion||0,0],next:1,
   speed:(id<5?4.6:id===5?4.5:id<11?7.3:plan.rushing?6.6:7.6)*(.95+random()*.1)*(plan.pace||1),
   accel:18+4*random(),reaction:5+Math.floor(random()*8),shed:56+Math.floor(random()*90)
 }))
 const blocks=new Map(),assignments=new Map(),guards=new Map()
 // Only cues already available at the start of this tick can drive movement.
 function observe(a,tick,qb){
   a.look=null;a.contact=null;a.engaged=blocks.get(a.id)?.guard??guards.get(a.id)??null
   a.state='Follow assignment'
   const rusher=a.plan.rushing&&a.id>=11
   const active=a.id>=11&&released!=null
   if(trace||active||a.id>=11&&owner>=6){
     a.seesQB=a.id===5||sight(a,qb.p,players,5)
     a.seesBall=a.id===owner||sight(a,ball,players,owner)
   }
   if(a.id<11){
     if(trace&&released!=null&&a.detected==null){
       if(a.id===5||a.id===owner)a.detected=a.id===5?released:tick
       else if(a.seesBall&&a.cue==null)a.cue=tick
       if(a.cue!=null&&tick-a.cue>=a.reaction)a.detected=tick
     }
     return
   }
   if(active){
     // A visible ball or throwing follow-through starts the player's own timer.
     const seen=a.seesBall||a.seesQB&&tick-released<=12
     if(a.cue==null&&(seen||signal!=null&&tick>=signal+12+a.id%5)){
       a.cue=tick
       a.source=a.seesBall?'Ball in view':seen?'QB follow-through':'Teammate call'
     }
     if(a.cue!=null&&a.detected==null&&tick-a.cue>=a.reaction){
       a.detected=tick
       signal??=tick
       if(rusher)emit(tick,'recognize',a.id,a.source+' · release recognized')
     }
     if(rusher&&a.detected!=null&&!a.planted&&tick-a.detected>=a.reaction&&
        (length(a.v)<=1.4||dot(a.v,delta(qb.p,a.p))<=0)){
       a.planted=true
       emit(tick,'plant',a.id,'Finished braking · redirect')
     }
     if(a.detected!=null&&!rusher&&!a.seesBall&&!a.track)a.look=qb.p
     if(a.seesBall){
       if(a.sample&&a.sample.tick===tick-1)a.track=plus(ball,delta(ball,a.sample.p),Math.min(16,a.reaction+6)).slice(0,2)
       a.sample={tick,p:ball.slice(0,2)}
     }
   }
   if(owner>=6&&owner<11&&a.carrierCue==null){
     if(a.seesBall||tick>=transfer+10+a.id%6)a.carrierCue=tick
   }
 }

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
   if(trace&&tick===released)players[5].detected=tick
   const frame={tick,owner,ball:ball.slice(),positions:players.map(a=>a.p.slice()),dead}
   if(trace)frame.minds=players.map(a=>({
     state:a.state,hands:!!a.hands,v:a.v.slice(),face:a.face.slice(),energy:a.energy,goal:a.goal?.slice()||null,
     engaged:a.engaged,contact:a.contact,delay:a.reaction,cue:a.cue??null,detected:a.detected,
     source:a.source||null,qb:a.seesQB??sight(a,players[5].p,players,5),ball:a.seesBall??sight(a,ball,players,owner)
   }))
   frames.push(frame)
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
     const r=players[id]
     const peel=r.detected!=null&&tick-r.detected>=Math.ceil(r.reaction/2)
     if(peel||tick-b.start>=r.shed||dist(r.p,players[b.guard].p)>2.1){
       emit(tick,'shed',id,(peel?'Released from ':'Beat ')+paths[b.guard].n)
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
       emit(tick,'engage',a.id,'Met '+paths[guard.id].n)
     }
   }
   // Decisions observe the previous state. No defender can see a future offensive frame.
   guards.clear()
   for(const [id,b] of blocks)guards.set(b.guard,id)
   const next=players.map(a=>{
     observe(a,tick,qb)
     const id=a.id
     let goal,cap=a.speed
     if(id<5||a.plan.protect!=null){
       a.state=a.engaged!=null?'Hold block':'Pass protection'
       const block=[...blocks].find(([,b])=>b.guard===id)
       goal=block?plus(players[block[0]].p,[0,-.8]):a.plan.protect!=null?plus(players[a.plan.protect].p,[0,-.8]):route(a)
       if(block)cap=run||fake&&tick<=44?2:1.2
     }else if(id===5){
       a.state=scrambling?'Scramble':released!=null?'Follow through':owner===10?'Carry out fake':'Set in pocket'
       if(scrambling){goal=[action==='left'?-10:10,6];cap=7}
       else if(fake&&tick<=44)goal=[0,-3.8]
       else goal=a.plan.custom?route(a):run?(tick<=54?[0,-3.8]:[-3,-5]):[0,-7.5]
     }else if(id===10&&(run||fake&&tick<=44)&&holding){
       a.state='Meet QB';goal=[0,-3.8]
     }else if(id<11){
       a.state=id===owner?'Carry ball':'Run route'
       if(id===10&&run&&lane!=null&&tick>at){
         a.goal=[lane*(a.p[1]<1?4.5:8),a.p[1]<1?1:18]
         return move({...a},a.goal,cap)
       }
       if(id===10&&(run||fake&&tick<=44)&&!a.plan.custom)a.next=Math.max(a.next,3)
       goal=route(a)
     }else if(tick<=a.reaction){
       goal=a.p
     }else if(a.plan.rushing&&a.detected!=null&&!a.planted){
       a.state='Brake and avoid QB'
       const sign=a.p[0]<qb.p[0]?-1:1
       goal=dist(a.p,qb.p)<2.1?plus(a.p,[sign,0],1.2):a.p
       cap=1.2
       a.look=a.track||[a.p[0],a.p[1]+4]
     }else if(blocks.has(id)){
       const guard=players[blocks.get(id).guard]
       a.state=a.detected!=null?'Disengage':'Fight block'
       goal=plus(guard.p,[0,run||fake&&tick<=44?1.1:.4]);cap=1.1
       a.look=qb.p
     }else if(id===18&&read&&tick>at&&tick<=at+42){
       a.state='Read '+read
       goal=read==='run'?players[10].p:read==='fake'?[5,6]:[0,12]
     }else if(scrambling&&tick>at+a.reaction){
       a.state='Contain scramble'
       goal=plus(qb.p,qb.v,.2)
     }else if(owner>=6&&owner<11&&a.carrierCue!=null&&tick>=a.carrierCue+a.reaction){
       const runner=players[owner]
       a.state='Pursue carrier'
       goal=plus(runner.p,runner.v,Math.min(.5,dist(a.p,runner.p)/14))
     }else if(a.plan.rushing){
       if(a.detected!=null){
         a.state=a.track?'Track pass':'Locate ball'
         goal=a.track||[a.p[0],a.p[1]+4]
         cap=a.track?a.speed:3.4
       }else{
         a.state='Rush QB'
         goal=qb.p
         if(a.cue!=null&&dist(a.p,qb.p)<1.9+length(a.v)**2/(2*a.accel*a.energy)){
           a.state='Avoid contact'
           goal=plus(a.p,[a.p[0]<qb.p[0]?-1:1,.3]);cap=1.5
         }
       }
     }else if(flight&&a.detected!=null&&a.track){
       a.state='Break on ball'
       goal=a.track
     }else if(a.plan.custom){
       a.state='Custom path'
       goal=route(a)
     }else if(a.plan.mark!=null||(!a.plan.zone&&defense!=='Cover 3'&&id>=15&&id<=19)){
       a.state='Man coverage'
       const mark=players[a.plan.mark??(id-9)]
       goal=plus(plus(mark.p,mark.v,.1),[.5,.75])
     }else{
       a.state='Guard zone'
       const zone=a.plan.pts.at(-1)
       const near=players.slice(6,11).filter(b=>dist(zone,b.p)<6)
         .sort((b,c)=>dist(zone,b.p)-dist(zone,c.p)||b.id-c.id)[0]
       const prev=assignments.get(id)
       if(prev!==near?.id){
         if(prev!=null)emit(tick,'zone-release',id,'Released '+prev)
         if(near)emit(tick,'zone-pickup',id,'Matched '+near.id)
         assignments.set(id,near?.id)
       }
       if(near)a.state='Match '+near.plan.n
       goal=near?plus(zone,delta(near.p,zone),.75):zone
     }
     if(id>=11&&a.detected!=null&&a.track&&flight)a.look=a.track
     a.hands=!!(flight&&a.plan.rushing&&a.detected!=null&&tick-a.detected<=12&&a.seesBall&&dist(a.p,ball)<3)
     if(id>=6&&id<11&&flight&&dist(a.p,ball)<9)a.look=ball
     if(id===5&&released!=null)a.look=ball
     a.goal=goal
     return move({...a},goal,cap)
   })
   players=next
   collisions(players,owner)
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
       transfer=tick;owner=10;ball=[...players[10].p,1.4];emit(tick,'handoff',10,'Back reached the exchange point')
     }else if(run&&owner===5&&tick>68){
       finish(tick,'missed-exchange',5,'Back missed the exchange')
     }else if(!run&&tick===releaseTick&&owner===5&&action==='away'){
       owner=null
       ball[2]=2.05;released=tick;flight={start:tick,from:ball.slice(0,2),to:[30,4],duration:62,discard:true}
       emit(tick,'discard',5,'Threw toward the sideline')
     }else if(!run&&tick===releaseTick&&owner===5&&(action==='left'||action==='right')){
       scrambling=true
       emit(tick,'scramble',5,'Tucked the ball')
     }else if(!run&&tick===releaseTick&&owner===5&&action!=='hold'){
       const receiver=players[target]
       const duration=flightTicks(ball,receiver.p,receiver.v)
       const to=plus(receiver.p,receiver.v,duration*dt)
       to[0]+=aimOffset
       flight={start:tick,from:ball.slice(0,2),to,duration}
       ball[2]=2.05;released=tick;owner=null;emit(tick,'throw',5,'Led '+receiver.plan.n+' using current velocity')
       Object.assign(events.at(-1),{to,duration})
     }else if(flight){
       const k=(tick-flight.start)/flight.duration
       ball=[...plus(flight.from,delta(flight.to,flight.from),k),passHeight(k,flight.duration/Hz)]
       const reach=players.slice(11).filter(a=>ball[2]<=2.75&&dist(a.p,ball)<.8)
       const bat=reach.find(a=>a.plan.rushing&&a.detected!=null&&a.seesBall&&tick-a.detected<=12&&Math.hypot(dist(a.p,ball),Math.max(0,ball[2]-2.13))<.65)
       const pick=reach.find(a=>a.seesBall&&a.detected!=null&&a.engaged==null&&
         (!a.plan.rushing||tick-a.detected>15)&&Math.hypot(dist(a.p,ball),Math.max(0,ball[2]-1.95))<.74)
       const nearby=players.slice(11).find(a=>dist(a.p,players[target].p)<1.15)
       if(Math.abs(ball[0])>=26+2/3)finish(tick,flight.discard?'throwaway':'out',null,'Throw crossed the sideline')
       else if(bat&&!flight.discard){
         bat.state='Bat pass'
         emit(tick,'bat',bat.id,'Hand in the throwing lane')
         finish(tick,'incomplete',bat.id,'Batted at the line')
       }else if(pick&&!flight.discard){
         owner=pick.id;ball=[...pick.p,1.4];finish(tick,'interception',pick.id,'Defender reached the low throw')
       }else if(k>=1){
         if(nearby)emit(tick,'contest',nearby.id,'Tight coverage reduces catch radius')
         if(dist(players[target].p,ball)<=(nearby ? .95 : 1.4)){
           transfer=tick
           owner=target;ball=[...players[target].p,1.4];emit(tick,'catch',target,paths[target].n+' reached the pass')
         }else finish(tick,'incomplete',null,nearby?'Contested pass outside reach':'Throw outside receiving reach')
         flight=null
       }
     }
   }
   if(tick===4*Hz&&!dead)finish(tick,'clip-end',owner,'Still live when the four-second clip ended')
   record(tick)
 }
 return {version,engine:2,seed,hz:Hz,frames,events}
}

return {simulate,frameAt,cone,radius,passHeight,flightTicks}
})()
