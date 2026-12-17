import * as THREE from 'three';
import {getFile,color,clamp} from './field.js';
import {inflate} from './bank-format.js';
import {cut,weave} from './town-tailor-dyes.js';
import {finishFit} from './town-tailor-cut.js';
import {finishCloth} from './town-tailor-finish.js';
import {identity} from './town-tailor-motion.js';

// All four workwear rigs share a set of textile maps. The source duck and rib
// swatches are pre-dyed, so multiplying another tint into them hid their weave
// in shade. Keep their lightness variation and apply the local dye only once.
const SWATCHES=['Skin','Trouser','Crop','Duck','Rib','Hide','Canvas'];
const MEAN=[1,31,67,117,84,53,75];
const FABRIC=['Skin','Trouser','Crop','Duck','Rib','Seam','Oxide','Brass',
  'Hide','Oil','Signal','Sclera','Iris','Pupil','Hair','Canvas'];
const SIZE=320;
// Coat, cuffs, trousers, hair, apron, skin exposure. The hero's light canvas
// and white equipment stay exclusive to the player.
const DYES=[
  ['inlet','tag','smoked','shadowRoot','pollen',.98],       // Mira
  ['pollen','smoked','slate','brow','seam',.81],            // Ren
  ['cornflower','noon','tarnish','hair','poppy',.68],      // Kaya
  ['wax','chalk','weave','brow','inlay',.91],
  ['poppy','iron','cord','shadowRoot','straw',.74],
  ['smoked','straw','pavement','brow','inlay',.84],
  ['conduit','tag','shade','honey','nylon',1.04],
  ['chalk','flag','enamel','hair','inlet',.92],
  ['moss','chalk','iron','hair','cord',.59],
  ['slate','bronze','oil','chalkBoot','weave',.72],
  ['straw','signal','seam','shadowRoot','chalk',1.02],
  ['ocean','inlay','weave','honey','pavement',1.06],
  ['thistle','haze','flue','soot','smoked',.72],
  ['patina','pupil','cornflower','brow','slate',.59],
  ['nylon','inlet','slate','hair','signal',.87],
  ['lilac','inlay','cord','brow','twine',.79],
  ['mill','chalk','slate','brow','pollen',.64],
  ['enamel','cornflower','granite','honey','tag',1.03]
];

export async function loadPatterns() {
  const source=new Uint8Array(await (await getFile('./cast/Town.lod')).arrayBuffer());
  const raw=await inflate(source);
  const length=new DataView(raw.buffer,raw.byteOffset).getUint32(4,true);
  const decoder=new TextDecoder();
  if(decoder.decode(raw.subarray(0,4))!=='HWL1')throw Error('Unsupported resident geometry');
  const manifest=JSON.parse(decoder.decode(raw.subarray(8,length+8)));
  const indices=new Uint16Array(raw.buffer,raw.byteOffset+8+length+(length%2));
  for(const spec of Object.values(manifest)){
    spec.levels=spec.levels.map(([start,words])=>{
      const slice=indices.subarray(start,start+words);
      for(let k=1;k<slice.length;k++)slice[k]+=slice[k-1];
      return slice;
    });
  }
  return manifest;
}

function fabrics(file) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=SIZE;
  const context=canvas.getContext('2d',{willReadFrequently:true});
  const stride=SIZE*SIZE*4;
  const pixels=new Uint8Array((SWATCHES.length+1)*stride);
  weave(pixels.subarray(SWATCHES.length*stride),SIZE);
  file.scene.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    const item=mesh.material,slot=SWATCHES.indexOf(item.name.slice(3));
    if(slot<0||!item.map)return;
    context.clearRect(0,0,SIZE,SIZE);
    context.drawImage(item.map.image,0,0,SIZE,SIZE);
    const {data}=context.getImageData(0,0,SIZE,SIZE);
    const layer=pixels.subarray(stride*slot,stride*(slot+1));
    if(!slot){layer.set(data);return}
    for(let k=0;k<data.length;k+=4) {
      const luminance=(data[k]*.24+data[k+1]*.68+data[k+2]*.08)/MEAN[slot];
      const tone=data[k+3]<16?191:clamp(218+152*(luminance-1),72,255);
      layer[k]=layer[k+1]=layer[k+2]=tone;
      layer[k+3]=data[k+3];
    }
  });
  const texture=new THREE.DataArrayTexture(pixels,SIZE,SIZE,SWATCHES.length+1);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.magFilter=THREE.LinearFilter;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}

