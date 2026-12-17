import * as THREE from 'three';
import {clamp,color,mulberry32,smooth,TAU} from './field.js';

const ember=color('worklight'),sun=color('noon'),ice=color('summer'),danger=color('poppy');
const coolant=color('inlet'),light=color('glint');
export const TINT={ember,sun,ice,danger,coolant,light};
const up=new THREE.Vector3(0,1,0);
const piece=new THREE.Object3D(),direction=new THREE.Vector3();
const ARCS=38,MAX_SHARDS=128,MAX_MISSILES=10;
const FRONT=1.152,GRAVITY=9.81;

// Keep every bright fragment in one instanced draw, with a bounded ring
// buffer. Analytic ballistics make a spark's arc independent of frame rate.
function sparks(scene,small) {
  const size=small?MAX_SHARDS/2:MAX_SHARDS;
  const pool=Array.from({length:size},()=>({start:new THREE.Vector3(),velocity:new THREE.Vector3(),
    age:2,life:0,tint:ember,thickness:0}));
  const geometry=new THREE.OctahedronGeometry(1);
  const material=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.93,toneMapped:false});
  const mesh=new THREE.InstancedMesh(geometry,material,size);
  mesh.frustumCulled=false;mesh.visible=false;mesh.name='Falling brass';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);
  let next=0;
  function burst(position,tint,seed,count=12,strength=1) {
    const random=mulberry32(seed);
    for(let i=0;i<count;i++) {
      const item=pool[next];next=(next+1)%size;
      const angle=TAU*random();
      const force=(.72+random()*3.16)*strength;
      item.start.copy(position);
      item.velocity.set(Math.cos(angle)*force,(random()-.23)*4.18,Math.sin(angle)*force);
      item.life=.22+random()*.33;
      item.age=0;item.thickness=.0058+random()*.0137;
      item.tint=(i%3===0?light:tint);
    }
  }
  function advance(dt) {
    let count=0;
    for(const spark of pool) {
      if(spark.age>=spark.life)continue;
      spark.age+=dt;
      const time=spark.age;
      const tail=1-smooth(time,0,spark.life);
      if(tail<.015)continue;
      const width=spark.thickness*Math.sqrt(tail);
      piece.position.copy(spark.start).addScaledVector(spark.velocity,time);
      piece.position.y-=.5*GRAVITY*time*time;
      direction.copy(spark.velocity);direction.y-=GRAVITY*time;
      piece.scale.set(width,width*(2.5+direction.length()),width);
      piece.quaternion.setFromUnitVectors(up,direction.normalize());
      piece.updateMatrix();
      mesh.setMatrixAt(count,piece.matrix);
      mesh.setColorAt(count++,spark.tint);
    }
    mesh.visible=count>0;mesh.count=count;
    if(count){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
  }
  function clear() {for(const spark of pool)spark.age=2;mesh.visible=false}
  return {burst,advance,clear};
}

function ring(min,max,segments,arc=TAU) {
  const geo=new THREE.RingGeometry(min,max,segments,1,0,arc);
  const material=new THREE.MeshBasicMaterial({color:danger,side:THREE.DoubleSide,
    transparent:true,depthWrite:false,toneMapped:false});
  return new THREE.Mesh(geo,material);
}

// Shrinking clock hand and an outer fixed rim. The collision test always
// uses the fixed radius, never the animated fraction of the countdown.
export function telegraph(scene) {
  const pivot=new THREE.Group();
  const edge=ring(.963,1,44),inner=ring(.954,1,40),veil=ring(0,1,44);
  const clock=ring(1.037,1.113,12,TAU/6);
  clock.material.color.copy(sun);
  pivot.name='Signal footprint';pivot.visible=false;
  edge.renderOrder=7;inner.renderOrder=7;veil.renderOrder=6;
  pivot.add(edge,inner,veil,clock);scene.add(pivot);
  function display(enemy,t) {
    const {charge,impact,kind,mark,radius,slope}=enemy;
    pivot.visible=charge>0||impact>0;
    if(!pivot.visible)return;
    pivot.position.copy(mark);pivot.position.y+=.061;
    pivot.rotation.x=-Math.PI/2-Math.atan(slope);
    pivot.scale.set(radius,radius*Math.sqrt(1+slope*slope),1);
    const intensity=impact>0?impact:Math.min(1,charge*6.4);
    edge.material.opacity=.93*intensity;
    veil.material.opacity=(.13+charge*.12)*intensity;
    inner.material.opacity=.95*intensity;
    inner.material.color.copy(kind==='shot'?light:sun);
    inner.scale.setScalar(Math.max(.04,1-charge));
    clock.material.opacity=intensity;clock.rotation.z=t*3.9;
  }
  return {pivot,display};
}

