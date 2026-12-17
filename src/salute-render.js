import {BufferGeometry,DoubleSide,Float32BufferAttribute,InstancedBufferGeometry,
  InstancedInterleavedBuffer,InterleavedBuffer,InterleavedBufferAttribute,Mesh,
  Points,ShaderMaterial,Sphere,Vector3} from 'three';
import {color} from './field.js';
import {score,STRIDE} from './salute-score.js';
import {filamentVertex,filamentFragment,starVertex,starFragment,plumeVertex,plumeFragment} from './salute-light.js';

const SEGMENTS=14;
const BOUNDS=new Sphere(new Vector3(0,14,0),54);

// One indexed strip per hot trail, one quad per plume. The vertex program
// expands both in the current camera, including the reflected camera.
function strip(segments) {
  const geometry=new InstancedBufferGeometry(),xy=[],indices=[];
  for(let i=0;i<=segments;i++) {
    const along=segments===1?i*2-1:i/segments;
    xy.push(along,-1,0,along,1,0);
    if(i) {
      const left=i*2-2;
      indices.push(left,left+1,left+2,left+1,left+3,left+2);
    }
  }
  geometry.setAttribute('position',new Float32BufferAttribute(xy,3));
  geometry.setIndex(indices);
  return geometry;
}

function layer(root,name,order,tiers,segments,uniforms,vertexShader,fragmentShader) {
  const buffer=new Float32Array(tiers.reduce((sum,list)=>sum+list.length,0));
  let size=0;
  const counts=tiers.map(list=>{
    buffer.set(list,size);size+=list.length;
    return size/STRIDE;
  });
  const geometry=segments?strip(segments):new BufferGeometry();
  const data=segments?new InstancedInterleavedBuffer(buffer,STRIDE):new InterleavedBuffer(buffer,STRIDE);
  const seat=new InterleavedBufferAttribute(data,3,0);
  if(!segments)geometry.setAttribute('position',seat);
  geometry.setAttribute('seat',seat);
  geometry.setAttribute('motion',new InterleavedBufferAttribute(data,4,3));
  geometry.setAttribute('cue',new InterleavedBufferAttribute(data,4,7));
  geometry.setAttribute('dye',new InterleavedBufferAttribute(data,4,11));
  geometry.boundingSphere=BOUNDS;
  const material=new ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,
    side:DoubleSide,forceSinglePass:true,toneMapped:false,premultipliedAlpha:true,depthWrite:false});
  const mesh=segments?new Mesh(geometry,material):new Points(geometry,material);
  mesh.name=material.name='Salute · '+name;
  mesh.renderOrder=order;
  mesh.userData.pass='hide';
  mesh.onBeforeRender=renderer=>{
    uniforms.uHeight.value=renderer.getRenderTarget()?.height??renderer.domElement.height;
  };
  root.add(mesh);
  return tier=>{
    if(segments)geometry.instanceCount=counts[tier];
    else geometry.setDrawRange(0,counts[tier]);
  };
}

export function display(world,root) {
  const {trails,stars,smoke}=score();
  const {uNoise,uNight,uFlow}=world.lights.state;
  const uniforms={uAge:{value:0},uHeight:{value:1},uStrength:{value:1},uNight,uNoise,uFlow,
    uHeat:{value:color('noon').lerp(color('glint'),.52)},uEmber:{value:color('wax')},
    uAsh:{value:color('smoked')},uMist:{value:color('mist')}};
  const layers=[
    layer(root,'powder',5,smoke,1,uniforms,plumeVertex,plumeFragment),
    layer(root,'filaments',6,trails,SEGMENTS,uniforms,filamentVertex,filamentFragment),
    layer(root,'stars',7,stars,0,uniforms,starVertex,starFragment)
  ];
  let previous=-1;
  return (seconds,weight,tier)=>{
    uniforms.uAge.value=seconds;
    uniforms.uStrength.value=weight;
    if(previous!==tier) {
      for(const fit of layers)fit(tier);
      previous=tier;
    }
  };
}
