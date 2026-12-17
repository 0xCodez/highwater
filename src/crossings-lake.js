// The Lower Works / Meridian road has seven independent arch bays. Crown,
// rail stations, cutwaters and vault intrados use the same survey as the bank.
import {Matrix4} from 'three';
import {clamp,mix,TAU} from './field.js';
import {SIDES,EAST,UP,SOUTH,add,path,bevel,section} from './crossings-craft.js';

const SPAN={entry:259,exit:465,deck:7.6,crown:3.7,bays:7,panels:9,vault:6.15,
  pier:3.13,rail:3.928,tower:4.35,cable:4.312};
const {entry,exit,bays,panels,deck,crown}=SPAN;
const length=exit-entry,bay=length/bays,pitch=bay/panels,stations=bays*panels;
const gate=[0,3,4,7];
const road=x=>deck+crown*Math.sin(Math.PI*clamp((x-entry)/length))**2;
const station=i=>entry+i*bay;
const height=i=>i===3||i===4?13.85:8.85;
const angleAt=i=>Math.PI*(1-i);
const vertical=(p,h)=>add(p,UP,h);

export const WATER=[256,-4,-5.6,468,27.3,5.6];

// A rigid shear between the surveyed endpoints of each bay is exact at the
// joints. Rail posts remain plumb and the feet of the pickets follow the camber.
export function copies(interval=1,offset=0) {
  const matrices=[];
  for(let i=offset;i<stations;i+=interval) {
    const x=entry+i*pitch,y=road(x);
    const grade=(road(x+pitch)-y)/pitch;
    matrices.push(new Matrix4().set(1,0,0,x,grade,1,0,y,0,0,1,0,0,0,0,1));
  }
  return matrices;
}
export function hangers() {
  const matrices=[];
  for(let i=1;i<gate.length;i++) {
    const count=5*(gate[i]-gate[i-1]);
    for(let j=1;j<count;j++){
      const x=mix(station(gate[i-1]),station(gate[i]),j/count);
      matrices.push(new Matrix4().makeTranslation(x,road(x),0));
    }
  }
  return matrices;
}

function foundation(skin,i,side) {
  const x=station(i),top=road(x)-1.12,z=SPAN.pier*side;
  const centre=[x,0,z];
  const radius=h=>mix(1.701,1.113,(h+16.81)/(top+16.81));
  const base=radius(0),neck=top-1.31;
  // The channel stays open between the same tapered columns. Only the
  // outer water line has a sacrificial skirt and rounded fender strakes.
  skin.turn('Weathered','granite',centre,[[-3.41,radius(-3.41)],[.057,base],
    [.702,base-.027],[neck,radius(neck)],[neck+.17,1.38],[top-.301,1.887],
    [top-.118,2.024],[top,2.027]],12);
  skin.turn('Slate','iron',centre,[[-1.21,base+.115],[.403,base+.113],[.54,base+.083]],12);
  skin.turn('Metal','patina',centre,[[.48,base+.134],[.537,base+.184],[.662,base+.184],[.711,base-.028]],12);
  skin.turn('BlueIron','smoked',centre,[[top-.293,1.93],[top-.202,2.047],[top-.095,2.058],[top-.052,2.014]],12);
  skin.turn('Brass','tarnish',centre,[[top-.25,2.034],[top-.169,2.061]],12);
  for(let n=0;n<10;n++) {
    const theta=TAU*n/10;
    const flute=(h,inset)=>{
      const r=radius(h)+inset;
      return [x+r*Math.cos(theta),h,z+r*Math.sin(theta)];
    };
    const foot=flute(.63,.032),head=flute(neck+.292,.067);
    skin.beam('Concrete','pavement',foot,head,.216,.224);
  }
}

