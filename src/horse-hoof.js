import {color,mix,mulberry32,smooth,TAU} from './field.js';
import {FORE,HIND,SIDES,TRACK,firstBone} from './horse-skin.js';
import {prepared} from './horse-cache.js';
import {patches,trim} from './horse-craft.js';

const {sin,cos}=Math;
const HORN=color('flue').lerp(color('hair'),.211),HEEL=color('coal').lerp(color('hair'),.241);
const EDGE=color('pupil'),STEEL=color('slate').lerp(color('soot'),.282),NAIL=color('silver').lerp(STEEL,.637);

// Exact contact envelope of the pastern solver, in metres. The wall
// tapers up and back from the toe and meets the two rounded heel bulbs.
export function shoePoint(angle,lift=0,inset=0) {
  const c=cos(angle),s=sin(angle);
  return [.079+(.093-inset)*c,-.179+.003*c+lift,(.083-inset)*s*(1+.084*c)];
}
function wall(angle,t,offset=0) {
  const c=cos(angle),s=sin(angle);
  const heel=smooth(-c,.364,.937);
  const u=t*t;
  const foot=shoePoint(angle,.0096);
  const bulb=smooth(-c,.327,.771)*(.34+.66*sin(angle)*sin(angle));
  const bulge=.0026*sin(t*Math.PI)-.00121*u+.012*bulb*smooth(t,.291,.863);
  const top=.086+.007*c-.023*heel;
  return [foot[0]-.022*t-.026*c*t+(offset+bulge)*c,
    foot[1]+t*top+.001*sin(angle*6.21)*u,
    foot[2]+(offset+bulge-.024*t)*s];
}
function farrier() {
  const shell=patches(),iron=patches();
  if(prepared())return {shell,iron};
  const noise=mulberry32(31245);
  // Shallow growth rings cross the longer fibres running from coronet
  // to toe. The bottom edge collects more dirt and small chips.
  shell.cloth(48,12,(u,v)=>wall(u*TAU,v,.00056*sin(TAU*(6*v+.079*cos(7*TAU*u)))),
    (u,v)=>{
      const grain=.083*sin(u*34*TAU)+.057*cos(u*24*TAU);
      const growth=.047*cos(v*5*TAU+.73*sin(u*TAU));
      return HORN.clone().lerp(HEEL,.238+.483*smooth(v,.738,.997)).multiplyScalar(
        .81+grain+growth+.277*noise()-.319*(1-smooth(v,.019,.283)));
    },(u,v)=>[.48*v,3.49*u+.004*sin(v*6.131)]);
  shell.cloth(36,5,(u,v)=>{
    const angle=u*TAU,[x,y,z]=wall(angle,1);
    const band=sin(Math.PI*v);
    return [mix(x,.043+.039*cos(angle),v)+.0032*band*cos(angle),y+v*.0173,
      mix(z,.042*sin(angle),v)+.0037*band*sin(angle)];
  },(u,v)=>HEEL.clone().lerp(EDGE,.21+.381*v));
  // Concave sole and frog, inset far enough to clear the landing plane.
  shell.cloth(36,4,(u,v)=>shoePoint(u*TAU,.0094+v*.006,v*.0827),EDGE);
  shell.cloth(10,4,(u,v)=>{
    const r=.033*(1-u)+.002;
    return [.002+.117*u,-.172-.002*sin(Math.PI*v)+.006*u,r*(2*v-1)];
  },HEEL);
  const returnAngle=2.543;
  const toe=u=>returnAngle*(u*2-1);
  // Rolled U-shaped shoe with an open heel, inner web and a worn edge.
  const profile=[[.0098,.003],[.008,.0004],[.0026,0],[0,.002],[0,.016],
    [.002,.018],[.0096,.018],[.0107,.014],[.0098,.003]];
  iron.cloth(36,profile.length-1,(u,v)=>shoePoint(toe(u),...profile[Math.round(v*(profile.length-1))]),
    (u,v)=>STEEL.clone().multiplyScalar(.49+.557*noise()+.49*sin(v*Math.PI)));
  for(const side of SIDES) {
    // Four clinches emerge a little above the shoe on each quarter.
    for(let i=0;i<4;i++) {
      const angle=side*(.436+.397*i);
      const position=.216+.023*cos(i*2.091);
      iron.cloth(4,3,(u,v)=>wall(angle+(u-.5)*.095,position+(v-.5)*.052,
        .00054+.00099*sin(Math.PI*u)*sin(Math.PI*v)),NAIL);
    }
    const angle=returnAngle*side;
    iron.cloth(3,2,(u,v)=>shoePoint(angle,.0008+u*.0088,.002+v*.014),STEEL);
  }
  // Hair lies over the rolled top edge. Strands share the hoof transform
  // so they never lag behind the heel when the animal leaves the ground.
  for(let i=0;i<89;i++) {
    const angle=TAU*(i+noise())/89;
    const length=.039+noise()*.158;
    const tint=HEEL.clone().lerp(HORN,.027+.634*noise());
    shell.hair(3,[-sin(angle),.034,cos(angle)],t=>wall(angle,1.026-t*length,.0013+.0029*t),.0022,tint);
  }
  return {shell,iron};
}

export function shoes(world,bones) {
  const {shell,iron}=farrier();
  const first=bones[firstBone(0)+3];
  const foot=shell.build('Mallow · hoof',trim(world,.589,0,.00103),first);
  const shoe=iron.build('Mallow · shoe',trim(world,.429,.732,.00046),first);
  foot.castShadow=true;
  for(let i=0;i<4;i++) {
    const base=i<2?FORE[3]:HIND[3];
    for(const shared of [foot,shoe]) {
      const node=i===0?shared:shared.clone();
      node.name=(shared===foot?'Mallow · hoof ':'Mallow · shoe ')+(i+1);
      node.position.set(base[0],base[1],(i%2?1:-1)*TRACK[i<2?0:1]);
      if(i)bones[firstBone(i)+3].add(node);
    }
  }
}
