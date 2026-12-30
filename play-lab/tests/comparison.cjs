const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const ctx=vm.createContext({document:{querySelector:()=>({})},structuredClone})
for(const file of ['playbook','variation','engine','analysis','comparison']){
 vm.runInContext(fs.readFileSync('dist/'+file+'.js','utf8'),ctx)
}
const {pair,measure}=ctx.Comparison
function make(play='Flood',defense='Cover 3',release=120,mask=false){
 return {version:1,parent:{play,defense,seed:13,mask},doc:{target:8,edits:{}},release}
}
let count=0
for(const play of ['Flood','Inside zone'])for(const defense of ['Cover 3','Man free','Cover 0'])for(const mask of [true,false])for(const seed of [7,13,21,42]){
 const left=make(play,defense,120,mask),right=structuredClone(left)
 right.parent.seed=42
 const pairResult=pair(left,right,seed)
 const [a,b]=pairResult.sides
 assert.equal(pairResult.changes.length,0)
 assert.equal(pairResult.first,null)
 assert.equal(a.trial.seed,seed)
 assert.deepEqual(a.trial,b.trial)
 for(const i of [0,20,60,pairResult.duration]){
   const atA=measure(a,i,a.target),atB=measure(b,i,b.target)
   assert.deepEqual(atA,atB)
   assert.equal(atA.frame.tick,Math.min(i,a.last.tick))
   if(play!=='Flood')assert.equal(atA.window,'Run')
 }
 count++
}
const a=make(),b=make('Flood','Cover 3',165)
const example=pair(a,b,7)
assert.equal(example.first.tick,72)
assert.equal(example.first.label,'ball possession')
assert.equal(example.changes.length,1)
assert.equal(example.duration,162)
const [early,late]=example.sides
assert.equal(late.last.tick,162)
assert.equal(measure(late,162,8).phase,'Incomplete')
assert.match(measure(early,162,8).phase,/Caught/)
assert.equal(measure(early,72,8).pressure,'Released')
assert.match(measure(late,72,8).pressure,/Distant/)
assert.equal(measure(late,162,8).window,'Open at throw')
assert.equal(measure(early,162,8).window,'Open at throw')
for(let i=162;i>=0;i--){
 assert.equal(measure(early,i,8).frame.tick,Math.min(155,i))
 assert.equal(measure(late,i,8).frame.tick,Math.min(162,i))
}
const picked=make('Flood','Man free',60)
assert.equal(measure(pair(picked,picked,7).sides[0],240,8).phase,'Intercepted')
const draft=make()
draft.doc.edits={8:{start:[12.5,-1],pace:1.25,route:[[6,2],[5,11]]},17:{task:'rush'}}
const snap=structuredClone(draft)
const edited=pair(a,draft,7)
assert.equal(edited.changes.length,4)
assert.equal(edited.first.tick,0)
assert.deepEqual(draft,snap)
assert.deepEqual(edited.sides[0].trial,early.trial)
assert.throws(()=>pair(a,make('Inside zone'),7))
for(const [release,outcome] of [[224,'Incomplete'],[270,'Sacked']]){
 const side=pair(a,make('Flood','Cover 3',release),7).sides[1]
 assert.equal(measure(side,240,8).phase,outcome)
}
console.log(count,'identical pairs passed, plus reverse scrubbing, held frames, input isolation, changed assignments and outcomes.')