function vault(skin,i,side) {
  const x=station(i);
  const crest=Math.min(road(x+bay*.5)-.72,road(x)-.36);
  const span=(t,offset=0,h=0)=>{
    const angle=angleAt(t);
    return [x+bay*.5*(1+Math.cos(angle)),crest+SPAN.vault*(Math.sin(angle)-1)+h,
      side*(SPAN.pier+offset)];
  };
  const arch=path(24,t=>span(t));
  skin.roll('Weathered','pavement',arch,SOUTH,bevel(1.62,1.155,.082),false);
  skin.roll('BlueIron','smoked',path(24,t=>span(t,.718,-.486)),SOUTH,section(.322,.487),false);
  // Spandrel posts land on the rib, never floating between the arch and slab.
  for(const j of [3,4,5,6,7,17,18,19,20,21]) {
    const base=span(j/24,0,.339);
    const upper=road(base[0])-1.055;
    if(upper>base[1])skin.box('Concrete','granite',base[0],(upper+base[1])*.5,base[2],.37,upper-base[1],.909);
  }
  // A rolled drip edge casts a thin dark line across the lower curve.
  skin.sheet('Brass','tarnish',24,1,(u,v)=>[...span(u,.882,-.421+.084*v),0,0,side,u*14,v*.048]);
  const mark=span(.5,.86,-.529);
  skin.turn('Metal','smoked',mark,[[0,.223],[side*.126,.207],[side*.126,0]],10,2);
  skin.turn('Glow',side>0?'poppy':'inlet',mark,[[side*.13,.107],[side*.161,.092],[side*.161,0]],8,2);
}

// The dark underside is made up of a concrete slab and a continuous pair
// of edge girders. Transverse diaphragms are visible from the mail launch.
export function bridgeBed(skin) {
  const line=(offset,h)=>path(stations,t=>{
    const x=mix(entry,exit,t);return [x,road(x)+h,offset];
  });
  skin.roll('Concrete','pavement',line(0,-.487),SOUTH,section(8.649,.937));
  skin.roll('Metal','smoked',line(0,-1.082),SOUTH,section(7.934,.396));
  for(const side of SIDES) {
    skin.roll('Weathered','granite',line(side*4.211,-.542),SOUTH,section(.422,.462));
    skin.roll('BlueIron','smoked',line(side*4.229,-.181),SOUTH,section(.467,.128));
    skin.roll('FineStone','chalk',line(side*3.954,.145),SOUTH,bevel(.428,.312,.031));
    skin.roll('Metal','patina',line(side*3.954,.31),SOUTH,section(.326,.061));
    // White shoulders and brass lane strips sit only millimetres above
    // the deck, matching the existing gaps to ramp, motor tyres and shoes.
    for(const [offset,width,material,tint] of [[2.811,.039,'Brass','bronze'],[2.924,.045,'Brass','inlay'],
      [3.173,.396,'Marble','chalk']]) {
      skin.sheet(material,tint,stations,1,(u,v)=>{
        const x=mix(entry,exit,u);
        return [x,road(x)+.042,side*(offset+(v-.5)*width),0,1,0,x*.382,v*.312];
      });
    }
  }
  for(let i=0;i<=stations;i++) {
    const x=entry+i*pitch,y=road(x);
    if(i%3===0)skin.box('Metal','iron',x,y+.033,0,.069,.027,7.54);
    skin.box('BlueIron','iron',x,y-1.382,0,.144,.239,6.712);
    skin.box('Metal','conduit',x,y-1.507,0,.287,.063,6.74);
    // Lateral ties sit inside the diaphragms. Each bay has an odd number
    // of panels, so the diagonals meet over the crown and at every pier.
    if(i<stations) {
      const hand=i%panels%2?1:-1;
      const start=[x,y-1.413,hand*2.441];
      const end=[x+pitch,road(x+pitch)-1.413,-hand*2.441];
      skin.beam('BlueIron','conduit',start,end,.104,.114);
    }
  }
  for(const side of SIDES)skin.roll('BlueIron','iron',line(2.44*side,-1.378),SOUTH,section(.168,.182));
  for(let i=0;i<=bays;i++)for(const side of SIDES) {
    foundation(skin,i,side);
    if(i<bays)vault(skin,i,side);
  }
}

