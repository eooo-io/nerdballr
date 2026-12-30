// The inspector reads immutable observations. Scrubbing never reruns a decision.
globalThis.Minds=(()=>{
 const button=el('mindToggle'),panel=el('mindPanel'),select=el('mindPlayer')
 const enabled=()=>!!trial&&!Designer.active&&pressed('mindToggle')
 const name=i=>paths[i].n+([11,12,15].includes(i)?' left':[13,14,16].includes(i)?' right':'')
 const sec=tick=>(tick/60).toFixed(2)+' s'
 const id=()=>selected<0?13:selected
 const field=()=>PlayEngine.frameAt(trial,t)
 const set=(key,text)=>{const node=el('mind'+key);if(node.textContent!==text)node.textContent=text}
 function seek(tick){
   if(tick==null)return
   stop();live=false
   t=clamp(tick,0,trial.frames.length-1)/60
   if(tick>=trial.frames.length-1)t=clipLength
   draw()
 }
 const reasons={
   'Fight block':'Work free and look for the QB.',
   'Rush QB':'Close on the QB. React to a visible release or a teammate’s call.',
   'Brake and avoid QB':'Slow down, clear the passer and plant to turn.',
   'Avoid contact':'Steer clear of the QB at close range.',
   'Locate ball':'Retrace the rush lane and find the ball.',
   'Track pass':'Follow the last observed flight. Look for possession.',
   'Pursue carrier':'Close on the runner’s projected path.',
   'Hold block':'Keep the rusher away from the backfield.',
   'Set in pocket':'Complete the drop and prepare the throw.',
   'Run route':'Reach the next break or secure the ball.',
   'Carry ball':'Gain yards before contact.',
   'Guard zone':'Match a receiver entering the zone.',
   'Man coverage':'Stay with the assigned receiver.',
   'Break on ball':'Close on the projected path of the pass.'
 }
 let lastTrial
 function render(){
   panel.hidden=!enabled()
   if(panel.hidden)return
   if(lastTrial!==trial){
     lastTrial=trial
     select.replaceChildren(...paths.map((p,i)=>new Option(name(i)+' · '+(titles[p.n]||p.n),i)))
   }
   const i=id(),f=field(),m=f.minds[i]
   select.value=i
   const release=trial.events.find(e=>e.type==='throw'||e.type==='handoff')
   const read=trial.frames.at(-1).minds[i].detected
   const plant=trial.events.find(e=>e.type==='plant'&&e.actor===i)
   const source=m.detected!=null?m.source:null
   set('Seed','Seed '+trial.seed+' · '+sec(f.tick))
   set('State',m.state+(m.hands&&m.state!=='Bat pass'?' · hands up':'')+(m.engaged!=null?' · '+name(m.engaged):'')+(f.dead?' · play over':''))
   set('Sight',i===5?'Self':m.qb?'Yes':'No')
   set('Read',runPlay?'Run':m.detected!=null?sec(m.detected):m.cue!=null?'Pending':'No')
   set('Speed',Math.hypot(...m.v).toFixed(1)+' yd/s')
   const next=m.cue!=null&&m.detected==null?'Processing a cue · '+Math.max(0,m.cue+m.delay-f.tick)+' ticks left.':reasons[m.state]||paths[i].job
   set('Next',(source?source+' · ':'')+(f.dead?'Replay the final decision.':'Next · '+next))
   set('Assignment',paths[i].job)
   set('Data','Ball visible · '+(m.ball?'yes':'no')+'  /  Reaction · '+Math.round(m.delay*1000/60)+' ms  /  Energy · '+Math.round(m.energy*100)+'%  /  Contact · '+(m.contact!=null?name(m.contact):m.engaged!=null?name(m.engaged):'none')+'  /  Velocity · '+m.v.map(x=>x.toFixed(1)).join(', ')+' yd/s')
   const log=trial.events.filter(e=>e.tick<=f.tick&&(e.actor===i||['throw','snap','handoff','catch','sack','interception','bat','tackle','incomplete'].includes(e.type)))
   set('Log',log.map(e=>sec(e.tick)+' · '+e.reason).join('\n')||'Waiting for snap')
   set('Throw',runPlay?'Handoff':'Release')
   for(const [key,tick] of [['Throw',release?.tick],['Recognize',read],['Plant',plant?.tick]]){
     const control=el('mind'+key)
     control.disabled=tick==null||live
     control.onclick=()=>seek(tick)
     control.classList.toggle('on',tick===f.tick)
   }
   el('mindPrev').disabled=!f.tick||live
   el('mindNextFrame').disabled=f.dead||live
 }
 function overlay(pt,line,u){
   if(!enabled())return
   const f=field(),i=id(),m=f.minds[i],p=f.positions[i]
   const a=Math.atan2(m.face[1],m.face[0]),center=pt(...p)
   g.save()
   if(pressed('mindFov')){
     const points=[center]
     for(let k=-15;k<=15;k++){
       const angle=a+PlayEngine.cone*k/15
       points.push(pt(p[0]+Math.cos(angle)*12,p[1]+Math.sin(angle)*12))
     }
     line(points,'#60dfff3a',1,true)
     line([...points,center],'#79ddff99',1)
     if(i!==5){
       g.setLineDash(m.qb?[]:[4,4])
       line([center,pt(...f.positions[5])],m.qb?'#caff66':'#ffa779',2)
       g.setLineDash([])
     }
   }
   g.restore()
 }
 function bodies(pt,line){
   if(!enabled())return
   const f=field()
   g.save()
   if(pressed('mindBody'))f.positions.forEach((q,j)=>{
     const r=PlayEngine.radius(j)
     line(Array.from({length:25},(_,k)=>pt(q[0]+r*Math.cos(k*tau/24),q[1]+r*Math.sin(k*tau/24))),'#ffecc6',2)
   })
   const i=id(),p=f.positions[i],m=f.minds[i],center=pt(...p)
   if(pressed('mindVector')&&Math.hypot(...m.v)>.2){
     const tip=pt(p[0]+m.v[0]*.5,p[1]+m.v[1]*.5)
     const dir=Math.atan2(tip[1]-center[1],tip[0]-center[0])
     line([center,tip],'#ffda56',3)
     for(const side of [-.5,.5])line([tip,[tip[0]-8*Math.cos(dir+side),tip[1]-8*Math.sin(dir+side)]],'#ffda56',2)
   }
   g.restore()
 }
 function toggle(){
   const on=!pressed('mindToggle')
   button.setAttribute('aria-pressed',String(on))
   if(on){
     if(!live)stop()
     if(selected<0){selected=13;updateCoach()}
   }
   draw()
   if(on)panel.scrollIntoView({block:'nearest'})
 }
 button.onclick=el('mindClose').onclick=toggle
 select.onchange=()=>choose(+select.value)
 el('mindPrev').onclick=()=>seek(field().tick-1)
 el('mindNextFrame').onclick=()=>seek(field().tick+1)
 for(const key of ['mindFov','mindVector','mindBody'])el(key).onclick=()=>{
   el(key).setAttribute('aria-pressed',String(!pressed(key)));draw()
 }
 return {overlay,bodies,render,enabled}
})()
