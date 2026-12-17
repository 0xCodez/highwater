import {CylinderGeometry,Group,Sphere,Vector3} from 'three';
import {BOTH,path,pivot,workshop} from './event-workshop.js';
import {mix,TAU} from './field.js';
import {blocks,model,turn} from './hoist-shapes.js';

// The two opposed rope drums have a common pitch line. The eight hawser
// centres and the underside of the machine floor come from runningGear.
const DRIVE={axis:1.515,pair:.164,tangent:1.491,deck:6.027,beam:.522,centre:1.012,guide:.289};
const PITCH=DRIVE.tangent*.5;
const RETURN_SHEAVE=2.311,DETAIL_RANGE=22;
const WEIGHT={x:2.227,rail:.474,bottom:.239,top:2.423};
const WEATHER={half:3.137,depth:2.562,spring:2.134,crown:.776};

// A rolled, zinc-covered roof. Its bearing and profile are also used for
// the walkable top, so one can descend onto the tower from above.
function roof(parts,world,root,altitude,paint) {
  const {surface,cord,pipe}=parts;
  const {half,depth,spring,crown}=WEATHER;
  const cover=(u,v)=>[half*u,v*depth,spring+crown*(1-u*u)];
  surface('steel',32,1,(u,v)=>{
    const x=2*u-1,slope=2*x*crown/half,n=Math.hypot(1,slope);
    return [cover(x,2*v-1),[slope/n,0,1/n],u*4,v*3,v?.94:1];
  });
  for(const sign of BOTH) {
    const arch=path(28,t=>cover(2*t-1,sign));
    cord(paint,arch,.105,8);
    cord('brass',arch.map(([x,y,z])=>[x,y+sign*.073,z-.016]),.046,6);
    pipe('ink',cover(sign,-1),cover(sign,1),.138,10);
    pipe('brass',[half*sign,-depth,spring-.084],[half*sign,depth,spring-.084],.052,7);
  }
  const panels=16,solids=[];
  for(let i=0;i<panels;i++) {
    const a=i*2/panels-1,b=a+2/panels;
    const [x,,h]=cover(a,0),[end,,rise]=cover(b,0);
    const length=Math.hypot(end-x,rise-h),angle=Math.atan2(rise-h,end-x);
    solids.push([root.position.x+(x+end)*.5,root.position.z,altitude+(h+rise)*.5-.053,
      0,length+.018,depth*2,.107,angle*360/TAU,0]);
    if(i)pipe('aged',cover(a,-1),cover(a,1),.024,5);
  }
  blocks(world,'HoistRoof',solids);
}

