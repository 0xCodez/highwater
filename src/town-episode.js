import * as THREE from 'three';
import {Detail} from './town-portraits.js';
import {color,mulberry32,range,smooth,TAU} from './field.js';
import {memory,save} from './save.js';
import {notice} from './ui.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const TABLE={x:163.92,z:53.41,y:20.373,radius:.711};
const EVENT={near:4.73,far:31,light:2.2,release:3.1,life:13.42};
const DINNER=[
  [0,'Ren','Four seals. I knew you could do it. I kept the last cup warm.'],
  [4.4,'Kaya','No timers, no whistles. Just us, the lake and a sky full of lanterns.'],
  [9.3,'Mira','I tied a piece of my scarf to your pack, love. Now you’ll always carry a little bit of home.']
];

function supper() {
  const shape=new Detail();
  const oak=color('cedar'),edge=color('seam'),brass=color('inlay'),china=color('quartz');
  const blue=color('inlet'),red=color('poppy');
  const point=(r,angle,y)=>V(r*Math.sin(angle),y,r*Math.cos(angle));
  function lathe(centre,profile,tone,steps=24) {
    shape.grid(steps,profile.length-1,tone,(u,v,i,k)=>{
      const [r,y]=profile[k];
      return point(r,u*TAU,y).add(centre);
    });
  }
  const base=V(0,0,0);
  lathe(base,[[.29,0],[.29,.046],[.138,.104],[.09,.15],[.074,.59],[.171,.714]],edge);
  lathe(base,[[.1,.7],[.66,.715],[.705,.737],[.713,.771],[.693,.793],[0,.793]],oak,44);
  lathe(base,[[.711,.739],[.715,.745],[.715,.751]],brass,44);
  // The ridges are radial folds in a real cloth mesh, visible from both sides.
  shape.grid(76,14,(u,v)=>v<.144||v>.38&&v<.436?brass:blue,(u,v)=>{
    const angle=u*TAU,flap=1-smooth(v,0,.36);
    const radius=.732*(1-smooth(v,.325,1))+flap*.018*Math.sin(9*angle+.27);
    return point(radius,angle,.797-flap*(.151+.039*Math.sin(5*angle)));
  });
  for(let side=0;side<4;side++) {
    const angle=side*TAU/4;
    const meal=point(.467,angle,.798),cup=point(.43,angle+.512,.798);
    lathe(meal,[[0,0],[.092,0],[.126,.021],[.119,.027],[.09,.009],[0,.008]],china);
    lathe(meal,[[.112,.022],[.12,.028]],brass);
    for(let k=-1;k<2;k++)shape.ellipsoid(k===0?color('straw'):red,meal.clone().add(point(k*.066,angle+.18,.041)),.035,.029,.033,9,6);
    lathe(cup,[[.043,0],[.053,.112],[.044,.113],[.039,.093]],china,15);
    lathe(cup,[[.052,.109],[.054,.115],[.048,.117]],brass,15);
    lathe(cup,[[.041,.097],[0,.097]],edge,15);
    const handle=[];
    for(let i=0;i<=9;i++){
      const fraction=i/9;
      handle.push(cup.clone().add(point(.046+.037*Math.sin(fraction*Math.PI),angle+.94,.092-.066*fraction)));
    }
    shape.cord(china,handle,.007,5,10);
  }
  const vase=V(0,.799,0);
  lathe(vase,[[.073,0],[.096,.052],[.072,.165],[.042,.182],[.034,.209],[.049,.227]],color('pollen'));
  const petals=[color('cloud'),color('lilac'),red];
  for(let i=0;i<8;i++){
    const flower=point(.091,TAU*i/8,.293+.065*(i%3)/2).add(vase);
    shape.cord(color('larch'),[vase,flower],.003,4,3);
    for(let p=0;p<5;p++)shape.ellipsoid(petals[i%3],flower.clone().add(point(.024,TAU*p/5,0)),.019,.016,.019,7,4);
    shape.ellipsoid(brass,flower,.019,.024,.019,6,4);
  }
  const meal=shape.panel('A table for four');
  meal.position.set(TABLE.x,TABLE.y,TABLE.z);
  return meal;
}

function balloon(count){
  const form=new Detail();
  const hot=color('noon').multiplyScalar(1.45),amber=color('worklight').multiplyScalar(1.26);
  const shade=color('signal'),wood=color('hide');
  form.grid(24,15,(u,v)=>{
    const seam=Math.sin(u*TAU*6)**12;
    const light=hot.clone().lerp(amber,smooth(v,0,.42));
    return light.lerp(shade,.31*seam+.49*smooth(v,.52,1));
  },(u,v)=>{
    const angle=u*TAU;
    const r=.139+.051*Math.sin(v*Math.PI)-.131*smooth(v,.71,1);
    return V(Math.sin(angle)*r,v*.463,Math.cos(angle)*r);
  });
  form.grid(20,2,wood,(u,v)=>V(Math.sin(u*TAU)*.141,v*.021-.006,Math.cos(u*TAU)*.141));
  form.ellipsoid(hot,V(0,.03,0),.044,.083,.044,11,7);
  const mesh=form.panel('Lanterns');
  const lanterns=new THREE.InstancedMesh(mesh.geometry,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),count);
  lanterns.name='Lanterns';lanterns.frustumCulled=false;
  lanterns.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return lanterns;
}