function pylon(skin,index,side) {
  const x=station(index),z=side*SPAN.tower,h=road(x);
  const top=height(index),at=(y,dx=0,dz=0)=>[x+dx,h+y,z+dz*side];
  const drum=(material,ink,lo,hi,w,d,bevel)=>skin.member(material,ink,at(lo),at(hi),w,d,bevel,EAST);
  // The broad chamfer gives walking shoulders back at all four thresholds.
  drum('Granite','pavement',-1.928,2.071,2.411,1.822,.296);
  drum('Weathered','slate',-.932,.279,2.442,1.873,.339);
  drum('Brass','tarnish',.264,.322,2.453,1.857,.274);
  drum('BlueIron','smoked',1.874,2.106,2.441,1.866,.262);
  drum('Brass','bronze',2.106,2.179,2.38,1.848,.282);
  drum('FineStone','chalk',2.172,2.339,2.206,1.799,.247);
  drum('Pale','facade',2.339,top-.322,1.316,1.374,.213);
  for(const dir of SIDES) {
    // Reinforcing metal is recessed between long limestone reveals.
    for(const offset of [-.392,.392]) {
      const root=at(2.349,dir*.651,offset),end=at(top-.327,dir*.651,offset);
      skin.member('Brass','bronze',root,end,.121,.128,.022,EAST);
    }
    skin.member('Metal','patina',at(2.352,dir*.654),at(top-.334,dir*.654),.063,.38,.026,EAST);
    skin.pipe('Brass','inlay',at(2.352,dir*.688),at(top-.338,dir*.688),.035,.035,7);
    for(const offset of [-.398,.398])skin.pipe('Brass','tarnish',at(2.352,offset,dir*.677),
      at(top-.336,offset,dir*.677),.04,.042,6);
  }
  for(const y of [top-.481,top-.123,top+.096])drum('Brass','bronze',y-.106,y,1.71,1.714,.303);
  drum('Metal','smoked',top-.552,top+.05,1.612,1.662,.262);
  const beacon=at(top+.063);
  skin.turn('Metal','smoked',beacon,[[0,.915],[.131,.769],[.209,.637],[.307,.583]],8);
  skin.turn('Lamp','noon',beacon,[[.268,.483],[.858,.432]],8);
  skin.turn('Metal','patina',beacon,[[.818,.486],[.847,.659],[.911,.622],[1.112,.263],[1.392,0]],8);
  skin.turn('Brass','bronze',beacon,[[.833,.672],[.903,.663],[.932,.593]],8);
  for(let k=0;k<8;k++) {
    const angle=TAU*k/8;
    skin.pipe('BlueIron','iron',at(top+.318,.479*Math.cos(angle),.479*Math.sin(angle)),
      at(top+.914,.444*Math.cos(angle),.444*Math.sin(angle)),.044,.04,6);
  }
}

// Shallow latticed ties meet high above the road, framing the city. Bearing
// plates sit outboard of the walking path at the original cable saddles.
function portal(skin,index) {
  const x=station(index),cap=road(x)+height(index);
  const curve=(t,dx=0,h=0)=>[x+dx,cap-3.716+2.421*Math.sin(Math.PI*t)+h,-3.907*Math.cos(Math.PI*t)];
  skin.roll('BlueIron','smoked',path(22,t=>curve(t)),EAST,bevel(.721,.361,.06));
  skin.member('BlueIron','smoked',[x,cap-.372,-4.04],[x,cap-.372,4.04],.69,.243,.051,EAST);
  for(const dir of SIDES){
    skin.cable('Brass','bronze',path(22,t=>curve(t,dir*.362,-.038)),.049,6);
    skin.pipe('Brass','inlay',[x+dir*.354,cap-.38,-4.04],[x+dir*.354,cap-.38,4.04],.038,.038,6);
  }
  for(let i=1;i<16;i++) {
    const t=i/16,target=curve(t);
    const spread=i===8?0:.377*Math.sign(i-8);
    const top=[x,cap-.372,target[2]+spread];
    skin.pipe('Metal','patina',target,top,.061,.071,7);
  }
  const centre=[x,cap-.838,0];
  skin.turn('Metal','smoked',centre,[[-.4,0],[-.4,.494],[.4,.494],[.4,0]],16,0);
  for(const dir of SIDES) {
    const pin=add(centre,EAST,dir*.405);
    skin.turn('Brass','bronze',pin,[[0,.512],[dir*.06,.5],[dir*.06,.443]],16,0);
    skin.turn('Brass','inlay',vertical(pin,.103),[[0,.178],[dir*.049,.168],[dir*.049,0]],14,0);
    for(const delta of [-.145,-.245])skin.box('Brass','inlay',pin[0]+dir*.025,pin[1]+delta,0,.063,.052,delta<-.2?.383:.572);
  }
}

