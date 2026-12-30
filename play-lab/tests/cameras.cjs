const assert=require('node:assert/strict')
require('../dist/stadium')
const frame={positions:Array.from({length:22},(_,i)=>[i-10,i/2]),ball:[4,3,1]}
const before=JSON.stringify(frame)
for(const mode of Stadium.modes.slice(1))for(let i=0;i<22;i++){
 const project=Stadium.lens(mode,frame,i,430,370)
 for(const point of [...frame.positions,frame.ball])assert(project(point).every(Number.isFinite))
 if(mode==='Helmet')assert(project(frame.positions[i])[2]<.15)
}
assert.equal(JSON.stringify(frame),before)
console.log('132 camera/identity combinations passed')
