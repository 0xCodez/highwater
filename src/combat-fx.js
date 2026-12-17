import * as THREE from 'three';
import {impacts} from './combat-impact.js';
import {clamp,color,mulberry32,smooth,TAU} from './field.js';

const ember=color('worklight'),sun=color('noon'),ice=color('summer'),danger=color('poppy');
const coolant=color('inlet'),light=color('glint');
export const TINT={ember,sun,ice,danger,coolant,light};
const up=new THREE.Vector3(0,1,0);
const piece=new THREE.Object3D(),direction=new THREE.Vector3();
const ARCS=15,MAX_SHARDS=128,MAX_MISSILES=10;
const GRAVITY=9.81;

// Keep every bright fragment in one instanced draw, with a bounded ring
// buffer. Analytic ballistics make a spark's arc independent of frame rate.
function sparks(scene,small,camera) {
  const size=small?MAX_SHARDS/2:MAX_SHARDS;
  const pool=Array.from({length:size},()=>({start:new THREE.Vector3(),velocity:new THREE.Vector3(),
    age:2,life:0,tint:ember,thickness:0}));
  const geometry=new THREE.OctahedronGeometry(1);
  const vertices=geometry.attributes.position;
  const fade=new THREE.BufferAttribute(new Float32Array(vertices.count*4),4);
  for(let i=0;i<vertices.count;i++) {
    const y=vertices.getY(i),alpha=y<0?.018:y>0?.496:1;
    fade.setXYZW(i,1,1,1,alpha);
  }
  geometry.setAttribute('color',fade);
  const material=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,opacity:.93,toneMapped:false});
  const mesh=new THREE.InstancedMesh(geometry,material,size);
  mesh.frustumCulled=false;mesh.visible=false;mesh.name='Falling brass';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.setColorAt(0,ember);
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
      piece.position.copy(spark.start).addScaledVector(spark.velocity,time);
      piece.position.y-=.5*GRAVITY*time*time;
      const width=spark.thickness*Math.sqrt(tail)*Math.min(1,piece.position.distanceTo(camera.position)*.849);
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
  material.forceSinglePass=true;
  return new THREE.Mesh(geo,material);
}

// Shrinking clock hand and an outer fixed rim. The collision test always
// uses the fixed radius, never the animated fraction of the countdown.
export function telegraph(scene) {
  const pivot=new THREE.Group();
  const edge=ring(.963,1,44),inner=ring(.954,1,40),veil=ring(0,1,44);
  const clock=ring(1.037,1.113,12,TAU/6);
  const crest=ring(.943,1,64);
  crest.material.color.copy(light);crest.renderOrder=9;
  clock.material.color.copy(sun);
  pivot.name='Signal footprint';pivot.visible=false;
  edge.renderOrder=7;inner.renderOrder=7;veil.renderOrder=6;
  pivot.add(edge,inner,veil,clock,crest);scene.add(pivot);
  function display(enemy,t) {
    const {charge,impact,kind,mark,radius,slope}=enemy;
    pivot.visible=charge>0||impact>0;
    if(!pivot.visible)return;
    pivot.position.copy(mark);pivot.position.y+=.061;
    pivot.rotation.x=-Math.PI/2-Math.atan(slope);
    pivot.scale.set(radius,radius*Math.sqrt(1+slope*slope),1);
    const intensity=impact>0?impact:Math.min(1,charge*6.4);
    const surge=kind==='pulse';
    clock.visible=veil.visible=!surge;
    crest.visible=surge;
    if(surge) {
      const travelling=enemy.mode==='pulse'||impact>0;
      const spread=travelling?enemy.pulse:.177-.131*charge;
      edge.scale.setScalar(travelling?spread:.191);
      edge.material.opacity=.77*intensity;
      crest.scale.setScalar(spread);
      crest.material.opacity=intensity*.91;
      inner.scale.setScalar(spread+.04);
      inner.material.opacity=intensity*.875;
      inner.material.color.copy(ember);
      return;
    }
    edge.scale.setScalar(1);
    edge.material.opacity=.93*intensity;
    veil.material.opacity=(.13+charge*.12)*intensity;
    inner.material.opacity=.95*intensity;
    inner.material.color.copy(kind==='shot'?light:sun);
    inner.scale.setScalar(Math.max(.04,1-charge));
    clock.material.opacity=intensity;clock.rotation.z=t*3.9;
  }
  return {pivot,display};
}

