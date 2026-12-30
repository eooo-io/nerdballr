const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const ctx=vm.createContext({structuredClone,document:{querySelector:()=>({})}})
for(const file of ['playbook','analysis','engine','drill'])vm.runInContext(fs.readFileSync('dist/'+file+'.js','utf8'),ctx)
const {build,review,choices,outcome,calls}=ctx.Drill
const base={role:'qb',defense:'Cover 3',seed:7,mask:false,call:'Flood',look:'run'}
const drill=build(base)
for(const [tick,expected] of [[72,'Completion'],[99,'Incomplete'],[134,'Incomplete']]){
 const result=review(drill,'Y',tick,17)
 console.log(tick,outcome(result.own),result.feedback.title)
 assert(outcome(result.own).startsWith(expected))
}
for(const role of ['rb','lb'])for(const look of role==='lb'?['run','pass','fake']:['run']){
 const d=build({...base,role,look})
 console.log(role,look,d.freeze,choices[role].map(c=>outcome(d.make(c,d.freeze))))
}
assert(drill.make('Y',134).event('bat'))
assert(build({...base,defense:'Man free'}).make('Y',36).event('interception'))
let count=0
for(const defense of ['Cover 0','Cover 3','Man free'])for(const mask of [false,true])
for(const seed of [7,13,21,42])for(const call of calls){
 const d=build({...base,seed,defense,mask,call})
 assert(d.earliest<=d.freeze&&d.freeze<=d.latest)
 for(const key of choices.qb){
   const r=d.make(key,d.freeze)
   assert.deepEqual(r.trial.frames[d.freeze-1],d.preview.trial.frames[d.freeze-1])
   assert.equal(r.event(key==='away'?'discard':['left','right'].includes(key)?'scramble':'throw')?.tick,d.freeze)
   assert(r.trial.frames.every(f=>f.ball.every(Number.isFinite)&&f.positions.every(p=>p.every(Number.isFinite))))
   count++
 }
}
for(const seed of [7,13,21,42]){
 const lb=look=>build({...base,role:'lb',look,seed})
 const run=lb('run'),fake=lb('fake')
 assert.deepEqual(run.preview.trial.frames.slice(0,44),fake.preview.trial.frames.slice(0,44))
 for(const d of [run,fake,lb('pass'),build({...base,role:'rb',seed})]){
   const runs=choices[d.spec.role].map(key=>d.make(key,d.freeze))
   for(const r of runs)assert.deepEqual(r.trial.frames[d.freeze-1],d.preview.trial.frames[d.freeze-1])
   assert(new Set(runs.map(r=>JSON.stringify(r.last.positions))).size>1)
 }
}
const test=review(drill,'Y',75,17)
assert.match(test.feedback.compare,/0.25 s later.*Incomplete/)
assert.deepEqual(test.own.trial,build(base).make('Y',75).trial)
assert.match(review(drill,'hold',drill.latest,-1).feedback.title,/sack/)
console.log(count,'QB branches, mesh, retries, timing, pressure and alternate reads passed')
