;(()=>{
 const {topics,levels,limits,fresh,record,suggest,question}=Skills
 const modal=el('training'),topic=el('skill'),level=el('tier'),buttons=el('answers'),canvas=el('lessonField')
 const key='nerdballr.skills.v1'
 let stats=fresh(),q,tick,done,timer,animation,seed,graded,deadline,assisted
 try{
   const saved=JSON.parse(localStorage.getItem(key))
   if(Array.isArray(saved)&&saved.length===topics.length&&saved.every(x=>x&&[x.level,x.total,x.wins,x.streak].every(Number.isSafeInteger)&&x.level>=0&&x.level<=4))stats=saved
 }catch{}
 topics.forEach((v,i)=>topic.add(new Option(v,i)))
 levels.forEach((v,i)=>level.add(new Option(v,i)))
 function progress(){
   const row=stats[+topic.value]
   el('score').textContent=row.wins+' / '+row.total+' correct · '+levels[row.level]+(row.level<4?' · '+row.streak+'/3 toward promotion':' · highest tier')
   el('suggest').textContent='Practice next · '+topics[suggest(stats)]
   el('records').replaceChildren(...stats.map((r,i)=>{
     const p=document.createElement('p');p.textContent=topics[i]+' · '+r.wins+'/'+r.total+' · '+levels[r.level];return p
   }))
 }
 function paint(){
   if(!q||!modal.open)return
   const view=fieldView(canvas,[0,7])
   if(!view)return
   const {pt,u,c,g}=view
   const clip=done?q.rep:q.d.preview,at=t=>PlayEngine.frameAt(clip.trial,t)
   paintPlayers(pt,u,{c,g,zoom:1,paths:q.d.paths,t:tick/60,pos:(_,i,t=tick/60)=>at(t).positions[i],selected:done?q.focus:-1,hits:[],labelsOn:true,pass:t=>['',at(t).ball],call:[8,q.tick/60,3],metricLabel:i=>q.d.paths[i].n})
   el('lessonClock').textContent=Drill.sec(tick)
 }
 function stopLesson(){clearInterval(timer);cancelAnimationFrame(animation)}
 function replay(){
   cancelAnimationFrame(animation)
   const start=performance.now(),end=done?q.rep.last.tick:q.tick
   function frame(now){
     tick=Math.min(end,Math.max(0,Math.floor((now-start)*.04)))
     paint()
     if(tick<end)animation=requestAnimationFrame(frame)
   }
   animation=requestAnimationFrame(frame)
 }
 function grade(answer){
   if(done)return
   if(deadline&&performance.now()>=deadline)answer=null
   stopLesson();done=true;tick=q.tick
   const correct=answer===q.key
   const scored=!graded&&!assisted
   if(scored){
     record(stats,+topic.value,+level.value,correct)
     try{localStorage.setItem(key,JSON.stringify(stats))}catch{el('guestNote').textContent='This session only.'}
   }
   graded=true
   for(const b of buttons.children){b.disabled=true;b.classList.toggle('right',b.textContent===q.key)}
   el('grade').textContent=(correct?'Correct':answer?'You chose '+answer:'Time expired')+' · '+q.key+'. '+q.why+(scored?'':' Practice only.')
   el('remaining').textContent='Review'
   el('hint').hidden=true
   progress();paint()
 }
 function load(retry=false){
   stopLesson();done=false;assisted=false
   if(!retry){seed=1+Math.floor(Math.random()*99999);graded=false}
   q=question(+topic.value,+level.value,seed);tick=q.tick
   el('question').textContent=q.prompt
   el('grade').textContent=''
   el('hint').hidden=+level.value===0
   el('clue').textContent=+level.value===0?q.hint:''
   buttons.replaceChildren(...q.answers.map(a=>{
     const b=document.createElement('button');b.textContent=a;b.onclick=()=>grade(a);return b
   }))
   const seconds=limits[+level.value]
   deadline=seconds?performance.now()+seconds*1000:0
   function countdown(){
     const left=Math.ceil((deadline-performance.now())/1000)
     el('remaining').textContent=seconds?left+' s left':'Untimed'
     if(seconds&&left<=0)grade(null)
   }
   if(seconds)timer=setInterval(countdown,100)
   countdown();progress();paint()
 }
 function recommend(){level.value=stats[+topic.value].level;load()}
 el('skillOpen').disabled=false
 el('skillOpen').onclick=()=>{stop();draw();modal.showModal();recommend();modal.scrollTop=0}
 topic.onchange=recommend;level.onchange=()=>load()
 el('hint').onclick=()=>{assisted=true;el('clue').textContent=q.hint+' Assisted attempts are unscored.'}
 el('lessonReplay').onclick=replay
 el('skillRedo').onclick=()=>{graded=true;load(true)}
 el('advance').onclick=recommend
 el('suggest').onclick=()=>{topic.value=suggest(stats);recommend()}
 el('wipe').onclick=()=>{
   if(!confirm('Reset skill scores and levels on this browser?'))return
   stats=fresh();try{localStorage.removeItem(key)}catch{}
   recommend()
 }
 el('lessonClose').onclick=()=>modal.close()
 modal.onclose=stopLesson
 new ResizeObserver(paint).observe(canvas)
})()
