// Visibility for the wing's shared passage. The two entrance openings are
// offset in x. Intersect the horizontal ray slopes through their jambs,
// then cull furniture farther inside against that interval and the lens.
import {Box3,Frustum,Matrix4,Vector3} from 'three';

const ENTRY=59.586,STREET=55.776,REAR=72.01,LOW=12.697;
const door=(x,z,r,h)=>new Box3(
  new Vector3(x-r,LOW-.08,z-.22),new Vector3(x+r,LOW+h,z+.22));
const rear=door(645.982,REAR,1.222,3.352);
export function aperture(plan) {
  const x=plan.origin[0];
  return {
    front:door(plan.street??x,STREET,2.195,3.721),
    inner:door(x,ENTRY-.167,1.927,4.726),
    left:-Infinity,right:Infinity,from:0,x:0,reflect:false
  };
}

export function sightlines(world) {
  const planes=new Frustum(),view=new Matrix4();
  const mirror=world.scene?.getObjectByName('Silvered washroom panel');
  const panel=mirror?new Box3().setFromObject(mirror):null;
  let eye,showGlass=false;
  function focus(){
    const camera=world.camera;
    eye=camera.position;
    if(eye.y<LOW-.53||eye.y>LOW+5.63||eye.z<30||eye.z>79.26||eye.x<594||eye.x>668)return false;
    planes.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    // A separate, asymmetric camera looks back through the washroom door.
    // Keep the original instances available when it can see the suite.
    showGlass=panel&&eye.distanceToSquared(mirror.position)<96&&planes.intersectsBox(panel);
    return true;
  }
  function narrow(slit,gate,z){
    if(z-eye.z<.23)return true;
    if(!planes.intersectsBox(gate))return false;
    const inverse=1/(z-eye.z);
    slit.left=Math.max(slit.left,(gate.min.x-eye.x)*inverse);
    slit.right=Math.min(slit.right,(gate.max.x-eye.x)*inverse);
    slit.from=z;
    return slit.left<slit.right;
  }
  function room(plan,slit){
    const dx=Math.abs(eye.x-plan.origin[0]);
    slit.left=-Infinity;slit.right=Infinity;slit.x=eye.x;slit.from=0;
    slit.reflect=showGlass&&(plan.bath||plan.rear);
    if(eye.z>REAR-.21){
      if(dx>4.517)return false;
      return plan.bath||plan.rear&&(showGlass||planes.intersectsBox(rear));
    }
    if(eye.z>=ENTRY-.14){
      if(dx>(plan.bath?5.802:plan.bounds[0]+.351))return false;
    } else {
      if(!narrow(slit,slit.front,STREET)||!narrow(slit,slit.inner,ENTRY-.149))return false;
    }
    return !plan.bath||narrow(slit,rear,REAR);
  }
  function visible(box,slit){
    if(slit.reflect)return true;
    if(!planes.intersectsBox(box))return false;
    if(!slit.from||box.min.z<slit.from)return true;
    const left=slit.left*((slit.left<0?box.max.z:box.min.z)-eye.z);
    const right=slit.right*((slit.right>0?box.max.z:box.min.z)-eye.z);
    return box.max.x-slit.x>=left&&box.min.x-slit.x<=right;
  }
  return {focus,room,visible};
}

// Every batch has fewer than 32 copies. Keep an immutable transform table,
// compacting only when membership changes. Retain the full bounding sphere
// for Three's own secondary view and for re-entering across a different door.
export function compact(mesh,boxes){
  const matrices=mesh.instanceMatrix.array.slice();
  let current=-1;
  mesh.computeBoundingSphere();
  return (view,slit)=>{
    let mask=0;
    for(let i=0;i<boxes.length;i++)if(view.visible(boxes[i],slit))mask|=1<<i;
    if(mask===current)return;
    current=mask;
    mesh.visible=!!mask;
    mesh.count=0;
    for(let i=0;i<boxes.length;i++)if(mask&(1<<i)){
      mesh.instanceMatrix.array.set(matrices.subarray(16*i,16*i+16),16*mesh.count++);
    }
    if(mesh.count)mesh.instanceMatrix.needsUpdate=true;
  };
}