function drum(world,parent,paint,fine) {
  const gear=workshop(world),{pipe,cap}=gear;
  const hub=[0,0,0];
  cap('steel',hub,0,.111,5.341,13);
  cap('ink',hub,0,.256,1.049,22);
  if(fine)for(let i=-3;i<=3;i++)cap(i?'brass':paint,[i*.129,0,0],0,.301,.076,18);
  else cap('brass',hub,0,.301,.844,12);
  const tyre=PITCH-.024;
  for(const sign of BOTH) {
    const x=sign*DRIVE.axis;
    if(!fine) {
      cap('steel',[x,0,0],0,tyre,.759,16);
      for(const end of BOTH)cap(paint,[x+end*.389,0,0],0,.739,.087,16);
      continue;
    }
    const profile=[[.418,-.407],[.694,-.383],[tyre,-.352]];
    // Twin banks of machined rope grooves. The guide's lay is 54 mm.
    const lay=.054;
    for(let j=-6;j<=6;j++)profile.push([tyre+.016,j*lay-.022],[tyre,j*lay,.71]);
    profile.push([tyre,.362],[.694,.389],[.418,.407]);
    turn(gear,'steel',[x,0,0],0,profile,24);
    for(const end of BOTH) {
      const rim=[x+end*.389,0,0];
      turn(gear,paint,rim,0,[[.395,-.046],[.726,-.046],[.74,-.022],[.74,.021],
        [.726,.042],[.396,.042],[.392,-.046]],28);
      cap('brass',rim,0,.189,.143,16);
      for(let i=0;i<6;i++) {
        const a=i*TAU/6;
        pipe('aged',rim,[rim[0],.443*Math.cos(a),.443*Math.sin(a)],.072,6,.047);
      }
    }
  }
  // The return ropes pass between smaller sheaves just outboard of
  // the bearings. The gap on the inner tangent admits one 48 mm cable.
  if(fine)for(const sign of BOTH) {
    const centre=[sign*RETURN_SHEAVE,0,0];
    turn(gear,'steel',centre,0,[[.316,-.026],[.735,-.026],[.719,0],[.735,.026],[.316,.026]],20);
    cap('aged',centre,0,.32,.041,15);
  }
  // Bronze idler at one end, meshing geared wheels at the other.
  for(const sign of BOTH) {
    const center=sign*2.444;
    const wheel=[center,0,0];
    turn(gear,sign>0?'brass':'aged',wheel,0,[[.561,-.083],[.697,-.083],
      [.713,-.053],[.713,.053],[.697,.083],[.561,.083],[.561,-.083]],fine?36:16);
    cap(paint,wheel,0,.217,.24,16);
    cap('gold',wheel,0,.162,.285,12);
    cap('ink',wheel,0,.073,.306,8);
    for(let i=0;i<8;i++) {
      const a=i*TAU/8;
      const p=r=>[center,r*Math.cos(a),r*Math.sin(a)];
      pipe(paint,p(.149),p(.589),.082,7,.054);
      if(fine)cap('gold',p(.631),0,.038,.19,7);
    }
    if(fine&&sign>0)for(let i=0;i<28;i++) {
      const a=i*TAU/28;
      const p=d=>[center,d*Math.cos(a),d*Math.sin(a)];
      pipe('aged',p(.706),p(.771),.047,6,.029);
    }
  }
  const drive=model(gear,fine?'opposed winding drums':'distant winding drums',parent,2);
  drive.boundingSphere=new Sphere(new Vector3(0,DRIVE.centre,0),3.25);
  drive.frustumCulled=true;
  return drive;
}

// Leave the sight lines through the bearings open. Shafts rotate about X,
// so the stationary contact envelope of each rotor is a cylinder as well.
function machineryContacts(world,root,deck) {
  const {x,y,z}=root.position;
  const base=y+deck;
  const bed=[[x,z,base-.247,0,5.71,5.139,.584,0,0]];
  const rotors=[];
  for(const side of BOTH) {
    bed.push([x,z+side*2.117,base+.624,0,5.184,.114,1.241,0,0]);
    const rotor=(offset,length,r)=>{
      rotors.push([x+offset,z+side*PITCH,base+DRIVE.centre,0,length,r*2,r*2,0,0]);
    };
    rotor(0,5.341,.111);
    rotor(0,1.049,.304);
    for(const hand of BOTH) {
      const east=x+hand*2.545;
      bed.push([east,z+side*2.072,base+1.233,0,.224,.224,2.466,0,0],
        [x+hand*2.119,z+side*PITCH,base+.607,0,.237,.553,1.214,0,0]);
      rotor(hand*DRIVE.axis,.869,.74);
      rotor(hand*RETURN_SHEAVE,.052,.735);
      rotor(hand*2.444,.204,hand===1?.79:.72);
    }
  }
  blocks(world,'HoistDriveFloor',bed);
  const wheel=new CylinderGeometry(.5,.5,1,16).rotateZ(-Math.PI/2);
  blocks(world,'HoistRotors',rotors,'',wheel);
}

