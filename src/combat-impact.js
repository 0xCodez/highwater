import * as THREE from 'three';
import {clamp,color,mulberry32,smooth,TAU} from './field.js';

const MAX={shards:43,limits:6};
const SURFACE={gravity:9.81,elasticity:.32,spin:18,rise:.045};
const brass=color('inlay'),pale=color('glint'),jade=color('patina'),blue=color('ocean');
const metal=[brass,brass,pale,jade,blue];
const up=new THREE.Vector3(0,1,0),forward=new THREE.Vector3(0,0,1);
const item=new THREE.Object3D(),axis=new THREE.Vector3();

// Separate plate fragments from the small incandescent sparks. A stamped
// wedge gets a ballistic trajectory, one bounce and independent rotation.
// Use a bounded pool even when a heavy cut breaks three shields together.
function chips(scene,small) {
  const count=small?Math.round(MAX.shards*.57):MAX.shards;
  const pieces=Array.from({length:count},()=>({
    at:new THREE.Vector3(),velocity:new THREE.Vector3(),tint:null,
    age:1,span:0,spin:0,bounce:0,floor:0,scale:0
  }));
  const wedge=new THREE.OctahedronGeometry(1).scale(.83,.22,1.5);
  const glaze=new THREE.MeshStandardMaterial({metalness:.427,roughness:.286});
  const cloud=new THREE.InstancedMesh(wedge,glaze,count);
  cloud.name='Shattered enamel';cloud.visible=false;
  cloud.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  cloud.setColorAt(0,pale);cloud.frustumCulled=false;
  scene.add(cloud);
  let next=0;
  function split(position,floor,seed,number,force) {
    const rand=mulberry32(seed);
    for(let i=0;i<number;i++) {
      const piece=pieces[next];
      next=(next+1)%count;
      const direction=TAU*(i+rand()*.85)/number;
      const speed=force*(.94+rand()*2.12);
      piece.at.copy(position);
      piece.velocity.set(speed*Math.cos(direction),rand()*3.31-.85,speed*Math.sin(direction));
      piece.floor=floor+SURFACE.rise;
      const drop=Math.max(0,position.y-piece.floor),vy=piece.velocity.y;
      piece.bounce=(vy+Math.sqrt(vy*vy+2*SURFACE.gravity*drop))/SURFACE.gravity;
      piece.tint=metal[i%metal.length];
      piece.spin=(rand()-.5)*SURFACE.spin;piece.age=0;
      piece.span=.71+.43*rand();piece.scale=(.019+rand()*.038)*force;
    }
  }
  function advance(dt) {
    let drawn=0;
    for(const piece of pieces) {
      if(piece.age>=piece.span)continue;
      piece.age+=dt;
      const {age,at,velocity,bounce,floor,spin}=piece;
      const after=Math.max(0,age-bounce);
      const distance=age-after*(1-SURFACE.elasticity);
      item.position.copy(at).addScaledVector(velocity,distance);
      if(age<=bounce)item.position.y-=.5*SURFACE.gravity*age*age;
      else {
        const rise=(SURFACE.gravity*bounce-velocity.y)*SURFACE.elasticity;
        item.position.y=floor+Math.max(0,after*(rise-.5*SURFACE.gravity*after));
      }
      item.rotation.set(spin*distance,spin+distance*9,spin*distance*1.53);
      item.scale.setScalar(piece.scale*(1-smooth(age/piece.span,.48,1)));
      item.updateMatrix();
      cloud.setMatrixAt(drawn,item.matrix);
      cloud.setColorAt(drawn++,piece.tint);
    }
    cloud.count=drawn;cloud.visible=drawn>0;
    if(drawn){cloud.instanceMatrix.needsUpdate=true;cloud.instanceColor.needsUpdate=true}
  }
  function clear(){for(const piece of pieces)piece.span=0;cloud.visible=false}
  return {split,advance,clear};
}

// Etch broken brass lines into short-lived rings in the scene. The visible
// arcs face the incoming blow, sit on a tool's muzzle, or skim the ground.
function ripples(scene) {
  const line=new THREE.RingGeometry(.94,1,64);
  const index=line.index;
  const trimmed=[];
  for(let i=0;i<index.count;i+=6) {
    const cell=i/6;
    if(cell%8<2)continue;
    for(let j=0;j<6;j++)trimmed.push(index.getX(i+j));
  }
  line.setIndex(trimmed);
  const pool=Array.from({length:MAX.limits},()=>{
    const mesh=new THREE.Mesh(line,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,
      side:THREE.DoubleSide,toneMapped:false}));
    mesh.name='Pulse ring';mesh.visible=false;
    mesh.material.forceSinglePass=true;
    scene.add(mesh);
    return {mesh,age:0,span:0,opacity:0,radius:1};
  });
  let next=0;
  function ripple(at,toward,tint,radius,span=.267,opacity=.86) {
    const arc=pool[next];
    next=(next+1)%pool.length;
    const {mesh}=arc;
    arc.age=0;arc.span=span;arc.radius=radius;arc.opacity=opacity;
    mesh.position.copy(at);
    if(!toward)mesh.position.y+=SURFACE.rise;
    mesh.quaternion.setFromUnitVectors(forward,toward?axis.subVectors(toward,at).normalize():up);
    mesh.scale.setScalar(radius*.15);
    mesh.visible=true;
    mesh.material.color.copy(tint);
    mesh.material.opacity=opacity;
  }
  function advance(dt) {
    for(const arc of pool) {
      const {mesh}=arc;
      if(!mesh.visible)continue;
      arc.age+=dt;
      const fraction=clamp(arc.age/arc.span);
      mesh.visible=fraction<1;
      const rate=1-fraction;
      mesh.scale.setScalar(arc.radius*(1-.85*rate*rate));
      mesh.rotateZ(dt*2.13);
      mesh.material.opacity=arc.opacity*(1-smooth(fraction,.174,1));
    }
  }
  function clear(){for(const arc of pool)arc.mesh.visible=false}
  return {ripple,advance,clear};
}

export function impacts(world,scene) {
  const debris=chips(scene,world.small),rings=ripples(scene);
  return {
    split:debris.split,ripple:rings.ripple,
    advance(dt){debris.advance(dt);rings.advance(dt)},
    clear(){debris.clear();rings.clear()}
  };
}
