// The gold arch is a series of independent curved returns, leaving the five
// original risers, the passage landing and the open wings behind them usable.
import {TAU,mix,smooth} from './field.js';
import {Shop,V,line,sides,ink,pose,part,deck,mode} from './broadcast-kit.js';
import {plate} from './broadcast-print.js';

function arch(radius,spring,foot,z,flare=0,steps=36) {
  const curve=line(steps,u=>V(-(radius+flare)*Math.cos(u*Math.PI),spring+(radius+flare)*Math.sin(u*Math.PI),z));
  for(let j=1;j<=7;j++){
    const t=j/7,x=radius+flare*(1-smooth(t));
    curve.unshift(V(-x,mix(spring,foot,t),z));
    curve.push(V(x,mix(spring,foot,t),z));
  }
  return curve;
}
function ribbon(batch,coat,inside,outside,depth=0) {
  const pair=[inside,outside];
  batch.strip(coat,pair,false);
  if(!depth)return;
  const back=pair.map(edge=>edge.map(p=>V(p.x,p.y,p.z+depth)));
  batch.strip(coat,back,false);
  for(let i=0;i<2;i++)batch.strip(coat,[pair[i],back[i]],false);
}

function proscenium(batch){
  const archFoot=.415,spring=3.32;
  for(let i=0;i<5;i++) {
    const radius=2.487+i*.169;
    const z=12.71+i*.123;
    const flare=.135+.116*i;
    const path=(delta,depth)=>arch(radius+delta,spring,archFoot,z+depth,flare,48);
    ribbon(batch,i%2?ink.brass:ink.blue,path(-.073,0),path(.093,0),.213);
    batch.tube(ink.gold,path(.072,-.017),.029,6);
    batch.tube(i===1||i===4?ink.cyan:ink.glow,path(-.041,-.016),i===0?.024:.014,5);
    if(i===0)batch.tube(ink.brass,path(-.074,.145),.048,6);
    if(i===4)batch.tube(ink.aged,path(.112,.061),.056,7);
  }
  for(const side of sides){
    // Each post has a stepped, rounded shoe, returned to the actual deck.
    const base=V(side*2.826,.392,12.985);
    batch.press(ink.blue,base,'y',.933,.88,.426,.17,.055);
    for(const y of [.443,.532,.599])batch.press(ink.brass,V(base.x,y,base.z),'y',.951,.889,.031,.178,.009);
  }
  // The wings under this fly are clear to 2.7 m. Hanging folds terminate
  // above the return from the dressing-room stairs on both sides.
  const throat=(r,d)=>arch(r,3.188,1.116,d,0,40);
  ribbon(batch,ink.enamel,throat(1.955,15.448),throat(2.988,15.448),.244);
  for(let i=0;i<4;i++) {
    const edge=throat(1.996+i*.208,15.407);
    batch.tube(i%2?ink.brass:ink.gold,edge,.057,6);
    if(i%2===0)batch.tube(ink.pearl,throat(2.063+i*.208,15.383),.014,5);
  }
  for(let i=0;i<4;i++){
    const r=2.28+i*.139;
    const z=15.108-i*.562;
    const curve=arch(r,3.274,2.85,z,.186,40);
    batch.tube(ink.aged,curve,.095,6);
    batch.tube(i%2?ink.cyan:ink.pearl,curve.map(p=>V(p.x,p.y-.076,p.z-.04)),.019,5);
    for(const side of sides)batch.pipe(ink.graphite,V(r*side,2.85,z),V(r*side,2.85,15.493),.056,7);
  }
  for(let i=0;i<5;i++) {
    const y=mix(deck.height,1.128,(i+1)/5),width=4.392-.497*i,z=12.046+.381*i;
    batch.pipe(ink.brass,V(-width*.5,y-.04,z-.002),V(width*.5,y-.04,z-.002),.032,6);
    batch.pipe(ink.pearl,V(-width*.49,y-.035,z-.032),V(width*.49,y-.035,z-.032),.011,5);
  }
  // A dark lintel carries the hand-set station name. Stepped horizontal
  // wings are picked up by the fins and the reveal of the inner arch.
  batch.press(ink.enamel,V(0,5.569,13.796),'z',4.133,.989,.315,.419,.027);
  for(const y of [5.169,5.974])batch.pipe(ink.gold,V(-1.746,y,13.624),V(1.746,y,13.624),.024,6);
  batch.print(ink.title,plate.relay,V(0,5.551,13.631),3.343,.765);
}

