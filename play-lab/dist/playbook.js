// Skill alignments are QB, X, Z, Y, H, RB. Mirror the whole concept for left sets.
const formations={
 'Trips right':[[0,-5],[-18,0],[18,0],[12,-1],[6,-1],[-3,-5]],
 'Trips left':'Trips right',
 'Doubles':[[0,-5],[-19,0],[19,0],[10,-1],[-10,-1],[-3,-5]],
 'Bunch right':[[0,-5],[-18,0],[12,-2],[10,0],[8,-2],[-3,-5]],
 'Bunch left':'Bunch right',
 'Stack':[[0,-5],[-14,0],[14,0],[14,-3],[-14,-3],[3,-5]],
 'Tight twins':[[0,-2],[-17,0],[16,-1],[6,0],[-10,-1],[0,-7]],
 'Singleback':[[0,-1.7],[-18,0],[18,-1],[6,0],[-7,-1],[0,-7]],
 'Pistol':[[0,-4],[-18,0],[18,0],[9,-1],[-11,-1],[0,-7.5]],
 'I formation':[[0,-1.7],[-17,0],[17,-1],[6,0],[0,-4],[0,-7.5]],
 'Offset I':[[0,-1.7],[-18,0],[18,-1],[6,0],[3,-4],[0,-7]],
 'Empty':[[0,-5],[-20,0],[20,0],[13,-1],[6,-1],[-11,-1]]
}
// Target, release, arrival, route codes and coaching cue.
const concepts={
 Flood:[8,2.24,3.35,'go go sail flat swing','Read the flat defender. Y breaks above the short route and below the deep receiver.'],
 Slants:[6,1.35,2.18,'slant slant slant slant swing','Watch X cross the corner’s face. Where is the nearest linebacker when the ball arrives?'],
 Verts:[9,2.12,3.24,'go go seam seam swing','Count the deep defenders. See which safety can reach H up the seam.'],
 Mesh:[9,1.65,2.48,'out go cross mesh swing','Watch H and Y pass at different depths. Can the man defenders stay with them?'],
 Stick:[8,1.18,1.96,'slant go stick flat swing','Y stops just beyond the line. Compare the space inside the flat defender.'],
 Smash:[8,2.12,3.19,'go hitch corner cross swing','Z stops short while Y breaks to the corner. Watch the outside defender choose a depth.'],
 'Curl flat':[7,1.93,2.85,'curl curl flat seam swing','Watch Z turn back as Y widens the short coverage.'],
 'Post wheel':[8,2.36,3.48,'go post wheel cross swing','Z cuts toward the posts as Y turns up the sideline. Follow the safety.'],
 'Deep cross':[9,2.32,3.4,'go post flat over swing','Follow H behind the linebackers. The post route pulls deep coverage away.'],
 Dagger:[7,2.32,3.34,'go dig seam cross swing','Y pushes deep. Watch Z cut into the space behind the linebackers.'],
 'RB screen':[10,1.45,2.18,'go go corner cross screen','The back slips outside behind releasing linemen. Watch the rush move past the ball.'],
 'Quick outs':[6,1.24,2.1,'quick quick seam seam swing','Look for the outside break before the corner can close.'],
 'Play action':[8,2.4,3.45,'post go over block fake','Watch the QB show the ball to the back, keep it and throw behind the linebackers.']
}
const rushes={
 'Inside zone':[[1,1],[2,7],[4,17],'Press the gap beside the center. Watch the linebackers flow toward the handoff.'],
 'Outside zone':[[6,0],[10,5],[13,16],'Follow the line as it stretches sideways. Watch where the back turns upfield.'],
 'Power right':[[4,0],[5,6],[7,17],'Watch the left guard pull across the formation and lead through the right side.'],
 'Counter left':[[-3,0],[-6,6],[-8,16],'The back steps right before cutting left behind the pulling right guard.'],
 'Toss sweep':[[10,-2],[16,3],[18,14],'Watch the pitch and the race between the back and the force defender outside.'],
 Draw:[[0,0],[-1,6],[-2,15],'The line shows pass protection before the delayed exchange. Follow the back through the middle.'],
 'QB keeper':[[6,-2],[10,3],[12,14],'The QB keeps the snap and runs outside. Watch the back lead into the alley.']
}
const fronts={
 'Nickel 4-2-5':['DE DT DT DE','CB CB NB MLB WLB FS SS'],
 'Base 4-3':['DE DT DT DE','CB CB SLB MLB WLB FS SS'],
 'Base 3-4':['DE NT DE OLB','CB CB OLB ILB ILB FS SS'],
 'Dime 4-1-6':['DE DT DT DE','CB CB NB DB MLB FS SS'],
 'Dime 3-2-6':['DE NT DE OLB','CB CB NB DB ILB FS SS']
}
const coverages={
 'Cover 3':'Three deep defenders split the field into thirds. Four underneath protect shorter throws.',
 'Cover 2':'Two safeties split the deep field. The corners stay short in the flats.',
 'Man free':'Five defenders match receivers. One safety stays deep and another helps underneath.',
 'Cover 0':'Six rushers attack with no deep safety. The other five defenders play man coverage.',
 '2 Man':'Two deep safeties help five underneath defenders playing man coverage.',
 'Quarters':'Four defenders take deep quarters with three underneath.',
 'Cover 6':'Quarters on the offensive right and a deep half on the left. Compare the two corners.',
 'Tampa 2':'The middle linebacker carries the deep middle between two widening safeties.',
 'Zone blitz':'Five rush, three drop underneath and three protect the deep field.',
 'Nickel blitz':'The slot defender rushes. A safety rotates down to take the inside receiver.'
}
const front=globalThis.document?.querySelector('#front'),down=globalThis.document?.querySelector('#down'),yards=globalThis.document?.querySelector('#yards')
let call,runPlay,mirror,exchange,carrier
let trial=null
function authorPlay(F,P,D,personnel){
 let call,runPlay,mirror,exchange,carrier,paths
 mirror=typeof formations[F]==='string'?-1:1
 const set=formations[mirror<0?formations[F]:F].map(q=>q.slice())
 runPlay=Object.hasOwn(rushes,P)
 // Named run directions and split-field coverage are from the offense's perspective.
 if(mirror<0 && (P==='Power right'||P==='Counter left')){
   for(const pt of set)pt[0]*=-1
   mirror=1
 }
 const [qb,X,Z,Y,H,B]=set
 const keep=P==='QB keeper',toss=P==='Toss sweep',delay=P==='Draw',counter=P==='Counter left'
 carrier=keep?5:10
 exchange=delay?1.52:toss?1.03:.86
 call=runPlay?[carrier,toss?.48:exchange-.08,exchange]:concepts[P]
 paths=[]
 function add(n,points,job,speed=6.6,times=null){
   paths.push({n,pts:points.map(([x,y])=>[x*mirror,y]),job,speed,times})
 }
 const meet=[counter?1:toss?5:0,Math.min(-3.3,qb[1]-.25)]
 const frontNames=fronts[personnel][0].split(' '),odd=frontNames[1]==='NT'
 const lineNames=['LT','LG','C','RG','RT']
 for(let j=0;j<5;j++){
   const x=(j-2)*2,pull=(P==='Power right'&&j===1)||(counter&&j===3)
   let points=[[x,0],[x*1.35,-1.55]],job='Step back and protect the '+(Math.abs(x)===4?'edge':'inside lane')+' for the throw to '+['X','Z','Y','H','RB'][call[0]-6]+'.'
   if(runPlay){
     const dir=counter?-1:1,wide=['Outside zone','Toss sweep','QB keeper'].includes(P)
     points=[[x,0],[x+dir*(wide?2:0.6),delay?-1.35:1],[x+dir*(wide?5:1),3]]
     job=delay?'Show a pass set, then drive forward to open a lane for the delayed handoff.':wide?'Step laterally and seal the pursuit inside as the runner heads outside.':'Drive forward to open a crease for the runner.'
     if(pull){points=[[x,0],[x,-1.5],[dir*4,-1.5],[dir*5,4]];job='Pull behind the center and lead through the opposite side. Look for a linebacker.'}
   }else if(P==='RB screen'&&j<=1){
     points.push([-8+j*2,0],[-12+j*3,6]);job='Show pass protection, then release outside to block in front of the screen.'
   }
   add(lineNames[mirror===1?j:4-j],points,(j===2?'Snap the ball. ':'')+job,pull?5:3)
 }
 if(runPlay){
   const lane=rushes[P].slice(0,3)
   const start=keep?[2,qb[1]]:toss?[1,qb[1]]:meet
   add('QB',[qb,start,...(keep?lane:[[-3,-5]])],keep?'Keep the snap and follow the lead block outside.':(toss?'Pitch the ball outside to the back.':'Transfer the ball to the back, then carry out the fake away from the run.'),5.6,[0,keep?.52:toss?.48:exchange])
   for(const [j,point] of [X,Z,Y,H].entries()){
     const [x,y]=point
     const lead=(j===3&&F.includes('I'))
     const track=lead?[[counter?-3:4,-1],[counter?-5:5,5]]:[[x,y+3],[Math.sign(x||1)*Math.max(4,Math.abs(x)-1),6]]
     add(['X','Z','Y',j===3&&F.includes('I')?'FB':'H'][j],[point,...track],lead?'Lead the runner through the first level and meet the linebacker.':'Close space to the defender across from you and block downfield.',4)
   }
   const first=counter?[B[0]+1.5,B[1]+.35]:delay?[B[0],B[1]-.3]:[(B[0]+meet[0])/2,(B[1]+meet[1])/2]
   add('RB',keep?(F==='Empty'?[B,[-12,4],[-14,7]]:[B,[5,-1],[10,5]]):[B,first,meet,...lane],keep?(F==='Empty'?'Block the defender opposite you as the QB runs away from your side.':'Lead the quarterback outside and block the first defender.'):rushes[P][3],6,keep?null:[0,delay?1:exchange*.37,exchange])
 }else{
   const fake=P==='Play action'
   add('QB',fake?[qb,meet,[-1,-7]]:[qb,[0,Math.max(-8,qb[1]-3)]],(fake?'Show the handoff, keep the ball and reset. ':'Take the snap and drop back. ')+'Throw to '+['X','Z','Y','H','RB'][call[0]-6]+' at '+call[1].toFixed(2)+' s.',3,fake?[0,.86,1.96]:null)
   const codes=call[3].split(' ')
   for(const [j,start] of [X,Z,Y,H,B].entries()){
     const [x,y]=start,dir=Math.sign(x)||-1
     const outside=dir*Math.min(24,Math.abs(x)+7),flat=j===3?1:dir
     const routes={
       go:[[x,24]],seam:[[dir*Math.max(3,Math.abs(x)-2),23]],sail:[[x,11],[23,14]],
       flat:[[flat*12,2],[flat*22,3]],swing:F==='Empty'?[[-14,2],[-19,4]]:[[-8,-2],[-18,3]],slant:[[x,4],[x-dir*13,15]],
       out:[[x,9],[outside,9]],quick:[[x,5],[outside,5]],cross:[[x,5],[-dir*15,5]],
       mesh:[[x,4],[x>0?-14:14,4]],stick:[[x,6],[x+1,6]],corner:[[x,9],[dir*23,18]],
       hitch:[[x,6],[x-dir,5]],curl:[[x,12],[x-dir*2,10]],post:[[x,10],[0,23]],
       wheel:[[dir*19,3],[dir*21,22]],over:[[x,7],[-dir*14,16]],dig:[[x,12],[-dir*6,12]],
       screen:[[-5,-4],[-11,-2],[-16,11]],block:[[4,-1],[5,0]],fake:[meet,[2,4]]
     }
     if(codes[j]==='cross'&&P==='Mesh'&&H[0]>0)routes.cross=[[x,5],[-14,5]]
     if(codes[j]==='mesh'&&H[0]>0)routes.mesh=[[2,4],[17,4]]
     const jobs={go:'Run straight upfield to stretch the deep coverage.',seam:'Attack the deep lane between the inside and outside defenders.',sail:'Push upfield and break toward the sideline above the flat route.',flat:'Widen quickly into the short area by the sideline.',swing:'Swing outside as a short outlet.',slant:'Cut inside after four yards and cross the defender’s face.',out:'Push nine yards upfield, then cut toward the sideline.',quick:'Break toward the sideline after five yards.',cross:'Cross the field at five yards underneath the deeper routes.',mesh:'Pass just underneath Y on the shallow crossing route.',stick:'Stop at six yards and turn toward the quarterback.',corner:'Angle toward the deep corner over the short route.',hitch:'Stop short and come back to the ball.',curl:'Drive upfield, then curl back inside.',post:'Cut toward the center of the field behind the safeties.',wheel:'Swing outside, then turn up the sideline.',over:'Cross behind the linebackers at increasing depth.',dig:'Run twelve yards, then cut across the middle.',screen:'Slip outside, catch the short pass and follow the released blockers.',block:'Stay in to protect the edge during the fake.',fake:'Sell the handoff and press upfield without the ball.'}
     const code=codes[j],name=['X','Z','Y','H','RB'][j]
     // Exclude the protector and fake handoff from throw options.
     if(j===3&&F.includes('I')&&code==='flat')routes.flat=[[5,-2],[15,3]]
     if(code==='screen')routes.screen=[[-5,-4],[-10,-2],[-16,11]]
     add(j===3&&F.includes('I')?'FB':name,[start,...routes[code]],jobs[code]+(call[0]===6+j?' You’re the target.':''),6.6,code==='fake'?[0,.86]:null)
     paths.at(-1).blocking=code==='block'||code==='fake'
   }
 }
 const strength=personnel.startsWith('Base')?7:personnel.startsWith('Dime')?5:6
 const rushX=odd?[-4.5,0,4.5,-8]:[-5,-1.7,1.7,5]
 for(const [j,n] of frontNames.entries()){
   const x=rushX[j],edge=Math.abs(x)>3
   add(n,[[x,n==='OLB'?2.8:1.7],[x*1.25,-.6],...(runPlay?[[x*.8,1.5]]:[])],
     runPlay?(edge?'Set the edge and turn the runner back inside.':'Hold your gap against the run and squeeze the running lane.'):
     edge?'Rush outside the tackle and keep the QB in the pocket.':'Attack the inside protection and push the pocket back.',4)
 }
 const roles=fronts[personnel][1].split(' ')
 if(D==='Tampa 2'&&roles[3]==='DB') [roles[3],roles[4]]=[roles[4],roles[3]]
 const align=[[X[0],5],[Z[0],5],[Math.max(7,Y[0]-1),4],[H[0]<-5?-7:3,5],[-4,5],[0,13],[-10,11]]
 if(strength===7)align[2]=[7,3.8]
 if(strength===5)align[3]=[H[0]||5,4]
 if(D==='Tampa 2')align[3]=[0,5]
 if(D==='Cover 2'||D==='2 Man'||D==='Quarters'||D==='Tampa 2')align[5]=[10,12]
 if(D==='Cover 0'){align[5]=[3,7];align[6]=[-3,7]}
 if(D==='Nickel blitz')align[2]=[7,2.4]
 const left=mirror===1?'left':'right',right=mirror===1?'right':'left'
 const deep3=[[-17,23],[17,23],[17,6],[-4,9],[-17,6],[0,24],[7,10]]
 const halves=[[X[0],5],[Z[0],5],[10,10],[0,11],[-10,10],[13,23],[-13,23]]
 const zones={'Cover 3':deep3,'Cover 2':halves,'Quarters':[[-19,23],[19,23],[15,6],[0,10],[-15,6],[6,23],[-6,23]],
 'Tampa 2':halves.map((v,j)=>j===3?[0,20]:v),
 'Cover 6':mirror>0?[[X[0],5],[19,23],[16,6],[0,10],[-9,10],[6,23],[-13,23]]:[[-19,23],[Z[0],5],[9,10],[0,10],[-16,6],[13,23],[-6,23]],
 'Zone blitz':deep3.map((v,j)=>j===3?[0,-5]:j===6?[0,10]:v)}
 for(const [j,n] of roles.entries()){
   const start=align[j],blitz=D==='Cover 0'&&j>=5||D==='Zone blitz'&&j===3||D==='Nickel blitz'&&j===2
   let points,job,speed=5.7
   if(blitz){
     points=[[start[0]*.48,0],[0,-5]]
     job='Blitz the quarterback through the '+(start[0]<0?left:right)+' side. '+(runPlay?'Close on the ball carrier after the exchange.':'Force an early throw.')
     speed=7.1
   }else if(zones[D]){
     const dest=zones[D][j],side=dest[0]<0?left:right
     points=[dest]
     job=dest[1]>=18?'Guard the '+(D==='Tampa 2'&&j===3?'deep middle between the safeties':D==='Quarters'||D==='Cover 6'&&side==='right'?side+(Math.abs(dest[0])>10?' outside':' inside')+' deep quarter':D==='Cover 3'||D==='Zone blitz'?(j===5?'middle':side)+' deep third':side+' deep half')+'. Keep receivers in front of you.':
         dest[1]<=6?'Protect the '+side+' flat near the sideline. Watch for short throws.':'Drop underneath into the '+(Math.abs(dest[0])<2?'middle':side+' inside zone')+' and look for crossing routes.'
   }else if(j<5||D==='Nickel blitz'&&j===6){
     const idx=j===6?8:6+j,mark=paths[idx]
     points=mark.pts.slice(1).map(([x,y])=>[x*mirror+.8,y+1])
     job='Cover '+mark.n+' in man coverage. '+(runPlay?'Read the block and release to the ball.':idx===call[0]?'Follow the intended receiver through the break.':'Stay with the receiver across the field.')
     speed=6.5
   }else{
     points=[D==='2 Man'?[j===5?13:-13,23]:j===5?[0,23]:[-5,9]]
     job=D==='2 Man'?'Protect the '+(j===5?right:left)+' deep half over the man coverage.':j===5?'Help over the top in the deep middle.':'Read the quarterback underneath and cut off crossing routes.'
   }
   let times=null
   if(runPlay){
     const runner=paths[carrier]
     const pursuit=authoredPosition(runner,carrier,3.15)
     points=[[start[0]*.78+points[0][0]*.22,start[1]*.78+points[0][1]*.22],[pursuit[0]*mirror+(j-3)*1.25,pursuit[1]+(j>=5?3:0)]]
     times=[0,delay?1.35:.65]
     job=job.split('.')[0]+'. Once you read the run, '+(j>=5?'take a deep angle to prevent a breakaway.':j<2?'close from outside and force the runner inside.':'pursue the ball and fill the running lane.')
   }
   add(n,[start,...points],job,speed,times)
   paths.at(-1).rushing=blitz
 }
 for(let id=11;id<15;id++)paths[id].rushing=true
 return {call,runPlay,mirror,exchange,carrier,paths}
}
function setup(){
 trial=null
 const P=p.value,D=d.value
 ;({call,runPlay,mirror,exchange,carrier,paths}=authorPlay(f.value,P,D,front.value))
 if(typeof buildTrial==='function')buildTrial()
 updateCoach()
 const catchDepth=runPlay?0:pos(paths[call[0]],call[0],call[2])[1]
 const gap=Math.round((catchDepth-Number(yards.value))*10)/10
 const distanceCue=runPlay?'Track the runner against the yellow line.':gap<0?'The catch is '+(-gap)+' yd short of the line to gain. Watch the space after the catch.':gap===0?'The catch is right at the line to gain.':'The catch is '+gap+' yd beyond the line to gain.'
 note.textContent=trial?trial.hint:(runPlay?rushes[P][3]:call[4])+' '+coverages[D]+' '+distanceCue
 document.querySelector('#shell').textContent=front.value+' · '+D+'. '+coverages[D]
 document.querySelector('#focus').textContent=runPlay?rushes[P][3]:call[4]
 draw()
}
// Timed exchanges keep handoffs synchronized across shotgun and under-center sets.
function pos(q,i,time=t){
 if(trial)return PlayEngine.frameAt(trial,time).positions[i]
 return authoredPosition(q,i,time)
}
function authoredPosition(q,i,time){
 const L=q.pts
 for(let j=1;j<L.length;j++){
   const [x,y]=L[j-1],dx=L[j][0]-x,dy=L[j][1]-y
   const duration=q.times?.[j]!=null?q.times[j]-q.times[j-1]:Math.hypot(dx,dy)/q.speed
   if(time<duration)return [x+dx*time/duration,y+dy*time/duration]
   time-=duration
 }
 return L.at(-1)
}
