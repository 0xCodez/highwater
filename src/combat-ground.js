import {BufferAttribute,BufferGeometry,DynamicDrawUsage,Mesh,MeshBasicMaterial,Vector3} from 'three';
import {clamp,color,TAU} from './field.js';

// Soft foot contact inside the practice hall, where a roof blocks the sun.
// A single transparent draw covers the party. Cache each local floor plane
// between footsteps, and let a lifted boot cast a much lighter mark.
const SEGMENTS=16;
const DISCS=3;
const UP=.012;
const shadow=color('shadowRoot');
const contactAt=new Vector3(),ankle=new Vector3(),toe=new Vector3();
const along=new Vector3(),across=new Vector3(),edge=new Vector3();
const circle=Array.from({length:SEGMENTS},(_,index)=>{
  const theta=TAU*index/SEGMENTS;
  return [Math.cos(theta),Math.sin(theta)];
});
function footprint(model) {
  const bone=name=>model.getObjectByName(name);
  const shoes=['l','r'].map(suffix=>[bone('foot_'+suffix),bone('ball_'+suffix)]);
  return {shoes,point:new Vector3(),normal:new Vector3(0,1,0),last:-Infinity};
}

export function grounding(world,scene,capacity) {
  const vertices=(SEGMENTS+1)*DISCS*capacity;
  const geometry=new BufferGeometry();
  const positions=new BufferAttribute(new Float32Array(vertices*3),3).setUsage(DynamicDrawUsage);
  const tones=new BufferAttribute(new Float32Array(vertices*4),4).setUsage(DynamicDrawUsage);
  const indices=[];
  for(let i=0;i<vertices;i++)tones.setXYZW(i,shadow.r,shadow.g,shadow.b,0);
  for(let i=0;i<vertices;i+=SEGMENTS+1)for(let j=0;j<SEGMENTS;j++)
    indices.push(i,i+j+1,i+1+(j+1)%SEGMENTS);
  geometry.setIndex(indices);
  geometry.setAttribute('position',positions);geometry.setAttribute('color',tones);
  const shade=new Mesh(geometry,new MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  shade.name='Contact shadows';shade.visible=false;shade.frustumCulled=false;
  scene.add(shade);
  const anchors=new WeakMap();
  let count=0;

  function disc(center,width,radius,alpha,plane) {
    along.projectOnPlane(plane.normal).normalize();
    across.crossVectors(plane.normal,along).normalize();
    const index=count*(SEGMENTS+1);
    positions.setXYZ(index,center.x,center.y,center.z);
    tones.setW(index,alpha);
    for(let i=0;i<SEGMENTS;i++) {
      const [x,z]=circle[i];
      edge.copy(center).addScaledVector(along,x*radius).addScaledVector(across,z*width);
      positions.setXYZ(index+1+i,edge.x,edge.y,edge.z);
    }
    count++;
  }
  function planeAt(model,feet,t) {
    if(!anchors.has(model))anchors.set(model,footprint(model));
    const plane=anchors.get(model);
    const {point,normal}=plane;
    if(point.distanceToSquared(feet)>.043||t-plane.last>.276) {
      const hit=world.actor.contact.down(feet.x,feet.z,feet.y,.353,.487);
      if(!hit||hit.normal.y<.736)return;
      point.copy(hit.position);normal.copy(hit.normal);plane.last=t;
    }
    return plane;
  }
  function actor(model,feet,t) {
    if(!model?.visible||feet.distanceToSquared(world.actor.pos)>65)return;
    const plane=planeAt(model,feet,t);
    if(!plane)return;
    const {point,normal,shoes}=plane;
    const floor=(x,z)=>point.y+UP-((x-point.x)*normal.x+(z-point.z)*normal.z)/normal.y;
    contactAt.set(feet.x,floor(feet.x,feet.z),feet.z);
    along.set(0,0,1);
    disc(contactAt,.582,.58,.159,plane);
    for(const [boot,tip] of shoes) {
      boot.getWorldPosition(ankle);tip.getWorldPosition(toe);
      contactAt.lerpVectors(ankle,toe,.469);
      const y=floor(contactAt.x,contactAt.z);
      const strength=clamp(1-(contactAt.y-y-.06)/.268);
      if(strength<=.03)continue;
      contactAt.y=y;
      along.subVectors(toe,ankle);
      disc(contactAt,.157,.257,.486*strength,plane);
    }
  }
  function clear(){shade.visible=false}
  function paint(t) {
    shade.visible=count>0;
    if(count) {
      geometry.setDrawRange(0,count*SEGMENTS*3);
      positions.needsUpdate=true;tones.needsUpdate=true;
      count=0;
    }
  }
  return {actor,paint,planeAt,clear};
}