function curtain(batch,x0,x1,base,top,z,folds,amplitude,reverse=false) {
  batch.sheet(ink.drape,folds*8,9,(u,v)=>{
    const phase=u*TAU*folds+.33*Math.cos(u*9+2.2*v);
    const wave=Math.cos(phase)+.19*Math.sin(2*phase);
    const depth=amplitude*wave*(.78+.22*Math.sin(v*Math.PI));
    return V(mix(x0,x1,u),mix(base,top,v)+.023*Math.cos(.5*phase),z+(reverse?-depth:depth));
  },(u,v)=>{
    const phase=u*TAU*folds+.33*Math.cos(u*9+2.2*v);
    return (.76-.325*Math.cos(phase))*(.74+.26*Math.sin(Math.PI*v));
  });
}

function medallion(){
  const batch=new Shop(false);
  batch.disc(ink.walnut,V(),'z',1.392,.213,56);
  batch.disc(ink.enamel,V(0,0,-.123),'z',1.301,.092,56);
  for(const [radius,w,coat] of [[1.391,.047,ink.gold],[1.311,.019,ink.glow],
    [1.217,.044,ink.brass],[1.121,.009,ink.pearl]])batch.hoop(coat,V(0,0,-.153),'z',radius,w,56,6);
  // A microphone in relief, wrapped in transmission waves.
  batch.press(ink.gold,V(0,.186,-.192),'z',.494,1.091,.132,.242,.018);
  for(let i=0;i<10;i++){
    const y=-.188+i*.084;
    const span=.187-.041*(Math.abs(i-4.5)/4.5)**4;
    batch.pipe(ink.black,V(-span,y,-.259),V(span,y,-.259),.019,5);
  }
  batch.pipe(ink.gold,V(0,-.51,-.204),V(0,-.766,-.204),.049,7);
  batch.pipe(ink.glow,V(-.346,-.768,-.204),V(.346,-.768,-.204),.033,6);
  batch.tube(ink.pearl,[V(-.379,.095,-.204),...line(17,u=>V(-.379*Math.cos(u*Math.PI),
    -.166-.379*Math.sin(u*Math.PI),-.204)),V(.379,.095,-.204)],.034,7);
  for(const side of sides)for(let i=0;i<3;i++){
    const radius=.59+i*.179;
    batch.tube(i===2?ink.glow:ink.gold,line(18,u=>V(side*radius*Math.cos((u-.5)*1.34),
      .157+radius*Math.sin((u-.5)*1.34),-.203)),i===2?.024:.037,6);
  }
  for(let i=0;i<48;i++){
    const a=i*TAU/48;
    batch.pipe(ink.gold,V(1.144*Math.cos(a),1.144*Math.sin(a),-.173),V(1.201*Math.cos(a),1.201*Math.sin(a),-.173),.01,4);
  }
  return batch;
}

