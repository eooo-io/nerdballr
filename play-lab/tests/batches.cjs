const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const ctx=vm.createContext({structuredClone})
for(const file of ['playbook','analysis','engine','batches'])vm.runInContext(fs.readFileSync('dist/'+file+'.js','utf8'),ctx)
const B=ctx.Batches
const a={play:'Flood',defense:'Cover 3',target:'Y',release:'1.20',profile:'Standard'}
const plan={a,b:{...a,release:'1.45'},seed:7,count:12}
const r=B.run(plan)
assert.deepEqual(r,B.run(JSON.parse(JSON.stringify(plan))))
assert.equal(r.rows[0].a.completion,1)
assert.equal(r.rows[0].b.completion,0)
assert.equal(r.rows[0].a.yards.toFixed(1),'12.3')
assert.equal(r.summary.completion[0].n,12)
assert.equal(B.interval([0,1,null],true).mean,.5)
assert.equal(B.interval([1]).low,undefined)
assert.throws(()=>B.run({...plan,count:251}))
assert.throws(()=>B.run({...plan,b:a}))
for(const play of B.controls.play)for(const defense of B.controls.defense)for(const profile of B.controls.profile){
 const row=B.measure(B.prepare({...a,play,defense,profile}),7)
 assert(Object.values(row).every(v=>v===null||Number.isFinite(v)))
 if(play==='Inside zone')assert.equal(row.completion,null)
}
console.log('Batch reproducibility, paired sensitivity, missing data, budgets and 36 configurations passed')
assert.equal(B.interval([0,0,0]).low,undefined)
assert(B.interval([0,0,0],true).high>0)
const defaultStudy=B.run({...plan,count:40})
assert.equal(defaultStudy.summary.completion[0].mean,.525)
assert.equal(defaultStudy.summary.completion[1].mean,0)
console.log('Default 40 pairs reproduced the 52.5 to 0 percent completion change')
