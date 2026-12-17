import * as THREE from 'three';
import {clamp, color, getFile, mix, mulberry32, readData,smooth,vec} from './field.js';
import {skyVertex,skyFragment,worldVertex,worldFragment} from './surface.js';

import {grove,leafDepth} from './botany.js';
const LAMP_COUNT=5;
const packed = values=>Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value}]));

async function tiles(role) {
  const response=await getFile('./art/field-'+role+'.webp');
  const map=await createImageBitmap(await response.blob());
  return map;
}

// Each WebGL layer contains one local CC0 physical swatch. Separate layers
// prevent one material bleeding into another at oblique angles and distant mips.
async function textureArrays(info,small) {
  const originals=await Promise.all(['D','N','ARM'].map(tiles));
  const edge=small?256:info.size, count=info.textures.length;
  const canvas=document.createElement('canvas');
  canvas.width=edge;canvas.height=edge;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const art=new Uint8Array(edge*edge*count*4);
  const relief=new Uint8Array(art.length);
  for(let i=0;i<count;i++) {
    const maps=originals.map(page=>{
      ctx.drawImage(page,i%6*info.size,Math.floor(i/6)*info.size,info.size,info.size,0,0,edge,edge);
      return ctx.getImageData(0,0,edge,edge).data;
    });
    const [rgb,bump,metal]=maps;
    for(let p=0,k=i*rgb.length;p<rgb.length;p+=4,k+=4) {
      art[k]=rgb[p];art[k+1]=rgb[p+1];art[k+2]=rgb[p+2];art[k+3]=metal[p];
      relief[k]=bump[p];relief[k+1]=bump[p+1];relief[k+2]=metal[p+1];relief[k+3]=metal[p+2];
    }
    if(i%3===2)await new Promise(resolve=>setTimeout(resolve,0));
  }
  for(const image of originals)image.close();
  function array(data,srgb=false) {
    const sampler=new THREE.DataArrayTexture(data,edge,edge,count);
    sampler.wrapS=sampler.wrapT=THREE.RepeatWrapping;
    sampler.generateMipmaps=true;
    sampler.minFilter=THREE.LinearMipmapLinearFilter;
    sampler.magFilter=THREE.LinearFilter;
    sampler.anisotropy=small?1:4;
    if(srgb)sampler.colorSpace=THREE.SRGBColorSpace;
    sampler.needsUpdate=true;
    return sampler;
  }
  return [array(art,true),array(relief)];
}

function shaderBook(manifest,info) {
  const defines={LAMP_COUNT};
  const swatches=[],coats=[];
  manifest.slots.forEach((name,i)=>{
    defines['MAT_'+name]=i;
    const [key,rough,metal,weight,coverage]=info.COATS[name]??[name,.726,0,.62,.71];
    const idx=info.textures.indexOf(key);
    swatches.push(new THREE.Vector4(...(info.BASES[key]??[1,1,1]),idx));
    coats.push(new THREE.Vector4(rough,metal,weight,coverage));
  });
  info.textures.forEach((name,index)=>{defines['TEX_'+name]=index});
  defines.FINISH_COUNT=manifest.slots.length;
  return {defines,coats,swatches};
}
function noise() {
  const gen=mulberry32(1148965),width=256;
  const bytes=Uint8Array.from({length:width*width},()=>Math.round(gen()*255));
  const map=new THREE.DataTexture(bytes,width,width,THREE.RedFormat);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}

const sunPaths=[
  ['noon','summer','haze','cloud',-.525,.569,-.657,2.42,1.3,.931],
  ['worklight','cornflower','cork','inlay',.48,.253,-.814,2.37,.93,.88],
  ['mist','smoked','cornflower','summer',.69,.362,-.623,.625,.89,.45],
];
const sunParameters=sunPaths.map(([beam,sky,haze,cloud,x,y,z,power,skyPower,ambient])=>({
  sun:color(beam).lerp(color('quartz'),.27).multiplyScalar(power),
  sky:color(sky).lerp(color('ocean'),.286).multiplyScalar(skyPower),
  haze:color(haze).lerp(color('summer'),.39),cloud:color(cloud),
  toward:new THREE.Vector3(x,y,z).normalize(),ambient,power
}));
const lightColor={worklight:'worklight',noon:'noon',ice:'summer',signal:'pollen'};