function cables(skin,side) {
  for(let k=1;k<gate.length;k++) {
    const from=gate[k-1],to=gate[k],small=to-from===1;
    const x0=station(from),x1=station(to);
    const y0=road(x0)+height(from)-.133,y1=road(x1)+height(to)-.133;
    const sag=small?2.94:6.93;
    // Uniform load from equally spaced deck hangers gives a parabola. Use
    // the very same point and analytic slope for every suspension socket.
    const at=t=>[mix(x0,x1,t),mix(y0,y1,t)-sag*4*t*(1-t),side*SPAN.cable];
    const hangers=5*(to-from);
    skin.cable('Metal','patina',path(hangers*4,at),.101,9);
    for(let i=1;i<hangers;i++) {
      const t=i/hangers,p=at(t);
      const slope=(y1-y0-4*sag*(1-2*t))/(x1-x0);
      const a=[1,slope,0];
      const y=road(p[0]),shoe=[p[0],y-.147,p[2]];
      skin.pipe('Metal','iron',shoe,p,.036,.033,5);
      skin.pipe('BlueIron','smoked',add(p,a,-.144),add(p,a,.144),.142,.142,6);
      skin.pipe('Brass','bronze',add(p,a,-.041),add(p,a,.041),.149,.149,6);
      skin.turn('Metal','iron',p,[[-.409,.038],[-.137,.087]],6);
      skin.turn('BlueIron','smoked',shoe,[[0,.143],[.243,.141],[.296,.083],[.508,.078],[.582,.047]],6);
    }
  }
}

export function suspension(skin) {
  for(const i of gate) {
    for(const side of SIDES)pylon(skin,i,side);
    portal(skin,i);
  }
  for(const side of SIDES)cables(skin,side);
}

// Short single-panel casts, repeated with InstancedMesh. Their arched
// fanlights, bronze pins and drainage mouths get a second, local draw.
export function balustrade(skin) {
  for(const side of SIDES) {
    const z=side*SPAN.rail;
    const start=(h)=>[0,h,z];
    const p=(t,h,d=0)=>[t*pitch,h,z+side*d];
    const section=[[-.086,-.024],[-.06,-.049],[.06,-.049],[.086,-.024],[.086,.029],
      [.057,.046],[-.057,.046],[-.086,.029]];
    skin.roll('Brass','bronze',[start(1.186),p(1,1.186)],SOUTH,section,false);
    for(const h of [.406,.721,1.102])skin.box('Metal','patina',pitch*.5,h,z,pitch,.059,.078);
    skin.box('BlueIron','smoked',0,.724,z,.14,.872,.14);
    for(const h of [.366,1.059])skin.drum('Brass','tarnish',0,h,z,.104,.071,.101,8);
    for(let i=0;i<6;i++) {
      const t=(i+.5)/6;
      const delta=i<3?-.109:.109;
      skin.beam('Metal','patina',p(t,.365),add(p(t,1.12),EAST,delta),.053,.055);
    }
  }
}

