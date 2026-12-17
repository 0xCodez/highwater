import {Matrix4,Euler,Quaternion,Vector3} from 'three';
import {clamp,DEG,vec} from './field.js';

const origin=new Vector3(),scale=new Vector3(),rotation=new Quaternion();
const euler=new Euler(0,0,0,'YZX');
const transform=new Matrix4();

// Match the scene bank's metre grid and field angles. Course is in radians,
// pitch/roll in radians. The file axes are east, south, up.
export function frame(matrix,x,z,y,course=0,pitch=0,roll=0,size=1) {
  rotation.setFromEuler(euler.set(roll,-course,pitch));
  return matrix.compose(origin.set(x,y,z),rotation,scale.setScalar(size));
}

export function shift(matrix,dx=0,dz=0,dy=0) {
  matrix.elements[12]+=dx;
  matrix.elements[13]+=dy;
  matrix.elements[14]+=dz;
  return matrix;
}

export const pitch=(matrix,angle)=>matrix.multiply(transform.makeRotationZ(angle));
export const roll=(matrix,angle)=>matrix.multiply(transform.makeRotationX(angle));
export const turn=(matrix,angle)=>matrix.multiply(transform.makeRotationY(-angle));
export const stretch=(matrix,x,y,z)=>matrix.scale(scale.set(x,y,z));

export function originOf(scenery,name) {
  const row=scenery.moving.get(name)?.[0];
  if(!row)return null;
  return vec(row.placements);
}

// Smooth acceleration, constant velocity through the middle of each run,
// and a symmetric stop with continuous acceleration.
export function railCurve(t,edge=.168) {
  const progress=clamp(t);
  const side=Math.min(progress,1-progress),u=side/edge;
  const distance=side>edge?side-.5*edge:edge*u*u*u*(1-.5*u);
  return progress<.5?distance/(1-edge):1-distance/(1-edge);
}

export const command=(name,invoke,extra=false)=>({
  name,key:extra?'X':'E',action:extra?'extra':'use',invoke
});

// The traveller may look independently while moving in a vehicle.
// Carry the view by the change in heading, preserving any free look.
export function steer(actor,yaw) {
  const delta=yaw-actor.yaw;
  actor.direction+=delta;
  actor.heading+=delta;
  actor.yaw=yaw;
}

export function face(actor,yaw,pitchDegrees) {
  actor.direction=actor.heading=actor.yaw=yaw;
  actor.pitch=actor.tilt=pitchDegrees*DEG;
}
