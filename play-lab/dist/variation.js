// Sparse changes keep the authored roster immutable and serializable.
globalThis.Variation=(()=>{
 const blank=()=>({edits:{},target:8})
 const pointOK=pt=>Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite)&&Math.abs(pt[0])<=26.5&&pt[1]>=-15&&pt[1]<=45
 function validate(doc,base,run){
   if(!doc||!doc.edits||!Number.isInteger(doc.target)||doc.target<6||doc.target>10)throw Error('Select a receiver.')
   const starts=base.map(q=>q.pts[0])
   let motion=0
   for(const [key,e] of Object.entries(doc.edits)){
     const i=Number(key)
     if(!Number.isInteger(i)||i<0||i>21||String(i)!==key||!e)throw Error('Unknown player.')
     if(e.start){
       const y=e.start[1]
       if(!pointOK(e.start))throw Error('Keep the player inside the field.')
       if(i===2&&y!==0)throw Error('The center snaps from the blue line. Set depth to 0.')
       if(i<11&&y>0)throw Error('Start the offense on or behind the blue line.')
       if(i>=11&&y<=0)throw Error('Start defenders beyond the blue line.')
       starts[i]=e.start
     }
     if(e.route&&(!Array.isArray(e.route)||!e.route.length||e.route.length>32||!e.route.every(pointOK)))throw Error('Use 1–32 points inside the field, from −15 to 45 yards deep.')
     if(e.pace!=null&&![.75,1,1.25,1.5].includes(e.pace))throw Error('Choose a listed speed.')
     if(e.motion){
       if(i<6||i>10||![-5,5].includes(e.motion)||++motion>1)throw Error('Only one back or receiver can be in motion. Set the other to Still.')
     }
     if(e.task&&e.task!=='base'){
       if(e.route||typeof e.task!=='string')throw Error('Choose one assignment or draw a path.')
       const ok=i>=11?/^(rush|zone|man(6|7|8|9|10))$/.test(e.task):i!==5&&!(run&&i===10)&&/^block(1[1-9]|20|21)$/.test(e.task)
       if(!ok)throw Error('Choose an assignment for this position.')
       if(!run&&i===doc.target)throw Error('Choose another receiver as the pass target before assigning this block.')
     }
   }
   for(let i=0;i<22;i++)for(let j=0;j<i;j++)if(Math.hypot(starts[i][0]-starts[j][0],starts[i][1]-starts[j][1])<.8)throw Error('Leave space between '+base[i].n+' and '+base[j].n+'.')
 }
 function apply(doc,paths,run){
   validate(doc,paths,run)
   const target=run?10:doc.target
   for(const [key,e] of Object.entries(doc.edits)){
     const i=+key,q=paths[i]
     if(e.start){q.pts[0]=e.start.slice();q.placed=true}
     q.pace=e.pace||1
     q.motion=e.motion||0
     if(e.route){
       q.pts=[q.pts[0],...structuredClone(e.route)]
       q.custom=true
       q.rushing=false
       q.blocking=false
       q.job=i>=11?'Follow the custom path, then react to the ball.':run&&i===10?'Take the handoff, then follow the drawn lane.':'Follow the drawn path from the snap.'
     }
     const task=e.task||'base'
     if(task==='rush'){q.rushing=true;q.job='Blitz the quarterback and pursue the ball after the exchange.'}
     if(task==='zone'){
       q.rushing=false;q.zone=true
       q.pts=[q.pts[0],[q.pts[0][0],Math.min(40,q.pts[0][1]+5)]]
       q.job='Drop five yards and match receivers entering your area.'
     }
     if(task.startsWith('man')){
       q.rushing=false;q.mark=+task.slice(3)
       q.job='Stay with '+paths[q.mark].n+' until the ball is in flight.'
     }
     if(task.startsWith('block')){
       q.protect=+task.slice(5);q.blocking=true
       q.pts=[q.pts[0],(doc.edits[q.protect]?.start||paths[q.protect].pts[0]).slice()]
       q.job='Pick up '+paths[q.protect].n+' and protect the exchange or throw.'
     }
   }
   if(!run)for(let i=0;i<22;i++){
     const q=paths[i]
     q.job=q.job.replace(' You’re the target.','').replace('throw to Y','throw to '+paths[target].n)
     if(i===target)q.job+=' You’re the target.'
     if(i>=15&&i<=19&&q.job.startsWith('Cover '))q.job='Cover '+paths[i-9].n+' in man coverage through the break.'
   }
   return target
 }
 return {blank,apply,validate}
})()