// The keepsake is tied to the outside edge of the pack. It uses a different
// mount from the four metal seals so it never hides the player's best times.
function favour(world){
  const model=world.cast.lead.model,bone=model.getObjectByName('spine_03');
  const cloth=new Detail(),red=color('poppy'),gold=color('inlay');
  for(const side of [-1,1]) {
    cloth.grid(8,15,(u,v)=>u<.15||u>.84?gold:red,(u,v)=>
      V(-.101+.031*side*v+(u-.5)*.019+.006*Math.sin(v*TAU+.4*side),
        1.372-v*(.125+.021*side)+.009*Math.abs(.5-u),
        -.305-.012*v-.006*Math.sin(v*TAU*1.4+u+side)),false,false);
  }
  cloth.ellipsoid(red,V(-.101,1.37,-.297),.025,.019,.016);
  cloth.ellipsoid(gold,V(-.101,1.37,-.311),.012,.012,.004);
  const charm=cloth.panel('Mira’s ribbon');
  let skin;
  model.traverse(mesh=>{if(!skin&&mesh.isSkinnedMesh&&mesh.skeleton.bones.includes(bone))skin=mesh});
  const index=skin.skeleton.bones.indexOf(bone);
  charm.applyMatrix4(skin.skeleton.boneInverses[index].clone().multiply(skin.bindMatrix));
  bone.add(charm);
}

// This optional event never locks the route. Its table has a single collider
// and decorative paper lanterns use one instanced draw regardless of count.
export function homecoming(world) {
  const cue=(name,volume)=>world.app.audio?.effect(name,volume);
  const stream=mulberry32(3077);
  const paths=Array.from({length:world.small?11:23},(_,i)=>({
    angle:TAU*(i+stream())/23, r:1.49+stream()*2.46,
    speed:.651+stream()*.31, phase:stream()*TAU,delay:i*.163,
    sway:.82+stream()*.64,scale:.53+stream()*.46
  }));
  const pose=new THREE.Object3D();
  let table=null,lights=null,begin=-Infinity,spoken=-1;
  const distance=()=>Math.abs(world.actor.pos.y-TABLE.y)<1.85?range(world.actor.pos,TABLE.x,TABLE.z):Infinity;
  const near=()=>world.town.progress.ready&&distance()<EVENT.near;
  function setup() {
    table=supper();lights=balloon(paths.length);
    world.scene.add(table,lights);lights.visible=false;
    const floor=new THREE.CylinderGeometry(TABLE.radius,TABLE.radius,.801,18);
    floor.computeBoundingBox();
    const slot=Math.max(0,world.scenery.contact.slots.indexOf('Wood'));
    floor.setAttribute('materialId',new THREE.Uint8BufferAttribute(new Uint8Array(floor.attributes.position.count).fill(slot),1));
    world.scenery.contact.register({key:'SummerTable',floor:true,n:1,
      placements:[TABLE.x,TABLE.z,TABLE.y+.391,0,1,1,1,0,0]},floor);
    if(memory.reunion)favour(world);
  }
  function say(k) {
    const [,name,line]=DINNER[k];
    world.events.talk=name;
    world.say(name,line,k===2?6.32:5.1);
    spoken=k;
  }
  function trigger() {
    if(spoken>=0&&spoken<DINNER.length-1){
      // Advance dialogue without advancing the sky animation.
      say(spoken+1);
      return;
    }
    if(world.t<begin+EVENT.life)return;
    begin=world.t;
    cue('Chime',.397);
    if(!memory.reunion){
      memory.reunion=true;save();favour(world);
      notice('A table for four   ·   Mira’s ribbon');
    }
    say(0);
  }
  function reset(){begin=-Infinity;spoken=-1}
  function step(t){
    if(!world.town.progress.ready)return;
    if(!table)setup();
    table.visible=distance()<EVENT.far;
    const elapsed=t-begin;
    if(!table.visible||world.events.vehicle){lights.visible=false;return}
    if(elapsed<EVENT.life+EVENT.release&&distance()<7&&spoken<DINNER.length-1&&elapsed>=DINNER[spoken+1][0])say(spoken+1);
    lights.visible=elapsed>=EVENT.light&&elapsed<EVENT.life+EVENT.release*2;
    if(!lights.visible)return;
    for(let i=0;i<paths.length;i++) {
      const path=paths[i],age=Math.max(0,elapsed-path.delay-EVENT.light);
      const size=path.scale*smooth(age,0,.68)*(1-smooth(age,EVENT.life-3,EVENT.life));
      const angle=path.angle+.067*age;
      const r=path.r+age*.13;
      pose.position.set(TABLE.x+r*Math.cos(angle)+Math.sin(age*.96+path.phase)*.26,
        TABLE.y+1.16+path.speed*age+.22*Math.sin(age+.31*path.phase),
        Math.max(51.07,TABLE.z-.39+r*Math.sin(angle))+age*.156);
      pose.rotation.set(.071*Math.sin(age*1.14+i),angle,.13*Math.cos(age*1.46+i));
      pose.scale.setScalar(Math.max(.00001,size));pose.updateMatrix();
      lights.setMatrixAt(i,pose.matrix);
    }
    lights.instanceMatrix.needsUpdate=true;
  }
  function commands(){
    const playing=world.t<begin+EVENT.life;
    if(playing&&spoken===2)return [];
    return [{key:'E',action:'use',name:playing?'Continue':memory.reunion?'Light lanterns':'Join the table'}];
  }
  return {step,reset,trigger,near,commands};
}