function gallery(world,root,rise,paint) {
  const frame=new Group(),stools=workshop(world);
  const {pipe,panel,cap,cord}=stools;
  const deck=rise+DRIVE.deck+DRIVE.beam;
  frame.position.y=deck;root.add(frame);
  machineryContacts(world,root,deck);
  // The rope floor is a bolted steel pan around the original slab.
  panel('steel',[0,0,.016],[5.638,5.128,.058],2,.148,.022);
  for(const height of [-.492,-.057])
    panel('aged',[0,0,height],[5.728,5.184,.089],2,.161,.028);
  panel('ink',[0,0,-.263],[5.58,5.056,.427],2,.077,.023);
  const drums=[];
  for(const side of BOTH) {
    const axle=side*PITCH;
    const wire=side*RETURN_SHEAVE;
    pipe('steel',[wire,0,-.036],[wire,0,DRIVE.centre],.024,7);
    cap('brass',[wire,0,.062],2,.074,.104,10);
    panel('ink',[side*2.545,0,2.295],[.267,4.955,.24],2,.097,.043);
    panel('brass',[side*2.545,0,2.191],[.278,4.966,.048],2,.095,.017);
    for(let j=-6;j<=6;j++) {
      cap('aged',[side*2.803,j*.369,-.272],0,.063,.047,8);
      cap('brass',[side*2.826,j*.369,-.272],0,.031,.039,6);
      cap('aged',[j*.412,side*2.531,-.272],1,.058,.039,8);
    }
    for(const sign of BOTH) {
      const column=sign*2.119;
      panel('ink',[column,axle,.092],[.29,1.359,.181],2,.084,.037);
      panel(paint,[column,axle,.634],[.228,.453,1.148],0,.181,.048);
      for(const end of BOTH) {
        pipe('steel',[column,axle+.55*end,.158],[column,axle+.052*end,1.094],.085,6);
        cap('brass',[column,axle+.54*end,.191],2,.061,.097,6);
      }
      cap('aged',[column,axle,DRIVE.centre],0,.268,.327,16);
      cap('gold',[column,axle,DRIVE.centre],0,.175,.337,16);
      for(const spread of BOTH) {
        const x=sign*DRIVE.axis+spread*DRIVE.pair,y=side*DRIVE.tangent;
        pipe('steel',[x,y,-.036],[x,y,DRIVE.centre],.027,7);
        cap('brass',[x,y,.058],2,.087,.127,12);
      }
      const x=2.545*sign,y=2.072*side;
      cap('ink',[x,y,1.121],2,.108,2.517,10);
      for(const h of [.145,1.739,2.116])cap('brass',[x,y,h],2,.133,.089,10);
      cord(paint,path(10,t=>[x,y-side*.671*(1-Math.cos(t*Math.PI*.5)),1.351+.864*Math.sin(t*Math.PI*.5)]),.079);
      panel('aged',[x,y,.096],[.371,.414,.181],2,.074,.029);
    }
    // Spring-applied brake cylinder with a pivoted shoe and oil union.
    for(const sign of BOTH) {
      const x=sign*2.403,y=side*1.729;
      panel('steel',[x,y,.169],[.373,.445,.268],2,.06,.022);
      cap('aged',[x,y,.533],2,.131,.482,14);
      cap('silver',[x,y,.835],2,.052,.358,12);
      for(let j=0;j<6;j++)cap('brass',[x,y,.346+.061*j],2,.153,.021,12);
      const brake=[x,side*1.593,1.199];
      pipe('steel',[x,y,.986],brake,.053,8);
      cap('brass',brake,0,.074,.249,10);
      turn(stools,'ink',[x,axle,DRIVE.centre],0,[[.805,-.113],[.859,-.113],[.874,.116],[.805,.116]],9,
        side>0?-.292:Math.PI-.292,.584);
      cord('brass',[[x,y,.543],[x-.241*sign,y,.517],[x-.387*sign,y,.174],[x-.987*sign,y,.16]],.023,6);
    }
    panel('jade',[0,side*1.872,.492],[1.602,.487,.911],1,.266,.087,4);
    for(let i=-5;i<=5;i++)pipe('steel',[i*.109,side*2.123,.184],[i*.109,side*2.123,.822],.033,6);
    pipe('brass',[-2.594,side*2.117,1.223],[2.594,side*2.117,1.223],.06,8);
    pipe('steel',[-2.594,side*2.117,.621],[2.594,side*2.117,.621],.039,8);
    for(let i=-2;i<=2;i++)pipe('aged',[i*.879,side*2.117,.019],[i*.879,side*2.117,1.212],.041,7);
  }
  roof(stools,world,root,root.position.y+deck,paint);
  model(stools,'headframe and brake gear',frame);
  let lastTravel,gears;
  return (travel,eye,reach)=>{
    const height=eye.y-root.position.y-deck;
    if(reach<=4.85&&height<=-.92) {
      if(gears)gears.visible=false;
      return;
    }
    const fine=reach*reach+height*height<DETAIL_RANGE**2;
    const active=drums[+fine]??=drum(world,frame,paint,fine);
    if(gears&&active!==gears)gears.visible=false;
    active.visible=true;
    if(gears===active&&travel===lastTravel)return;
    lastTravel=travel;gears=active;
    for(const sign of BOTH) {
      const phase=sign<0?Math.PI/28:0;
      pivot(gears,sign<0?0:1,[0,sign*PITCH,DRIVE.centre],0,phase-sign*travel/PITCH);
    }
  };
}

