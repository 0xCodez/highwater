import {Bench,part,V,sides,line,ringAt,finish as paint,fabric,falloff} from './atelier-craft.js';
import {TIER,banks} from './atelier-layout.js';
import {PRINT} from './atelier-print.js';
import {mix,mulberry32} from './field.js';

const seat=fabric('lake',.78),velvet=fabric('inlet',.59),claret=fabric('signal',.75);
const blotter=part('pine',.73,.04);
const joint=part('tarnish',.44,.57);

// One moulded bentwood shell, channel-stitched cushion and tiny brass return
// at the edge of each wing. Seat hardware is visible under the writing rail.
function armchair(cloth) {
  const pad=new Bench(false);
  pad.turn(paint.iron,V(),'y',[[.221,.009],[.234,.031],[.174,.058],[.092,.082],
    [.067,.238],[.122,.298],[.186,.332],[.172,.369]],13);
  pad.disc(paint.brass,V(0,.067,0),'y',.114,.033,12);
  pad.press(paint.walnut,V(0,.344,0),'y',.634,.5,.069,.096,.013);
  pad.oval(cloth,V(0,.448,.021),.326,.107,.309,13);
  pad.rim(paint.cord,0,.447,.019,.617,.531,.173,.006,'y',3);
  const shell=(u,v,offset)=>{
    const across=u*2-1;
    const top=1.138+.071*Math.cos(across*1.64);
    const height=mix(.411,top,v);
    const x=across*(.314+.032*Math.sin(v*Math.PI)-.034*v**4);
    const z=-.169-.133*v+.11*across**2-.024*Math.cos(v*5.4);
    return V(x,height,z+offset);
  };
  const rows=7;
  for(const bias of [-.062,.059])pad.sheet(bias<0?paint.walnut:cloth,10,rows,(u,v)=>{
    const p=shell(u,v,bias);
    if(bias>0)p.z+=.042*Math.sin(Math.PI*v)*(.39+.61*Math.sin(Math.PI*u*5)**2);
    return p;
  },(u,v)=>.68+.32*Math.sin(Math.PI*u)**.45-(bias>0?.13*Math.cos(10*Math.PI*u):0));
  for(const v of [0,1]){
    pad.sheet(paint.frame,10,1,(u,t)=>shell(u,v,mix(-.062,.059,t)));
    pad.tube(paint.gilt,line(10,u=>shell(u,v,.06)),.007,4);
  }
  for(const side of sides) {
    const edge=side>0?1:0;
    pad.sheet(paint.walnut,1,rows,(u,v)=>shell(edge,v,mix(-.062,.059,u)));
    pad.tube(paint.gilt,line(rows,v=>shell(edge,v,.061)),.007,4);
    const x=side*.343;
    pad.tube(joint,[V(x*.74,.312,-.12),V(x,.41,-.078),V(x,.636,.107)],.027,6);
    pad.press(paint.walnut,V(x,.651,-.019),'y',.081,.421,.067,.04);
    pad.disc(paint.gold,V(x,.626,.107),'y',.042,.017,8);
  }
  const back=V(0,.972,-.384);
  pad.block(paint.gold,back.x,back.y,back.z,.126,.059,.009,0,-.17);
  pad.block(paint.ebony,back.x,back.y,back.z-.007,.092,.028,.008,0,-.17);
  for(let i=1;i<=4;i++){
    const button=shell(i/5,.674,.082);
    pad.oval(paint.cord,button,.011,.012,.006,5);
  }
  return pad;
}