function ribbon(scene) {
  const geometry=new THREE.BufferGeometry();
  const vertices=new THREE.BufferAttribute(new Float32Array((ARCS+1)*6),3);
  const colors=[],indices=[];
  const soft=color('worklight');
  for(let i=0;i<=ARCS;i++){
    const k=i*2;
    const glow=Math.sin(i/ARCS*Math.PI)*.84;
    colors.push(soft.r,soft.g,soft.b,0,light.r,light.g,light.b,glow);
    if(i<ARCS)indices.push(k,k+1,k+3,k+3,k+2,k);
  }
  vertices.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position',vertices);
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  geometry.setIndex(indices);
  const material=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,
    depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending});
  const trace=new THREE.Mesh(geometry,material);
  trace.frustumCulled=false;trace.visible=false;trace.name='Cutting edge';
  scene.add(trace);
  function swing(actor,arm,phase,yaw) {
    const span=phase-arm.hit;
    const thrust=arm.id==='spike';
    if(span<-.135||span>.32||!['blade','axe','spike'].includes(arm.id)) {
      trace.visible=false;return;
    }
    trace.visible=true;
    const extent=smooth(span,-.135,.17);
    const height=actor.pos.y+FRONT;
    const incline=arm.id==='axe'?1.16:.43;
    const reach=arm.reach*(thrust?.888:.83);
    material.opacity=(1-smooth(span,.09,.32))*smooth(span,-.135,-.019);
    for(let i=0;i<=ARCS;i++){
      const sample=i/ARCS;
      const turn=(.62-Math.max(0,extent-(1-sample)*.74));
      const angle=yaw+(thrust?.027:arm.arc*1.93)*turn;
      const width=(thrust?.042:.284)*Math.sin(sample*Math.PI);
      const r=reach*(thrust?.21+.46*extent+.33*sample:1);
      const x=Math.cos(angle),z=Math.sin(angle);
      const y=height+(thrust?.17:incline*turn);
      vertices.setXYZ(i*2,actor.pos.x+x*(r-width)-z*width,y-width*.32,actor.pos.z+z*(r-width)+x*width);
      vertices.setXYZ(i*2+1,actor.pos.x+x*r,y,actor.pos.z+z*r);
    }
    vertices.needsUpdate=true;
  }
  return {trace,swing};
}

// Darts, thrown blades and hostile charges all travel through the scene to
// their locked destination. On arrival the hit test uses the current target.
function flights(scene,gear) {
  const bolt=new THREE.SphereGeometry(.111,10,8);
  const needle=new THREE.CylinderGeometry(.006,.009,.255,7);
  const hot=new THREE.MeshBasicMaterial({color:sun,toneMapped:false});
  const chill=new THREE.MeshBasicMaterial({color:ice,toneMapped:false});
  const slug=new THREE.CylinderGeometry(.025,.006,1,6);
  const pool=Array.from({length:MAX_MISSILES},()=>{
    const mesh=new THREE.Group();
    const body=new THREE.Mesh(bolt,hot);
    const trail=new THREE.Mesh(slug,hot);
    mesh.visible=false;mesh.name='Signal shot';
    mesh.add(body,trail);scene.add(mesh);
    return {mesh,body,trail,blade:null,age:0,total:0,start:new THREE.Vector3(),end:new THREE.Vector3(),onEnd:null};
  });
  function shoot(start,end,duration,kind,onEnd) {
    const item=pool.find(n=>!n.mesh.visible);
    if(!item)return;
    const {body,mesh,trail}=item;
    item.start.copy(start);item.end.copy(end);
    item.total=duration;item.age=0;item.onEnd=onEnd;
    mesh.visible=true;mesh.position.copy(start);
    const foe=kind==='shot',knife=kind==='knife';
    body.visible=!knife;
    body.geometry=foe?bolt:needle;body.material=foe?hot:chill;
    trail.material=foe?hot:chill;
    const stretch=foe?.78:.433;
    trail.scale.set(foe?1:.52,stretch,foe?1:.52);
    trail.position.y=-stretch*.5;
    if(knife&&!item.blade) {
      item.blade=gear.tools.knife.clone(true);
      item.blade.traverse(n=>{n.castShadow=false;n.receiveShadow=false});
      mesh.add(item.blade);
    }
    if(item.blade)item.blade.visible=knife;
    mesh.quaternion.setFromUnitVectors(up,direction.subVectors(end,start).normalize());
    item.lift=knife?.47:foe?.385:.12;
  }
  function advance(dt) {
    for(const flight of pool) {
      if(!flight.mesh.visible)continue;
      flight.age+=dt;
      const fraction=clamp(flight.age/flight.total);
      flight.mesh.position.lerpVectors(flight.start,flight.end,fraction);
      flight.mesh.position.y+=flight.lift*4*fraction*(1-fraction);
      if(flight.blade?.visible)flight.blade.rotation.x=TAU*fraction;
      if(fraction>=1) {
        flight.mesh.visible=false;
        const onEnd=flight.onEnd;
        flight.onEnd=null;onEnd?.(flight.end);
      }
    }
  }
  function clear() {
    for(const item of pool){item.mesh.visible=false;item.onEnd=null}
  }
  return {shoot,advance,clear};
}

export function effects(world,gear) {
  const fragments=sparks(world.scene,world.small);
  const arc=ribbon(world.scene);
  const flight=flights(world.scene,gear);
  return {
    burst:fragments.burst,shoot:flight.shoot,swing:arc.swing,
    stop(){arc.trace.visible=false},
    clear(){arc.trace.visible=false;flight.clear();fragments.clear()},
    advance(dt){flight.advance(dt);fragments.advance(dt)}
  };
}