export function fineGrille(skin) {
  for(const side of SIDES) {
    const p=(t,h,d=0)=>[t*pitch,h,side*(SPAN.rail+d)];
    const crest=p(.5,.741);
    // A forged leaf grows out of each side of the central pinned eye.
    for(const dir of SIDES) {
      const leaf=path(8,t=>p(.5+dir*(.036+.406*t),.721+.224*Math.sin(Math.PI*t)+.29*t));
      skin.cable('Metal','patina',leaf,.023,5);
      skin.cable('Metal','patina',path(7,t=>p(.5+dir*(.038+.274*t),.719-.242*Math.sin(Math.PI*t))),.018,5);
    }
    skin.ring('Metal','smoked',...crest,.158,.025,0,0,12);
    skin.turn('Brass','bronze',crest,[[-.05,0],[-.05,.078],[.05,.078],[.05,0]],8,2);
    skin.stud(p(.5,.741,-.053),.036,2,-side,'inlay','Brass');
    for(const h of [.412,1.05]) {
      skin.turn('Metal','smoked',p(0,h),[[-.046,.106],[-.025,.122],[.026,.122],[.044,.105]],8);
      skin.turn('Brass','bronze',p(0,h),[[-.009,.125],[.011,.125]],8);
      skin.stud(p(0,h,-.126),.025,2,-side,'inlay','Brass');
    }
    // Drainage grilles are flush, never a raised strip across the road.
    skin.box('Metal','smoked',pitch*.5,.031,side*3.554,.526,.019,.174);
    for(let i=0;i<7;i++)skin.box('Metal','iron',pitch*.5+(i-3)*.071,.041,side*3.554,.036,.008,.176);
    skin.pipe('Brass','tarnish',p(0,1.129,-.074),p(1,1.129,-.074),.019,.019,5);
  }
}

export function lanterns(skin) {
  for(const side of SIDES) {
    const centre=[0,0,SPAN.rail*side];
    const shell=(m,c,points)=>skin.turn(m,c,centre,points,8);
    shell('BlueIron','smoked',[[1.162,.114],[1.29,.107],[1.501,.079],[3.211,.052],[3.423,.113]]);
    shell('Brass','bronze',[[1.263,.121],[1.322,.119],[1.362,.093]]);
    shell('Brass','inlay',[[3.371,.103],[3.443,.126],[3.572,.193]]);
    shell('Metal','smoked',[[3.494,.166],[3.58,.217],[3.658,.142]]);
    shell('Lamp','noon',[[3.657,.139],[4.113,.164]]);
    shell('Metal','patina',[[4.091,.184],[4.129,.248],[4.298,.076]]);
    shell('Brass','bronze',[[4.117,.246],[4.148,.259],[4.189,.235]]);
    shell('Brass','inlay',[[4.282,.099],[4.382,.077],[4.487,0]]);
    for(let i=0;i<6;i++) {
      const theta=TAU*i/6;
      const post=(r,h)=>add(centre,[r*Math.cos(theta),h,r*Math.sin(theta)]);
      // Each mullion is a small angular flat with its seam facing the pane.
      const a=post(.148,3.64),b=post(.179,4.139);
      const lateral=[-.014*Math.sin(theta),0,.014*Math.cos(theta)];
      skin.face('BlueIron','smoked',[add(a,lateral,-1),add(a,lateral),add(b,lateral),add(b,lateral,-1)]);
    }
  }
}

export function cableShoes(skin) {
  for(const side of SIDES) {
    const at=(h=0,dx=0,d=0)=>[dx,h,side*(SPAN.cable+d)];
    // Cast claw and locknuts take both sides of the tensioning screw.
    for(const y of [.71,1.219])skin.turn('Brass','tarnish',at(y),[[-.069,.047],[-.052,.066],[.04,.063],[.065,.038]],7);
    for(const dir of SIDES)skin.cable('Metal','iron',path(6,t=>at(.74+t*.464,dir*.062*Math.sin(Math.PI*t))),.018,5);
    skin.turn('Metal','iron',at(),[[.117,.158],[.161,.153],[.18,.132]],8);
    skin.turn('Brass','tarnish',at(),[[.299,.082],[.36,.084],[.391,.066]],8);
    skin.stud(at(.027,0,-.151),.047,2,-side,'bronze','Brass');
  }
}
