import {Euler,Matrix4,Quaternion,Vector3} from 'three';
import {angleGap,clamp,ease,mix,smooth,TAU} from './field.js';
import {BONES,FORE,HIND,NAPE,POLL,TRACK,firstBone} from './horse-skin.js';

// Footfall times are unwrapped, relative to the leading left fore. At a
// walk they form a four-beat lateral sequence. At trot the two diagonal
// pairs land together. The canter has a diagonal middle beat which splits
// in two as the horse stretches out into a four-beat gallop.
export const GAITS=[
  {name:'Walk',speed:1.93,stride:1.648,duty:.629,lift:.148,beats:[0,.5,-.25,.25]},
  {name:'Trot',speed:3.87,stride:2.538,duty:.393,lift:.236,beats:[0,.5,-.5,0]},
  {name:'Canter',speed:5.85,stride:3.538,duty:.297,lift:.283,beats:[0,.771,-.229,-.448]},
  {name:'Gallop',speed:9.56,stride:4.686,duty:.224,lift:.343,beats:[0,.847,-.367,-.531]}
];
const REST=0,FETLOCK=3;
const EPS=.0005;
const POSTURE={rest:-.106,reach:-.041,crown:.031,jawScale:.951};
const sine=Math.sin,cosine=Math.cos;
const vector=(...args)=>new Vector3(...args);
const unit=vector(1,1,1),offset=vector();
const roll=new Euler(0,0,0,'YZX'),quat=new Quaternion(),current=vector();
const local=new Matrix4(),inverse=new Matrix4(),target=vector();
const line=vector(),lateral=vector(),dir=vector();
const rootPivot=vector(0,1.203,0),joint=vector(...NAPE),poll=vector(...POLL);
function turn(matrix,around,x,y,z,heave=0,slide=0) {
  matrix.makeRotationFromEuler(roll.set(x,y,z));
  offset.copy(around).applyMatrix4(matrix);
  offset.subVectors(around,offset);
  offset.y+=heave;
  offset.z+=slide;
  matrix.setPosition(offset);
}
function transform(matrix,at,from,to,restAxis) {
  quat.setFromUnitVectors(restAxis,current.subVectors(to,at).normalize());
  offset.copy(from).applyQuaternion(quat);
  matrix.compose(offset.subVectors(at,offset),quat,unit);
}
function limb(index) {
  const front=index<2,side=index%2?1:-1;
  const z=side*TRACK[front?0:1];
  const rest=(front?FORE:HIND).map(([x,y])=>vector(x,y,z));
  const axis=rest.slice(1).map((p,i)=>p.clone().sub(rest[i]));
  const lengths=axis.map(v=>v.length());
  for(const v of axis)v.normalize();
  return {index,front,side,z,rest,axis,lengths,points:rest.map(p=>p.clone()),pin:vector(),ground:vector(),
    plant:false,height:0,incline:0,camber:0,lockedPitch:0,surface:'',phase:0,beat:GAITS[0].beats[index],lift:0,tip:0,hit:false,pinned:false};
}
function jointPoint(out,a,b,distance,angle,sign) {
  // The joint stays in an almost sagittal plane. Project its anatomical
  // bend direction before rotating, even on a corner or a transverse grade.
  line.subVectors(b,a).normalize();
  lateral.set(sign,0,0);
  lateral.addScaledVector(line,-lateral.dot(line));
  if(lateral.lengthSq()<1e-7)lateral.set(0,sign,0);
  lateral.normalize();
  out.copy(a).addScaledVector(line,distance*cosine(angle)).addScaledVector(lateral,distance*sine(angle));
}
// Three anatomical links. Select the stifle/elbow angle within a reachable
// interval, then solve the lower triangle exactly. Neither segment stretching
// nor independently translated upper-leg meshes are needed.
function solve(leg,foot,matrix,swing,matrices) {
  const [a,b,c]=leg.lengths;
  const {front,points,rest,axis}=leg;
  const [top,elbow,knee,pastern]=points;
  const restAnchor=rest[REST];
  top.copy(restAnchor).applyMatrix4(matrix);
  const advance=clamp((foot.x-rest[FETLOCK].x)/.608,-1,1);
  top.x+=advance*(front?.111:.071);
  top.y+=.017*swing;
  const max=a+b+c-.008;
  pastern.copy(foot);
  const gap=top.distanceTo(pastern);
  if(gap>max)top.lerp(pastern,(gap-max)/gap);
  const d=top.distanceTo(pastern);
  const maxFold=Math.acos(clamp((a*a+d*d-(b+c-.004)**2)/(2*a*d),-1,1));
  const minFold=Math.acos(clamp((a*a+d*d-(Math.abs(b-c)+.006)**2)/(2*a*d),-1,1));
  const bias=front?.557+.459*swing:.72+.28*swing;
  const angle=clamp(bias,minFold,maxFold*.974);
  jointPoint(elbow,top,pastern,a,angle,front?-1:1);
  const reach=elbow.distanceTo(pastern);
  const lower=Math.acos(clamp((b*b+reach*reach-c*c)/(2*b*reach),-1,1));
  jointPoint(knee,elbow,pastern,b,lower,front?1:-1);
  const start=firstBone(leg.index);
  for(let i=0;i<3;i++)transform(matrices[start+i],points[i],rest[i],points[i+1],axis[i]);
  const hoof=matrices[start+3];
  hoof.makeRotationZ(leg.tip);
  // The shoe's transverse axis follows the crossfall as well as the grade.
  if(leg.camber)hoof.multiply(local.makeRotationX(leg.camber));
  offset.copy(rest[FETLOCK]).applyMatrix4(hoof);
  hoof.setPosition(offset.subVectors(pastern,offset));
}

