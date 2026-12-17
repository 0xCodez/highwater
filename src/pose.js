import {Vector3,Quaternion} from 'three';
import {clamp} from './field.js';
const pivot=new Vector3(),current=new Vector3(),destination=new Vector3();
const local=new Quaternion(),rotation=new Quaternion(),inParent=new Quaternion();
const start=new Vector3(),pole=new Vector3(),bend=new Vector3(),end=new Vector3(),line=new Vector3();

export function swing(bone,child,target,weight) {
  bone.getWorldPosition(pivot);
  child.getWorldPosition(current);
  current.sub(pivot).normalize();
  destination.subVectors(target,pivot).normalize();
  rotation.setFromUnitVectors(current,destination);
  bone.getWorldQuaternion(local);
  bone.parent.getWorldQuaternion(inParent).invert();
  inParent.multiply(rotation).multiply(local);
  bone.quaternion.slerp(inParent,weight);
  bone.updateWorldMatrix(false,false);
}

// A two-segment solve in world space. Wrist and ankle targets are expressed in
// the actor frame so weights work for both a moving mount and a planted foot.
export function limb(rig,type,side) {
  const suffix=side<0?'_r':'_l',leg=type==='leg';
  const parts=leg?['thigh','calf','foot']:['upperarm','lowerarm','hand'];
  const [root,mid,tip]=parts.map(name=>rig.model.getObjectByName(name+suffix));
  return function(x,y,z,weight,guideX,guideY,guideZ) {
    if(weight<.001)return;
    const model=rig.model;
    const a=mid.position.length()*model.scale.y,b=tip.position.length()*model.scale.y;
    root.getWorldPosition(start);
    end.set(x,y,z).applyMatrix4(model.matrixWorld);
    line.subVectors(end,start);
    const distance=clamp(line.length(),Math.abs(a-b)+.0004,a+b-.0011);
    line.normalize();
    const along=(a*a-b*b+distance*distance)/(2*distance);
    const outside=Math.sqrt(Math.max(.0,a*a-along*along));
    pole.set(guideX,guideY,guideZ).applyQuaternion(model.quaternion);
    pole.addScaledVector(line,-pole.dot(line)).normalize();
    bend.copy(start).addScaledVector(line,along).addScaledVector(pole,outside);
    swing(root,mid,bend,weight);swing(mid,tip,end,weight);
  };
}

// Restore the animation pose before sampling the next time. Paused, looping
// glTF actions may skip equal keys, so edits may never carry over between frames.
export function posing(rig) {
  const bones=[];
  rig.model.traverse(bone=>{
    if(bone.isBone)bones.push({bone,rotation:bone.quaternion.clone(),position:bone.position.clone()});
  });
  const left=limb(rig,'arm',1),right=limb(rig,'arm',-1);
  const legs=[limb(rig,'leg',-1),limb(rig,'leg',1)];
  let active=false;
  function prepare() {
    if(active)return;
    for(const {bone,rotation,position} of bones){rotation.copy(bone.quaternion);position.copy(bone.position)}
    active=true;
    rig.model.updateMatrixWorld(true);
  }
  function release() {
    if(!active)return;
    for(const {bone,rotation,position} of bones){bone.quaternion.copy(rotation);bone.position.copy(position)}
    active=false;
  }
  return {right,left,legs,prepare,release};
}
