import * as THREE from 'three';
import {readData,getFile} from './field.js';

// One branch per layer, including its own transparent border and mip chain.
// The two tree views come from orthographic projections of this exact model.
async function plates(name,xCount,yCount,edge) {
  const file=await getFile('./art/'+name+'.webp');
  const image=await createImageBitmap(await file.blob());
  const pitch=image.width/xCount;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=edge;
  const input=canvas.getContext('2d',{willReadFrequently:true});
  input.globalCompositeOperation='copy';
  const stride=edge*edge*4,layers=xCount*yCount;
  const packed=new Uint8Array(stride*layers);
  for(let layer=0;layer<layers;++layer) {
    input.drawImage(image,layer%xCount*pitch,Math.floor(layer/xCount)*pitch,pitch,pitch,0,0,edge,edge);
    packed.set(input.getImageData(0,0,edge,edge).data,layer*stride);
  }
  image.close();
  const sheets=new THREE.DataArrayTexture(packed,edge,edge,layers);
  sheets.generateMipmaps=true;
  sheets.minFilter=THREE.LinearMipmapLinearFilter;sheets.magFilter=THREE.LinearFilter;
  sheets.needsUpdate=true;
  return sheets;
}

export async function grove(small) {
  const [species,sprigs,range]=await Promise.all([
    readData('./art/sprigs.json'),plates('sprigs',2,2,small?384:768),plates('canopies',5,4,small?192:320)
  ]);
  return {species,sprigs,range};
}

// Keep the broad structure of a tree in shadow maps but only cast shadows from
// actual leaves. A solid quad in place of a spray would blacken entire streets.
export function leafDepth(defines,state) {
  const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
  depth.defines={...defines};
  depth.onBeforeCompile=shader=>{
    shader.uniforms.uSprigs=state.uSprigs;
    shader.vertexShader=`
      attribute float materialId;
      varying vec2 fineUv;
      flat varying int brush;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      fineUv=uv;brush=int(materialId+.5);
    `);
    shader.fragmentShader=`
      uniform highp sampler2DArray uSprigs; // individual silhouette cutouts
      varying vec2 fineUv;
      flat varying int brush;
    `+shader.fragmentShader.replace('#include <alphatest_fragment>',`
      int mapId=(brush==MAT_Bough?0:brush==MAT_Spray?1:brush==MAT_Sedge?2:brush==MAT_Wild?3:-1);
      if(mapId>=0 && texture(uSprigs,vec3(fineUv,float(mapId))).a<.309)discard;
    `);
  };
  return depth;
}

export function distantTree(row,bounds,species,slots) {
  const {min,max}=bounds;
  const position=[],normal=[],uv=[],indices=[];
  for(let axis=0;axis<2;++axis) {
    const mid=axis===0?(min.z+max.z)*.5:(min.x+max.x)*.5;
    const lo=axis===0?min.x:min.z,hi=axis===0?max.x:max.z;
    const id=position.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
      const x=u?hi:lo,y=v?min.y:max.y;
      position.push(axis===0?x:mid,y,axis===0?mid:x);
      const side=(u-.5)*145;
      normal.push(axis===0?side:26,v?63:93,axis===0?26:side);
      uv.push(u,v);
    }
    indices.push(id,id+1,id+2,id,id+2,id+3);
  }
  const slot=new Uint8Array(8).fill(slots.length+species[row.key]);
  slot.fill(slots.length+species[row.key]+1,4);
  return {position:new Float32Array(position),normal:new Int8Array(normal),uv:new Float32Array(uv),
    dye:new Uint8Array(32).fill(255),slot,indices:new Uint16Array(indices),solid:indices.length};
}