const loomVertex=`
attribute vec2 fabric;    // Source swatch and local dye slot for this panel.
varying vec4 vPanel;      // Unwrapped UV, swatch and local dye slot.
uniform vec3 dyes[${FABRIC.length}];  // Linear pigments including eyes and hardware.
`;
const loomFragment=`
varying vec4 vPanel;
uniform highp sampler2DArray weaves; // Original albedo detail, one map per fibre.
`;
const surfaceSample=`
  if (vPanel.z > -0.5) {
    vec4 cloth = texture(weaves, vPanel.xyz);
    if (abs(vPanel.z - 2.0) < 0.25 && cloth.a < 0.37) discard;
    diffuseColor.rgb *= cloth.rgb;
  }
  float fittings = 1.0 - step(0.1, abs(vPanel.w - 7.0));
`;
function dyebath([coat,cuffs,trousers,hair,apron,exposure],texture,profile,atlas) {
  const complexion=color('glint').lerp(color('noon'),.19).multiplyScalar(exposure);
  const pigments=[complexion,color(trousers),color(hair),color(coat),color(cuffs),
    color(coat).multiplyScalar(.56),color('tarnish'),color('inlay'),color('hide'),
    color('oil'),color('signal'),color('sclera'),color('iris'),color('pupil'),color(hair),color(apron)];
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.792});
  if(profile) {
    identity(material,profile);
    const {house}=profile;
    const shell=house.coat??coat;
    pigments[3]=color(shell).lerp(profile.wash,profile.tint).multiplyScalar(profile.value);
    pigments[4]=color(house.band??cuffs).lerp(pigments[3],.136);
    pigments[5]=pigments[3].clone().multiplyScalar(.561);
    pigments[2]=pigments[14]=profile.hair;
    pigments[15]=color(house.apron??apron).lerp(profile.yarn,.141);
    pigments[0].multiplyScalar(1.043-.083*profile.features.z);
  }
  material.customProgramCacheKey=()=>profile?'town-loom-grown':'town-loom-friends';
  material.onBeforeCompile=shader=>{
    shader.uniforms.dyes={value:pigments};
    shader.uniforms.weaves={value:texture};
    shader.vertexShader=loomVertex+shader.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      vPanel = vec4(uv, fabric);
      vColor.rgb *= dyes[int(fabric.y)];
    `);
    shader.fragmentShader=loomFragment+shader.fragmentShader
      .replace('#include <map_fragment>',surfaceSample)
      .replace('#include <metalnessmap_fragment>','float metalnessFactor = fittings * 0.735;')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor = roughness - fittings * 0.43;');
    if(profile)finishCloth(shader,profile,atlas);
  };
  return material;
}
export function wardrobe(baker,atlas) {
  const texture=fabrics(baker);
  const named=DYES.map(dye=>dyebath(dye,texture));
  const residents=new Map();
  named.resident=(outfit,look,id='')=>{
    if(look<3)return named[look];
    const key=outfit+'|'+look+'|'+id;
    if(!residents.has(key)) {
      const dyes=DYES[look]??DYES[4];
      residents.set(key,dyebath(dyes,texture,cut(outfit,look,id),atlas));
    }
    return residents.get(key);
  };
  return named;
}

// A worker costs one skinned draw, not a draw per button, eyeball or sleeve.
// Levels only replace the index buffer. They share all six original skin,
// surface and animation streams and the same live skeleton.
export function tailor(file,spec,material,outfit) {
  const parts=new Map();
  file.scene.traverse(mesh=>{
    if(mesh.isSkinnedMesh)parts.set(mesh.material.name.slice(3),mesh);
  });
  const cloth=new THREE.BufferGeometry();
  const members=spec.order.map(key=>parts.get(key));
  const primary=members[0];
  const channels=['position','normal','uv','skinIndex','skinWeight','color'];
  for(const name of channels) {
    const first=primary.geometry.getAttribute(name);
    const format=first.array.constructor;
    const values=new format(spec.vertices*first.itemSize);
    let offset=0;
    for(const member of members){
      const attr=member.geometry.getAttribute(name);
      if(attr.itemSize!==first.itemSize||attr.normalized!==first.normalized)throw Error('Mismatched '+name);
      values.set(attr.array,offset);offset+=attr.array.length;
    }
    if(offset!==values.length)throw Error('Outdated resident index');
    cloth.setAttribute(name,new THREE.BufferAttribute(values,first.itemSize,first.normalized));
  }
  const tags=new Float32Array(spec.vertices*2);
  const near=new Uint16Array(members.reduce((total,member)=>total+member.geometry.index.count,0));
  let start=0,word=0;
  for(const member of members){
    const key=member.material.name.slice(3);
    const map=SWATCHES.indexOf(key),materialId=FABRIC.indexOf(key);
    const original=member.geometry;
    for(const index of original.index.array)near[word++]=start+index;
    for(let i=0;i<original.attributes.position.count;i++,start++){
      tags[start*2]=map;tags[start*2+1]=materialId;
    }
    if(member!==primary)member.removeFromParent();
  }
  cloth.setAttribute('fabric',new THREE.BufferAttribute(tags,2));
  cloth.setIndex(new THREE.BufferAttribute(near,1));
  cloth.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.962,0),1.15);
  const {variants,wrap}=finishFit(cloth,spec.levels,primary,outfit);
  function view(index,count) {
    const level=new THREE.BufferGeometry();
    for(const [key,attr] of Object.entries(cloth.attributes))level.setAttribute(key,attr);
    level.setIndex(index);
    if(count!==undefined)level.setDrawRange(0,count);
    level.boundingSphere=cloth.boundingSphere;
    return level;
  }
  file.warm=variants.map((levels,style)=>levels.map((indices,lod)=>{
    if(style===0&&lod===0)return cloth;
    return view(new THREE.BufferAttribute(indices,1));
  }));
  // Either draw the tucked collar or stop before its first triangle. These
  // views share the very same GPU index and vertex buffers.
  file.variants=file.warm.map((levels,style)=>style===0?levels:levels.map((level,lod)=>
    view(level.index,level.index.count-wrap[lod].length)));
  file.levels=file.variants[0];
  primary.geometry=cloth;
  primary.material=material;
  primary.name='Workwear';
  return file;
}