// The traveller can see the underslung fairleads from the empty landing
// before the cabin roof comes into view.
function fairleads(world,root,rise,paint) {
  const cradle=workshop(world),rollers=workshop(world);
  const {pipe,panel,cap,hoop,cord}=cradle;
  const ceiling=rise+DRIVE.deck,axis=ceiling-.414;
  for(const [style,radius,h] of [['ink',1.048,-.094],['brass',.941,-.161],['jade',.87,-.224],
    ['aged',.622,-.276],['sun',.566,-.311]])cap(style,[0,0,ceiling+h],2,radius,.109,32);
  for(let i=0;i<12;i++) {
    const a=i*TAU/12;
    const p=(d,h)=>[Math.cos(a)*d,Math.sin(a)*d,ceiling+h];
    pipe('ink',p(.112,-.381),p(.594,-.369),.024,6);
    cap('gold',p(.761,-.284),2,.044,.056,6);
  }
  cap('brass',[0,0,ceiling-.391],2,.146,.083,16);
  for(const sign of BOTH) {
    panel('ink',[sign*2.052,0,ceiling-.161],[.29,4.466,.333],2,.103,.037);
    panel('brass',[sign*2.052,0,ceiling-.333],[.362,4.472,.073],2,.071,.027);
    panel('steel',[0,sign*1.815,ceiling-.148],[4.955,.198,.251],2,.042,.029);
    for(const end of BOTH) {
      const x=sign*DRIVE.axis,y=end*(DRIVE.tangent-DRIVE.guide);
      cord('brass',path(13,t=>[sign*mix(.656,1.475,t),end*mix(.659,1.158,t),ceiling-.226-.146*Math.sin(Math.PI*t)]),.041,7);
      for(const hand of BOTH) {
        panel(paint,[x+hand*.308,y,ceiling-.28],[.089,.44,.841],0,.195,.02,4);
        cap('aged',[x+hand*.339,y,axis],0,.128,.127,16);
        cap('gold',[x+hand*.393,y,axis],0,.084,.083,8);
        const centre=[x+hand*DRIVE.pair,end*DRIVE.tangent,ceiling];
        turn(cradle,'brass',centre,2,[[.045,-.126],[.069,-.129],[.087,-.1],[.099,-.035],[.143,-.024],[.143,.012]],16);
      }
    }
    hoop('steel',[0,0,ceiling-.238+sign*.023],2,.832,.021,32,5);
  }
  rollers.cap('steel',[0,0,0],0,.071,.741,9);
  for(const side of BOTH) {
    const centre=[side*DRIVE.pair,0,0];
    turn(rollers,'aged',centre,0,[[.189,-.089],[.307,-.089],[.315,-.049],
      [.266,-.021],[.266,.021],[.315,.049],[.307,.089],[.189,.089],[.189,-.089]],24);
    for(let i=0;i<6;i++) {
      const a=i*TAU/6;
      rollers.pipe('brass',centre,[centre[0],.21*Math.cos(a),.21*Math.sin(a)],.036,6,.027);
    }
  }
  const beams=model(cradle,'underslung fairleads',root);
  const pulleys=model(rollers,'running rope guides',root,4);
  pulleys.boundingSphere=new Sphere(new Vector3(0,axis,0),2.562);
  pulleys.frustumCulled=true;
  let lastTravel;
  return (travel,eye)=>{
    pulleys.visible=beams.visible=eye.y<root.position.y+ceiling+.331;
    if(!pulleys.visible||lastTravel===travel)return;
    lastTravel=travel;
    let index=0;
    for(const hand of BOTH)for(const end of BOTH)
      pivot(pulleys,index++,[hand*DRIVE.axis,end*(DRIVE.tangent-DRIVE.guide),axis],0,-end*travel/DRIVE.guide);
  };
}

