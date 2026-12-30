window.Designer=(()=>{
 const actor=el('actor'),task=el('task'),tip=el('tip'),node=el('node')
 const sessions=new Map(),storage='nerdballr.variations.v1'
 let active=false,tool='move',base,session,gesture,unproject
 const state=()=>session.current
 const edit=()=>state().edits[selected]||{}
 // A change of defensive shell keeps a separate working copy.
 const key=()=>[p.value,d.value,pressed('mask')].join('|')
 const message=(text,bad=false)=>{
   tip.textContent=text
   tip.classList.toggle('bad',bad)
   el('adjustMsg').textContent=bad?text:''
 }
 function apply(paths,run,mask){
   if(mask){paths[20].pts[0]=[10,12];paths[21].pts[0]=[-10,12]}
   base=structuredClone(paths)
   if(!sessions.has(key()))sessions.set(key(),{current:Variation.blank(),undo:[],redo:[]})
   session=sessions.get(key())
   const doc=state(),changed=Object.keys(doc.edits).length||doc.target!==8
   el('customInfo').hidden=!changed
   el('customInfo').textContent='Edited · '+p.value+' · '+d.value+(run?'':' · Target '+paths[doc.target].n)
   return Variation.apply(doc,paths,run)
 }
 function sync(){
   if(!active||selected<0)return
   actor.replaceChildren(...Array.from(picker.options).slice(1).map(o=>new Option(o.text,o.value)))
   actor.value=selected
   const i=selected,q=paths[i],e=edit()
   const options=[['base','Original assignment']]
   if(i>=11){
     options.push(['rush','Blitz QB'],['zone','Drop into zone'])
     for(let j=6;j<=10;j++)options.push(['man'+j,'Cover '+paths[j].n])
   }else{
     if(i>=6&&!runPlay)options.push(['target','Pass target'])
     if(i!==5&&!(i===10&&runPlay))for(let j=11;j<22;j++)options.push(['block'+j,'Block '+actor.options[j].text.replace(/ · [^·]+/,'')])
     if(i===5)options[0][1]=runPlay?'Handoff':'Throw to '+paths[state().target].n
     if(i===10&&runPlay)options[0][1]='Take handoff'
   }
   if(e.route)options.push(['route','Custom path'])
   task.replaceChildren(...options.map(([id,text])=>new Option(text,id)))
   task.value=e.route?'route':(!runPlay&&state().target===i?'target':e.task||'base')
   el('undo').disabled=!session.undo.length
   el('redo').disabled=!session.redo.length
   el('drawTool').setAttribute('aria-pressed',String(tool==='draw'))
   el('moveTool').setAttribute('aria-pressed',String(tool==='move'))
   message(tool==='draw'?q.n+' · Drag to replace the path or tap to add a point. Drawing replaces a block or coverage.':q.n+' · Drag a player or use arrow keys. '+q.job)
 }
 const capture=()=>({doc:structuredClone(state()),release:timing.value})
 function restore(snap){
   session.current=snap.doc
   timing.value=snap.release
   stop();t=0;setup();sync()
 }
 function commit(change,release=timing.value){
   const doc=structuredClone(state())
   const e=(doc.edits[selected]||={})
   change(e,doc)
   try{Variation.validate(doc,base,runPlay)}catch(err){message(err.message,true);draw();return false}
   session.undo.push(capture())
   if(session.undo.length>80)session.undo.shift()
   session.redo=[]
   restore({doc,release})
   return true
 }
 function history(from,to){
   if(!session[from].length)return
   session[to].push(capture())
   restore(session[from].pop())
 }
 el('undo').onclick=()=>history('undo','redo')
 el('redo').onclick=()=>history('redo','undo')
 el('original').onclick=()=>commit((e,doc)=>Object.assign(doc,Variation.blank()),session.initial)
 function mode(on){
   stop();t=0;live=false;gesture=null
   active=on
   document.body.classList.toggle('editing',on)
   el('workbench').hidden=!on
   el('editMode').setAttribute('aria-pressed',String(on))
   el('editMode').textContent=on?'✓ Done':'✎ Edit play'
   tool='move'
   if(on){session.initial??=timing.value;selected=selected<0?(runPlay?10:8):selected}
   else selected=-1
   updateCoach();sync();draw()
 }
 el('editMode').onclick=()=>{
   if(!experimental)el('simulateMode').click()
   mode(!active)
 }
 for(const id of ['bookMode','simulateMode','go','manual','back','s'])el(id).addEventListener(id==='s'?'input':'click',()=>{if(active)mode(false)},true)
 el('testPlay').onclick=()=>{mode(false);go.click()}
 function select(i){selected=i;updateCoach();sync();draw()}
 actor.onchange=()=>select(+actor.value)
 task.onchange=()=>{
   const value=task.value
   if(value==='route')return
   tool='move'
   if(!commit((e,doc)=>{
     if(value==='target'){doc.target=selected;delete e.task}
     else{
       if(value==='base'&&selected===doc.target&&selected!==8&&doc.edits[8]?.task?.startsWith('block')!==true)doc.target=8
       delete e.route;e.task=value
     }
   })){const msg=tip.textContent;sync();message(msg,true)}
 }
 el('moveTool').onclick=()=>{tool='move';sync();draw()}
 el('drawTool').onclick=()=>{tool='draw';sync();draw()}
 function setRoute(points){
   return commit(e=>{delete e.task;e.route=points})
 }
 function setStart(point){return commit(e=>{e.start=point})}
 const snapPoint=point=>point.map(v=>Math.round(v*2)/2)
 function screen(e){
   const rect=c.getBoundingClientRect()
   return [(e.clientX-rect.left)*c.clientWidth/rect.width,(e.clientY-rect.top)*c.clientHeight/rect.height]
 }
 function setProject(pt){
   const [x,y]=pt(0,0),[x1,y1]=pt(1,0),[x2,y2]=pt(0,1)
   const A=x1-x,B=x2-x,C=y1-y,D=y2-y,det=A*D-B*C
   unproject=([X,Y])=>[((X-x)*D-(Y-y)*B)/det,((Y-y)*A-(X-x)*C)/det]
 }
 function paint(pt,line){
   if(!active||selected<0)return
   const start=paths[selected].pts[0]
   const ghost=gesture?.point
   const origin=tool==='move'&&ghost?ghost:start
   let points=gesture?.points?.length?gesture.points:edit().route||[]
   if(!points.length&&tool==='move'){
     const q=paths[selected]
     if(q.mark!=null)points=[paths[q.mark].pts[0]]
     else if(q.rushing)points=[paths[5].pts[0]]
     else if(selected>=11&&!q.zone)points=[]
     else points=q.pts.slice(1)
   }
   g.save()
   g.setLineDash([6,4])
   line([origin,...points].map(x=>pt(...x)),'#fff',2.5)
   g.setLineDash([])
   for(const q of [origin,...points]){
     g.beginPath();g.arc(...pt(...q),q===origin?11:4,0,tau)
     g.fillStyle=q===origin?'#b9ff6255':'#102328';g.fill()
     g.strokeStyle='#fff';g.lineWidth=2;g.stroke()
   }
   if(ghost&&tool==='move')line([pt(...start),pt(...ghost)],'#caff66',2)
   g.restore()
 }
 function pointer(e){
   if(!active||selected<0)return
   e.stopImmediatePropagation()
   if(e.type==='pointerdown'){
     if(gesture||e.button!==0)return
     c.setPointerCapture(e.pointerId)
     const xy=screen(e)
     if(tool==='move'){
       const rect=c.getBoundingClientRect()
       const i=hit({clientX:rect.left+xy[0],clientY:rect.top+xy[1]})
       if(i>=0){select(i);c.focus({preventScroll:true})}
       else return
     }
     gesture={id:e.pointerId,first:unproject(xy),xy,points:[]}
     return
   }
   if(!gesture||gesture.id!==e.pointerId)return
   if(e.type==='pointercancel'||e.type==='lostpointercapture'){gesture=null;draw();return}
   const xy=screen(e),q=unproject(xy),moved=distance(xy,gesture.xy)>5
   const start=paths[selected].pts[0]
   if(tool==='move'){
     const pt=snapPoint(q.map((v,j)=>start[j]+v-gesture.first[j]))
     if(selected===2)pt[1]=0
     gesture.point=pt
   }else if(moved||e.type==='pointerup'){
     const point=snapPoint(q)
     const last=gesture.points.at(-1)||start
     if(distance(point,last)>=(e.type==='pointerup'?.4:1.5))gesture.points.push(point)
   }
   if(e.type==='pointerup'){
     const data=gesture;gesture=null
     if(tool==='move'&&moved)setStart(data.point)
     else if(tool==='draw'&&data.points.length)setRoute(moved?data.points:[...(edit().route||[]),...data.points])
   }
   draw()
 }
 for(const event of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])c.addEventListener(event,pointer,true)
 document.addEventListener('keydown',e=>{
   if(!active||selected<0||document.querySelector('dialog[open]')||e.target.matches('input,select,textarea'))return
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();el(e.shiftKey?'redo':'undo').click();return}
   const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]
   if(!dir)return
   e.preventDefault()
   const points=edit().route||[]
   const origin=tool==='draw'&&points.length?points.at(-1):paths[selected].pts[0]
   const pt=origin.map((v,j)=>v+dir[j]*(e.shiftKey?2:.5))
   if(tool==='move')setStart(pt)
   else setRoute([...points,pt])
 })
 function nodeInfo(){
   const id=+node.value,points=edit().route||[]
   const pt=id===0?paths[selected].pts[0]:points[id-1]||points.at(-1)||paths[selected].pts[0]
   el('cross').value=pt[0];el('depth').value=pt[1]
   el('dropPoint').disabled=id===0||id>points.length
 }
 function tune(){
   const e=edit()
   el('tuneTitle').textContent=actor.selectedOptions[0].text
   node.replaceChildren(new Option('Start',0),...(e.route||[]).map((_,j)=>new Option('Point '+(j+1),j+1)),new Option('Add route point',(e.route?.length||0)+1))
   nodeInfo()
   el('pace').value=e.pace||1
   el('motionRow').hidden=selected<6||selected>10
   el('motion').value=e.motion||0
   el('releaseRow').hidden=runPlay
   el('throwAt').value=(+timing.value/100).toFixed(2)
   el('adjustMsg').textContent=''
 }
 el('tune').onclick=()=>{tune();el('adjustments').showModal()}
 node.onchange=nodeInfo
 el('setPoint').onclick=()=>{
   const point=[el('cross').valueAsNumber,el('depth').valueAsNumber]
   const points=[...(edit().route||[])]
   if(+node.value)points[+node.value-1]=point
   if(+node.value?setRoute(points):setStart(point)){tune();el('adjustMsg').textContent='Point set.'}
 }
 el('dropPoint').onclick=()=>{
   const points=edit().route.slice()
   points.splice(+node.value-1,1)
   commit(e=>{if(points.length)e.route=points;else delete e.route})
   tune()
 }
 for(const id of ['pace','motion'])el(id).onchange=()=>{
   if(!commit(e=>{e[id]=+el(id).value}))el(id).value=edit()[id]||(id==='motion'?0:1)
 }
 el('throwAt').onchange=()=>{
   const field=el('throwAt')
   if(!field.value||!field.checkValidity()){field.value=+timing.value/100;el('adjustMsg').textContent='Choose 0.60 to 3.10 seconds.';return}
   commit(()=>{},String(Math.round(+field.value*100)))
 }
 const read=()=>JSON.parse(localStorage.getItem(storage)||'[]')
 function list(){
   el('myPlays').replaceChildren()
   try{
     for(const row of read()){
       const button=document.createElement('button')
       button.type='button'
       button.textContent=row.name+' · '+row.parent.play+' / '+row.parent.defense+' · seed '+row.parent.seed
       button.onclick=()=>load(row)
       el('myPlays').append(button)
     }
   }catch{el('saveMsg').textContent='Saved plays unavailable in this browser.'}
 }
 function load(row){
   try{
     const {parent,doc,release}=row
     const valid=(id,v)=>Array.from(el(id).options).some(o=>o.value===v)
     if(row.version!==1||!valid('simPlay',parent.play)||!valid('simDefense',parent.defense)||!valid('simSeed',parent.seed)||typeof parent.mask!=='boolean'||!Number.isInteger(+release)||+release<60||+release>310)throw Error('Unsupported variation.')
     const prior=[el('simPlay').value,el('simDefense').value,el('simSeed').value,pressed('mask')]
     function switchTo([play,defense,seed,mask]){
       el('simPlay').value=play;el('simDefense').value=defense;el('simSeed').value=seed
       el('mask').setAttribute('aria-pressed',mask);configure()
     }
     switchTo([parent.play,parent.defense,parent.seed,parent.mask])
     try{Variation.validate(doc,base,runPlay)}catch(err){switchTo(prior);mode(true);throw err}
     session.initial??=timing.value;session.undo.push(capture());session.redo=[]
     selected=runPlay?10:doc.target
     restore({doc:structuredClone(doc),release})
     mode(true);el('vault').close()
     message('Loaded '+row.name+' · '+p.value+' / '+d.value)
   }catch(err){el('saveMsg').textContent=err.message}
 }
 el('variants').onclick=()=>{el('saveMsg').textContent='';list();el('vault').showModal()}
 el('storePlay').onclick=()=>{
   try{
     const rows=read()
     const name=el('variantName').value.trim()||'Variation '+(rows.length+1)
     const parent={play:p.value,defense:d.value,seed:el('simSeed').value,mask:pressed('mask')}
     rows.unshift({version:1,name,parent,release:timing.value,doc:state()})
     localStorage.setItem(storage,JSON.stringify(rows))
     el('variantName').value='';el('saveMsg').textContent='Saved. Choose a copy below to load it.'
     list()
   }catch{el('saveMsg').textContent='Could not save. Check browser storage.'}
 }
 function labels(value){
   labelsOn=value
   el('labels').textContent=value?'Labels on':'Labels off'
   el('labels').setAttribute('aria-pressed',String(value))
   draw()
 }
 el('labels').onclick=()=>{
   labels(!labelsOn)
   try{localStorage.setItem('nerdballr.labels',String(labelsOn))}catch{}
 }
 try{if(localStorage.getItem('nerdballr.labels')==='false')labels(false)}catch{}
 return {snapshot:()=>structuredClone(state()),saved:read,apply,project:setProject,paint,get active(){return active}}
})()