function wings(batch) {
  for(const side of sides){
    const outer=10.569*side;
    // Return the masking into the side wall, stopping before the cross aisle.
    batch.place(pose(side*10.29,0,12.122,side*Math.PI*.5),()=>{
      curtain(batch,-2.86,2.86,.021,9.179,0,11,.105);
    });
    curtain(batch,2.57*side,outer,.086,9.19,15.08,13,.088);
    for(let i=0;i<4;i++) {
      // Sweeping proscenium borders are bent in depth as well as elevation.
      const glide=(u,offset)=>V(side*(2.86+7.718*u),3.71+i*.257+offset+3.162*Math.sin(u*1.658)
        -.82*Math.sin(u*Math.PI*2),13.624+.81*u-.663*Math.sin(Math.PI*u)+i*.073);
      ribbon(batch,i%2?ink.aged:ink.blue,line(37,u=>glide(u,-.085)),line(37,u=>glide(u,.132)),.155);
      batch.tube(i%2?ink.gold:ink.brass,line(37,u=>glide(u,-.09)),.032,6);
      if(i===1||i===3)batch.tube(ink.glow,line(37,u=>glide(u,.082)),.017,5);
    }
    // Narrow brass organ pipes and ribbed footlights sit on the existing
    // stage ledge. The central 4.9 metres remain entirely free for the cast.
    for(let j=0;j<24;j++){
      const x=side*(5.791+.193*j);
      const height=1.423+.694*Math.sin(.285*j+.31)+.042*j;
      batch.pipe(ink.aged,V(x,.45,14.352),V(x,height,14.352),.055,10);
      batch.pipe(ink.glow,V(x,.61,14.296),V(x,height-.101,14.296),.013,5);
      batch.disc(ink.brass,V(x,height+.018,14.352),'y',.073,.084,10);
      batch.oval(ink.lamp,V(x,height+.081,14.352),.056,.069,.056,8);
    }
    for(const y of [.108,.382])batch.pipe(ink.gold,V(3.055*side,y,13.796),V(10.506*side,y,13.796),.023,6);
    for(let j=0;j<4;j++){
      const x=side*(4.128+1.89*j);
      const y=2.38+.118*j;
      batch.pipe(ink.tin,V(x,9.248,14.886),V(x,y+.241,14.886),.026,7);
      batch.disc(ink.gold,V(x,y+.237,14.886),'y',.09,.04,12);
      batch.oval(ink.pearl,V(x,y,14.886),.112,.273,.112,9);
    }
  }
  curtain(batch,-3.166,3.166,5.323,9.242,15.158,12,.117);
}

function gallery(){
  const batch=new Shop(false);
  // Frame the existing open-door route with a second proscenium. The rear
  // baffles start above the solid wooden guard behind the last seated row.
  for(const side of sides){
    batch.press(ink.darkWood,V(side*5.403,5.602,1.215),'z',6.493,7.054,.157,.105,.015);
    curtain(batch,2.171*side,8.662*side,2.108,8.875,1.443,11,.147,true);
    for(let i=0;i<4;i++) {
      const z=1.682+i*.028;
      const points=line(24,u=>V(side*(2.151+6.487*u),3.295+i*.163+1.486*u-.372*Math.sin(u*Math.PI),z));
      batch.tube(i===1?ink.glow:ink.brass,points,i===1?.02:.038,6);
    }
    for(const x of [2.18,8.573]){
      batch.pipe(ink.brass,V(x*side,2.106,1.514),V(x*side,8.93,1.514),.105,10);
      batch.pipe(ink.pearl,V(x*side,2.246,1.62),V(x*side,7.476,1.62),.021,6);
    }
    for(let j=0;j<13;j++){
      const x=side*(2.449+j*.486);
      batch.pipe(ink.aged,V(x,2.143,1.107),V(x,8.92,1.107),.034,6);
    }
  }
  const path=radius=>arch(radius,2.294,2.033,1.612,0,36);
  ribbon(batch,ink.enamel,path(2.093),path(2.831),-.468);
  for(const r of [2.096,2.257,2.684,2.823])batch.tube(r===2.257?ink.glow:ink.gold,path(r),.038,6);
  batch.press(ink.darkWood,V(0,6.727,1.264),'z',5.587,4.429,.312,.347,.026);
  batch.press(ink.graphite,V(0,4.61,1.759),'z',2.411,.748,.346,.114,.038);
  batch.press(ink.brass,V(0,4.61,1.941),'z',2.277,.654,.067,.093,.021);
  batch.print(ink.air,plate.live,V(0,4.61,1.982),2.051,.565,0);
  batch.print(ink.title,plate.hall,V(0,5.479,1.102),3.063,.86);
  return batch;
}

function dais(){
  const batch=new Shop(false);
  const {center,height,radius}=deck;
  batch.face(ink.stage,V(0,height+.003,center),'y',radius,0,112);
  for(let step=0;step<3;step++) {
    const r=radius+(2-step)*.326;
    const y=height*(step+1)/3;
    batch.turn(ink.enamel,V(0,y,center),'y',[[r+.008,-.129],[r+.008,-.018],[r,-.003]],84);
    batch.hoop(ink.gold,V(0,y-.018,center),'y',r+.008,.019,84,5);
    batch.hoop(step===2?ink.pearl:ink.glow,V(0,y-.068,center),'y',r+.013,.012,84,4);
  }
  return batch;
}

