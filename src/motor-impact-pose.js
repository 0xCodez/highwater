import {Quaternion,Vector3} from 'three';
import {smooth} from './field.js';
import {posing,swing} from './pose.js';
import {orientation} from './motor-impact-fall.js';
import {pavement} from './motor-impact-shadow.js';

const turn=new Quaternion(),reach=new Vector3(),position=new Vector3(),wrist=new Vector3();
const root=new Vector3(),hip=new Vector3(),plant=new Vector3();
const pole=new Vector3(),sole=new Vector3(),toe=new Vector3();
const chains=[['neck_01','head'],...['l','r'].flatMap(side=>[
  ['thigh_'+side,'calf_'+side],['calf_'+side,'foot_'+side],['foot_'+side,'ball_'+side],
  ['upperarm_'+side,'lowerarm_'+side],['lowerarm_'+side,'hand_'+side]
])];

// Project the solved links back on the existing skin. Only rotate joints,
// never stretch a bone. The original outfit, face and accessories remain
// attached, and the slot can subsequently be reused by a standing person.
export function fallenPose(rig) {
  const {model}=rig;
  const pose=posing(rig),shade=pavement(model);
  const joint=name=>model.getObjectByName(name);
  const pelvis=joint('pelvis'),ribs=joint('spine_02'),neck=joint('neck_01');
  const segments=chains.map(([from,to])=>({parent:joint(from),tip:joint(to),to,standing:new Vector3()}));
  const hands=['l','r'].map(side=>({hand:joint('hand_'+side),finger:joint('middle_01_'+side),
    elbow:'lowerarm_'+side,palm:'hand_'+side}));
  const boots=['r','l'].map((side,i)=>({boot:joint('foot_'+side),ball:joint('ball_'+side),
    thigh:joint('thigh_'+side),knee:joint('calf_'+side),solve:pose.legs[i]}));
  const support=joint('upperarm_r');
  const ground={point:new Vector3(),normal:new Vector3()};
  function height(at) {
    const {point,normal}=ground;
    return point.y-((at.x-point.x)*normal.x+(at.z-point.z)*normal.z)/normal.y;
  }
  function plantBoots(scale) {
    for(const {boot,ball,thigh,knee,solve} of boots) {
      boot.getWorldPosition(sole);ball.getWorldPosition(toe);
      const lift=Math.max(height(sole)+.09*scale-sole.y,height(toe)+.041*scale-toe.y);
      if(lift<=.001)continue;
      knee.getWorldPosition(pole);
      pole.y=Math.max(pole.y,height(pole)+.096*scale);
      thigh.getWorldPosition(root);
      pole.sub(root).applyQuaternion(turn.copy(model.quaternion).invert());
      sole.y+=lift;toe.y+=lift;
      model.worldToLocal(sole);
      solve(sole.x,sole.y,sole.z,1,pole.x,pole.y,pole.z);
      swing(boot,ball,toe,1);
    }
  }
  function apply(fall,boxer) {
    const {up,joints}=fall;
    const prop=smooth(up,.016,.534),rise=smooth(up,.423,1);
    // Roll onto a bent knee, take weight through the front foot, then
    // straighten. The boxer supplies a planted two-link knee and ankle.
    if(up>0) {
      ground.point.copy(model.position);ground.normal.copy(joints.pelvis.surface);
      // Blend the spine into the crouch only as the shoulder leaves
      // the pavement. A full crouch here would bend the neck on frame one.
      boxer.pose({fall:1-rise,weight:prop*(1-smooth(rise,.41,.968)),ground});
    }
    pose.prepare();
    if(prop>=1) {
      plantBoots(fall.scale);
      shade.apply(fall);
      return;
    }
    if(prop>0) {
      pelvis.getWorldPosition(plant);
      for(const segment of segments)segment.tip.getWorldPosition(segment.standing);
    }
    orientation(joints,turn).multiply(fall.bias);
    model.quaternion.slerp(turn,1-prop);
    pelvis.getWorldPosition(root);
    hip.copy(joints.pelvis.at);
    // Sit up before transferring the pelvis onto the forward foot.
    // Lifting the hips and shoulders together makes a supine body bridge
    // on its heels without a supporting hand.
    if(prop>0)hip.lerp(plant,smooth(prop,.33,.98));
    model.position.add(hip.sub(root));
    model.updateMatrixWorld(true);
    if(prop>0) {
      neck.getWorldPosition(wrist);
      reach.set(0,0,.109*fall.scale*Math.sin(prop*Math.PI)).applyQuaternion(model.quaternion);
      swing(ribs,neck,wrist.add(reach),1);
    }
    for(const {parent,tip,to,standing} of segments) {
      const endpoint=joints[to];
      position.copy(endpoint.at);
      if(prop>0)position.lerp(standing,prop);
      // The head arcs with the chest as it rises. Interpolating its world
      // position for the entire turn would aim the neck through a shoulder.
      swing(parent,tip,position,to==='head'?1-smooth(up,.015,.146):1);
    }
    if(prop>0) {
      plantBoots(fall.scale);
      // Use the trailing hand as a brace while weight transfers to the
      // forward boot, then lift it before the torso leaves the crouch.
      const brace=smooth(up,.094,.261)*(1-smooth(up,.304,.49));
      if(brace>0) {
        support.getWorldPosition(reach);
        reach.y=height(reach)+.068*fall.scale;
        model.worldToLocal(reach);
        pose.right(reach.x,reach.y,reach.z,brace,-.64,-.54,-.46);
      }
    }
    for(const {hand,finger,palm,elbow} of hands) {
      const tip=joints[palm];
      hand.getWorldPosition(wrist);
      reach.subVectors(tip.at,joints[elbow].at).setLength(.156).add(wrist);
      reach.y=Math.max(tip.ground+.043,reach.y);
      swing(hand,finger,reach,1-prop);
    }
    shade.apply(fall);
  }
  return {apply,restore(){pose.release();shade.hide()}};
}
