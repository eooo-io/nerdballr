const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const ctx=vm.createContext({structuredClone,document:{querySelector:()=>({})}})
for(const file of ['playbook','analysis','engine','drill','skills'])vm.runInContext(fs.readFileSync('dist/'+file+'.js','utf8'),ctx)
const S=ctx.Skills,stats=S.fresh()
for(let i=0;i<8;i++)for(let level=0;level<5;level++){
 const q=S.question(i,level,17+i*7+level)
 assert(q.answers.includes(q.key)&&q.why&&q.hint&&q.rep.trial.frames[q.tick])
 for(let j=0;j<3;j++)S.record(stats,i,level,true)
 assert.equal(stats[i].level,Math.min(4,level+1))
}
S.record(stats,6,4,false)
assert.equal(S.suggest(stats),6)
assert.equal(S.fresh()[6].total,0)
console.log('40 drill and level combinations, promotion, recommendation and reset passed')
