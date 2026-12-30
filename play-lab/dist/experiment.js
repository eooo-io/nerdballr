// The experiment supplies the same roster, clock and field used by the playbook.
const timing=el('release'),manualButton=el('manual')
let experimental=false,authoredMatch=snapshot(),live=false,previous=''
const phases={snap:'QB has ball',throw:'Pass → Y',catch:'Caught · Y',handoff:'Run · RB',sack:'Sack',interception:'Intercepted',out:'Out of bounds',tackle:'Tackle',incomplete:'Incomplete','clip-end':'Clip ended','missed-exchange':'Missed exchange'}
function trialBall(at){
 const frame=PlayEngine.frameAt(trial,at)
 const event=trial.plays.findLast(e=>e.tick<=frame.tick)
 return [event?phases[event.type]:frame.tick?'Snap':'Ready · '+(paths[call[0]].n),frame.ball]
}
const pressed=id=>el(id).getAttribute('aria-pressed')==='true'
function buildTrial(){
 clipLength=4
 if(experimental){
   const release=Number(timing.value)/100,seed=+el('simSeed').value
   const disguise=pressed('mask')
   const target=Designer.apply(paths,runPlay,disguise)
   const name=paths[target].n
   phases.throw='Pass → '+name
   phases.catch='Caught · '+name
   trial=PlayEngine.simulate({trace:true,version:1,target,play:p.value,defense:d.value,paths,release,seed,disguise})
   el('log10').hidden=true
   el('previous').textContent=previous?'Last · '+previous:''
   trial.plays=trial.events.filter(e=>phases[e.type])
   const action=trial.plays.find(e=>e.type==='throw'||e.type==='handoff')
   const actual=action?.tick/trial.hz
   call=call.slice()
   call[0]=target
   if(runPlay){
     call[2]=actual||exchange
     call[1]=call[2]-.08
   }else{
     call[1]=actual||Math.round(release*trial.hz)/trial.hz
     call[2]=call[1]+(action?.duration||45)/trial.hz
     paths[5].job=(paths[5].custom?'Follow the drawn path and lead ':'Drop back and lead ')+name+' at '+release.toFixed(2)+' s if protection holds. The throw follows the receiver’s speed and direction at release.'
   }
   if(disguise)for(const i of [20,21])if(!paths[i].placed)paths[i].job='Show two deep safeties before the snap. '+paths[i].job
   trial.hint=(runPlay?'Watch the back take the handoff and look for the first defender to get free.':'The QB leads '+name+' along the current path. Try throwing before and after a turn. Windows estimate coverage at the lead point, even if the receiver changes direction.')+' Nickel 4-2-5 · '+coverages[d.value]
   clipLength=Math.round(trial.frames.at(-1).tick*100/trial.hz)/100
   el('seconds').textContent=release.toFixed(2)+' s'
   timing.setAttribute('aria-valuetext',el('seconds').textContent)
   for(const button of el('marks').children)button.classList.toggle('on',+button.textContent===release)
 }
 s.max=Math.round(clipLength*100)
 el('clipEnd').textContent=clipLength.toFixed(2)+' s'
}
// Compact comparison of all recorded positions, possession and ball movement.
function breakdown(){
 let checksum=0
 const mix=n=>{checksum=(Math.imul(checksum,31)+Math.round(n*1000))>>>0}
 for(const frame of trial.frames){
   mix(frame.owner??-1)
   frame.ball.forEach(mix)
   for(const [x,y] of frame.positions){mix(x);mix(y)}
 }
 const lines=trial.events.filter(e=>phases[e.type]||['recognize','bat','plant','contest'].includes(e.type)).map(e=>(e.tick/trial.hz).toFixed(2)+' s · '+(phases[e.type]||paths[e.actor].n)+' — '+e.reason)
 lines.push('Replay '+checksum.toString(16).padStart(8,'0')+' · '+trial.frames.length+' frames')
 el('events10').textContent=lines.join('\n')
}
function recap(frame){
 el('log10').hidden=!frame.dead
 const action=trial.plays.findLast(e=>e.tick<=frame.tick)
 const label=action?phases[action.type]+' · '+(action.tick/trial.hz).toFixed(2)+' s':''
 if(frame.dead){
   const who=paths[action.actor]?.n
   const caught=trial.plays.find(e=>e.type==='catch')
   const reason={
    sack:who+' reached the QB before the throw. Try releasing earlier.',
    interception:who+' cut off the pass as it came within reach.',
    tackle:(caught?paths[call[0]].n+' caught it at '+(caught.tick/trial.hz).toFixed(2)+' s. ':'')+who+' stopped the '+(runPlay?'back':'receiver')+' at '+action.spot[1].toFixed(1)+' yd relative to the line.',
    incomplete:trial.events.some(e=>e.type==='bat')?who+' batted down the pass. Check the lane above the line.':trial.events.some(e=>e.type==='contest')?'Tight coverage reduced the catch radius.':paths[call[0]].n+' couldn’t reach the projected lead point. Watch the route break.'
   }[action.type]||action.reason
   if(!trial.logged){
     breakdown()
     previous=[p.value,d.value,pressed('mask')?'disguised':'','seed '+trial.seed,runPlay?'':el('seconds').textContent+' planned',caught?'Catch → '+label:label].filter(Boolean).join(' · ')
     trial.logged=true
   }
   return label+' — '+reason
 }
 if(live)return 'Tap Throw now from 0.60 s. The QB will hold until 3.10 s or a sack.'
 if(!frame.tick)return runPlay?'Snap to watch the handoff. Try a different coverage.':'Snap uses your release time. Live snap lets you throw to '+paths[call[0]].n+' yourself.'
 return label||'Snap in motion'
}
function drawExperiment(pt,line){
 const frame=PlayEngine.frameAt(trial,t)
 if(frame.dead||frame.tick>=186)live=false
 const caption=live?'Throw now':'Live snap'
 if(manualButton.textContent!==caption)manualButton.textContent=caption
 manualButton.disabled=live&&frame.tick<36
 manualButton.classList.toggle('on',live)
 const message=recap(frame)
 if(el('result').textContent!==message)el('result').textContent=message
 if(!pressed('trails'))return
 g.save()
 g.lineCap='round'
 for(let i=0;i<22;i++){
   const points=[]
   for(let j=frame.tick;j>=Math.max(0,frame.tick-48);j-=3)points.push(pt(...trial.frames[j].positions[i]))
   line(points,i<11?'#bcff86aa':'#ffa381bb',3)
 }
 g.restore()
}
function configure(){
 live=false
 const play=el('simPlay').value,passPlay=play==='Flood'
 el('timing').hidden=manualButton.hidden=!experimental||!passPlay
 el('experiment').hidden=el('recap').hidden=!experimental
 document.body.classList.toggle('sim',experimental)
 el('simulateMode').setAttribute('aria-pressed',String(experimental))
 el('bookMode').setAttribute('aria-pressed',String(!experimental))
 applyMatch(experimental?[passPlay?'Trips right':'Singleback',play,'Nickel 4-2-5',el('simDefense').value,1,10]:authoredMatch)
}
el('simulateMode').onclick=()=>{
 if(experimental)return
 authoredMatch=snapshot()
 experimental=true
 configure()
}
el('bookMode').onclick=()=>{
 if(!experimental)return
 experimental=false
 configure()
}
for(const id of ['simPlay','simDefense','simSeed'])el(id).onchange=configure
for(const id of ['mask','trails'])el(id).onclick=()=>{
 el(id).setAttribute('aria-pressed',String(!pressed(id)))
 if(id==='mask')configure()
 else draw()
}
timing.oninput=configure
for(const button of el('marks').children)button.onclick=()=>{
 timing.value=Math.round(+button.textContent*100)
 configure()
}
manualButton.onclick=()=>{
 const when=live?Math.max(.60,Math.round(t*60)/60):0
 stop()
 timing.value=live?Math.round(when*100):310
 live=!live
 t=when
 if(!window.Minds?.enabled())selected=-1
 setup()
 go.click()
}
back.onclick=()=>{live=false;stop();t=0;draw()}
el('simulateMode').click()
el('editMode').disabled=el('labels').disabled=false