// Trace the actual tip, including body rotation and camera-relative aim,
// between animation samples. The streak cannot continue beyond the blade.
const EDGES={blade:[0,.898],axe:[.201,.476],spike:[0,1.395]};
const TRAIL=.158;
const RIBBON=4;
const bladeEdge=[0,.73,.93,1],density=[0,.145,.66,.81];
function ribbon(scene) {
  const geometry=new THREE.BufferGeometry();
  const positions=new THREE.BufferAttribute(new Float32Array(ARCS*RIBBON*3),3);
  const tint=new THREE.BufferAttribute(new Float32Array(ARCS*RIBBON*4),4);
  const samples=Array.from({length:ARCS},()=>({
    tip:new THREE.Vector3(),inner:new THREE.Vector3(),time:-1
  }));
  const indices=[];
  for(let i=0;i<ARCS-1;i++){
    for(let layer=0;layer<RIBBON-1;layer++) {
      const k=i*RIBBON+layer;
      indices.push(k,k+1,k+1+RIBBON,k+1+RIBBON,k+RIBBON,k);
    }
  }
  positions.setUsage(THREE.DynamicDrawUsage);tint.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position',positions);geometry.setAttribute('color',tint);
  geometry.setIndex(indices);
  const material=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,
    depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
  material.forceSinglePass=true;
  const trace=new THREE.Mesh(geometry,material);
  trace.frustumCulled=false;trace.visible=false;trace.name='Cutting edge';
  scene.add(trace);
  let head=0,count=0;
  function stop(){trace.visible=false;count=0}
  function swing(tool,arm,phase,t,chain) {
    const edge=EDGES[arm.id],span=phase-arm.hit;
    if(!edge||span<-.18||span>.292){stop();return}
    const current=samples[head];
    current.time=t;
    tool.updateWorldMatrix(true,false);
    current.tip.set(edge[0],edge[1],0).applyMatrix4(tool.matrixWorld);
    const depth=arm.id==='axe'?.368:arm.id==='spike'?.581:.573;
    current.inner.set(edge[0]*depth,edge[1]*depth,0).applyMatrix4(tool.matrixWorld);
    count=Math.min(count+1,samples.length);
    let used=0;
    for(let i=0;i<count;i++) {
      const frame=samples[(head+samples.length-i)%samples.length];
      const delta=t-frame.time;
      if(delta>TRAIL)break;
      const opacity=1-smooth(delta,0,TRAIL);
      const alloy=chain===3?ember:ice;
      for(let line=0;line<RIBBON;line++) {
        const at=i*RIBBON+line;
        const colour=line<2?alloy:line===2&&chain===3?sun:light;
        direction.lerpVectors(frame.inner,frame.tip,bladeEdge[line]);
        positions.setXYZ(at,direction.x,direction.y,direction.z);
        tint.setXYZW(at,colour.r,colour.g,colour.b,density[line]*opacity);
      }
      used++;
    }
    head=(head+1)%samples.length;
    material.opacity=smooth(span,-.18,-.05)*(1-smooth(span,.082,.292));
    geometry.setDrawRange(0,Math.max(0,used-1)*6*(RIBBON-1));
    positions.needsUpdate=true;tint.needsUpdate=true;trace.visible=used>1;
  }
  return {stop,swing};
}

