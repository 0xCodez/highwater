import {BufferGeometry,Group,Mesh,MeshStandardMaterial,Quaternion,Sphere,SphereGeometry,Vector3} from 'three';
import {color,TAU,clamp,ease,smooth} from './field.js';
import {posing} from './pose.js';
import {Press} from './combat-cast.js';
import {reflectMetal} from './combat-metal.js';
import {boxing} from './combat-box.js';
import {gripPose} from './combat-grip.js';
import {ARMS} from './arms.js';

const V=(x=0,y=0,z=0)=>new Vector3(x,y,z);
const pale=color('noon'),blue=color('summer'),alarm=color('poppy'),idle=color('inlet');
const capGeometry=new SphereGeometry(.047,14,9).scale(1,1,.366);
const chestDepth={Porter:.219,Operator:.226,Steward:.176,Baker:.194};
const SIDES=[-1,1];
const contact=V(),target=V(),guardPoint=V();
const pointA=V(),pointB=V(),surface=V();
const sensor=new Sphere();
const references=[
  ['pelvis','spine_02',.155],['spine_02','neck_01',.187],['neck_01','head',.118],
  ...['l','r'].flatMap(side=>[
    ['clavicle_'+side,'upperarm_'+side,.087],['upperarm_'+side,'lowerarm_'+side,.074],
    ['lowerarm_'+side,'hand_'+side,.064],['hand_'+side,'middle_01_'+side,.058],
    ['thigh_'+side,'calf_'+side,.099],['calf_'+side,'foot_'+side,.072],['foot_'+side,'ball_'+side,.064]
  ])
];

// The street LOD uses a mitten outline. Replace the hidden hand faces
// under gloves, sharing the original UVs, skin weights and vertex data.
function cuffs(rig,source) {
  const bones=rig.body.skeleton.bones.map(bone=>
    /^(?:hand|thumb|middle|index|pinky|ring)(?:_.*)?_[rl]$/.test(bone.name));
  const joints=source.attributes.skinIndex;
  const list=source.index;
  const count=list?.count??joints.count;
  const retained=[];
  for(let i=0;i<count;i+=3) {
    const a=list?list.getX(i):i,b=list?list.getX(i+1):i+1,c=list?list.getX(i+2):i+2;
    if(bones[joints.getX(a)]||bones[joints.getX(b)]||bones[joints.getX(c)])continue;
    retained.push(a,b,c);
  }
  const mesh=new BufferGeometry();
  for(const [key,attribute] of Object.entries(source.attributes))mesh.setAttribute(key,attribute);
  mesh.setIndex(retained);
  return mesh;
}

function glove(rig,side,trim,leather) {
  const padding=new Press();
  const part=id=>rig.model.getObjectByName(id+'_'+side);
  const hand=part('hand'),axis=part('middle_01').position.clone().normalize();
  const thumb=part('index_01').position.clone().sub(part('pinky_01').position).projectOnPlane(axis).normalize();
  const ring=new Quaternion().setFromUnitVectors(V(0,0,1),axis);
  const point=(depth,offset=0)=>axis.clone().multiplyScalar(depth).addScaledVector(thumb,offset);
  const puff=(colour,centre,width,height,depth)=>padding.bead(colour,centre.x,centre.y,centre.z,width,height,depth,18);
  const seam=(tone,z,r,t)=>{
    const p=point(z);
    padding.ring(tone,p.x,p.y,p.z,r,t,ring);
  };
  padding.pipe('soot',point(-.059),point(.052),.061,.067,18);
  padding.pipe('flag',point(-.041),point(.033),.063,.071,18);
  seam('glint',-.039,.063,.003);
  seam('pupil',.027,.069,.006);
  puff('signal',point(.068),.068,.068,.083);
  puff(trim,point(.127),.074,.072,.092);
  puff(trim,point(.082,.069),.042,.053,.039);
  seam('pupil',.084,.068,.0024);
  const mesh=new Mesh(padding.finish(),leather);
  mesh.name='Sparring glove';mesh.castShadow=true;
  hand.add(mesh);
}

