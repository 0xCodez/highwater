import {Matrix4,DynamicDrawUsage} from 'three';
import {angles,Bench,V,line,paints as m,polar,sides} from './beacon-craft.js';
import {clamp,mix,TAU} from './field.js';

const PETALS=angles(10,-.2*TAU),TINES=angles(5,-.15*TAU);
const OUTER={angles:PETALS,pivot:3.458,h:12.812,span:7.782,shut:1.504,bloom:.033,width:1.036};
const INNER={angles:TINES,pivot:2.761,h:14.368,span:5.231,shut:1.587,bloom:.523,width:.929};
export const SOLAR={height:16.283,rise:3.692};
const HUB=V();
const seat=new Matrix4(),rotation=new Matrix4();

function mantleRing(fine) {
  const rim=new Bench(fine);
  rim.turn(m.teal,HUB,'y',[
    [3.146,12.151,.44],[3.201,12.213],[3.289,12.342],
    [3.421,12.714],[3.403,12.852],[3.148,12.859],
    [3.087,12.654],[3.034,12.172],[3.146,12.151,.37]
  ],fine?60:25);
  for(const [high,r,finish,radius] of [
    [12.199,3.203,m.brass,.066],[12.324,3.283,m.band,.033],
    [12.652,3.421,m.edge,.035],[12.834,3.419,m.gold,.081],
    [14.054,3.029,m.gold,.077],[14.233,3.144,m.band,.054],
    [14.352,2.706,m.gold,.061],[14.512,2.38,m.edge,.048]
  ])if(fine||radius>.051)rim.hoop(finish,V(0,high,0),'y',r,radius,fine?60:25,fine?5:3);
  for(const [i,angle] of PETALS.entries()) {
    const hinge=polar(OUTER.pivot,angle,OUTER.h);
    const top=polar(3.084,angle,14.189);
    rim.pipe(m.brass,hinge,top,.126,8,.059);
    rim.pipe(m.gold,top,polar(2.329,angle,14.54),.092,7,.061);
    if(fine)for(const sign of sides) {
      rim.pipe(m.brass,hinge,polar(3.088,angle+.307*sign,14.118),.041,5,.029);
      rim.pipe(m.bronze,polar(3.326,angle,12.356),
        polar(3.421,angle+sign*.144,12.731),.044,5);
    }
    if(fine)rim.oval(m.lamp,polar(3.421,angle,12.497),.087,.103,.087,7);
    if(i%2)rim.pipe(m.band,polar(2.332,angle,14.482),polar(.479,angle,14.861),.057,6,.116);
  }
  rim.turn(m.gold,HUB,'y',[[.516,14.594],[.637,14.651],[.613,14.874],[.442,15.014]],20);
  return rim;
}

