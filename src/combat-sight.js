import {Raycaster,Vector3} from 'three';

const OPTICS={barrel:.601,shell:1.396,eyeRadius:.116,faceDepth:.247,minRange:.034,near:.009};
const offset=new Vector3(),axis=new Vector3();
const local=new Vector3();

// Sweep a finite line, returning a world point on the first solid surface.
// The contact grid covers hills, the arena and buildings. It deliberately
// excludes the traveller, companions, decorative foliage and particle meshes.
export function stopAtCover(contact,from,to) {
  const length=axis.subVectors(to,from).length();
  if(length<OPTICS.near)return false;
  axis.multiplyScalar(1/length);
  const depth=contact.sight(from,axis,length);
  if(depth==null||depth>=length)return false;
  to.copy(from).addScaledVector(axis,depth);
  return true;
}

// Patrol and street targets are owned by their own simulation. Capture an
// identity when the projectile leaves, never search again at impact.
export function targetPerson(world,from,unit,limit) {
  const hit=world.watch?.targetRay?.(from,unit,limit);
  if(!hit||!Number.isFinite(hit.distance)||hit.distance<=0||hit.distance>limit)return null;
  return hit;
}

// Pick from the centre pixel, including the moving vanes and the shield.
// Mesh.raycast doesn't check Object3D.visible, so visit only visible nodes.
// An aimed shot never enters the assisted target sorting path.
export function sightline(world,enemies,tool) {
  const {camera,actor}=world;
  const ray=new Raycaster(),hits=[];
  const from=new Vector3(),point=new Vector3(),muzzle=new Vector3();
  const output={from,muzzle,point,axis:ray.ray.direction,enemy:null,personId:null,core:false,solid:false,valid:false};
  const record=child=>{if(child.isMesh&&!child.userData.decorative)child.raycast(ray,hits)};
  function sample(reach,freeroam) {
    from.copy(camera.position);
    camera.getWorldDirection(ray.ray.direction);
    ray.ray.origin.copy(from);
    ray.near=OPTICS.minRange;ray.far=reach;
    ray.ray.at(reach,point);
    let target=null;output.core=false;
    for(const enemy of enemies()) {
      if(!enemy.alive||enemy.opening<.16)continue;
      const extent=enemy.type.size*OPTICS.shell;
      if(ray.ray.distanceSqToPoint(enemy.at)>extent*extent)continue;
      if(enemy.human) {
        const result=enemy.intersect(ray.ray,ray.far);
        if(result) {
          ray.far=result.distance;target=enemy;
          ray.ray.at(ray.far,point);output.core=result.core;
        }
        continue;
      }
      enemy.collider.updateWorldMatrix(true,true);
      hits.length=0;
      enemy.collider.traverseVisible(record);
      for(const hit of hits) {
        if(hit.distance>=ray.far)continue;
        ray.far=hit.distance;
        target=enemy;point.copy(hit.point);
      }
    }
    // Long casts cost more than the handful of broad-phase flyer tests.
    // For an empty reticle defer them to the shot itself.
    tool.updateWorldMatrix(true,false);
    muzzle.set(0,OPTICS.barrel,0).applyMatrix4(tool.matrixWorld);
    output.solid=false;
    output.enemy=target;output.valid=true;
    const resident=freeroam?targetPerson(world,from,ray.ray.direction,ray.far):null;
    output.personId=resident?.id??null;
    if(resident)ray.ray.at(resident.distance,point);
    if(target||resident) {
      cover();
      if(output.enemy&&!output.enemy.human) {
        target.collider.worldToLocal(local.copy(point));
        output.core=local.z>OPTICS.faceDepth&&
          local.x*local.x+local.y*local.y<OPTICS.eyeRadius*OPTICS.eyeRadius;
      }
    }
    return output;
  }
  function cover() {
    const contact=actor.contact;
    // Check the short eye-to-tip segment too. A wall closer than the weapon
    // cannot be bypassed by projecting the muzzle through it.
    if(stopAtCover(contact,from,offset.copy(muzzle))) {
      muzzle.copy(from);
      point.copy(offset);
    } else {
      const blocked=stopAtCover(contact,from,point);
      if(!stopAtCover(contact,muzzle,point)&&!blocked)return;
    }
    output.solid=true;output.enemy=null;output.personId=null;output.core=false;
  }
  function release() {
    if(!output.enemy&&!output.solid&&!output.personId)cover();
    // A diver can get closer than the end of the pipe. In that case
    // release inside the tube instead of drawing a backwards projectile.
    const distance=from.distanceTo(point);
    if(distance<from.distanceTo(muzzle))muzzle.lerpVectors(from,point,.74);
    output.valid=false;
    return output;
  }
  return {sample,release,get valid(){return output.valid},reset(){output.valid=false}};
}
