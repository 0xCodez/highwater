import * as THREE from 'three';
import {clamp,range} from './field.js';

// One mirrored view is shared by the shore, the swimming area and dam overflow.
// A world-space clip removes terrain under the water. Reprojecting world points
// between updates prevents reflections from sliding when the camera is panned.
function planeAt(position) {
  const {x,y,z}=position;
  if(x>701&&z>400&&z<528&&y>53)return 58.35;
  if(x>503&&x<732&&z>280&&z<463&&y>2.28&&y<28&&
     (z>374||range(position,643,343)<26||x>638||x<558&&z>330))return 3.15;
  if(y>0&&y<69&&x>170&&x<516&&z>-252&&z<260)return 0;
  if(range(position,600,-170)<32)return 12.762;
  return null;
}

export function reflection(world) {
  const {renderer,stage,scene,scenery,camera,lights,tuning,cast}=world;
  const {state,canopy}=lights;
  const mirror=new THREE.PerspectiveCamera();
  const projection=state.uMirror.value;
  const plane=state.uPlane.value;
  const eye=new THREE.Vector3(),target=new THREE.Vector3(),direction=new THREE.Vector3();
  const lastPosition=new THREE.Vector3(Infinity,0,0),lastDirection=new THREE.Vector3();
  const projected=new THREE.Vector3();
  const guests=[];
  let image=null,last=-Infinity,level=null;
  function refresh(time) {
    const height=planeAt(camera.position);
    if(tuning.level===0||height===null||camera.position.y-height<.091) {
      plane.y=0;last=-Infinity;return;
    }
    camera.getWorldDirection(direction);
    const moving=camera.position.distanceToSquared(lastPosition)>.082||direction.dot(lastDirection)<.995;
    const refreshHz=tuning.level===1?4:tuning.level===2?7:12;
    plane.y=1;
    if(level===height&&time-last<1/refreshHz&&!moving)return;
    const width=tuning.level===1?320:tuning.level===2?448:tuning.level===3?544:704;
    const actual=Math.round(width*clamp(1/camera.aspect,.5,1.484));
    if(!image) {
      image=new THREE.WebGLRenderTarget(width,actual,{depthBuffer:true,generateMipmaps:false,minFilter:THREE.LinearFilter});
      image.texture.name='Highwater · bank reflection';
    } else if(image.width!==width||image.height!==actual)image.setSize(width,actual);
    level=height;last=time;
    lastPosition.copy(camera.position);lastDirection.copy(direction);
    eye.copy(camera.position);eye.y=height*2-eye.y;
    target.copy(camera.position).add(direction);target.y=height*2-target.y;
    mirror.position.copy(eye);
    mirror.near=.092;mirror.far=1500;
    mirror.fov=camera.fov+8;mirror.aspect=camera.aspect;
    mirror.up.set(0,-1,0);
    mirror.lookAt(target);
    mirror.updateProjectionMatrix();mirror.updateMatrixWorld();
    projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const original=renderer.getRenderTarget();
    const shadow=renderer.shadowMap;
    const auto=shadow.autoUpdate,needs=shadow.needsUpdate;
    shadow.autoUpdate=false;shadow.needsUpdate=false;
    const lead=cast.lead.model,was=lead.visible;
    const saved=scene.background;
    try {
      state.uReflection.value=null;
      plane.set(height,0,1,width);
      canopy.position.copy(eye);
      scenery.show(mirror,.36,false);
      lead.visible=was&&camera.position.y-height<5.5&&tuning.level>=2;
      for(const rig of cast.people)if(rig.rig.model.visible) {
        guests.push(rig.rig.model);rig.rig.model.visible=false;
      }
      renderer.setRenderTarget(image);renderer.render(scene,mirror);
    } finally {
      shadow.autoUpdate=auto;shadow.needsUpdate=needs;
      renderer.setRenderTarget(original);
      lead.visible=was;
      for(const model of guests)model.visible=true;
      guests.length=0;
      state.uReflection.value=image.texture;plane.y=1;plane.z=0;
      canopy.position.copy(camera.position);
      scenery.show(camera,tuning.detail,tuning.shadows);
    }
  }
  return {refresh,discard(){last=-Infinity;image?.dispose();image=null;state.uReflection.value=null;plane.y=0}};
}
