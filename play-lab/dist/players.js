// Fixed targets let coverage changes preserve the offensive timeline.
function pass(at){
 if(trial)return trialBall(at)
 const [target,release,catchAt]=call
 const name=paths[target].n
 const hand=(i,time)=>[...pos(paths[i],i,time),1.5]
 function arc(from,to,k,height){
   return from.map((x,j)=>x+(to[j]-x)*k+(j===2?4*k*(1-k)*height:0))
 }
 if(at===0)return ['Ready · '+name,[0,0,.4]]
 if(at<.32)return ['Snap',arc([0,0,.4],hand(5,.32),at/.32,.35)]
 if(runPlay){
   if(carrier===5)return ['Keeper · QB',hand(5,at)]
   if(at<release)return ['QB → RB',hand(5,at)]
   if(at<exchange)return [p.value==='Toss sweep'?'Pitch':'Handoff',arc(hand(5,release),hand(10,exchange),(at-release)/(exchange-release),p.value==='Toss sweep'?.8:0)]
   return ['Run · RB',hand(10,at)]
 }
 if(p.value==='Play action'&&at>.55&&at<1.12)return ['Fake · QB',hand(5,at)]
 if(at<release)return ['QB → '+name,hand(5,at)]
 if(at<catchAt)return ['Pass → '+name,arc(hand(5,release),hand(target,catchAt),(at-release)/(catchAt-release),4)]
 return ['Catch · '+name,hand(target,at)]
}
function renderPlay(pt,u){
 hits=[]
 paintPlayers(pt,u,{c,g,zoom,paths,t,pos,selected,hits,labelsOn,pass,call,metricLabel,flight:document.getElementById('flight')})
}
function paintPlayers(pt,u,view){
 const {c,g,zoom,paths,t,pos,selected,hits,labelsOn,pass,call,flight}=view
 const size=Math.max(9,Math.min(19,u/zoom*1.66)*zoom)
 function oval(x,y,w,h,color,angle=0,edge=''){
   g.beginPath();g.ellipse(x,y,w,h,angle,0,tau);g.fillStyle=color;g.fill()
   if(edge){g.strokeStyle=edge;g.lineWidth=.09;g.stroke()}
 }
 function stroke(x,y,X,Y,color,width){
   g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=color;g.lineWidth=width;g.stroke()
 }
 const players=paths.map((q,i)=>{
   const [x,y]=pt(...pos(q,i)),[X,Y]=pt(...pos(q,i,t+.02))
   return {i,x,y,n:q.n,step:Math.hypot(X-x,Y-y)>.01?Math.sin(17*t+i):0}
 })
 for(const q of players.sort((l,r)=>Number(l.i===selected)-Number(r.i===selected)||l.y-r.y)){
   const {i,x,y,n,step}=q
   const offense=i<11,lineman=i<5||(i>=11&&i<15),chosen=i===selected
   const [px,py]=pt(...pos(paths[i],i,Math.max(0,t-.04)))
   const moving=Math.hypot(x-px,y-py)>.01
   const face=moving&&Math.abs(x-px)>.01?Math.sign(x-px):x<c.clientWidth/2?1:-1
   const pace=moving?step:0
   const crouch=lineman?.23:(!t&&i!==5?.12:0)
   const ink='#07141c',light=offense?'#edffae':'#ffb87c',shirt=offense?'#b4f547':'#ff713e',shade=offense?'#548828':'#a02d1e'
   const helmet=offense?'#eff7f8':'#354a60'
   const skin=['#b7744f','#75432d','#dfab81','#90553a'][i%4]
   hits.push({i,x,y:y-.82*size,w:Math.max(15,size*.72),h:Math.max(16,size*1.12)})
   g.save();g.translate(x,y);g.scale(size,size);g.lineCap='round';g.lineJoin='round'
   oval(.1,.11,.68,.18,'#041a18aa')
   if(chosen){
     oval(0,.04,.94,.4,offense?'#caff6655':'#ff884455')
     g.strokeStyle='#fff';g.lineWidth=2.5/size;g.stroke()
   }
   function limb(x1,y1,x2,y2,width,color){
     stroke(x1,y1,x2,y2,ink,width+.075)
     stroke(x1,y1,x2,y2,color,width)
   }
   const hip=-.59+crouch*.6+Math.abs(pace)*.05
   for(const side of [-1,1]){
     const drive=side*pace, lift=Math.max(0,drive)*.33
     const knee=side*(lineman?.35:.23)+face*(.09+.18*drive)
     const foot=side*(lineman?.46:.28)+face*drive*.29
     limb(side*.12,hip,knee,-.26-lift,.24,offense?'#e1e9ed':'#263848')
     stroke(side*.16,hip,knee,-.26-lift,shirt,.055)
     limb(knee,-.26-lift,foot,.04-lift,.15,offense?'#23333c':'#f2ede9')
     stroke(foot,.055-lift,foot+face*.15,.075-lift,ink,.15)
     stroke(foot,.11-lift,foot+face*.16,.115-lift,light,.04)
   }
   g.translate(face*(lineman?.11:.055),crouch+Math.abs(pace)*.045)
   const jersey=g.createLinearGradient(-.42,-1,.4,-.6)
   jersey.addColorStop(0,light);jersey.addColorStop(.52,shirt);jersey.addColorStop(1,shade)
   g.beginPath();g.moveTo(-.25,-.53);g.lineTo(-.42,-1.03)
   g.quadraticCurveTo(0,-1.34,.42,-1.03);g.lineTo(.25,-.53);g.closePath()
   g.fillStyle=jersey;g.fill();g.strokeStyle=ink;g.lineWidth=.065;g.stroke()
   stroke(-.2,-.53,.2,-.53,ink,.08)
   const raised=flight&&trial&&PlayEngine.frameAt(trial,t).minds?.[i].hands
   for(const side of [-1,1]){
     const swing=-side*pace
     const elbow=side*.49+face*.13*swing
     const hand=lineman?side*.47+face*.14:side*.41+face*.22*swing
     const gloveY=raised?-2.25:lineman?(t?-.99:-.34):-.59-.34*Math.max(0,swing)
     limb(side*.31,-1,elbow,raised?-1.57:-.74+.12*swing,.165,skin)
     limb(elbow,raised?-1.57:-.74+.12*swing,hand,gloveY,.13,skin)
     oval(hand,gloveY,.105,.115,'#edf5ff',.2,ink)
     oval(side*.34,-1.01,.19,.175,jersey,0,ink)
     stroke(side*.29,-.94,side*.44,-.98,ink,.05)
   }
   g.fillStyle=ink;g.font='900 .34px Arial';if(labelsOn)g.fillText(n,0,-.78,.52)
   g.translate(face*.075,-1.42)
   const shell=g.createRadialGradient(-.12,-.2,.03,0,0,.39)
   shell.addColorStop(0,offense?'#fff':'#8296a7');shell.addColorStop(.55,helmet);shell.addColorStop(1,offense?'#8295a6':ink)
   oval(0,0,.335,.355,shell,0,ink)
   stroke(face*.025,-.31,face*.08,-.095,shirt,.085)
   g.scale(face,1)
   oval(.09,.083,.255,.172,ink)
   stroke(-.095,.015,.29,-.025,'#82b9ce',.045)
   oval(-.208,.065,.069,.075,helmet,0,ink)
   stroke(-.14,.11,.36,.15,'#afbec5',.045)
   stroke(-.06,.22,.33,.26,'#afbec5',.04)
   stroke(.29,.09,.28,.26,'#afbec5',.04)
   g.restore()
 }
 if(flight && !trial && selected>=0 && (selected<5||selected>=11&&selected<15)){
   const [sx,sy]=pt(...paths[selected].pts[0])
   const [ex,ey]=pt(...paths[selected].pts.at(-1))
   stroke(sx,sy,ex,ey,'#071a20',4)
   stroke(sx,sy,ex,ey,selected<5?'#daff70':'#ff995d',2)
   oval(ex,ey,3,3,'white')
 }
 const [phase,xyz]=pass(t)
 if(flight)flight.textContent=phase
 const ballPoint=([x,y,z],at=t)=>{const [X,Y]=pt(x,y,z);return [X+size*.54,Y-size*(.09+.28*Math.min(1,at/.32))]}
 const [x,y]=ballPoint(xyz)
 const radius=Math.max(8,size*.38)*1.2
 const occupied=[[x,y,radius,radius]]
 if(labelsOn){drawOffense(players,size,occupied,view);drawDefense(players,size,occupied,view)}
 g.save();g.lineCap='round'
 for(let i=12;i>0;i--){
   stroke(...ballPoint(pass(Math.max(0,t-i*.028))[1],Math.max(0,t-i*.028)),...ballPoint(pass(Math.max(0,t-(i-1)*.028))[1],Math.max(0,t-(i-1)*.028)),'rgba(255,215,89,'+(13-i)/15+')',4-i*.24)
 }
 g.translate(x,y);g.scale(Math.max(8,size*.38),Math.max(8,size*.38))
 const [start,end]=call.slice(1)
 g.rotate(-.53+Math.PI*Math.min(1,t/.32)+tau*Math.max(0,Math.min(1,(t-start)/(end-start))))
 oval(0,0,1.14,.75,'#ffde65',0,'#34251a')
 oval(0,0,.94,.55,'#8e3717')
 stroke(-.39,0,.39,0,'white',.11)
 for(let j of [-.24,0,.24])stroke(j,-.16,j,.16,'white',.09)
 g.restore()
}

