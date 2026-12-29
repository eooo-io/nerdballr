import vm from 'node:vm'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {simulate,frameAt} from '../engine/pilot.mjs'
const context=vm.createContext({document:{querySelector:()=>({})},f:{},p:{},d:{},note:{},paths:[],updateCoach(){},draw(){}})
vm.runInContext(fs.readFileSync('dist/playbook.js','utf8'),context)
function fixture(play,defense,seed,release=2.24,aimOffset=0){
 context.f.value=play==='Flood'?'Trips right':'Singleback'
 context.p.value=play;context.d.value=defense
 vm.runInContext("front.value='Nickel 4-2-5';yards.value=10;setup()",context)
 return {version:1,play,defense,seed,release,aimOffset,paths:structuredClone(context.paths)}
}
import '../dist/variation.js'
const {apply,blank,validate}=globalThis.Variation
let count=0
for(const play of ['Flood','Inside zone'])for(const def of ['Cover 3','Cover 0','Man free']){
 const run=play==='Inside zone'
 const parent=fixture(play,def,7,1.2)
 const original=structuredClone(parent),baseline=simulate(parent)
 function replay(doc){
   const cfg=structuredClone(parent)
   cfg.target=apply(doc,cfg.paths,run)
   return simulate(cfg)
 }
 assert.deepEqual(replay(blank()),baseline)
 for(let i=0;i<22;i++){
   const [x,y]=parent.paths[i].pts[0]
   const doc={target:8,edits:{[i]:{start:[x+.5,y],pace:1.25,route:[[x+3,y+2],[x+5,y+8]]}}}
   const trace=replay(doc)
   assert.deepEqual(trace.frames[0].positions[i],[x+.5,y])
   if(i===2)assert.equal(trace.frames[0].ball[0],x+.5)
   assert.deepEqual(trace,replay(JSON.parse(JSON.stringify(doc))))
   assert.notDeepEqual(trace.frames[28].positions[i],baseline.frames[28].positions[i])
   count++
 }
 for(const [i,e] of [[11,{task:'zone'}],[17,{task:'rush'}],[20,{task:'man7'}],[0,{task:'block14'}],[9,{motion:5}],[6,{pace:1.5}],[8,{route:[[4,5]]}]]){
   const trace=replay({target:8,edits:{[i]:e}})
   assert.notDeepEqual(trace.frames[28].positions[i],baseline.frames[28].positions[i])
 }
 if(!run){
   for(let target=6;target<=10;target++){
     const trace=replay({target,edits:{}})
     assert(trace.events.find(e=>e.type==='throw').reason.includes(parent.paths[target].n+' using'))
   }
   assert.throws(()=>replay({target:8,edits:{8:{task:'block15'}}}))
 }
 for(const edits of [{2:{start:[0,1]}},{7:{start:[0,0]}},{17:{start:[2,-1]}},{13:{route:[[90,0]]}},{8:{motion:5},9:{motion:-5}},{5:{task:'rush'}}])assert.throws(()=>validate({target:8,edits},parent.paths,run))
 assert.deepEqual(parent,original)
}
console.log('Passed',count,'round trips across 22 players, both concepts and all three defenses, plus assignment, attribute, target and validation checks.')