function writingRail(wood,row) {
  const {eye,start,end,height,seats,span}=row;
  const segments=seats.length*4;
  const arc=(surface,profile)=>wood.arc(surface,V(0,height,TIER.centre),
    profile.map(([offset,level,shadow])=>[eye-offset,level,shadow]),start,end,segments);
  // Crown, ogee edge and curved modesty panel. The stepped profile reads
  // from both the podium and the last row, including at grazing angles.
  arc(paint.frame,[[.611,.285,.47],[.648,.308],[.65,.632,.72],[.629,.687,.51],
    [.592,.686],[.592,.285,.51],[.611,.285,.47]]);
  arc(paint.walnut,[[.648,.356],[.666,.378],[.666,.583,.82],[.649,.61,.48]]);
  arc(paint.walnut,[[.235,.692],[.247,.664,.65],[.637,.664,.61],[.679,.692],
    [.684,.719],[.667,.761],[.652,.774],[.259,.774],[.239,.746],[.235,.692]]);
  arc(paint.gilt,[[.679,.7],[.69,.706],[.69,.727],[.679,.735]]);
  arc(paint.brass,[[.65,.308],[.663,.322],[.663,.339],[.652,.35]]);
  arc(paint.gold,[[.648,.775],[.631,.775]]);
  arc(paint.bronze,[[.289,.775],[.28,.775]]);
  for(let i=0;i<=seats.length;i++){
    const angle=start+i*span;
    const at=(reach,level)=>ringAt(eye-reach,angle,height+level,TIER.centre);
    const upright=new Bench(false);
    upright.press(paint.frame,V(0,.349,0),'x',.35,.675,.076,.061,.016);
    upright.press(paint.walnut,V(0,.344,0),'x',.284,.568,.088,.058,.015);
    upright.block(paint.gilt,0,.352,-.183,.031,.571,.015);
    upright.block(paint.brass,0,.07,.002,.104,.046,.392);
    upright.block(paint.walnut,0,.717,.003,.049,.109,.452);
    upright.oval(paint.gold,V(0,.5,-.199),.033,.035,.016,6);
    const p=at(.464,0);
    wood.place(upright,p.x,p.y,p.z,angle);
    if(i===seats.length)continue;
    const mid=angle+span*.5;
    const stud=ringAt(eye-.683,mid,height+.482,TIER.centre);
    wood.block(paint.gilt,stud.x,stud.y,stud.z,.101,.101,.015,mid,0,.785);
    // An inset fan of reeded carving with a brass keystone in the middle.
    for(const side of sides)for(let j=0;j<3;j++){
      const p=ringAt(eye-.67,mid+side*(.093+j*.069)/(eye-.674),height+.481,TIER.centre);
      const outer=ringAt(eye-.67,mid+side*(.279+j*.05)/(eye-.674),height+.429,TIER.centre);
      wood.pipe(j===0?paint.brass:paint.rail,p,outer,.011,4,.004);
    }
  }
}

function stationery(variant) {
  const set=new Bench(false);
  set.press(paint.frame,V(0,.778,.45),'y',.601,.332,.014,.031);
  set.block(blotter,0,.787,.45,.567,.008,.305);
  set.rim(paint.bronze,0,.7915,.45,.537,.283,.015,.002,'y',2);
  // Paper is printed right way up for the seated reader. A lifting edge and
  // staggered carbon duplicate keep the sheet from looking like a flat UI.
  set.block(paint.ivory,-.054,.793,.438,.197,.002,.249,-.048+.033*variant);
  set.transfer(paint.paper,PRINT.notes[variant],(u,v)=>{
    const x=(.5-u)*.202;
    return V(x-.037+.014*v,.795+.012*Math.max(0.,4*(u+v-1.72))**2,.439+(v-.5)*.26-.019*u);
  },5,5);
  const end=V(.147,.801,.521);
  const start=V(.102,.801,.354);
  set.pipe(variant%2?paint.iron:paint.cherry,start,end,.006,6);
  set.pipe(paint.gilt,end,V(.152,.801,.54),.006,6,.001);
  set.pipe(paint.gold,start,V(.097,.801,.335),.007,6);
  if(variant===1) {
    set.disc(paint.enamel,V(-.204,.83,.514),'y',.042,.067,10);
    set.disc(paint.ebony,V(-.204,.864,.514),'y',.037,.003,10);
    set.hoop(paint.enamel,V(-.252,.832,.514),'z',.022,.006,8,4);
  }
  return set;
}