// Fit the padding to the same metre bind space used by Workwear. Keeping the
// score disc on the thoracic joint tracks the torso through every wind-up.
function harness(world,rig,type) {
  const frame=new Press();
  const {trim}=type;
  const metal=reflectMetal(new MeshStandardMaterial({vertexColors:true,roughness:.456,metalness:.324}),world);
  const spine=rig.model.getObjectByName('spine_03');
  const slot=rig.body.skeleton.bones.indexOf(spine);
  const mount=new Group();
  mount.applyMatrix4(rig.body.skeleton.boneInverses[slot].clone().multiply(rig.body.bindMatrix));
  spine.add(mount);
  const depth=chestDepth[type.rig];
  const height=1.337;
  for(const side of SIDES) {
    const top=V(.136*side,1.485,depth*.63);
    const elbow=V(.134*side,1.407,depth*.96);
    const hub=V(.088*side,height,depth+.003);
    const low=V(.119*side,1.211,depth*.936);
    frame.pipe('hide',top,elbow,.029,.03,9);
    frame.pipe('hide',elbow,hub,.03,.022,9);
    frame.pipe('hide',hub,low,.023,.026,9);
    frame.bead('bronze',elbow.x,elbow.y,elbow.z+.027,.011,.013,.009,8);
    frame.bead('brass',low.x,low.y,low.z+.023,.011,.011,.009,8);
  }
  const plate=V(0,height,depth);
  frame.pipe('pupil',plate.clone().add(V(0,0,-.041)),plate,.134,.131,24);
  frame.pipe(trim,plate,plate.clone().add(V(0,0,.016)),.131,.108,24);
  for(const [key,r,z,gauge] of [['bronze',.117,.013,.008],['inlay',.091,.018,.004],
    ['soot',.058,.019,.012],['glint',.05,.023,.004]])
    frame.ring(key,0,height,depth+z,r,gauge);
  for(let i=0;i<8;i++) {
    const theta=i*TAU/8;
    frame.bead('glint',.103*Math.cos(theta),height+.103*Math.sin(theta),depth+.019,.0041,.0041,.0041,5);
  }
  const shield=new Mesh(frame.finish(),metal);
  shield.name='League harness';shield.receiveShadow=true;
  const lamp=new Mesh(capGeometry,new MeshStandardMaterial({color:idle,emissive:idle,roughness:.223}));
  lamp.name='Scoring light';
  lamp.position.set(0,height,depth+.024);
  mount.add(shield,lamp);
  // Boxers have padded gloves. The two cuffs attach to the actual wrists
  // so punches and the final salute use the same moving contact points.
  if(type.weapon==='empty') {
    const leather=new MeshStandardMaterial({vertexColors:true,roughness:.659,metalness:.086});
    rig.levels=rig.levels.map(mesh=>cuffs(rig,mesh));
    for(const side of ['l','r'])glove(rig,side,trim,leather);
  }
  return lamp;
}

// CPU skinning every triangle for a single ray exhausts the mobile frame
// budget. Test the moving joints instead. The score light is the only
// precision target. All other body hits carry the same point value.
function silhouette(rig,lamp,type) {
  const bone=name=>rig.model.getObjectByName(name);
  const parts=references.map(([a,b,r])=>[bone(a),bone(b),r*type.size]);
  const hit={core:false,distance:0};
  return (ray,limit)=>{
    rig.model.updateWorldMatrix(true,true);
    let distance=limit;
    for(const [a,b,radius] of parts) {
      pointA.setFromMatrixPosition(a.matrixWorld);
      pointB.setFromMatrixPosition(b.matrixWorld);
      if(b.name==='head')pointB.y+=.065*type.size;
      const d=ray.distanceSqToSegment(pointA,pointB,contact,target);
      if(d>radius*radius)continue;
      const along=contact.sub(ray.origin).dot(ray.direction);
      const first=along-Math.sqrt(Math.max(0,radius*radius-d));
      if(first>.018)distance=Math.min(distance,first);
    }
    sensor.center.setFromMatrixPosition(lamp.matrixWorld);
    sensor.radius=.108*type.size;
    hit.core=false;
    if(ray.intersectSphere(sensor,surface)) {
      const range=surface.distanceTo(ray.origin);
      if(range<=distance) {
        distance=range;hit.core=true;
      }
    }
    if(distance>=limit)return null;
    hit.distance=distance;
    return hit;
  };
}

