// Perspective renderer. All world positions, including limb joints, are in yards.
globalThis.Stadium=(()=>{
 const modes=['Tactical','Broadcast','Sideline','End zone','Tracking','Behind QB','Helmet']
 function lens(mode,frame,id,w,h,zoom=1){
   const [x,y]=frame.positions[id],q=frame.positions[5],dir=id>=11?-1:1
   const [bx,by]=frame.ball
   const [eye,aim,scale]=({
    Broadcast:[[43,-14,26],[bx*.4,by*.6+4,0],.83],
    Sideline:[[-32,2,4],[bx*.3,by*.65,1.3],.86],
    'End zone':[[0,-34,14],[0,6,0],.72],
    Tracking:[[x+5,y-dir*7,4.2],[x,y+dir,1],.75],
    'Behind QB':[[q[0],q[1]-7,4.6],[q[0],q[1]+9,.8],.49],
    Helmet:[[x,y,1.73],[x,y+dir*14,1.42],.42]
   })[mode]
   const [a,b,z]=aim.map((v,i)=>v-eye[i]),l=Math.hypot(a,b),d=Math.hypot(l,z)
   const f=Math.min(w,h*1.9)*scale*zoom
   return ([X,Y,Z=0])=>{
     X-=eye[0];Y-=eye[1];Z-=eye[2]
     const along=(X*a+Y*b)/l,depth=(along*l+Z*z)/d
     const k=f/Math.max(.15,depth)
     return [w/2+k*(X*b-Y*a)/l,h*.50-k*(Z*l-along*z)/d,depth,k]
   }
 }
 function paint(g,w,h,mode,trial,tick,paths,id,labels,hits,accent=-1,zoom=1){
   const begin=performance.now(),frame=trial.frames[tick],prev=trial.frames[Math.max(0,tick-3)]
   const pt=lens(mode,frame,id,w,h,zoom)
   g.save();g.lineJoin='round';g.lineCap='round';g.textAlign='center';g.textBaseline='middle'
   const sky=g.createLinearGradient(0,0,0,h*.54)
   sky.addColorStop(0,'#1c4965');sky.addColorStop(1,'#bbe0e6')
   g.fillStyle=sky;g.fillRect(0,0,w,h)
   function shape(points,color,width=0){
     if(points.every(p=>p[2]<.15))return
     g.beginPath()
     for(const [x,y] of points)g.lineTo(x,y)
     if(width){g.strokeStyle=color;g.lineWidth=width;g.stroke()}
     else{g.fillStyle=color;g.fill()}
   }
   const line=(a,b,color,width=1)=>shape([pt(a),pt(b)],color,width)
   function oval([x,y],r,t,color){
     g.beginPath();g.ellipse(x,y,r,t,0,0,Math.PI*2);g.fillStyle=color;g.fill()
   }
   for(const side of [-1,1])for(const axis of [0,1]){
     const wall=(n,r,z)=>axis?[n,10+side*(64+r),z]:[side*(30+r),10+n,z]
     const extent=axis?30:64
     for(let j=0;j<14;j++){
       const strip=(n,b)=>pt(wall(n*(extent+b),b,b*.65))
       shape([strip(-1,j),strip(1,j),strip(1,j+1),strip(-1,j+1)],j===5?'#90dc58':j%2?'#253f51':'#395161')
     }
     for(let i=-extent;i<=extent;i+=8){
       line(wall(i,0,0),wall(i,13,9),'#152939',3)
       if(i%16===0){line(wall(i,13,9),wall(i,13,15),'#21384a',2);line(wall(i-2,13,15),wall(i+2,13,15),'#fffde1',5)}
     }
   }
   for(let y=-50;y<70;y+=5){
     shape([[-30,y],[30,y],[30,y+5],[-30,y+5]].map(pt),y< -40||y>=60?'#153844':y%10?'#216448':'#246d50')
     line([-26.67,y],[26.67,y],y===0?'#64d6ff':y===10?'#ffdd51':'#e0f6ea88',y===0||y===10?2:1)
     for(const x of [-26.67,26.67])line([x,y],[x,y+5],'#ffffff',3)
     if(y>=-25&&y<=40)for(let j=1;j<=4;j++)for(const x of [-3,3,-25,25])line([x-.38,y+j],[x+.38,y+j],'#ffffffab')
     if(y%10===0&&y>=-30&&y<=50)for(const x of [-21,21]){
       const [a,b,d,k]=pt([x,y+1])
       if(d>2){g.fillStyle='#ffffff9a';g.font='900 '+Math.max(8,k*1.5)+'px system-ui';g.fillText(50-Math.abs(10-y),a,b)}
     }
   }
   for(const y of [-50,70]){
     line([0,y],[0,y,3.3],'#ffc648',3);line([-3,y,3.3],[3,y,3.3],'#ffc648',3)
     for(const x of [-3,3])line([x,y,3.3],[x,y,13],'#ffc648',3)
   }
   hits.length=0
   const order=frame.positions.map((p,i)=>({i,p,screen:pt(p)})).sort((a,b)=>b.screen[2]-a.screen[2])
   const tags=[]
   for(const {i,p,screen} of order){
     const [sx,sy,depth,k]=screen
     if(depth<.5||mode==='Helmet'&&i===id||sx< -k||sx>w+k)continue
     const offense=i<11,block=i<5||i>=11&&i<15
     const [dx,dy]=p.map((v,j)=>v-prev.positions[i][j]),dist=Math.hypot(dx,dy)
     const stride=Math.min(1,dist*3.4),phase=tick*.27+i
     const angle=dist>.035?Math.atan2(dx,dy):offense?0:Math.PI
     const sn=Math.sin(angle),cs=Math.cos(angle)
     const joint=(x,y,z)=>pt([p[0]+x*cs+y*sn,p[1]-x*sn+y*cs,z])
     const shirt=offense?'#b9f455':'#ff754c',pants=offense?'#142b3b':'#f1e4d6',dark='#0b1c29'
     const bob=.06*stride*Math.abs(Math.sin(phase))-(block?.23:0)
     oval(screen,k*.57,k*.17,'#051d2280')
     if(i===id||i===accent){g.strokeStyle=i===accent?'#ffbe53':'#76eeff';g.lineWidth=2;g.stroke()}
     const limb=(a,b,r,color)=>{shape([a,b],dark,Math.max(1,k*r+1));shape([a,b],color,k*r)}
     for(const side of [-1,1]){
       const step=side*stride*Math.sin(phase)
       const knee=joint(side*.17,.14+step*.29,.52+bob*.6)
       const foot=joint(side*.21,step*.46-.09,.09+Math.max(0,-side*stride*Math.cos(phase))*.24)
       limb(joint(side*.14,0,.93+bob),knee,.235,pants);limb(knee,foot,.14,'#e1e9e9');oval(foot,k*.15,k*.08,dark)
     }
     const lean=block?.29:.11
     const body=[[-.22,0,.87],[.22,0,.87],[.39,lean,1.49],[-.39,lean,1.49]].map(([x,y,z])=>joint(x,y,z+bob))
     limb(joint(0,0,.98+bob),joint(0,lean,1.34+bob),.52,shirt)
     shape(body,shirt);shape([body[0],body[1],body[2]],'#10273338')
     for(const side of [-1,1]){
       const swing=-side*stride*Math.sin(phase)
       const raised=frame.minds?.[i].hands
       const elbow=raised?joint(side*.4,.26,1.67):joint(side*.42,block?.48:swing*.32,1.14+bob)
       limb(joint(side*.3,lean,1.43+bob),elbow,.195,shirt)
       limb(elbow,raised?joint(side*.34,.25,2.38):joint(side*.32,block?.77:swing*.32+.29,1.29+bob),.14,'#875849')
     }
     const head=joint(0,lean+.05,1.71+bob)
     oval(head,k*.238,k*.235,dark);oval(head,k*.207,k*.20,offense?'#e4f2ee':'#283341')
     limb(joint(0,lean,1.90+bob),joint(0,lean+.19,1.85+bob),.05,shirt)
     limb(joint(-.14,lean+.21,1.69+bob),joint(.14,lean+.21,1.69+bob),.075,dark)
     hits.push({i,x:sx,y:sy-k,w:Math.max(12,k*.35),h:Math.max(12,k)})
     if(labels||i===accent)tags.push({i,q:joint(0,lean,2.1+bob),shirt})
   }
   const occupied=[]
   for(const {i,q:[px,py],shirt} of tags.reverse()){
     if(px<0||px>w||py<0||py>h)continue
     const name=paths[i].n
     g.font='bold 11px system-ui'
     const r=g.measureText(name).width/2+5
     const x=Math.max(r,Math.min(w-r,px))
     let y=py
     while(occupied.some(o=>Math.abs(o.x-x)<r+o.r+2&&Math.abs(o.y-y)<17))y-=18
     if(y<16)continue
     occupied.push({x,y,r})
     if(y!==py)shape([[px,py,1],[x,y,1]],shirt+'99',.7)
     g.fillStyle='#05121bea';g.fillRect(x-r,y-16,2*r,16)
     g.fillStyle=i===accent?'#ffcf52':shirt;g.fillText(name,x,y-8)
     hits.push({i,x,y:y-8,w:r,h:9})
   }
   const ball=pt(frame.ball)
   if(ball[2]>.2){
     const r=Math.max(5,ball[3]*.16)
     oval(ball,r,r*.64,'#ac502b');g.strokeStyle='#ffde8c';g.lineWidth=1.6;g.stroke()
     g.fillStyle='white';g.fillRect(ball[0]-r*.45,ball[1]-1,r*.9,2)
   }
   g.restore()
   const ms=performance.now()-begin
   const stat=g.canvas
   if(stat.id==='prCanvas'){
     const samples=stat.samples??=[]
     samples.push(ms)
     if(samples.length>60)samples.shift()
     const mean=samples.reduce((a,b)=>a+b)/samples.length
     document.getElementById('prCost').textContent='Perspective drawing · '+mean.toFixed(2)+' ms per frame over '+samples.length+' draws · '+(stat.width*stat.height*4/1048576).toFixed(2)+' MiB canvas buffer'
   }
 }
 return {modes,lens,paint}
})()