// These return cables are wound in the opposite sense on the common
// shafts. A narrow weight in each side truss leaves the rear vista clear.
function balance(world,root,rise,paint) {
  const fixed=workshop(world),ballast=workshop(world),wire=workshop(world);
  const {pipe,cap,panel}=fixed;
  const top=rise+DRIVE.deck;
  const {x,rail,bottom}=WEIGHT;
  const solids=[];
  for(const side of BOTH) {
    const centre=side*x;
    pipe('ink',[centre,0,top-.221],[centre,0,top+.052],.085,10);
    cap('brass',[centre,0,top-.201],2,.108,.093,12);
    for(const sign of BOTH) {
      const y=sign*rail;
      pipe('silver',[centre,y,-.16],[centre,y,top],.046,9);
      pipe('ink',[centre,y+.067*sign,-.168],[centre,y+.067*sign,top],.058,7);
      const z=sign*1.908;
      panel('aged',[side*2.217,z,top*.5],[.102,.091,top],2,.036,.017);
      panel('silver',[side*2.209,z-sign*.047,top*.5],[.084,.044,top],2,.021,.007);
      for(let i=0;i<8;i++) {
        const h=(top+.261)*(i+.5)/8;
        const away=side*2.428;
        pipe('steel',[centre,y,h],[away,y,h],.041,6);
        cap('brass',[centre,y,h],2,.072,.111,9);
        panel('steel',[away,sign*2.096,h-(top+.261)/16],[.463,.471,.327],2,.063,.019);
        for(const offset of BOTH)cap('gold',[side*2.668,sign*2.096+offset*.121,h-(top+.261)/16],0,.041,.046,6);
      }
    }
    for(let i=0;i<8;i++) {
      const h=(top+.261)*(i+.5)/8;
      cap('ink',[side*2.451,0,h],0,.246,.209,14);
      cap(paint,[side*2.451,0,h],0,.194,.244,12);
      cap('brass',[side*2.451,0,h],0,.073,.292,8);
    }
    solids.push([root.position.x+centre,root.position.z,root.position.y+top*.5,0,.193,1.193,top,0,0]);
    ballast.panel('ink',[centre,0,1.133],[.149,.794,2.092],0,.097,.037,3);
    for(let i=0;i<11;i++) {
      const level=.317+i*.148;
      ballast.panel(i===5?paint:'steel',[centre,0,level],[.181,.781,.136],0,.049,.019,2);
      for(const hand of BOTH)ballast.cap('aged',[centre,hand*.288,level],0,.041,.204,6);
    }
    for(const y of [-.406,.406]) {
      ballast.panel(paint,[centre,y,1.164],[.187,.113,2.18],2,.033,.013);
      for(const h of [.163,2.132])ballast.cap('brass',[centre,y,h],2,.11,.146,8);
    }
    for(const h of [.156,2.049])ballast.panel('aged',[centre,0,h],[.191,.831,.132],2,.035,.022);
    for(const sign of BOTH)ballast.pipe('brass',[centre,.392*sign,2.116],[centre,0,2.35],.037,6);
    ballast.cap('brass',[centre,0,2.317],2,.089,.212,10);
    wire.pipe('steel',[centre,0,0],[centre,0,1],.024,7);
  }
  blocks(world,'HoistReturn',solids);
  model(fixed,'guide shoes and truss plates',root);
  const weight=model(ballast,'counterweights',root);
  const cable=model(wire,'return ropes',root);
  return travel=>{
    weight.position.y=bottom+rise-travel;
    cable.position.y=weight.position.y+WEIGHT.top-.032;
    cable.scale.y=top-cable.position.y;
  };
}

export function windingRoom(world,root,index,rise) {
  const paint=index?'enamel':'red';
  const upper=gallery(world,root,rise,paint);
  const lower=fairleads(world,root,rise,paint);
  const returnRope=balance(world,root,rise,paint);
  return (height,eye,distance)=>{
    const travel=height-root.position.y;
    upper(travel,eye,distance);
    lower(travel,eye);
    returnRope(travel);
  };
}