function lamp() {
  const lamp=new Bench(false);
  lamp.turn(paint.brass,V(0,.774,.552),'y',[[.061,0],[.054,.021],[.031,.029],
    [.021,.045],[.012,.067],[.011,.184]],9);
  lamp.tube(paint.gold,[V(0,.955,.552),V(0,1.002,.545),V(0,1.027,.503),V(0,1.02,.434)],.011,6);
  lamp.oval(paint.brass,V(0,1.013,.432),.03,.024,.028,7);
  lamp.press(paint.teal,V(0,.979,.43),'y',.25,.113,.071,.047,.024);
  lamp.press(paint.gold,V(0,.952,.43),'y',.258,.124,.018,.04);
  lamp.press(paint.lamp,V(0,.941,.43),'y',.239,.101,.015,.04);
  return lamp;
}
function mic() {
  const mic=new Bench(false);
  mic.disc(paint.iron,V(0,.789,.555),'y',.046,.032,9);
  mic.tube(paint.black,[V(0,.801,.555),V(0,.93,.551),V(0,.967,.535),
    V(0,1.014,.412)],.007,5);
  mic.pipe(paint.brass,V(0,1.007,.431),V(0,1.015,.405),.012,6);
  mic.oval(paint.rubber,V(0,1.023,.387),.023,.022,.038,7);
  return mic;
}
export function* desks(room) {
  const wood=new Bench(false);
  const chairs=[[],[],[]],sheets=[[],[],[],[]],lights=[],mics=[];
  const random=mulberry32(759351);
  for(const row of banks) {
    writingRail(wood,row);
    const {height,start,span,eye,seats,radius,side}=row;
    for(const [i,pose] of seats.entries()) {
      const [x,y,z,yaw]=pose;
      chairs[random()<.093?2:(i+row.row)%2].push(pose);
      sheets[(i+row.row*3+(side>0?1:0))%4].push([x,y,z,yaw+(random()-.5)*.12]);
      const offset=span*.334;
      const a=start+(i+.5)*span+offset;
      const p=ringAt(eye,a,height,TIER.centre);
      (i%2?mics:lights).push([p.x,height,p.z,a-Math.PI]);
    }
    // Follow the original step chords exactly. The new carpet has baked
    // contact pools beneath the chairs and a darker margin at each riser.
    for(let i=0;i<seats.length;i++) {
      const left=start+span*i,right=left+span;
      const p=ringAt(1,left,0),q=ringAt(1,right,0);
      const axis=(u,r,y)=>V(r*mix(p.x,q.x,u),height+y,r*mix(p.z,q.z,u)+TIER.centre);
      wood.sheet(paint.velour,6,6,(u,v)=>axis(u,radius+TIER.run*v,.004),
        (u,v)=>.93-.76*falloff(u-.5,v-.55,.32,.33)-.32*v**5-.19*(1-v)**7);
      const front=(u,v)=>axis(u,radius-.008,-v*TIER.rise);
      wood.sheet(paint.ebony,1,2,front,(u,v)=>1-.5*v);
      wood.pipe(paint.gold,axis(0,radius-.012,-.023),axis(1,radius-.012,-.023),.019,5);
      wood.pipe(paint.tube,axis(0,radius-.014,-.062),axis(1,radius-.014,-.062),.008,4);
    }
    if(row.side===1)yield;
  }
  for(let i=0;i<10;i++) {
    const top=(i+1)*TIER.rise*.5,z=TIER.centre+TIER.first+(i+.5)*TIER.run*.5;
    wood.block(claret,0,top+.002,z,1.625,.009,TIER.run*.499);
    wood.block(paint.frame,0,top-.081,z-.324,2.315,.158,.012);
    for(const side of sides) {
      wood.block(paint.cord,side*.782,top+.008,z,.018,.003,.638);
      wood.block(paint.brass,side*.747,top+.008,z,.009,.003,.639);
      wood.block(paint.lamp,side*.948,top-.069,z-.333,.29,.024,.015);
    }
    wood.block(paint.brass,0,top-.008,z-.326,2.31,.026,.027);
  }
  room.add('Curved reading banks and carpet',wood);
  yield;
  [seat,velvet,claret].forEach((cloth,i)=>room.add('Channelled seat '+i,armchair(cloth),chairs[i]));
  sheets.forEach((poses,i)=>room.add('Cue leaves '+i,stationery(i),poses,13.4));
  room.add('Study lamps',lamp(),lights);
  room.add('Gooseneck microphones',mic(),mics,13.8);
}
