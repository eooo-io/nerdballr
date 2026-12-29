// Run with node tests/scenarios.cjs from the site root.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=file=>fs.readFileSync('dist/'+file+'.js','utf8')
const scenarioSource=read('scenarios')
const context={assert,document:{querySelector:()=>({})},f:{},p:{},d:{},note:{},paths:[],updateCoach(){},draw(){}}
vm.runInNewContext([
 read('analysis'),read('playbook'),read('players').split('function renderPlay')[0],
 read('coach').split('function updateCoach')[0],scenarioSource.split('const el=')[0],
 scenarioSource.slice(scenarioSource.indexOf('function compatible'),scenarioSource.indexOf('function refresh')),
 `
 const all={heat:true,space:true,windows:true,pressure:true}
 assert.equal(windowGrade(.99,4),'Blocked')
 assert.equal(windowGrade(1,2.5),'Tight')
 assert.equal(windowGrade(2,2.5),'Open')
 assert.equal(windowGrade(3,2.49),'Tight')
 assert.equal(windowGrade(3,.8),'Blocked')
 assert.equal(distance([0,0],[3,4]),5)
 let count=0
 const valid=new Set()
 for(f.value of Object.keys(formations))
 for(p.value of Object.keys({...concepts,...rushes}))
 for(front.value of Object.keys(fronts))
 for(d.value of Object.keys(coverages)){
   if(!compatible(f.value,p.value,front.value,d.value))continue
   yards.value=10
   setup()
   assert.equal(paths.length,22)
   assert(!note.textContent.includes('NaN'))
   assert.equal(new Set(paths.map(q=>q.pts[0].join(','))).size,22,[f.value,p.value,front.value,d.value].join(' '))
   for(const [i,q] of paths.entries()){
     assert(titles[q.n]&&q.job.length>12&&!q.job.includes('undefined'))
     assert(q.pts.every(pt=>pt.every(Number.isFinite)&&Math.abs(pt[0])<26.66))
     for(const time of [0,.5,1.5,3,4])assert(pos(q,i,time).every(Number.isFinite))
   }
   for(const time of [0,.22,.32,call[1],call[2],3.9,4])assert(pass(time)[1].every(Number.isFinite))
   const early=analyze(.32,all)
   assert.equal(early.pressure.rush.length,d.value==='Cover 0'?6:d.value.includes('blitz')?5:4)
   assert(early.pressure.gap>=0)
   assert.equal(early.current.length,22)
   const endRead=analyze(4,all)
   assert.equal(Boolean(endRead.pressure),p.value==='QB keeper')
   assert.equal(Object.keys(early.windows).length,runPlay?0:early.receivers.length)
   for(const id of early.receivers){
     const n=early.gaps[id]
     assert(n.defender>=11 && n.defender<22)
     assert.equal(n.gap,Math.min(...early.current.slice(11).map(pt=>distance(pt,early.current[id]))))
     if(!runPlay){
       const w=endRead.windows[id]
       assert(Number.isFinite(w.lane)&&Number.isFinite(w.arrival))
       assert(['Open','Tight','Blocked'].includes(w.grade))
     }
   }
   if(!runPlay){
     assert.equal(endRead.release,call[1])
     assert(distance(endRead.windows[call[0]].end,pos(paths[call[0]],call[0],call[2]))<.00001)
   }
   const receiver=paths[call[0]]
   assert.deepEqual(pass(4)[1].slice(0,2),pos(receiver,call[0],4))
   if(runPlay&&carrier===10&&p.value!=='Toss sweep')assert(pos(paths[5],5,exchange).every((v,k)=>Math.abs(v-pos(paths[10],10,exchange)[k])<1e-8))
   if(p.value==='Power right')assert(pos(paths[10],10,4)[0]>0)
   if(p.value==='Counter left')assert(pos(paths[10],10,4)[0]<0)
   valid.add([f.value,p.value,front.value,d.value].join('|'))
   count++
 }
 for(const row of scenarios)assert(valid.has(row.slice(1,5).join('|')),row[0])
 f.value='Trips right';p.value='Flood';front.value='Nickel 4-2-5'
 const example=['Cover 3','Cover 2'].map(coverage=>{
   d.value=coverage;setup()
   const data=analyze(2,all)
   for(let mask=0;mask<16;mask++){
     const flags={heat:mask&1,windows:mask&2,space:mask&4,pressure:mask&8}
     const frame=analyze(2,flags)
     assert.deepEqual(frame.windows,flags.windows?data.windows:{})
     assert.deepEqual(frame.gaps,flags.space?data.gaps:{})
     assert.deepEqual(frame.pressure,flags.pressure?data.pressure:null)
   }
   return [data.gaps[8].gap,data.windows[8].arrival]
 })
 assert(example[0][0]>example[1][0]&&example[0][1]<example[1][1])
 summary={example,count,presets:scenarios.length}
 `
].join('\n'),context)
console.log(context.summary)
