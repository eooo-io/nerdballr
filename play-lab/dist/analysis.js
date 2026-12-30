// Distances use yard coordinates, independent of the canvas and camera.
function distance(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}
function nearest(point,positions,indices){
 let gap=Infinity,defender=-1
 for(const i of indices){
   const value=distance(point,positions[i])
   if(value<gap){gap=value;defender=i}
 }
 return {gap,defender}
}
const defenseIds=Array.from({length:11},(_,i)=>11+i)
function windowGrade(lane,arrival){
 if(lane<1||arrival<1)return 'Blocked'
 if(lane<2||arrival<2.5)return 'Tight'
 return 'Open'
}
function analyze(time,enabled){
 return readField(time,enabled,{paths,trial,selected,call,runPlay,carrier,pos})
}
function readField(time,enabled,{paths,trial,selected,call,runPlay,carrier,pos}){
 const at=(i,when)=>pos(paths[i],i,when)
 if(trial)time=PlayEngine.frameAt(trial,time).tick/trial.hz
 const current=paths.map((_,i)=>at(i,time))
 const receivers=[6,7,8,9,10].filter(i=>!paths[i].blocking)
 const focus=receivers.includes(selected)?selected:call[0]
 const data={current,receivers,focus,gaps:{},windows:{},pressure:null}
 if(enabled.space){
   for(const i of receivers)data.gaps[i]=nearest(current[i],current,defenseIds)
 }
 if(enabled.pressure){
   const rush=defenseIds.filter(i=>paths[i].rushing)
   const end=runPlay?(carrier===5?4:call[2]):call[1]
   if(rush.length&&time<=end){
     const close=nearest(current[5],current,rush)
     const future=Math.min(end,time+.45)
     const next=distance(at(close.defender,future),at(5,future))
     const level=close.gap<2?'Immediate':close.gap<4?'Near':'Distant'
     data.pressure={...close,level,closing:next<close.gap-.3,rush}
   }
 }
 if(!enabled.windows||runPlay)return data
 // Hold the final read after release, and preview the earliest read before the snap.
 const release=Math.max(.32,Math.min(time,call[1]))
 const origin=at(5,release)
 data.release=release
 data.origin=origin
 for(const i of receivers){
   let flight=i===call[0]?call[2]-call[1]:.7
   if(i!==call[0]){
     for(let iter=0;iter<3;iter++)flight=Math.max(.28,Math.min(1.45,distance(origin,at(i,release+flight))/26))
   }
   let end=at(i,release+flight)
   if(trial){
     const now=at(i,release),prev=at(i,release-1/trial.hz)
     flight=PlayEngine.flightTicks(origin,now,now.map((x,j)=>(x-prev[j])*trial.hz))/trial.hz
     end=now.map((v,j)=>v+(v-prev[j])*trial.hz*flight)
   }
   let lane=Infinity,arrival=Infinity,threat=-1,intercept=null
   for(let j=1;j<=24;j++){
     const k=j/24
     const ball=[origin[0]+(end[0]-origin[0])*k,origin[1]+(end[1]-origin[1])*k]
     // Mirror the illustrated pass arc. Only test the lane within reach.
     if(trial?PlayEngine.passHeight(k,flight)>2.6:1.5+16*k*(1-k)>3)continue
     for(const id of defenseIds){
       const gap=distance(ball,at(id,release+flight*k))
       if(j===24)arrival=Math.min(arrival,gap)
       else if(gap<lane){lane=gap;threat=id;intercept=ball}
     }
   }
   data.windows[i]={end,flight,lane,arrival,threat,intercept,grade:windowGrade(lane,arrival)}
 }
 return data
}
