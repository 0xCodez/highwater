import {Matrix4,Quaternion,Vector3} from 'three';
import {angleGap,clamp,mix,smooth} from './field.js';
import {handRig} from './combat-grip.js';
import {posing} from './pose.js';
import {SIDES} from './horse-skin.js';
import {SADDLE} from './horse-tack.js';

const vec=(...args)=>new Vector3(...args);
const PI=Math.PI,cos=Math.cos,sin=Math.sin;
const X=vec(1,0,0),Y=vec(0,1,0);
const HIP=SADDLE.top+.122;
const ankle=SADDLE.ankle;
const inverse=new Matrix4(),worldSeat=new Matrix4(),localSeat=new Matrix4(),rootInverse=new Matrix4();
const frame=new Quaternion(),incoming=new Quaternion(),rotate=new Quaternion(),turn=new Quaternion();
const point=vec(),pole=vec(),offset=vec();
const direction=vec(),thumb=vec(),reach=vec(),hip=vec();

// Pose keys in the saddle frame. Positive lateral values always mean
// the chosen mounting side. Reverse the same keys for the climb down.
// The iron bears the near foot while the off leg sweeps *behind* the seat.
export const BOARD={side:.817,fore:-.139};
const HIP_PATH=[
  [0,BOARD.fore,.968,BOARD.side],[.129,-.204,.942,.826],[.243,-.212,.996,.811],
  [.316,-.179,1.168,.72],[.38,-.163,1.386,.611],[.466,-.117,1.674,.482],[.558,-.103,1.839,.344],
  [.652,-.113,1.866,.169],[.733,-.119,1.828,.039],[.814,-.126,1.779,0],
  [.926,-.119,HIP-.016,0],[1,SADDLE.centre,HIP,0]
];
const LOAD=[
  [0,-.016,.094,.797],[.099,.025,.196,.738],[.171,-.036,.633,.603],
  [.24,-.173,1.056,.476],[.274,-.129,1.082,.449],[.311,...ankle],[1,...ankle]
];
const SWING=[
  [0,-.283,.094,.839],[.211,-.322,.094,.802],[.295,-.36,.265,.768],
  [.381,-.468,.563,.72],[.472,-.691,1.056,.673],[.551,-.864,1.472,.551],
  [.613,-.974,1.769,.319],[.675,-1.008,1.883,0],[.738,-.929,1.791,-.337],
  [.798,-.739,1.526,-.549],[.866,-.342,1.215,-.569],[.946,-.128,1.086,-.485],[1,ankle[0],ankle[1],-ankle[2]]
];
// Cubic Hermite interpolation preserves velocity through the swing.
function curve(target,keys,q,side,floor) {
  let i=0;
  while(i<keys.length-2&&q>keys[i+1][0])i++;
  const a=keys[Math.max(i-1,0)],b=keys[i],c=keys[i+1],d=keys[Math.min(i+2,keys.length-1)];
  const span=c[0]-b[0],t=clamp((q-b[0])/span),s=1-t;
  for(let j=1;j<=3;j++) {
    const before=(c[j]-a[j])*span/(c[0]-a[0]);
    const after=(d[j]-b[j])*span/(d[0]-b[0]);
    target.setComponent(j-1,b[j]*s*s*(1+2*t)+c[j]*t*t*(1+2*s)+t*s*(s*before-t*after));
  }
  target.z*=side;
  target.y+=floor;
  return target;
}
function bindFoot(model,bone,ball,sign) {
  const rest=bone.getWorldQuaternion(new Quaternion()).premultiply(model.getWorldQuaternion(rotate).invert());
  const ray=ball.position.clone().applyQuaternion(rest).normalize();
  const toe=vec(.066*sign,-.446,1).normalize();
  return rest.premultiply(rotate.setFromUnitVectors(ray,toe));
}
function limbSet(model,pose,sign,index) {
  const suffix=sign<0?'_r':'_l',bone=name=>model.getObjectByName(name+suffix);
  const foot=bone('foot');
  const grip=handRig(model,sign,index?pose.left:pose.right);
  const arm=[bone('upperarm'),bone('lowerarm')];
  bone('hand').traverse(node=>{if(node.isBone)arm.push(node)});
  return {index,sign,side:-sign,foot,shoe:bindFoot(model,foot,bone('ball'),sign),
    leg:pose.legs[index],grip,arm,saved:arm.map(()=>new Quaternion())};
}

