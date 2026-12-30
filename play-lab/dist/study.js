;(()=>{
 const {controls,validate,metrics,rate}=Batches
 const dialog=el('statsLab'),factor=el('factor'),variant=el('variantValue'),bar=el('studyBar'),status=el('studyStatus')
 const runButton=el('runStudy'),cancelButton=el('cancelStudy'),save=el('exportStudy'),table=el('summaryTable')
 const fields={},labels={play:'Play',defense:'Defense',profile:'Player profile',target:'Target',release:'Release (s)'}
 const defaults={play:'Flood',defense:'Cover 3',profile:'Standard',target:'Y',release:'1.20'}
 let worker,result
 function plan(){
   const a=Object.fromEntries(Object.keys(fields).map(k=>[k,fields[k].value]))
   return {a,b:{...a,[factor.value]:variant.value},seed:el('startSeed').valueAsNumber,count:el('pairs').valueAsNumber}
 }
 function clear(){
   const {a,b}=plan(),k=factor.value
   el('contrast').textContent=labels[k]+' · '+a[k]+' → '+b[k]
   table.textContent='Run the experiment to see the paired results.'
   status.textContent='Up to 250 pairs · four simulated seconds per play.'
   result=null;save.disabled=true;bar.value=0
 }
 function options(){
   const run=fields.play.value==='Inside zone'
   for(const k of ['release','target']){
     fields[k].disabled=run
     factor.querySelector('[value="'+k+'"]').disabled=run
     if(run&&factor.value===k)factor.value='defense'
   }
   const key=factor.value,prior=variant.value
   variant.replaceChildren(...controls[key].filter(x=>x!==fields[key].value).map(x=>new Option(x)))
   if([...variant.options].some(o=>o.value===prior))variant.value=prior
   else if(key==='release'&&fields.release.value!=='1.45')variant.value='1.45'
   clear()
 }
 for(const [key,values] of Object.entries(controls)){
   const label=document.createElement('label')
   label.textContent=labels[key].toUpperCase()
   const input=document.createElement('select')
   fields[key]=input
   for(const value of values)input.add(new Option(value))
   input.value=defaults[key];input.onchange=options
   label.append(input);el('baseChoices').append(label)
   factor.add(new Option(labels[key],key))
 }
 factor.value='release';factor.onchange=options;variant.onchange=clear
 el('pairs').oninput=el('startSeed').oninput=clear
 options()
 function render(){
   const grid=document.createElement('table')
   grid.innerHTML='<thead><tr><th>Measure</th><th>A</th><th>B</th><th>B − A</th></tr></thead>'
   const rows=grid.createTBody()
   for(const [key,stats] of Object.entries(result.summary)){
     const row=rows.insertRow()
     const th=document.createElement('th');th.scope='row';th.textContent=metrics[key];row.append(th)
     stats.forEach(({n,mean,low,high},i)=>{
       const cell=row.insertCell()
       const fmt=v=>rate(key)?(v*100).toFixed(1):v.toFixed(2)
       if(!n){cell.textContent='—';return}
       cell.textContent=(i===2&&mean>0?'+':'')+fmt(mean)+(rate(key)?i===2?' pp':'%':'')
       const sub=document.createElement('span')
       sub.textContent='n='+n+'\n'+(low==null?'—':fmt(low)+' to '+fmt(high))
       cell.append(sub)
     })
   }
   table.replaceChildren(grid)
 }
 function finish(message){
   worker?.terminate();worker=null
   el('studyPlan').disabled=runButton.disabled=false
   cancelButton.disabled=true;status.textContent=message
   save.disabled=!result
 }
 function cancel(){if(worker)finish('Canceled. Partial pairs discarded.')}
 runButton.onclick=()=>{
   clear()
   const config=plan()
   try{
     validate(config)
     const current=new Worker('batchworker.js')
     worker=current
     el('studyPlan').disabled=runButton.disabled=true
     bar.max=config.count;cancelButton.disabled=false
     status.textContent='Simulating…'
     current.onmessage=({data})=>{
       if(worker!==current)return
       if(data.error)return finish(data.error)
       if(data.n){bar.value=data.n;status.textContent=data.n+' of '+config.count+' pairs';return}
       result=data.result;bar.value=config.count
       render();finish(config.count+' pairs · '+(config.count*2)+' simulated plays. Intervals below each estimate are approximate.')
     }
     current.onerror=()=>{if(current===worker)finish('Could not run this batch. Reload and retry.')}
     current.postMessage(config)
   }catch(e){finish(e.message)}
 }
 cancelButton.onclick=cancel
 save.onclick=()=>{
   if(!result)return
   const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}))
   const a=document.createElement('a')
   a.href=url;a.download='nerdballr-v17-'+result.plan.seed+'.json';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 el('statsOpen').disabled=false
 el('statsOpen').onclick=()=>{stop();draw();dialog.showModal();dialog.scrollTop=0}
 el('leaveStats').onclick=()=>dialog.close()
 dialog.onclose=cancel
})()
