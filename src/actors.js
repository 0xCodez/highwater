import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {decodeModel} from './model-codec.js';
import {loadPatterns,wardrobe,tailor} from './town-wardrobe.js';
import {clamp,ease,getFile,mix,smooth} from './field.js';
import {crowd} from './town-crowd.js';
import {fitJacket,portraits} from './town-portraits.js';
import {outfitLevels} from './town-tailor-dyes.js';
import {manner} from './town-tailor-motion.js';

const loader=new GLTFLoader();
const CYCLE={Walk:1.46,Run:3.04};
const models=new Map();

async function cast(name) {
  if(!models.has(name))models.set(name,(async()=>{
    const response=await getFile('./cast/'+name+'.body');
    const binary=await decodeModel(new Uint8Array(await response.arrayBuffer()));
    const loaded=await loader.parseAsync(binary,'');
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

// neighbours.py::adapt broadens the torso in bind space. It also moves the
// outstretched hands and sleeves away from a shared, unscaled finger rig.
// Undo only that part of the fit, once per shared adult vertex buffer.
// The two columns of each pair are the x and z scales for the chest and hip.
const BODY_SHAPES={
  Porter: [.083,.137, .050,.123],
  Baker:  [-.065,-.021, .032,.059],
  Operator: [.019,.067, -.039,-.040],
  Steward: [-.098,-.120, -.026,-.013]
};
function fitHands(file,outfit) {
  const body=file.scene.getObjectByName('Workwear');
  const {position,normal,skinIndex}=body.geometry.attributes;
  const {bones}=body.skeleton;
  const arm=bones.map(({name})=>/^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)_/.test(name));
  const [chestX,chestZ,hipX,hipZ]=BODY_SHAPES[outfit];
  const elbow=1.304,wrist=1.164,delta=.001;
  function scale(y,result) {
    const blend=smooth(y,elbow,wrist);
    const chest=blend*smooth(y,.9,1.219);
    const hip=blend*smooth(y,.61,.91)*smooth(y,1.29,1.05);
    return result.set(1+chestX*chest+hipX*hip,1+chestZ*chest+hipZ*hip);
  }
  const size=new THREE.Vector2(),slope=new THREE.Vector2(),below=new THREE.Vector2();
  const surface=new THREE.Vector3();
  for(let i=0;i<position.count;++i) {
    const y=position.getY(i);
    if(y>=elbow||!arm[skinIndex.getX(i)])continue;
    scale(y,size);
    const x=position.getX(i)/size.x,z=position.getZ(i)/size.y;
    position.setXYZ(i,x,y,z);
    // Inverse-transpose of a width and depth correction varying along y.
    scale(y+delta,slope).sub(scale(y-delta,below)).multiplyScalar(.5/delta);
    const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
    surface.set(nx*size.x,ny+nx*x*slope.x+nz*z*slope.y,nz*size.y).normalize();
    normal.setXYZ(i,surface.x,surface.y,surface.z);
  }
}

class Rig {
  constructor(stage,file,primary) {
    this.model=primary?file.scene:SkeletonUtils.clone(file.scene);
    stage?.add(this.model);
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
    this.attitude?.restore();
    this.model.position.copy(pos);
    this.model.rotation.set(0,Math.PI/2-yaw,0);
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
    if(this.attitude) {
      if(!this.guest&&this.model.parent===this.context.clerks) {
        const state=this.context;
        if(this.clerk) {
          this.clerk('keeper:'+this.model.name);
          this.clerk=null;
        }
        // Shopkeepers continue trading at the same distance as before but
        // only carry portrait geometry when close to the camera.
        const range=pos.distanceToSquared(state.camera?.position??pos);
        this.body.geometry=this.levels[range<state.close?0:range<state.street?1:2];
      }
      this.attitude.animate(t,dt,pos,yaw,this.context);
    }
  }
}

export async function troupe(scene,journey,lowMemory,update) {
  const outfits=['Traveller','Porter','Baker','Operator','Steward'];
  let loaded=0;
  const [patterns,faces,files]=await Promise.all([loadPatterns(),portraits(),Promise.all(outfits.map(async outfit=>{
    const file=await cast(outfit);
    update(++loaded/outfits.length);
    return file;
  }))]);
  // Cache the consolidated prototypes so a failed world load can retry
  // without looking for material names already replaced by the tailor.
  const atlas=faces[0].getObjectByName('Face').material.map;
  const fabrics=files[2].dyes??=wardrobe(files[2],atlas);
  const context={actor:null,clerks:scene,camera:null,speaking:null,
    close:(lowMemory?3.68:6.23)**2,street:(lowMemory?9.51:14.4)**2};
  for(let k=1;k<files.length;++k)if(!files[k].levels) {
    tailor(files[k],patterns[outfits[k]],fabrics[0],outfits[k]);
    fitHands(files[k],outfits[k]);
  }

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
  // Fighters and shopkeepers keep their own persistent skeleton and mixer.
  // Clothes, textures and the level-of-detail buffers stay shared with the
  // street population. Callers own placement and attach rig.model once.
  function rival(outfit='Porter',look=4) {
    const file=patternsByName.get(outfit);
    if(!file)throw new Error('Unknown workwear rig '+outfit);
    const rig=new Rig(null,file,false);
    rig.body=rig.model.getObjectByName('Workwear');
    rig.context=context;
    rig.attitude=manner(rig);
    rig.clerk=name=>{
      rig.body.material=fabrics.resident(outfit,look,name);
      rig.levels=outfitLevels(file,outfit,name);
    };
    rig.body.material=fabrics.resident(outfit,look);
    rig.levels=file.levels;
    rig.model.visible=false;
    return rig;
  }
  function claim(guest,t) {
    const {person}=guest;
    const file=patternsByName.get(person.wardrobe);
    let rig=file.pool.pop();
    if(!rig){
      rig=new Rig(scene,file,false);
      rig.body=rig.model.getObjectByName('Workwear');
      rig.levels=file.levels;
    }
    if(person.friend)file.fitted??=fitJacket(file.levels,person.look);
    rig.levels=person.friend?file.fitted:outfitLevels(file,person.wardrobe,person.id);
    rig.context=context;
    rig.attitude??=manner(rig);
    rig.guest=guest;
    rig.body.material=fabrics.resident(person.wardrobe,person.look,person.id);
    rig.model.scale.setScalar(person.scale);
    rig.model.visible=true;
    rig.phase=(person.phase+(t-guest.lag)*person.pace/CYCLE.Walk)%1;
    rig.walk=smooth(guest.pace,.038,1.047);
    rig.run=0;rig.air=0;
    guest.rig=rig;
  }
  function recycle(guest) {
    guest.rig.attitude.restore();
    guest.rig.model.visible=false;
    guest.rig.guest=null;
    patternsByName.get(guest.person.wardrobe).pool.push(guest.rig);
    guest.rig=null;
  }
  const population=crowd(journey,claim,recycle);
  const headTwist=new THREE.Quaternion(),localUp=new THREE.Vector3(0,1,0);
  function advance(actor,camera,time,dt,talking,contact,visible) {
    context.actor=actor;context.camera=camera;context.speaking=talking;
    lead.model.visible=visible;
    lead.animate(actor.pos,actor.yaw,actor.pace,time,dt,actor.air);
    if(visible&&actor.gaze) {
      lead.head.quaternion.multiply(headTwist.setFromAxisAngle(localUp,clamp(actor.gaze,-.48,.48)));
    }
    return population.advance(actor,camera,time,dt,talking,contact);
  }
  return {lead,people:population.active,crowd:population,advance,portraits:faces,rival};
}
