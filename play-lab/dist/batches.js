globalThis.Batches=(()=>{
 const controls={
   play:['Flood','Slants','Stick','Inside zone'],
   defense:['Cover 3','Man free','Cover 0'],
   profile:['Standard','Faster targets','Faster rush'],
   target:['X','Z','Y','H','RB'],
   release:['0.80','1.00','1.20','1.45','1.70','2.00','2.40','2.80']
 }
 function validate({a,b,count,seed}){
   if(!Number.isInteger(count)||count<1||count>250||!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error('Use 1–250 pairs and a 32-bit unsigned seed.')
   const keys=Object.keys(controls)
   for(const k of keys)if(!controls[k].includes(a[k])||!controls[k].includes(b[k]))throw Error('Unknown setting for '+k)
   const changed=keys.filter(k=>a[k]!==b[k])
   if(changed.length!==1)throw Error('Change exactly one input.')
   if(a.play==='Inside zone'&&['release','target'].includes(changed[0]))throw Error('Select a passing play to compare throws.')
   return changed[0]
 }
 function prepare(c){
   const run=c.play==='Inside zone'
   const {paths}=authorPlay(run?'Singleback':'Trips right',c.play,c.defense,'Nickel 4-2-5')
   paths.forEach((p,i)=>{
     if(c.profile==='Faster targets'&&i>=6&&i<=10||c.profile==='Faster rush'&&p.rushing)p.pace=1.1
   })
   return {version:1,paths,defense:c.defense,play:run?'Inside zone':'Flood',target:controls.target.indexOf(c.target)+6,release:Number(c.release)}
 }
 function measure(config,seed){
   const {frames,events}=PlayEngine.simulate({...config,seed})
   const event=name=>events.find(e=>e.type===name)
   const run=config.play==='Inside zone',pass=event('throw'),caught=event('catch')
   const last=frames.at(-1),end=events.at(-1)
   const pending=end.type==='clip-end'&&last.owner==null
   const rush=defenseIds.filter(i=>config.paths[i].rushing)
   const pressure=run?null:frames.find(f=>f.tick<=(pass?.tick??last.tick)&&nearest(f.positions[5],f.positions,rush).gap<=3)
   const separation=pass?nearest(frames[pass.tick].positions[config.target],frames[pass.tick].positions,defenseIds).gap:null
   const yards=pending||event('interception')?null:!run&&!caught&&!event('sack')?0:last.ball[1]
   return {
     yards,completion:pass&&!pending?Number(!!caught):null,first:pending?null:Number(yards!==null&&yards>=10),
     pick:pass&&!pending?Number(!!event('interception')):null,sack:run?null:Number(!!event('sack')),
     pressured:run?null:Number(!!pressure),pressure:pressure?pressure.tick/60:null,separation,
     clipped:Number(end.type==='clip-end')
   }
 }
 const metrics={yards:'Yards',completion:'Completion',first:'First down',pick:'Interception',sack:'Sack',pressured:'Pressure',pressure:'First pressure (s)',separation:'Separation (yd)',clipped:'Clip limit'}
 const rate=k=>!['yards','pressure','separation'].includes(k)
 function interval(values,binary=false){
   const data=values.filter(Number.isFinite),n=data.length
   if(!n)return {n}
   const mean=data.reduce((a,b)=>a+b,0)/n,z=1.96
   if(binary){
     const den=1+z*z/n,center=(mean+z*z/(2*n))/den
     const width=z*Math.sqrt(mean*(1-mean)/n+z*z/(4*n*n))/den
     return {n,mean,low:Math.max(0,center-width),high:Math.min(1,center+width)}
   }
   if(n<2||data.every(x=>x===data[0]))return {n,mean}
   const width=z*Math.sqrt(data.reduce((s,x)=>s+(x-mean)**2,0)/(n*(n-1)))
   return {n,mean,low:mean-width,high:mean+width}
 }
 function summary(rows){
   const result={}
   for(const k of Object.keys(metrics)){
     const a=rows.map(r=>r.a[k]),b=rows.map(r=>r.b[k])
     const diff=rows.map((r,i)=>a[i]==null||b[i]==null?null:b[i]-a[i])
     result[k]=[interval(a,rate(k)),interval(b,rate(k)),interval(diff)]
   }
   return result
 }
 function run(plan,onProgress=()=>{}){
   validate(plan)
   const a=prepare(plan.a),b=prepare(plan.b),rows=[]
   for(let i=0;i<plan.count;i++){
     const seed=(plan.seed+Math.imul(i,2654435761))>>>0
     rows.push({seed,a:measure(a,seed),b:measure(b,seed)})
     if(i%4===0)onProgress(i+1)
   }
   return {format:'NerdBallr-17.1',source:'Simulated, uncalibrated',plan,rows,summary:summary(rows)}
 }
 return {controls,validate,measure,prepare,metrics,rate,summary,run,interval}
})()
