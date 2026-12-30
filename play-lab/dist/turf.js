function fieldView(canvas,center,z=1){
   const scale=canvas.clientWidth<300?.6:1
   const W=canvas.clientWidth/scale,H=canvas.clientHeight/scale
   const c={clientWidth:W,clientHeight:H}
   if(!W||!H)return null
   const g=canvas.getContext('2d'),k=Math.min(devicePixelRatio,2)*scale
   if(canvas.width!==Math.round(W*k)||canvas.height!==Math.round(H*k)){canvas.width=Math.round(W*k);canvas.height=Math.round(H*k)}
   g.setTransform(k,0,0,k,0,0)
   const u=Math.min((W-14)/54,(H-36)/39)*z
   const pt=(x,y,h=0)=>[W/2+(x-center[0])*u,H/2+12-(y-center[1]+h*.32)*u]
   function path(points,color,width,dashed=false){
     g.beginPath();g.setLineDash(dashed?[5,4]:[])
     for(const q of points)g.lineTo(...pt(...q))
     g.lineWidth=width;g.strokeStyle=color;g.stroke();g.setLineDash([])
   }
   g.fillStyle='#0c211f';g.fillRect(0,0,W,H)
   for(let y=-35;y<=55;y+=5){
     g.fillStyle=y%10?'#16483e':'#184e43';g.fillRect(...pt(-26.66,y+5),53.32*u,5*u+.5)
     path([[-26.66,y],[26.66,y]],y===0?'#62cdff':y===10?'#ffe26e':'#ffffff44',y===0||y===10?2:1,y===10)
     for(let j=1;j<5;j++)for(const x of [-25.9,-3,3,25.9])path([[x-.35,y+j],[x+.35,y+j]],'#ffffff70',1)
   }
   g.textAlign='center';g.textBaseline='middle'
   for(const x of [-1,1]){
     path([[26.66*x,-35],[26.66*x,55]],'#fff9',2)
     g.font='bold '+Math.max(9,u*1.7)+'px system-ui';g.fillStyle='#fff4'
     for(let y=-20;y<=40;y+=10)g.fillText(50-Math.abs(10-y),...pt(22*x,y+1.4))
   }
   return {c,g,W,H,u,pt,path,z}
}
