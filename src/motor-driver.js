import {Matrix4,Quaternion,Vector3} from 'three';
import {clamp,DEG,smooth} from './field.js';
import {posing} from './pose.js';
import {handRig} from './combat-grip.js';
import {CAB} from './motor-cab.js';

const across=new Vector3(1,0,0),sideAxis=new Vector3(0,0,1);
const turnToSeat=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),Math.PI*.5);
const grip=new Vector3(),tangent=new Vector3(),extension=new Vector3();
const orientation=new Quaternion(),seat=new Vector3(),baseSeat=new Vector3();
const wheel=new Matrix4(),driverInverse=new Matrix4();
const holdAngle=14*DEG;

// Use the actual traveller skeleton in both cameras. The first-person near
// plane is just in front of the eyes. Only the head must leave the eye ray.
export function driver(world) {
  const rig=world.cast.lead,body=rig.model;
  const pose=posing(rig);
  const grips=[handRig(body,-1,pose.right),handRig(body,1,pose.left)];
  const headScale=rig.head.scale.clone();
  const base=body.quaternion.clone();
  let seated=false;
  function release() {
    if(!seated)return;
    pose.release();rig.head.scale.copy(headScale);
    body.quaternion.copy(base);
    seated=false;
  }
  function mount(unit,v,weight,cockpit) {
    if(weight<.001||!body.visible)return;
    seated=true;
    base.copy(body.quaternion);
    const {suspension,steering}=unit;
    const basis=suspension.matrixWorld;
    seat.copy(CAB.hip).applyMatrix4(basis);
    orientation.setFromRotationMatrix(basis).multiply(turnToSeat);
    // actor.pos already follows the step up through the open door. Blend in
    // only the suspension's movement as the driver settles onto the cushion.
    baseSeat.copy(CAB.hip).applyMatrix4(v.matrix);
    body.position.copy(world.actor.pos).addScaledVector(seat.sub(baseSeat),weight);
    body.quaternion.slerp(orientation,weight);
    pose.prepare();
    if(cockpit)rig.head.scale.setScalar(.001);
    driverInverse.copy(body.matrixWorld).invert();
    wheel.multiplyMatrices(driverInverse,steering.matrixWorld);
    const pedal=clamp(Math.abs(v.throttle));
    const gripWeight=smooth(weight,.12,.89);
    for(let i=0;i<2;i++) {
      const sign=i===0?-1:1;
      const step=sign<0?(v.braking?.019:.05*pedal):0;
      pose.legs[i](.145*sign,.661-step,.491+step,weight,sign*.143,.81,.791);
      // The axis points towards the thumb. The wrist offset is supplied
      // by the same measured palm frame as the carriage reins.
      grip.set(0,Math.sin(holdAngle)*CAB.radius,-sign*Math.cos(holdAngle)*CAB.radius).applyMatrix4(wheel);
      tangent.set(0,Math.cos(holdAngle),sign*Math.sin(holdAngle)).transformDirection(wheel);
      extension.copy(across).transformDirection(wheel).lerp(sideAxis,.48).normalize();
      if(gripWeight<.995) {
        const arm=sign<0?pose.right:pose.left;
        arm(grip.x,grip.y,grip.z-.087,gripWeight,sign*.67,-1,-.31);
      } else {
        grips[i](grip,tangent,extension,1,sign*.67,-1,-.31);
      }
    }
  }
  return {release,mount};
}