// A small weighted tip, dark shaft and four folded fins stay visible even
// looking nearly along the flight axis. A single draw carries all finishes.
function fletching() {
  const coords=[],paints=[];
  const add=(a,b,c,tint)=>{
    coords.push(...a,...b,...c);
    for(let i=0;i<3;i++)paints.push(tint.r,tint.g,tint.b);
  };
  const steel=color('pupil');
  const count=8;
  const p=(side,y,r)=>[r*Math.cos(TAU*side/count),y,r*Math.sin(TAU*side/count)];
  for(let i=0;i<count;i++) {
    const top=p(i,.065,.008),next=p(i+1,.065,.008);
    const end=p(i,-.112,.007),bottom=p(i+1,-.112,.007);
    add(top,next,[0,.142,0],i%2===0?light:ember);
    add(top,next,end,steel);add(next,end,bottom,steel);
    if(i%2)continue;
    const vane=p(i,-.143,.028);
    add(p(i,-.044,.006),end,vane,ice);add(end,[0,-.116,0],vane,light);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(paints,3));
  return geo;
}

// Darts, thrown blades and hostile charges all travel through the scene to
// their locked destination. On arrival the hit test uses the current target.
function flights(scene,gear) {
  const bolt=new THREE.SphereGeometry(.111,10,8);
  const needle=fletching();
  const metal=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  const hot=new THREE.MeshBasicMaterial({color:sun,toneMapped:false});
  const chill=new THREE.MeshBasicMaterial({color:light.clone().lerp(ice,.31),transparent:true,depthWrite:false,opacity:.83,toneMapped:false});
  const slug=new THREE.CylinderGeometry(.026,.002,1,7);
  // Seed both variants in the hidden pool so compileAsync links dart and
  // bolt materials during the session warmup instead of on the first shot.
  const pool=Array.from({length:MAX_MISSILES},(_,index)=>{
    const mesh=new THREE.Group();
    const body=index?new THREE.Mesh(needle,metal):new THREE.Mesh(bolt,hot);
    const trail=new THREE.Mesh(slug,index?chill:hot);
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
    body.geometry=foe?bolt:needle;body.material=foe?hot:metal;
    trail.material=foe?hot:chill;
    item.stretch=foe?.828:knife?.571:1.17;
    item.distance=start.distanceTo(end);
    const thickness=foe?1.37:knife?.45:.59;
    trail.scale.set(thickness,.001,thickness);
    trail.position.y=0;
    if(knife&&!item.blade) {
      item.blade=gear.tools.knife.clone(true);
      item.blade.traverse(n=>{n.castShadow=false;n.receiveShadow=false});
      mesh.add(item.blade);
    }
    if(item.blade)item.blade.visible=knife;
    mesh.quaternion.setFromUnitVectors(up,direction.subVectors(end,start).normalize());
    item.lift=knife?.47:foe?.385:0;
  }
  function advance(dt) {
    for(const flight of pool) {
      if(!flight.mesh.visible)continue;
      flight.age+=dt;
      const fraction=clamp(flight.age/flight.total);
      flight.mesh.position.lerpVectors(flight.start,flight.end,fraction);
      flight.mesh.position.y+=flight.lift*4*fraction*(1-fraction);
      const tail=Math.min(fraction*flight.distance*.93,flight.stretch);
      flight.trail.scale.y=tail;
      flight.trail.position.y=-tail*.5;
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

export function effects(world,gear,scene) {
  const fragments=sparks(scene,world.small,world.camera);
  const contact=impacts(world,scene);
  const arc=ribbon(scene);
  const flight=flights(scene,gear);
  return {
    burst:fragments.burst,shoot:flight.shoot,swing:arc.swing,
    stop:arc.stop,split:contact.split,ripple:contact.ripple,
    clear(){arc.stop();flight.clear();fragments.clear();contact.clear()},
    advance(dt,elapsed){flight.advance(dt);fragments.advance(elapsed);contact.advance(elapsed)}
  };
}