function passage(set){
  const room=new Shop(false);
  const dim=part('worklight',.35,.12,mode.marquee,.202);
  const globes=new Map([[ink.pearl,[]],[ink.marquee,[]],[dim,[]]]);
  const rise=1.128,end=22.146,front=15.78;
  // Recessed socket rails are continuous along the wall to the east. The
  // west rail must break where the gallery begins, at local Z = 19.072.
  function lampWall(x,z,yaw,span,columns) {
    const wall=pose(x,0,z,yaw);
    room.place(wall,()=>{
      const rows=10;
      const low=rise+.323,top=5.141;
      for(let j=0;j<rows;j++){
        const y=mix(low,top,j/(rows-1));
        room.pipe(ink.graphite,V(-span*.5,y,.008),V(span*.5,y,.008),.062,7);
        if(j===0||j===rows-1)room.pipe(ink.gold,V(-span*.5,y,-.039),V(span*.5,y,-.039),.019,5);
        for(let i=0;i<columns;i++){
          const across=span*((i+.5)/columns-.5);
          const ripple=Math.abs(j-4.5-2.25*Math.cos(i*.96));
          const bright=ripple<.79||j===0||j===rows-1;
          globes.get(bright?ink.pearl:ripple<1.95?ink.marquee:dim).push(wall.clone().multiply(pose(across,y,0)));
        }
      }
      for(let i=0;i<=columns;i+=2){
        const u=span*(i/columns-.5);
        room.pipe(ink.aged,V(u,rise+.06,0),V(u,5.417,0),.026,6);
      }
      for(const y of [rise+.08,5.386])room.pipe(ink.gold,V(-span*.5,y,-.061),V(span*.5,y,-.061),.034,6);
    });
  }
  lampWall(2.001,(front+end)*.5,Math.PI/2,end-front-.028,18);
  lampWall(-2.001,(front+19.072)*.5,-Math.PI/2,19.072-front-.028,10);
  lampWall(0,end,0,3.946,12);
  // Socket profiles are identical. Keep only three copies of the mesh for
  // the three intensities of the chase, rather than 400 separate revolutions.
  for(const [coat,centres] of globes){
    const unit=new Shop(false);
    unit.turn(ink.tin,V(),'z',[[.088,0],[.085,-.056],[.059,-.076]],9);
    unit.turn(coat,V(),'z',[[.058,-.057,.29],[.078,-.102,.54],[.059,-.147,.98],[0,-.169,1]],11);
    set.copies('Marquee globes',unit,centres,28);
  }
  for(const x of [-1.599,-1.532,1.532,1.599])room.tube(Math.abs(x)>1.55?ink.gold:ink.glow,
    [V(x*.66,rise,14.08),V(x*.66,rise,15.78),V(x,rise,16.377),V(x,rise,22.035)],.013,5);
  for(let i=0;i<6;i++){
    const z=16.057+1.097*i;
    const across=arch(1.992,3.421,3.368,z,0,26);
    room.tube(ink.brass,across,.084,7);
    room.tube(i%2?ink.cyan:ink.glow,arch(1.919,3.421,3.368,z,0,26),.017,5);
    // Suspend the vaulted ribs from the ceiling, including over the side door.
    for(const side of sides)room.pipe(ink.aged,V(side*1.976,3.421,z),V(side*1.976,5.447,z),.049,7);
  }
  // The wayfinding plate faces the turn, out of the host's backdrop.
  room.press(ink.brass,V(-1.953,4.064,20.626),'x',2.432,.717,.16,.087,.02);
  room.print(ink.title,plate.exit,V(-1.869,4.064,20.626),2.361,.638,Math.PI*.5);
  for(const z of [19.596,21.656])
    room.pipe(ink.brass,V(-1.957,4.416,z),V(-1.957,5.442,z),.016,5);
  return room;
}

export function* hall(set){
  const stage=new Shop(false);
  proscenium(stage);
  yield;
  wings(stage);
  set.mesh('Stage house · gathered velvet and gold arch',stage,70,set.stage);
  yield;
  set.copies('Station medallions',medallion(),sides.map(side=>pose(7.39*side,4.371,13.557,-side*.117)),57,set.stage);
  set.mesh('Marquetry deck',dais(),49,set.stage);
  yield;
  set.mesh('Back of house · audience portal',gallery(),62);
  yield;
  set.mesh('Dressing-room passage · socket rails',passage(set),29,set.stage);
}
