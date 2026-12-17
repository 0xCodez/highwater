import {
  BufferAttribute,BufferGeometry,DynamicDrawUsage,Frustum,InstancedMesh,Matrix4,
  PlaneGeometry,ShaderMaterial,Sphere,Vector3
} from 'three';
import {color,fromField,TAU} from './field.js';
import {palmParts} from './forum-palm.js';
import {gardenFinish} from './forum-patina.js';

// Easting, setback from the aisle, diameter scale and trunk scale. The
// closest pair straddles the compass. The others follow the sheltered bays.
const DISTANCE={rich:13.7,light:5.8,richFar:78,lightFar:54,shadow:39,hysteresis:.84};
const bays=[
  [596.837,7.573,.844,1.114],
  [605.34,11,1.022,1.235],
  [621.5,10.44,.982,1.158],
  [635,11.6,1.049,1.257],
  [648,9.8,.959,1.128]
];
export const pots=bays.flatMap(([x,z,span,height],i)=>[-1,1].map(side=>({
  x,z:z*side,span,height:height+(side>0?.026:0),
  // Aim the nearest low frond away from the bronze shelter return.
  yaw:i===0?(side<0?185:115):i*63.12+side*41.26
})));

function profile(slot){
  const rib=[],faces=[],count=14;
  // Exact turned profile of the urn and the narrower rising bole. No
  // collision planes in the canopy or on surrounding soft, trailing leaves.
  for(const [y,r,x,z] of [
    [.004,.337,0,0],[.182,.303,0,0],[.609,.421,0,0],
    [.794,.444,0,0],[.794,.107,0,0],[1.518,.093,.081,-.019],[2.427,.092,.114,-.032]
  ]){
    const start=rib.length/3;
    for(let i=0;i<count;i++){
      const angle=TAU*i/count;
      rib.push(x+r*Math.cos(angle),y,z+r*Math.sin(angle));
      if(!start)continue;
      const a=start+i,b=start+(i+1)%count;
      faces.push(a-count,a,b,b,b-count,a-count);
    }
  }
  const hull=new BufferGeometry();
  hull.setAttribute('position',new BufferAttribute(Float32Array.from(rib),3));
  hull.setAttribute('materialId',new BufferAttribute(new Uint8Array(rib.length/3).fill(slot),1));
  hull.setIndex(faces);
  hull.computeBoundingBox();
  return hull;
}

function contactShade(world){
  const plate=new PlaneGeometry(1.924,1.924).rotateX(-Math.PI*.5).translate(0,.001,0);
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    uniforms:{ink:{value:color('pupil')},plane:world.lights.state.uPlane},
    vertexShader:`
      uniform vec4 plane;    // clip reflection pass
      varying vec2 foot;
      void main(){
        foot=position.xz;
        if(plane.z>.5){gl_Position=vec4(2.,2.,2.,1.);return;}
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec3 ink;      // dust beneath the bronze foot
      varying vec2 foot;
      void main(){
        float d=length(foot);
        float shade=.273*(1.-smoothstep(.293,.512,d))+.217*(1.-smoothstep(.247,.919,d));
        gl_FragColor=vec4(ink,shade);
        #include <colorspace_fragment>
      }`
  });
  return new InstancedMesh(plate,material,pots.length);
}

export function winterGarden(world,parent,base) {
  const placements=pots.flatMap(({x,z,span,height,yaw})=>[x,z,base,yaw,span,span,height,0,0]);
  const row={key:'MeridianUrn',floor:true,n:pots.length,placements};
  const brass=Math.max(0,world.scenery.slots.indexOf('Brass'));
  world.scenery.contact.register(row,profile(brass));
  // The parent is seated at pavement height. Contact uses world coordinates.
  const anchor=pots.map((pot,i)=>{
    const matrix=fromField(placements,9*i);
    matrix.elements[13]=0;
    const centre=new Vector3(pot.x,base+2.318*pot.height,pot.z);
    return {matrix,volume:new Sphere(centre,3.367*pot.height)};
  });
  const frame=new Frustum(),projection=new Matrix4(),material=gardenFinish(world);
  const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const meshes=[];
  const stages=[palmParts(false),palmParts(true)],geometry=[];
  function assemble(level,required) {
    if(geometry[level])return geometry[level];
    // An arrival directly beside a pot still gets the complete model on its
    // first frame. On approach distribute the close mesh over several frames.
    let stage;
    do{stage=stages[level].next()}while(required&&!stage.done);
    if(stage.done)geometry[level]=stage.value;
    return geometry[level];
  }
  function group(level) {
    const urns=level===2?contactShade(world):new InstancedMesh(assemble(level,true),material,pots.length);
    urns.instanceMatrix.setUsage(DynamicDrawUsage);
    urns.name='Meridian · '+['palm silhouettes','turned urns and palm fans','planter contact'][level];
    urns.frustumCulled=false;
    urns.receiveShadow=level!==2;
    parent.add(urns);
    return urns;
  }
  const prior=[0,0,0];
  const masks=[0,0,0];
  return function step() {
    const {camera,tuning}=world;
    const near=tuning.level>=2?DISTANCE.rich:DISTANCE.light;
    const far=tuning.level>=2?DISTANCE.richFar:DISTANCE.lightFar;
    frame.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    material.uniforms.breeze.value=quiet?.matches?0:1;
    masks.fill(0);
    for(let i=0;i<anchor.length;i++){
      const {volume}=anchor[i];
      const distance=volume.center.distanceToSquared(camera.position);
      if(distance>far*far||!frame.intersectsSphere(volume))continue;
      // Keep a slight overlap between levels to prevent shivering fronds
      // when the walk cycle carries the camera across a switch distance.
      const limit=near+((prior[1]&(1<<i))?DISTANCE.hysteresis:0);
      const level=distance<limit*limit?1:0;
      masks[level]|=1<<i;
      if(distance<DISTANCE.shadow**2)masks[2]|=1<<i;
    }
    if(!geometry[1]&&geometry[0]&&masks[2]&&!masks[1])assemble(1,false);
    for(let level=0;level<3;level++){
      const mask=masks[level];
      if(!mask&&!meshes[level])continue;
      const mesh=meshes[level]??=group(level);
      mesh.castShadow=level===1&&tuning.shadows;
      if(prior[level]===mask)continue;
      prior[level]=mask;
      mesh.visible=mask!==0;
      let count=0;
      for(let i=0;i<anchor.length;i++)if(mask&(1<<i))mesh.setMatrixAt(count++,anchor[i].matrix);
      mesh.count=count;
      mesh.instanceMatrix.needsUpdate=true;
    }
  };
}
