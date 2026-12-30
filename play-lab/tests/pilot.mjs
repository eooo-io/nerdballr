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
const seen=new Map()
for(const play of ['Flood','Inside zone'])for(const defense of ['Cover 3','Man free','Cover 0']){
 for(const release of play==='Flood'?[.6,1.2,1.65,2.24,2.7,3.05]:[2.24]){
  const config=fixture(play,defense,7,release)
  const trace=simulate(config)
  assert.deepEqual(simulate(config),trace)
  for(const frame of trace.frames){
   assert(frame.positions.length===22&&frame.positions.flat().every(Number.isFinite))
   assert(frame.ball.every(Number.isFinite))
   assert.equal(frame.dead,frame===trace.frames.at(-1))
   assert.deepEqual(frameAt(trace,frame.tick/60),frame)
  }
  for(const event of trace.events)if(!seen.has(event.type))seen.set(event.type,[play,defense,release])
  console.log(play,defense,release,trace.events.filter(e=>!['engage','shed','zone-release','zone-pickup'].includes(e.type)).map(e=>e.type).join(' '))
 }
}
console.log([...seen.keys()])
for(const event of ['catch','incomplete','interception','sack','handoff','tackle','zone-pickup','zone-release','engage','shed'])assert(seen.has(event),event)
const baseline=fixture('Flood','Cover 3',7)
for(const [release,outcome] of [[1.2,'catch'],[1.65,'incomplete'],[2.24,'bat'],[2.7,'sack']]){
 const replay=simulate({...baseline,release})
 assert(replay.events.some(e=>e.type===outcome))
 for(const hz of [30,60,120]){
   for(let index=0;index<=hz*4;index++){
     const tick=Math.min(replay.frames.length-1,Math.round(index*60/hz))
     assert.deepEqual(frameAt(replay,index/hz),replay.frames[tick])
   }
 }
}
const picked=simulate(fixture('Flood','Man free',7,.6))
assert.equal(picked.events.at(-1).type,'interception')
const wide=simulate({...baseline,release:1.2,aimOffset:25})
assert.equal(wide.events.at(-1).type,'out')
assert.equal(wide.frames.at(-1).owner,null)
assert.throws(()=>simulate({...baseline,version:0}))
assert.throws(()=>frameAt(wide,NaN))
console.log('Passed deterministic replay, release experiment and sideline checks')
for(const seed of [7,13,21,42])for(const defense of ['Cover 3','Man free','Cover 0']){
 for(const play of ['Flood','Inside zone']){
  const input=fixture(play,defense,seed)
  for(const release of play==='Flood'?[.6,3.1]:[1.2]){
   const config={...input,release,disguise:true}
   const trace=simulate(config)
   assert.deepEqual(trace.frames[0].positions.slice(20),[[10,12],[-10,12]])
   assert.deepEqual(trace,simulate(config))
   assert(trace.frames.at(-1).dead)
   assert(trace.events.some(e=>['throw','handoff','sack'].includes(e.type)))
   const pass=trace.events.find(e=>e.type==='throw')
   if(pass)assert.equal(pass.tick,Math.round(release*60))
  }
 }
}
assert.throws(()=>simulate({...baseline,release:.59}))
assert.throws(()=>simulate({...baseline,release:3.11}))
console.log('Passed seed, coverage disguise and timing limits')