// Use screen-space labels so the letters stay upright at any camera angle.
function drawDefense(players,size,boxes,{c,g,hits,selected}){
 const W=c.clientWidth,H=c.clientHeight
 boxes.push([W-80,32,80,24],[W/2,H-23,W/2,16])
 for(const q of players)boxes.push([q.x,q.y-size*.75,size*.63,size])
 const tags=[]
 for(const {x,y,n,i} of players.filter(q=>q.i>=11).sort((a,b)=>a.i-b.i)){
   if(x<0||x>W||y<0||y>H+size)continue
   const w=n.length===3?16:12
   const anchor=y-size*1.78
   let best=Infinity,tag
   for(const [dx,dy] of [[0,0],[-13,0],[13,0],[-26,0],[26,0],[0,-18],[-18,-18],[18,-18],[-38,-18],[38,-18],[0,-36],[-25,-36],[25,-36],[-48,0],[48,0],[0,-54],[-34,-54],[34,-54],[0,18]]){
     const X=Math.max(w+2,Math.min(W-w-2,x+dx))
     const Y=Math.max(10,Math.min(H-10,anchor-10+dy))
     let score=Math.hypot(X-x,Y-anchor)
     for(const [cx,cy,rx,ry] of boxes){
       const ox=w+rx+1-Math.abs(X-cx),oy=9+ry-Math.abs(Y-cy)
       if(ox>0&&oy>0)score+=ox*oy*5
     }
     if(score<best){best=score;tag={i,x,y:anchor,X,Y,w,n}}
     if(score<=10)break
   }
   hits.push({i,x:tag.X,y:tag.Y,w,h:9,tag:true})
   tags.push(tag)
   boxes.push([tag.X,tag.Y,w,8])
 }
 g.save()
 g.lineWidth=1.2;g.strokeStyle='#ffb391'
 for(const {x,y,X,Y} of tags){
   g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
 }
 g.font='800 11px system-ui'
 for(const {X,Y,w,n,i} of tags){
   g.fillStyle='#261b18';g.beginPath();g.roundRect(X-w,Y-8,w*2,16,4);g.fill()
   if(selected===i){g.fillStyle='#ffac8c';g.fill()}
   g.fillStyle=selected===i?'#18120c':'#ffb18e';g.fillText(n,X,Y,w*2-3)
 }
 g.restore()
}

