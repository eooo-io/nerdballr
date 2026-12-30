const scenarios=[
 ['Three levels on one side','Trips right','Flood','Nickel 4-2-5','Cover 3',1,10],
 ['Beat the blitz','Trips left','Slants','Base 4-3','Cover 0',3,4],
 ['Run between the tackles','Singleback','Inside zone','Base 3-4','Cover 2',2,3],
 ['Find the deep seam','Doubles','Verts','Dime 4-1-6','Tampa 2',3,15],
 ['Crossing traffic','Bunch right','Mesh','Nickel 4-2-5','Man free',3,5],
 ['Attack the flat','Bunch left','Smash','Base 4-3','Cover 2',2,8],
 ['Follow the pulling guard','I formation','Power right','Base 4-3','Cover 3',4,1],
 ['Misdirection','Offset I','Counter left','Base 3-4','Man free',2,6],
 ['Escape the rush','Stack','RB screen','Nickel 4-2-5','Zone blitz',2,12],
 ['Stretch the perimeter','Pistol','Outside zone','Base 3-4','Quarters',1,10],
 ['Sell the handoff','Tight twins','Play action','Base 4-3','Cover 6',2,2],
 ['Five receivers out','Empty','Dagger','Dime 3-2-6','2 Man',3,14],
 ['Pressure from the slot','Doubles','Stick','Nickel 4-2-5','Nickel blitz',3,6],
 ['Quarterback on the edge','Pistol','QB keeper','Base 4-3','Cover 2',4,2],
 ['Slow down the pass rush','Trips right','Draw','Dime 4-1-6','Zone blitz',2,10],
 ['Race to the corner','Singleback','Toss sweep','Base 3-4','Cover 3',1,10]
]
const el=id=>document.getElementById(id)
const settings=[f,p,front,d,down,yards]
const snapshot=()=>settings.map(x=>x.value)
const ordinal=['','1st','2nd','3rd','4th']
function fill(control,list,group){
 const wrap=group?document.createElement('optgroup'):control
 if(group){wrap.label=group;control.append(wrap)}
 for(const item of list)wrap.append(new Option(item,item))
}
fill(f,Object.keys(formations))
fill(p,Object.keys(concepts),'Pass')
fill(p,Object.keys(rushes),'Run')
fill(front,Object.keys(fronts))
fill(d,Object.keys(coverages))
for(let i=1;i<=4;i++)down.add(new Option(ordinal[i],i))
for(let i=1;i<=25;i++)yards.add(new Option(i+' yd',i))
function compatible(F,P,A,D){
 if(F==='Empty'&&(P==='Play action'||P==='RB screen'||P in rushes&&P!=='QB keeper'))return false
 if(F.includes('I')&&['Verts','Mesh','Deep cross'].includes(P))return false
 if(D==='Nickel blitz'&&!fronts[A][1].includes('NB'))return false
 return true
}
function refresh(restart=true){
 const before=snapshot()
 for(const o of p.options)o.disabled=!compatible(f.value,o.value,front.value,'Cover 3')
 for(const o of d.options)o.disabled=!compatible('Doubles','Flood',front.value,o.value)
 if(p.selectedOptions[0]?.disabled)p.value='Flood'
 if(d.selectedOptions[0]?.disabled)d.value='Cover 3'
 const current=snapshot()
 const preset=scenarios.find(row=>current.every((v,i)=>v===String(row[i+1])))
 el('match').textContent=preset?.[0]||'Custom matchup'
 el('situation').textContent=ordinal[down.value]+' & '+yards.value
 el('kind').textContent=p.value in rushes?'RUN':'PASS'
 el('notice').textContent=before[1]!==p.value?'Switched to Flood for this formation.':before[3]!==d.value?'No nickelback in this front. Switched to Cover 3.':''
 stop()
 if(restart){
   t=0
   if(!globalThis.Minds?.enabled()||!experimental)selected=-1
 }
 setup()
}
function applyMatch(values){
 settings.forEach((control,i)=>control.value=values[i])
 refresh()
}
let saved=[]
const key='nerdballr.matchups.v1'
try{saved=JSON.parse(localStorage.getItem(key)||'[]').filter(row=>Array.isArray(row)&&row.length===7&&row.slice(1).every((v,i)=>Array.from(settings[i].options).some(o=>o.value===String(v)))&&compatible(...row.slice(1,5)))}catch{saved=[]}
function persist(){
 try{localStorage.setItem(key,JSON.stringify(saved));return true}
 catch{el('feedback').textContent='Storage unavailable. Saved for this session only.';return false}
}
function displayMatches(){
 for(const [id,rows] of [['saved',saved],['presets',scenarios]]){
   const list=el(id);list.replaceChildren()
   for(const [index,[name,...values]] of rows.entries()){
     const row=document.createElement('div'),button=document.createElement('button')
     const title=document.createElement('strong'),meta=document.createElement('span')
     title.textContent=ordinal[values[4]]+' & '+values[5]+'   ·   '+name
     meta.textContent=values.slice(0,4).join('  /  ')
     button.append(title,meta)
     button.onclick=()=>{applyMatch(values);el('library').close()}
     row.append(button)
     if(id==='saved'){
       const remove=document.createElement('button')
       remove.textContent='×';remove.setAttribute('aria-label','Remove '+name)
       remove.onclick=()=>{saved.splice(index,1);persist();displayMatches()}
       row.append(remove)
     }
     list.append(row)
   }
 }
 el('savedTitle').hidden=!saved.length
}
el('openBook').onclick=()=>{
 stop();draw();displayMatches()
 el('feedback').textContent=''
 el('nickname').value=''
 el('library').showModal()
 el('library').scrollTop=0
}
el('saveMatch').onsubmit=e=>{
 e.preventDefault()
 const name=el('nickname').value.trim()||f.value+' · '+p.value
 saved.unshift([name,...snapshot()])
 if(persist())el('feedback').textContent='Saved on this device.'
 displayMatches()
 el('nickname').value=''
}
el('closeBook').onclick=()=>el('library').close()
settings.forEach(control=>control.onchange=()=>refresh(control===p||control===f))
applyMatch(scenarios[0].slice(1))