export async function lightScene(stage,manifest,data,small) {
  const {renderer,scene}=stage;
  const info=await readData('./art/surfaces.json');
  const [[albedo,relief],botany]=await Promise.all([textureArrays(info,small),grove(small)]);
  const {defines,coats,swatches}=shaderBook(manifest,info);
  const lamps=data.lamps.map(([x,z,y,watts,radius,tint])=>({
    spot:new THREE.Vector4(x,y,z,radius),energy:color(lightColor[tint]??'worklight').multiplyScalar(Math.min(2.3,watts/19)),
    distance:0,position:new THREE.Vector3(x,y,z)
  }));
  const state=packed({
    uSprigs:botany.sprigs,uTrees:botany.range,uAlbedo:albedo, uRelief:relief,uNoise:noise(), uCoat:coats, uSwatch:swatches,
    uSun:new THREE.Color(),uSky:new THREE.Color(),uCloud:new THREE.Color(),uFog:new THREE.Color(),uToward:new THREE.Vector3(),
    uTraveller:new THREE.Vector3(),uClock:0,uFill:1,uShelter:0,uNight:0,
    uReflection:null,uPlane:new THREE.Vector4(),uMirror:new THREE.Matrix4(),
    uScreen:new THREE.Vector4(-1,0,0,0),uStep:new THREE.Vector4(),uWave:new THREE.Vector4(),uFlow:new THREE.Vector4(),
    uBeacon:new THREE.Vector4(),uWake:new THREE.Vector4(),
    uLight:Array.from({length:LAMP_COUNT},()=>new THREE.Vector4()),
    uPower:Array.from({length:LAMP_COUNT},()=>new THREE.Color()),
  });
  function finish(translucent) {
    const uniforms={...THREE.UniformsUtils.clone(THREE.UniformsLib.lights),...state};
    const material=new THREE.ShaderMaterial({
      defines:{...defines,VEIL:translucent?1:0},uniforms,
      vertexShader:worldVertex,fragmentShader:worldFragment,lights:true,
      transparent:translucent,depthWrite:!translucent,side:THREE.DoubleSide,
      forceSinglePass:true
    });
    material.name=translucent?'Highwater · glass and spray':'Highwater · field materials';
    return material;
  }
  const opaque=finish(false),lucent=finish(true);
  const gl=renderer.getContext();
  opaque.alphaToCoverage=gl.getParameter(gl.SAMPLES)>1;
  const canopy=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),new THREE.ShaderMaterial({
    vertexShader:skyVertex,fragmentShader:skyFragment,uniforms:state,depthWrite:false,depthTest:true,side:THREE.BackSide
  }));
  canopy.scale.setScalar(900);
  canopy.renderOrder=21;
  canopy.name='Moving cloud bank';
  canopy.frustumCulled=false;
  scene.add(canopy);
  const sun=new THREE.DirectionalLight();
  const hemi=new THREE.HemisphereLight(color('cloud'),color('pavement'),1.2);
  const bounce=new THREE.DirectionalLight(color('summer'),.52);
  scene.add(sun,sun.target,hemi,bounce);
  const anchor=new THREE.PointLight(color('worklight'),2,7,2);
  scene.add(anchor);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  sun.castShadow=true;
  const radius=small?13:21;
  Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:.15,far:115});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.setScalar(small?1024:2048);
  sun.shadow.normalBias=.0235;
  sun.shadow.bias=-.00026;
  sun.shadow.radius=1.58;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.07;
  const target=new THREE.Vector3();
  const cache={mode:-1,position:new THREE.Vector3(Infinity,0,Infinity)};
  function adjust(actor,camera,t,mode,shelter,snap=false) {
    const p=sunParameters[mode];
    const pos=actor.pos;
    const blend=snap||cache.mode<0?1:.112;
    cache.mode=mode;
    state.uSun.value.lerp(p.sun,blend);
    state.uSky.value.lerp(p.sky,blend);
    state.uCloud.value.lerp(p.cloud,blend);
    state.uFog.value.lerp(p.haze,blend);
    state.uToward.value.lerp(p.toward,blend).normalize();
    state.uFill.value=mix(state.uFill.value,p.ambient,blend);
    state.uNight.value=mix(state.uNight.value,mode*.5,blend);
    state.uClock.value=t;
    state.uShelter.value=shelter;
    state.uTraveller.value.copy(pos);
    state.uStep.value.set(actor.pace||0,actor.yaw,actor.grounded?1:0,actor.wet?1:0);
    canopy.position.copy(camera.position);
    const unit=radius*2/sun.shadow.mapSize.x;
    target.copy(pos).multiplyScalar(1/unit).round().multiplyScalar(unit);
    sun.target.position.copy(target);
    sun.position.copy(target).addScaledVector(state.uToward.value,67);
    sun.color.copy(state.uSun.value);
    sun.intensity=1.22-.69*shelter;
    hemi.intensity=(1.58*state.uFill.value+.54*shelter);
    hemi.color.copy(state.uCloud.value).lerp(color('glint'),.37);
    bounce.position.copy(state.uToward.value).negate();
    bounce.position.y=.274;
    bounce.intensity=.83*state.uFill.value;
    if(cache.position.distanceToSquared(pos)>1.3||snap) {
      cache.position.copy(pos);
      for (const lamp of lamps)lamp.distance=pos.distanceToSquared(lamp.position);
      lamps.sort((a,b)=>a.distance-b.distance);
      for(let i=0;i<LAMP_COUNT;i++) {
        state.uLight.value[i].copy(lamps[i].spot);
        state.uPower.value[i].copy(lamps[i].energy);
      }
      anchor.position.copy(lamps[0].position);
      anchor.color.copy(lamps[0].energy);
    }
    anchor.intensity=(2.68+state.uNight.value*4+shelter*6)*clamp(1-lamps[0].distance/66);
    renderer.toneMappingExposure=.978+shelter*.282+state.uNight.value*.116;
  }
  const shaped=new Set(['Bough','Spray','Sedge','Wild'].map(name=>manifest.slots.indexOf(name)));
  return {opaque,lucent,state,adjust,sun,canopy,shaped,species:botany.species,leafShade:leafDepth(defines,state)};
}