const receiverNames={X:'Split end',Z:'Flanker',Y:'TE / Inside',H:'Slot'}
function drawOffense(players,size,occupied,{c,g,hits,selected,metricLabel}){
 const W=c.clientWidth,H=c.clientHeight
 const obstacles=players.map(q=>[q.x,q.y-size*.75,size*.63,size])
 obstacles.push([W/2,H-23,W/2,16],[85,32,85,25],[W-80,32,80,25])
 const tags=[]
 g.save()
 g.font='bold 11px system-ui'
 for(const {x,y,n,i} of players.filter(q=>q.i<=10).sort((a,b)=>a.i-b.i)){
   if(x<0||x>W||y<0||y>H)continue
   const label=metricLabel(i,receiverNames[n]?n+' · '+receiverNames[n]:n)
   const w=Math.ceil(g.measureText(label).width/2)+5
   const foot=y+size*.3
   let best=Infinity,tag
   for(const dy of [11,30,49,68,-size*2.15-10]){
     for(const dx of [0,-w*.6,w*.6,-w,w,-w-14,w+14]){
       const X=Math.max(w+2,Math.min(W-w-2,x+dx))
       const Y=Math.max(10,Math.min(H-10,foot+dy))
       let score=Math.abs(X-x)*.75+Math.abs(dy)+(dy<0?35:0)
       for(const [cx,cy,rx,ry] of [...occupied,...obstacles]){
         const ox=w+rx+2-Math.abs(X-cx),oy=9+ry-Math.abs(Y-cy)
         if(ox>0&&oy>0)score+=ox*oy*10
       }
       if(score<best){best=score;tag={i,x,foot,X,Y,w,label}}
     }
     if(best<=11)break
   }
   hits.push({i,x:tag.X,y:tag.Y,w,h:9,tag:true})
   tags.push(tag)
   occupied.push([tag.X,tag.Y,w,8])
 }
 g.strokeStyle='#caff66';g.lineWidth=1
 for(const {x,foot,X,Y} of tags){
   g.beginPath();g.moveTo(x,foot);g.lineTo(X,Y);g.stroke()
 }
 for(const {X,Y,w,label,i} of tags){
   g.fillStyle='#061917';g.beginPath();g.roundRect(X-w,Y-8,w*2,16,4);g.fill()
   if(selected===i){g.fillStyle='#caff66';g.fill()}
   g.fillStyle=selected===i?'#0c1912':'#e2ffa7';g.fillText(label,X,Y)
 }
 g.restore()
}
