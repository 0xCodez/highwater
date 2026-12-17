import {Quaternion,Vector3} from 'three';
import {ease,mix,smooth,TAU} from './field.js';
import {posing} from './pose.js';

const FACE=new Vector3(1,0,0);
const TORSO=new Vector3(0,0,1);
const axis=new Vector3(),twist=new Quaternion(),local=new Quaternion();
const MOTION={float:1.266,stroke:1.18,dip:.047,turn:.059,head:.61,blend:12};
const stride=.62;
export function waterMotion(world) {
  const {actor,cast}=world;
  const rig=cast.lead;
  const pose=posing(rig);
  const torso=rig.model.getObjectByName('spine_01');
  const neck=rig.model.getObjectByName('neck_01')??rig.head;
  const shins=pose.legs;
  let active=false,phase=0,weight=0;
  function release() {
    if(!active)return;
    pose.release();
    active=false;
  }
  function lift(bone,radians) {
    axis.copy(FACE).applyQuaternion(rig.model.quaternion);
    bone.parent.getWorldQuaternion(local);
    axis.applyQuaternion(local.invert());
    bone.quaternion.premultiply(twist.setFromAxisAngle(axis,radians));
  }
  function poseInWater(dt,t) {
    const onFoot=!world.ride.active&&!world.events.vehicle;
    const moving=smooth(actor.pace,.036,1.55);
    const extent=onFoot&&actor.wet?smooth(actor.depth,.88,1.205):0;
    weight=dt?ease(weight,extent,MOTION.blend,dt):extent;
    if(!rig.model.visible||weight<.003||!onFoot||!actor.wet)return;
    pose.prepare();active=true;
    const cycle=mix(.58,MOTION.stroke,moving);
    phase=(dt?phase+cycle*dt:t*cycle)%1;
    const wave=TAU*phase;
    const gather=(.5-.5*Math.cos(wave));
    const pull=Math.sin(wave);
    const angle=(.116+.653*moving+.05*pull)*weight;
    const model=rig.model;
    // Tilt around the upper chest, keeping the mouth above the water. The
    // root below it follows the same arc, so shoulders stay on the stroke.
    model.rotateX(angle);
    model.rotateOnAxis(TORSO,MOTION.turn*pull*weight);
    model.position.y+=MOTION.float*(1-Math.cos(angle))+
      (MOTION.dip*pull+.016*Math.sin(t*2.46))*weight;
    const horizontal=-MOTION.float*Math.sin(angle);
    model.position.x+=horizontal*Math.cos(actor.yaw);
    model.position.z+=horizontal*Math.sin(actor.yaw);
    model.updateMatrixWorld(true);
    if(torso)lift(torso,-angle*.18);
    lift(neck,-angle*MOTION.head);
    model.updateMatrixWorld(true);
    // A frog kick and a linked two-hand scull, with a shallow glide
    // between pulls. The two hands cross the water on opposite arcs.
    for(let i=0;i<2;i++) {
      const sign=i?-1:1;
      const sweep=i?pose.right:pose.left;
      const extend=.5+.5*Math.cos(wave+.39);
      sweep(sign*(.236+.373*gather),1.208+.135*moving+.093*pull,
        .076+stride*extend,weight,sign,-.51,-.78);
      const flex=.5-.5*Math.cos(wave-.88);
      shins[i](sign*-(.127+.19*flex),.114+.249*flex,-.052-.24*flex,
        weight,-sign,.22,1);
    }
  }
  return {before:release,after:poseInWater,reset(){release();phase=weight=0}};
}
