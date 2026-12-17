import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {inflate} from './bank-format.js';
import {loadPatterns,wardrobe,tailor} from './town-wardrobe.js';
import {clamp,ease,getFile,mix,smooth} from './field.js';
import {crowd} from './town-crowd.js';

const loader=new GLTFLoader();
const CYCLE={Walk:1.46,Run:3.04};
const models=new Map();

async function cast(name) {
  if(!models.has(name))models.set(name,(async()=>{
    const response=await getFile('./cast/'+name+'.body');
    const binary=await inflate(new Uint8Array(await response.arrayBuffer()));
    const loaded=await loader.parseAsync(binary.buffer,'');
    loaded.scene.traverse(part=>{
      if(!part.isMesh)return;
      part.castShadow=true;part.receiveShadow=true;
      part.frustumCulled=false;
      const surface=part.material;
      if(surface.map)surface.map.anisotropy=4;
      if(surface.normalMap)surface.normalMap.anisotropy=2;
      if(surface.alphaTest>0)surface.alphaToCoverage=true;
    });
    return loaded;
  })().catch(error=>{models.delete(name);throw error}));
  return models.get(name);
}

class Rig {
  constructor(stage,file,primary) {
    this.model=primary?file.scene:SkeletonUtils.clone(file.scene);
    stage.add(this.model);
    this.mixer=new THREE.AnimationMixer(this.model);
    this.actions={};
    for(const clip of file.animations) {
      const action=this.mixer.clipAction(clip);
      action.play();
      action.paused=true;
      this.actions[clip.name]=action;
    }
    this.phase=0;
    this.jump=0;
    this.head=this.model.getObjectByName('head');
    this.hand=this.model.getObjectByName('hand_r');
    this.baseHead=this.head.quaternion.clone();
    this.walk=0;this.run=0;this.air=0;
  }
  animate(pos,yaw,speed,t,dt,airborne=0) {
    this.model.position.copy(pos);
    this.model.rotation.y=Math.PI/2-yaw;
    const acts=this.actions;
    const stepping=smooth(speed,.038,1.047);
    const sprint=acts.Run?smooth(speed,1.82,3.714):0;
    this.walk=ease(this.walk,stepping,18,dt);
    this.run=ease(this.run,sprint,13,dt);
    this.air=ease(this.air,airborne>0?1:0,27,dt);
    this.phase=(this.phase+dt*speed/mix(CYCLE.Walk,CYCLE.Run,sprint))%1;
    const weights={Jump:this.air,Rest:(1-this.walk)*(1-this.air),Run:this.run*this.walk*(1-this.air),Walk:this.walk*(1-this.run)*(1-this.air)};
    for(const [name,action] of Object.entries(acts)) {
      const duration=action.getClip().duration;
      const time=name==='Rest'?t%duration:name==='Jump'?clamp(airborne,0,.993)*duration:this.phase*duration;
      action.time=time;
      action.setEffectiveWeight(weights[name]);
    }
    this.mixer.update(0);
  }
}

export async function troupe(scene,journey,lowMemory,update) {
  const outfits=['Traveller','Porter','Baker','Operator','Steward'];
  let loaded=0;
  const [patterns,files]=await Promise.all([loadPatterns(),Promise.all(outfits.map(async outfit=>{
    const file=await cast(outfit);
    update(++loaded/outfits.length);
    return file;
  }))]);
  const fabrics=wardrobe(files[2]);
  for(let k=1;k<files.length;++k)tailor(files[k],patterns[outfits[k]],fabrics[0]);

  const lead=new Rig(scene,files[0],true);
  const running=files[0].animations.find(action=>action.name==='Run');
  const patternsByName=new Map();
  for(let index=1;index<files.length;index++) {
    const file=files[index];
    // All adults share the same bind skeleton and retargeted run. Drop static
    // joints from the crowd mixer after baking their constant value once.
    const animations=[...file.animations,running].filter(Boolean);
    const changing=new Set();
    const constants=new Map();
    for(const clip of animations)for(const track of clip.tracks) {
      const count=track.getValueSize(),values=track.values;
      const prior=constants.get(track.name)??values;
      for(let k=0;k<values.length;k++)if(Math.abs(values[k]-prior[k%count])>.00003) {
        changing.add(track.name);break;
      }
      constants.set(track.name,values);
    }
    for(const [address,values] of constants) {
      if(changing.has(address))continue;
      const [bone,property]=address.split('.');
      file.scene.getObjectByName(bone)?.[property]?.fromArray(values);
    }
    const clips=animations.map(clip=>new THREE.AnimationClip(clip.name,clip.duration,
      clip.tracks.filter(track=>changing.has(track.name))));
    patternsByName.set(outfits[index],{...file,animations:clips,pool:[]});
  }
  function claim(guest) {
    const {person}=guest;
    const file=patternsByName.get(person.wardrobe);
    let rig=file.pool.pop();
    if(!rig){
      rig=new Rig(scene,file,false);
      rig.body=rig.model.getObjectByName('Workwear');
      rig.levels=file.levels;
    }
    rig.body.material=fabrics[person.look];
    rig.model.scale.setScalar(person.scale);
    rig.model.visible=true;
    rig.phase=(person.phase+guest.clock)%1;
    rig.walk=smooth(guest.pace,.038,1.047);
    rig.run=0;rig.air=0;
    guest.rig=rig;
  }
  function recycle(guest) {
    guest.rig.model.visible=false;
    patternsByName.get(guest.person.wardrobe).pool.push(guest.rig);
    guest.rig=null;
  }
  const population=crowd(journey,claim,recycle);
  const headTwist=new THREE.Quaternion(),localUp=new THREE.Vector3(0,1,0);
  function advance(actor,camera,time,dt,talking,contact,visible) {
    lead.model.visible=visible;
    lead.animate(actor.pos,actor.yaw,actor.pace,time,dt,actor.air);
    if(visible&&actor.gaze) {
      lead.head.quaternion.multiply(headTwist.setFromAxisAngle(localUp,clamp(actor.gaze,-.48,.48)));
    }
    return population.advance(actor,camera,time,dt,talking,contact);
  }
  return {lead,people:population.active,crowd:population,advance};
}