function motionProfile(profile,pace) {
  let level=0;
  while(level<GAITS.length-2&&pace>GAITS[level+1].speed)level++;
  const from=GAITS[level],to=GAITS[level+1];
  const t=smooth(pace,from.speed,to.speed);
  profile.name=(t<.5?from:to).name;
  profile.stride=mix(from.stride,to.stride,t)*mix(.677,1,smooth(pace,.31,1.877));
  profile.duty=mix(from.duty,to.duty,t);
  profile.lift=mix(from.lift,to.lift,t);
  for(let i=0;i<4;i++)profile.beats[i]=mix(from.beats[i],to.beats[i],t);
}
// Project the fetlock onto the actual supporting triangle. Its normal
// gives the pitch of the iron, independent of the slower body pitch.
function planeAt(contact,foot,root,leg,slope) {
  const sample=target.set(foot.x,0,foot.z).applyMatrix4(root.matrixWorld);
  const floor=contact?.ground(sample.x,sample.z,sample.y,.281,.424);
  leg.incline=leg.camber=0;
  if(floor==null)return 0;
  const normal=contact.hit.normal,axes=root.matrixWorld.elements;
  const forward=normal.x*axes[0]+normal.y*axes[1]+normal.z*axes[2];
  const up=normal.x*axes[4]+normal.y*axes[5]+normal.z*axes[6];
  const horizontal=normal.x*axes[8]+normal.y*axes[9]+normal.z*axes[10];
  const angle=Math.atan2(-forward,up);
  leg.incline=clamp(slope+angle,-.651,.651)-slope;
  leg.camber=clamp(Math.atan2(horizontal,Math.hypot(forward,up)),-.61,.61);
  return clamp((floor-sample.y)*normal.y/Math.max(up,.39),-.188,.193);
}
export function gaits(bones) {
  const matrices=bones.map(bone=>bone.matrix);
  const legs=Array.from({length:4},(_,i)=>limb(i));
  const profile={name:'Walk',beats:[0,0,0,0],stride:0,duty:0,lift:0};
  const pose={barrel:matrices[BONES.barrel],crest:matrices[BONES.crest],skull:matrices[BONES.skull],
    matrices,profile,legs,cycle:0,active:0,fast:0,trot:0,gallop:0,pace:0,bob:0,roll:0,pitch:0,jump:0,tilt:0,
    turn:0,seat:0,travel:0,slip:0,angle:0};
  let sign=1,last=0;
  function reset() {
    for(const leg of legs) {
      leg.plant=leg.pinned=false;
      leg.beat=GAITS[0].beats[leg.index];
      leg.phase=0;
    }
    pose.cycle=pose.active=pose.travel=pose.turn=pose.slip=0;
    sign=1;last=0;
  }
  function sample(root,contact,t,dt,speed,distance,turning,slope,air=0,hoof=null) {
    const pace=Math.abs(speed);
    pose.pace=pace;pose.tilt=slope;pose.turn=turning;
    motionProfile(profile,pace);
    const active=pose.active=ease(pose.active,smooth(pace,.018,1.203),pace>last?7:9,dt);
    if(speed>.051)sign=1;else if(speed<-.051)sign=-1;
    const trot=pose.trot=smooth(pace,1.963,3.731);
    const fast=pose.fast=smooth(pace,3.963,5.686);
    const gallop=pose.gallop=smooth(pace,5.983,9.317);
    const jump=pose.jump=sine(Math.PI*air);
    const accel=dt>0?clamp((pace-last)/dt,-8,8):0;
    pose.slip=ease(pose.slip,accel/8,6,dt);
    last=pace;
    pose.travel+=distance;
    pose.cycle=(pose.cycle+distance/profile.stride)%1;
    const angle=pose.angle=pose.cycle*TAU;
    const breathing=sine(t*1.792)*.0043;
    const rhythm=cosine(2*angle-.4);
    const walk=-.011*rhythm;
    const trotRise=-.029*cosine(2*angle-1.454)-.009;
    const canter=-.023-.039*cosine(angle+1.209)+.011*rhythm;
    const gallopRise=-.039-.059*cosine(angle+1.116)+.016*rhythm;
    const bob=pose.bob=breathing+active*mix(mix(walk,trotRise,trot),mix(canter,gallopRise,gallop),fast);
    const sway=active*(.027-.017*trot)*sine(angle+.711);
    pose.roll=sway+.074*turning*active*(.371+.629*fast);
    pose.pitch=.003*sine(t*1.32)+active*mix(.013*sine(2*angle),.064*sine(angle-.602),fast)
      +.129*jump*cosine(air*Math.PI)+.014*pose.slip;
    turn(pose.barrel,rootPivot,pose.roll,0,pose.pitch,bob,sway*.417);
    // Forward reach and recovery of the neck are out of phase with the
    // shoulders. A slight independent scan and a lowered muzzle at rest.
    const watch=.074*sine(t*.85)*(1-active);
    const nod=.034*sine(t*1.353)*(1-active)+active*mix(.061*sine(2*angle-.24),.093*sine(angle-1.328),fast);
    const stretch=mix(POSTURE.rest,POSTURE.reach,active);
    turn(local,joint,.028*turning,-turning*.128+watch,nod+stretch-.091*fast-.082*jump);
    pose.crest.multiplyMatrices(pose.barrel,local);
    turn(local,poll,-.026*turning,.52*watch,POSTURE.crown-nod*.474-.034*sine(t*1.518)+.061*fast);
    // The poll is the fixed point of facial proportions. Every bridle
    // fitting, eyelid and the two rein anchors inherit this same matrix.
    local.scale(offset.setScalar(POSTURE.jawScale));
    local.setPosition(0,0,0);
    offset.copy(poll).applyMatrix4(local);
    local.setPosition(offset.subVectors(poll,offset));
    pose.skull.multiplyMatrices(pose.crest,local);
    pose.seat=active*mix(.006*sine(angle),.049*(.5-.5*cosine(2*angle+1.236)),trot)*(1-fast)
      +fast*(.036+.029*sine(angle+1.438))+.064*jump;
    root.updateWorldMatrix(true,false);
    inverse.copy(root.matrixWorld).invert();
    const {duty,stride}=profile;
    for(const leg of legs) {
      const {index,front,rest,z}=leg;
      // Limit beat migration during transitions so a planted leg cannot
      // suddenly appear at the other end of a stride.
      const prior=leg.phase;
      const error=angleGap(leg.beat*TAU,profile.beats[index]*TAU)/TAU;
      const step=dt*(leg.plant?.246:.888);
      leg.beat+=clamp(error,-step,step);
      const phase=leg.phase=(pose.cycle-leg.beat+8)%1;
      const hit=leg.hit=phase<prior-.47&&active>.257&&!jump;
      const onGround=phase<duty&&jump<.006;
      const flight=clamp((phase-duty)/(1-duty));
      const extension=sine(Math.PI*flight)**2;
      const swing=active*extension;
      const travel=sign*active*stride*(.5*duty-phase+smooth(flight));
      const lift=leg.lift=profile.lift*swing*(front?1:.816);
      const point=leg.ground;
      const stance=(1-active)*leg.side*(front?-.08:.107);
      point.set(rest[FETLOCK].x+travel+stance,0,z);
      point.x+=jump*(front?-.249:.174);
      if(jump>.018)leg.incline=leg.camber=0;
      const stepHeight=leg.height=jump>.018?0:planeAt(contact,point,root,leg,slope);
      leg.surface=contact?.lastGround?.slot??'';
      // Toe folds during breakover, straightens before contact. The heel
      // follows the ground plane so the complete hoof rests on a slope.
      const planted=onGround&&active>.414;
      if(!planted||!leg.pinned||hit)leg.lockedPitch=leg.incline+slope;
      const pitch=leg.lockedPitch-slope;
      const fold=active*(front?-1.047:-.783)*extension*(1.197-.597*flight)-jump*(front?.865:.563);
      leg.tip=pitch+fold;
      const support=(.18*cosine(fold)-.151*sine(fold))/Math.max(.766,cosine(pitch)*cosine(leg.camber));
      point.y=support+stepHeight+lift+jump*(front?.274:.169);
      if(planted) {
        if(!leg.pinned||hit)leg.pin.copy(point).applyMatrix4(root.matrixWorld);
        current.copy(leg.pin).applyMatrix4(inverse);
        const delta=dir.subVectors(current,point);
        const limit=.155;
        if(delta.lengthSq()>limit*limit) {
          point.addScaledVector(delta,limit/delta.length());
          leg.pin.copy(point).applyMatrix4(root.matrixWorld);
        } else point.copy(current);
        point.z=clamp(point.z,z-.102,z+.102);
        leg.pinned=true;
      } else leg.pinned=false;
      solve(leg,point,pose.barrel,swing+jump*.638,matrices);
      if(hit&&hoof)hoof(index,pace);
      leg.plant=onGround;
    }
    for(const bone of bones)bone.matrixWorldNeedsUpdate=true;
    return pose;
  }
  return {pose,sample,reset};
}