export function outfitter(world,gear,parent) {
  const cache=new Map();
  function fit(type) {
    if(cache.has(type))return cache.get(type);
    const rig=world.cast.rival(type.rig,type.look);
    const model=rig.model;
    model.name='Challenger · '+type.name;
    model.scale.setScalar(type.size);
    parent.add(model);
    const sensor=harness(world,rig,type);
    const intersect=silhouette(rig,sensor,type);
    const tool=new Group(),tools={};
    const arm=ARMS.find(arm=>arm.id===type.weapon);
    if(arm.kind!=='hands') {
      const copy=gear.tools[arm.id].clone(true);
      copy.visible=true;
      tools[arm.id]=copy;tool.add(copy);
    }
    tool.scale.setScalar(type.size);
    tool.name=type.name+' · '+arm.name;
    tool.visible=false;
    const hands=gripPose(world,tool,tools,parent,rig);
    const stance=posing(rig);
    const boxer=arm.kind==='hands'?boxing(rig):null;
    const chest=model.getObjectByName('spine_02');
    const head=model.getObjectByName('head');
    let atEase=1;
    function restore(){boxer?.restore();hands.restore();stance.release()}
    function hide(){restore();model.visible=tool.visible=false}
    function move(enemy,dt,t) {
      restore();
      const {feet,heading,pace,phase,charge,flinch,chain,mode,yielding,stun}=enemy;
      const ready=mode!=='idle'&&mode!=='down';
      const casting=mode==='charge'||mode==='swing';
      const leaning=mode==='sidestep'?Math.sin(Math.PI*phase):0;
      model.visible=true;
      const far=feet.distanceToSquared(world.actor.pos)>100;
      rig.body.geometry=rig.levels[far?1:0];
      rig.animate(feet,heading,pace,t,dt);
      // Pitch the trunk around the hip, preserving planted feet. The same
      // two-link constraints as the traveller shape the bent-knee salute.
      if(boxer) {
        if(mode!=='idle') {
          const raised=world.combat?.guarding;
          const shield=raised?.347:.195;
          guardPoint.copy(world.actor.pos);
          guardPoint.x-=Math.cos(heading)*shield;
          guardPoint.z-=Math.sin(heading)*shield;
          guardPoint.y+=raised?1.453:1.352;
          boxer.pose({
            phase:casting?phase:0,chain,hit:flinch,side:enemy.reaction,guard:enemy.block,
            duck:leaning*.81,fall:yielding,target:casting?guardPoint:null
          });
        }
      } else {
        stance.prepare();
        const bow=smooth(yielding,0,.69);
        const brace=(1-smooth(pace,.19,1.23))*(ready?.057:.012);
        const recoil=flinch*.096+.066*leaning;
        const lowered=brace+recoil+.221*bow;
        model.position.y-=lowered*type.size;
        model.rotation.z=(enemy.order>0?1:-1)*(leaning*.124+flinch*.036);
        if(lowered>.014) {
          const weight=clamp((1-smooth(pace,.32,1.72))+bow+leaning);
          const shift=ready?.132:.06;
          for(let i=0;i<2;i++) {
            const side=SIDES[i];
            stance.legs[i](side*(.144+leaning*.144),.091+lowered,
              side*shift+(i?.061:-.168)*bow,weight,side*.43,.22,1);
          }
        }
        chest.rotateX(bow*.447+charge*.073+leaning*.103-flinch*.22);
        chest.rotateZ(.095*flinch*enemy.reaction);
        head.rotateX(bow*.231+flinch*.091+(stun>0?.151:0));
        head.rotateY(.057*Math.sin(2.7*t+enemy.order));
        atEase=ease(atEase,+(mode==='idle'),11.43,dt);
        hands.update(arm,phase,casting,ready,t,0,0,false,0,chain,0,1,atEase);
        if(mode==='down')tool.visible=false;
      }
      sensor.material.color.copy(idle).lerp(alarm,charge);
      sensor.material.emissive.copy(stun>0?blue:idle).lerp(alarm,charge).lerp(pale,flinch);
      sensor.material.emissiveIntensity=ready?.53+charge*1.17+flinch*.513:.096;
      sensor.getWorldPosition(enemy.at);
    }
    const outfit={model,tool,arm,move,hide,intersect};
    cache.set(type,outfit);
    return outfit;
  }
  return {fit};
}