export function equestrian(world,horse) {
  const lead=world.cast.lead;
  const model=lead.model,rider=posing(lead);
  const limbs=SIDES.map((sign,i)=>limbSet(model,rider,sign,i));
  const bone=name=>model.getObjectByName(name);
  const pelvis=bone('pelvis'),spine=bone('spine_01'),back=bone('spine_03');
  const neck=bone('neck_01'),head=bone('head');
  const grips=[vec(),vec()];
  const pivot=vec(),base=vec();
  function legs(limb,q,bank,floor,weight,jump) {
    const {leg,foot,shoe,side}=limb;
    const loaded=bank===side;
    const drop=1-smooth(q,loaded?.074:.246,loaded?.251:.499);
    if(loaded&&q>=.311)point.set(ankle[0],ankle[1],bank*ankle[2]);
    else curve(point,loaded?LOAD:SWING,q,bank,floor*drop);
    const over=loaded?0:smooth(q,.362,.546)*(1-smooth(q,.767,.938));
    const settled=smooth(q,loaded?.137:.734,loaded?.302:.976);
    const sweep=PI*smooth(q,.544,.763);
    const lane=loaded?bank:bank*cos(sweep);
    pole.set(1-.994*over,.182-.779*over*sin(sweep),lane*(.835-.308*settled+.227*jump));
    if(loaded) {
      pole.x+=.254*(1-smooth(q,.294,.662));
      pole.y+=.664*(1-smooth(q,.311,.567));
    }
    pole.applyQuaternion(frame);
    point.applyMatrix4(localSeat);
    leg(point.x,point.y,point.z,weight,pole.x,pole.y,pole.z);
    // Keep the heel lower than the toe. Align both feet with the actual
    // irons rather than inheriting the animated shin's rotation.
    const toeIn=(1-settled)*bank*(1.171-.985*over);
    rotate.setFromRotationMatrix(worldSeat);
    rotate.multiply(turn.setFromAxisAngle(Y,PI*.5+toeIn));
    rotate.multiply(turn.setFromAxisAngle(X,-.071*settled+over*1.01));
    rotate.multiply(shoe);
    foot.parent.getWorldQuaternion(incoming).invert();
    foot.quaternion.slerp(rotate.premultiply(incoming),weight);
  }
  function arms(limb,q,bank,pose,weight) {
    const {sign,side,arm,saved,grip}=limb;
    const {fast,gallop,angle,slip,jump,turn:steering}=pose;
    const front=side===bank;
    const take=smooth(q,front?.477:.481,front?.764:.805);
    const shorten=.039*steering*side;
    const low=.019*fast*cos(angle-.53);
    const extension=.351+.076*fast+.058*gallop+.079*jump+.026*slip;
    point.set(front?.099:-.318,front?1.663:1.645,bank*.142);
    reach.set(extension-shorten,1.972+low-.011*fast+.056*jump,side*(.181+.041*fast));
    point.lerp(reach,take);
    if(!front)point.y+=.262*sin(PI*take);
    point.applyMatrix4(localSeat);
    const force=weight*smooth(q,.019,.181);
    if(force<.001)return;
    if(force<1)for(let i=0;i<arm.length;i++)saved[i].copy(arm[i].quaternion);
    thumb.set(0,1,.243).normalize();
    direction.set(-sign*.193,-.462,1);
    grip(point,thumb,direction,.981,sign*.752,-1,-.637);
    if(force<1)for(let i=0;i<arm.length;i++)arm[i].quaternion.slerp(saved[i],1-force);
    grips[side<0?0:1].copy(point).applyMatrix4(model.matrixWorld).applyMatrix4(rootInverse);
  }
  function place(q,bank,ground) {
    if(q<=0)return;
    const {pose}=horse.motion;
    const {active,angle,fast,turn:steering,gallop,jump,roll,tilt,pitch,seat,slip}=pose;
    const weight=smooth(q,0,.129),settle=smooth(q,.757,1);
    const support=smooth(q,.124,.419)*(1-smooth(q,.614,.968));
    rider.prepare();
    worldSeat.multiplyMatrices(horse.root.matrixWorld,pose.barrel);
    rootInverse.copy(horse.root.matrixWorld).invert();
    incoming.setFromRotationMatrix(worldSeat).invert();
    const stand=pivot.copy(ground).applyMatrix4(inverse.copy(worldSeat).invert());
    curve(hip,HIP_PATH,q,bank,stand.y*(1-smooth(q,.25,.562)));
    const adjust=1-smooth(q,.083,.449);
    hip.x+=(stand.x-BOARD.fore)*adjust;
    hip.z+=(stand.z-bank*BOARD.side)*adjust;
    hip.y+=seat*settle;
    hip.x+=settle*(.014*active*cos(angle-.31)+.043*fast+.024*jump);
    hip.z+=settle*(.018*steering*active);
    hip.applyMatrix4(worldSeat);
    pelvis.getWorldPosition(base);
    model.position.addScaledVector(offset.subVectors(hip,base),weight);
    const lean=.086+.158*fast+.13*gallop+.16*jump+.063*slip+.636*support;
    const sway=.087*steering*active-.212*bank*support;
    pelvis.rotateX(weight*(-.856*(tilt+pitch)+.063*lean+.432*support));
    pelvis.rotateZ(weight*(roll+.024*steering));
    spine.rotateX(weight*lean*.491);back.rotateX(weight*lean*.392);
    spine.rotateZ(weight*sway);
    neck.rotateX(weight*(-.678*lean+.289*(tilt+pitch)));
    head.rotateX(weight*(-.271*lean-.072*fast+.054*support));
    head.rotateY(weight*(-.213*steering-.352*clamp(angleGap(world.actor.yaw,world.actor.heading),-1,1)));
    head.rotateZ(weight*(-.59*roll-.44*sway));
    model.updateMatrixWorld(true);
    localSeat.multiplyMatrices(inverse.copy(model.matrixWorld).invert(),worldSeat);
    frame.setFromRotationMatrix(localSeat);
    const gripWeight=smooth(q,.576,.853);
    for(const limb of limbs) {
      legs(limb,q,bank,stand.y,weight,jump);
      arms(limb,q,bank,pose,weight);
    }
    if(gripWeight>0)horse.reins(pose,grips,gripWeight);
  }
  return {place,release:rider.release,grips};
}
