import {Vector3,Quaternion} from 'three';
import {handRig} from './combat-grip.js';
import {mix,smooth,TAU} from './field.js';
import {posing,swing} from './pose.js';

const ANKLE=.0975,TOE=.0315,INSTEP=.138;
const BACK=.174,HEIGHT=.548;
const RIGHT=new Vector3(1,0,0),UP=new Vector3(0,1,0),FORWARD=new Vector3(0,0,1);
const local=new Vector3(),worldPoint=new Vector3(),axis=new Vector3(),guide=new Vector3();
const origin=new Vector3(),goal=new Vector3(),toe=new Vector3(),hand=new Vector3();
const gripAxis=new Vector3(),direction=new Vector3();
const rotation=new Quaternion(),parent=new Quaternion();
function pivot(model,bone,line,angle) {
  bone.parent.getWorldQuaternion(parent).invert();
  axis.copy(line).applyQuaternion(model.quaternion).applyQuaternion(parent);
  bone.quaternion.premultiply(rotation.setFromAxisAngle(axis,angle));
  bone.updateWorldMatrix(false,false);
}

// The traveller keeps the ordinary run, backpack and hand skeleton. The
// solver moves its root only for drawing. The walker's ground anchor remains
// in the aisle and can be restored immediately on a warp or interruption.
export function sitting(rig) {
  const {model,head}=rig;
  const frame=posing(rig),bone=name=>model.getObjectByName(name);
  const pelvis=bone('pelvis'),waist=bone('spine_01'),ribs=bone('spine_02'),chest=bone('spine_03');
  const neck=bone('neck_01');
  const before=model.position.clone(),headScale=head.scale.clone();
  const arms=[-1,1].map((side,i)=>{
    const suffix=side<0?'_r':'_l',joint=name=>bone(name+suffix);
    const hold=handRig(model,side,side<0?frame.right:frame.left);
    const joints=[];
    joint('upperarm').traverse(part=>{
      if(part.isBone)joints.push({bone:part,rest:part.quaternion.clone()});
    });
    return {side,joints,hold,solve:frame.legs[i],heel:joint('foot'),toes:joint('ball'),
      knee:joint('calf'),rotation:new Quaternion(),start:new Vector3()};
  });
  let seated=false;
  function release() {
    if(!seated)return;
    frame.release();
    model.position.copy(before);
    head.scale.copy(headScale);
    seated=false;
  }
  function mount(depth,progress,time,focus,cockpit) {
    if(progress<=0||!model.visible)return;
    frame.prepare();
    before.copy(model.position);
    seated=true;
    // Set the boots before lowering the pelvis. The right foot takes a
    // half-step back. The left foot then supports the weight on the way up.
    for(const arm of arms) {
      model.worldToLocal(arm.heel.getWorldPosition(arm.start));
      arm.heel.getWorldQuaternion(arm.rotation);
    }
    const sit=smooth(progress,.13,.926);
    const recline=smooth(progress,.691,1);
    const loading=Math.sin(Math.PI*smooth(progress,.047,1));
    const breath=Math.sin(time*TAU/4.92)*recline;
    const glance=clampGlance(time,focus)*recline;
    const stepBack=smooth(progress,.023,.91);
    model.worldToLocal(pelvis.getWorldPosition(origin));
    goal.set(-.014*recline,HEIGHT-.012*loading+breath*.0013,BACK-depth);
    local.set(-origin.x*stepBack+goal.x,(goal.y-origin.y)*sit,(goal.z-origin.z)*stepBack);
    model.position.add(local.applyQuaternion(model.quaternion));
    model.updateMatrixWorld(true);
    const bend=.616*loading+.218*recline;
    pivot(model,waist,RIGHT,bend*.56);
    pivot(model,ribs,RIGHT,bend*.278+.012*breath);
    pivot(model,chest,RIGHT,bend*.162+.013*breath);
    pivot(model,chest,UP,glance*.184);
    pivot(model,ribs,FORWARD,.018*recline+.009*breath);
    pivot(model,neck,RIGHT,-bend*.268);
    pivot(model,head,RIGHT,-bend*.471+.037*recline+.014*breath);
    pivot(model,head,UP,glance*.692);
    pivot(model,head,FORWARD,-.017*recline);
    if(cockpit)head.scale.setScalar(.001);
    for(const arm of arms) {
      const {side,solve,heel,toes,knee}=arm;
      const right=side<0;
      const foot=right?smooth(progress,0,.314):smooth(progress,.095,.401);
      const lift=.039*Math.sin(foot*Math.PI);
      const stride=right?.568:.704;
      // Capture the ankle from the incoming clip. Express the new endpoint
      // in the lowered rig frame while preserving its world floor height.
      goal.set(side*.151,ANKLE+lift,stride-depth).lerp(arm.start,1-foot);
      worldPoint.copy(goal).applyQuaternion(model.quaternion).add(before);
      model.worldToLocal(goal.copy(worldPoint));
      solve(goal.x,goal.y,goal.z,smooth(progress,0,.145),side*.121,.052,1);
      heel.parent.getWorldQuaternion(parent).invert();
      heel.quaternion.copy(parent).multiply(arm.rotation);
      toe.set(side*(right?.029:.039),TOE-ANKLE,INSTEP).add(goal);
      swing(heel,toes,toe.applyMatrix4(model.matrixWorld),foot);
      const grip=smooth(progress,right?.12:.177,right?.581:.68);
      if(grip<.001)continue;
      // Use actual knee positions after solving the legs. Spread the
      // thumbs inward and let the fingertips relax over the trouser seam.
      hand.copy(model.worldToLocal(knee.getWorldPosition(guide)));
      hand.x+=side*(right?.018:.015);
      hand.y+=(right?.081:.087)+.002*breath*side+.057*(1-grip);
      hand.z-=right?.031:.053;
      gripAxis.set(-side,right?.147:.211,-.14).normalize();
      direction.set(-side*.163,-.136,1).normalize();
      for(const row of arm.joints)row.rest.copy(row.bone.quaternion);
      arm.hold(hand,gripAxis,direction,-.166+.038*Math.sin(time*1.01+side),side*.727,-.91,-.43);
      if(grip<1)for(const row of arm.joints)row.bone.quaternion.slerp(row.rest,1-grip);
    }
  }
  return {mount,release};
}
function clampGlance(time,focus) {
  const attention=Math.sin(time*.433+.7);
  const wander=.156*Math.sin(time*.8)+.239*attention**5;
  return mix(wander,Math.min(.83,Math.max(-.83,focus)),Math.min(.82,Math.abs(focus)));
}
