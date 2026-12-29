// Run with node tests/scenarios.cjs from the site root.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=file=>fs.readFileSync('dist/'+file+'.js','utf8')
const scenarioSource=read('scenarios')
const context={assert,document:{querySelector:()=>({})},f:{},p:{},d:{},note:{},paths:[],updateCoach(){},draw(){}}
vm.runInNewContext([
 read('playbook'),read('players').split('function renderPlay')[0],
 read('coach').split('function updateCoach')[0],scenarioSource.split('const el=')[0],
 scenarioSource.slice(scenarioSource.indexOf('function compatible'),scenarioSource.indexOf('function refresh')),
 `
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
   const receiver=paths[call[0]]
   assert.deepEqual(pass(4)[1].slice(0,2),pos(receiver,call[0],4))
   if(runPlay&&carrier===10&&p.value!=='Toss sweep')assert(pos(paths[5],5,exchange).every((v,k)=>Math.abs(v-pos(paths[10],10,exchange)[k])<1e-8))
   if(p.value==='Power right')assert(pos(paths[10],10,4)[0]>0)
   if(p.value==='Counter left')assert(pos(paths[10],10,4)[0]<0)
   valid.add([f.value,p.value,front.value,d.value].join('|'))
   count++
 }
 for(const row of scenarios)assert(valid.has(row.slice(1,5).join('|')),row[0])
 summary={count,presets:scenarios.length}
 `
].join('\n'),context)
console.log(context.summary)
