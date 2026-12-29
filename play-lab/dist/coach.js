const picker=document.querySelector('#player'), report=document.querySelector('#report')
let selected=-1, hits=[]
const titles={LT:'Left tackle',LG:'Left guard',C:'Center',RG:'Right guard',RT:'Right tackle',QB:'Quarterback',X:'Split end',Z:'Flanker',Y:'Inside receiver',H:'Slot receiver',RB:'Running back',DE:'Defensive end',DT:'Defensive tackle',CB:'Cornerback',NB:'Nickelback',MLB:'Middle linebacker',WLB:'Weakside linebacker',FS:'Free safety',SS:'Strong safety'}
Object.assign(titles,{FB:'Fullback',NT:'Nose tackle',OLB:'Outside linebacker',ILB:'Inside linebacker',SLB:'Strongside linebacker',DB:'Dime back'})
function assignment(i){return paths[i].job}
function updateCoach(){
 const prior=selected
 picker.length=1
 for(const [i,q] of paths.entries()){
   const side=paths.filter(row=>row.n===q.n).length>1?' · '+(q.pts[0][0]<0?'left':'right'):''
   picker.add(new Option(q.n+' · '+titles[q.n]+side,i))
 }
 picker.value=String(prior)
 report.textContent=prior<0?'':assignment(prior)
 report.hidden=prior<0
 document.querySelector('#coach').classList.toggle('active',prior>=0)
 document.querySelector('#coach').classList.toggle('defender',prior>=11)
}
function choose(i){
 if(i>=0)stop()
 selected=i
 updateCoach()
 draw()
}
picker.onchange=()=>choose(Number(picker.value))
document.querySelector('#dismiss').onclick=()=>choose(-1)
function hit(e){
 const rect=c.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top
 let result=-1,best=Infinity
 for(const box of hits){
   const dx=Math.abs(x-box.x),dy=Math.abs(y-box.y)
   if(dx>box.w||dy>box.h)continue
   const score=box.tag?-1:Math.hypot(dx,dy*.75)
   if(score<best){best=score;result=box.i}
 }
 return result
}
function highlight(pt,u){
 const q=paths[selected],color=selected<11?'#daff70':'#ff995d'
 const points=trial?trial.frames.filter((f,i)=>i%4===0||f.dead).map(f=>pt(...f.positions[selected])):q.pts.map(pair=>pt(...pair))
 const [x,y]=points.at(-1),[X,Y]=points.at(-2)
 g.save();g.lineCap='round';g.lineJoin='round'
 if(Math.hypot(x-X,y-Y)<.01){
   g.beginPath();g.ellipse(x,y,3*u,2*u,0,0,Math.PI*2)
   g.fillStyle='#ff995d35';g.fill();g.strokeStyle=color;g.lineWidth=2;g.setLineDash([5,4]);g.stroke()
   g.restore();return
 }
 g.beginPath()
 for(const point of points)g.lineTo(...point)
 g.strokeStyle='#071a20';g.lineWidth=7;g.stroke()
 g.strokeStyle=color;g.lineWidth=4;g.stroke()
 g.translate(x,y);g.rotate(Math.atan2(y-Y,x-X))
 g.beginPath();g.moveTo(6,0);g.lineTo(-7,-6);g.lineTo(-7,6);g.closePath()
 g.fillStyle=color;g.fill()
 g.restore()
}