function leaf(spec,fine) {
  const leaf=new Bench(fine),long=spec===OUTER;
  const count=fine?(long?12:10):6;
  function shape(s,u,raise=0) {
    const arch=Math.sin(Math.PI*u);
    const depth=.392*u**2.25-.623*arch;
    const flute=(1-s*s)*(.114+.354*arch);
    const width=spec.width*(.04+.092*(1-u)+.863*arch**.73);
    return V(spec.span*u,depth+flute+raise,s*width);
  }
  const coat=long?m.petal:m.gold,flank=long?m.teal:m.bronze;
  // Folded foil has a real rib beneath the pearl top and a bright rolled
  // hem. Both remain legible from the ground after the vanes swing out.
  leaf.sheet(coat,fine?6:4,count,(s,u)=>shape(2*s-1,u),s=>.72+.302*Math.sin(s*Math.PI));
  for(const side of sides) {
    const rim=line(count,u=>shape(side,u));
    leaf.tube(m.gold,rim,.069,5);
    if(!fine)continue;
    leaf.tube(m.lamp,line(count,u=>shape(.938*side,u,-.045)),.029,4);
    leaf.sheet(flank,1,count,(v,u)=>shape(side*(.728+v*.228),u,-.046));
    leaf.tube(m.band,line(count,u=>shape(side*.724,u,-.069)),.043,5);
    leaf.tube(m.brass,line(count,u=>shape(side*(.823*(1-u)+.03),u,-.104)),.041,5);
    // The leaf has a genuine pivot shaft and a clamped root.
    leaf.disc(m.bronze,V(0,0,.211*side),'z',.229,.147,10);
    leaf.disc(m.band,V(0,0,.308*side),'z',.132,.071,8);
  }
  if(fine)leaf.tube(m.brass,line(count,u=>shape(0,u,-.113)),line(count,u=>.128-.083*u),7);
  leaf.tube(m.edge,line(count,u=>shape(0,u,-.204+.09*u)),.043,5);
  if(fine)leaf.tube(m.lattice,line(count,u=>shape(0,u,.026)),.071,6);
  const tip=shape(0,1);
  if(fine)leaf.oval(m.lamp,tip,.117,.103,.103,8);
  leaf.pipe(m.gold,tip,V(spec.span+.361,tip.y+.033,0),.094,6,.005);
  return leaf;
}
function solarRose(fine) {
  const star=new Bench(fine);
  for(const [rim,gauge,surface] of [
    [1.113,.106,m.teal],[1.229,.037,m.band],[1.511,.052,m.gold],
    [1.918,.056,m.bronze],[1.983,.038,m.lamp]
  ])if(fine||gauge>.069||rim>1.97)star.hoop(surface,HUB,'z',rim,gauge,fine?48:24,fine?6:4);
  const at=(r,a,z)=>V(Math.cos(a)*r,Math.sin(a)*r,z);
  for(const [i,a] of angles(30).entries()){
    const tip=i%6===0?3.247:i%2?2.358:2.877;
    const centre=at(1.863,a,0),point=at(tip,a,0);
    if(!fine){
      star.cap(m.gold,[at(1.082,a-.09,0),point,at(1.082,a+.09,0)]);
      continue;
    }
    for(const side of sides) {
      star.cap(i%2?m.brass:m.gold,[at(1.174,a-.096,0),at(1.876,a,side*.139),at(1.174,a+.096,0)]);
      star.strip(side===1?m.band:m.gold,[
        [at(1.828,a-.07,0),at(1.875,a,side*.146),at(1.828,a+.07,0)],
        [at(tip-.131,a-.007,0),point,at(tip-.131,a+.007,0)]
      ],false);
      if(i%2===0)star.pipe(m.lamp,at(1.228,a,.126*side),at(1.788,a,.177*side),.021,4);
    }
    if(i%3===0)star.oval(m.lamp,centre,.102,.102,.16,7);
  }
  star.oval(m.core,HUB,1.087,1.087,.547,fine?32:14);
  for(const side of sides) {
    star.hoop(m.bronze,V(0,0,side*.54),'z',.381,.066,fine?32:12,fine?5:4);
    star.oval(m.lamp,V(0,0,side*.589),.351,.351,.074,16);
    if(!fine)continue;
    for(const [j,angle] of angles(20).entries()) {
      const lip=j%2?.827:1.048;
      const arc=at(.414,angle,.564*side);
      star.cap(j%2?m.gold:m.bronze,[
        at(.373,angle-.162,.554*side),arc,at(.373,angle+.162,.554*side),
        at(lip,angle+.242,side*.395)
      ]);
      star.pipe(m.band,arc,at(lip,angle+.16,side*.41),.046,4,.012);
    }
  }
  return star;
}

export function coronet(shop) {
  const rim=shop.batch('sun cage',mantleRing);
  const vanes=[OUTER,INNER].map(spec=>{
    const mesh=shop.batch(spec===OUTER?'ten pearl vanes':'five gilded stamens',fine=>leaf(spec,fine),spec.angles);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled=false;
    const bearings=spec.angles.map(a=>new Matrix4().makeRotationY(-a).setPosition(polar(spec.pivot,a,spec.h)));
    return {spec,mesh,bearings};
  });
  const rose=shop.batch('solar rose',solarRose);
  const spindle=new Bench();
  spindle.turn(m.teal,HUB,'y',[[.194,0],[.234,.73],[.212,1]],20);
  for(const a of angles(8))spindle.pipe(m.gold,polar(.221,a,0),polar(.231,a,1),.029,4);
  for(const [height,r] of [[.051,.301],[.137,.273],[.482,.272],[.85,.286]]) {
    spindle.turn(m.gold,HUB,'y',[[r-.036,height-.022],[r,height-.017],[r,height+.019],[r-.028,height+.022]],20);
  }
  const stem=shop.batch('telescopic stem',spindle);
  stem.position.y=14.84;
  let prior=-1;
  return function move(t,u,opened,lift,reduced,aim,arc) {
    rim.rotation.y=-arc;
    for(const {mesh} of vanes)mesh.rotation.y=-arc;
    if(opened!==prior)for(const {spec,mesh,bearings} of vanes){
      for(let i=0;i<bearings.length;i++){
        const stagger=spec===INNER?.126:(i%2)*.076;
        const weight=clamp((opened-stagger)/(1-stagger));
        const angle=mix(spec.shut,spec.bloom,weight);
        seat.copy(bearings[i]).multiply(rotation.makeRotationZ(angle));
        mesh.setMatrixAt(i,seat);
      }
      mesh.instanceMatrix.needsUpdate=true;
    }
    prior=opened;
    stem.scale.y=lift-stem.position.y;
    rose.position.y=lift;
    rose.scale.setScalar(.623+.377*opened);
    const spin=reduced?0:t*.091;
    rose.rotation.set(-.077-.064*opened,aim+.137*Math.sin(spin),spin+u,'YXZ');
  };
}
