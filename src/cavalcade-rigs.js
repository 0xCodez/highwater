// Reuse the loaded Golden chariot. One instance is an entire team, with each
// rigid piece pointing into a row of transforms. The same row feeds depth,
// lighting, and the moving trim. No second bank, images or skinned horse files.
import {BufferAttribute,BufferGeometry,DataTexture,DoubleSide,DynamicDrawUsage,FloatType,
  InstancedBufferAttribute,InstancedMesh,Matrix4,MeshDepthMaterial,PlaneGeometry,RGBAFormat,RGBADepthPacking,ShaderMaterial} from 'three';
import {color,TAU} from './field.js';
import {hitchedCab} from './event-parade.js';

const SILKS=['ocean','poppy','lake','lilac','flag','inlet','honey','ocean','poppy','lake','lilac','pollen'];
const COATS=['soot','wax','chalk','brow','granite','honey','seam','coal','cedar','facade','hair','brow'];
const GRID=[0,.091,.172];
const ROW_WIDTH=4;
const stride=16;
const bands=`
attribute float joint;    // rigid joint index encoded once in the shared geometry
attribute float teamSlot; // persistent table row, independent of frustum culling
attribute float trim;     // bridle, mane, sash or plume
uniform highp sampler2D uProcession; // four texels per affine matrix, then colours
vec4 teamInfo(int column) {
  return texelFetch(uProcession,ivec2(column,int(teamSlot)),0);
}
mat4 placement() {
  int column=int(joint)*4;
  return mat4(teamInfo(column),teamInfo(column+1),teamInfo(column+2),teamInfo(column+3));
}
`;
const silk=`
  vec4 livery=teamInfo(TEAM_SWATCH);
  vec4 coat=teamInfo(TEAM_SWATCH+1);
  if(vFinish==MAT_Hide) {
    float relief=clamp((dye.r+dye.g)*3.65,.35,1.37);
    float mane=trim==1. ? .25 : 1.;
    if(trim==2.) {
      float crest=smoothstep(.042,.226,position.y-.9*position.x);
      mane=mix(1.,.215,crest*(1.-smoothstep(.41,.733,position.x)));
    }
    vPigment.rgb=mix(vPigment.rgb,coat.rgb*(relief*mane),.93);
  }
  if(vFinish==MAT_Polish || (vFinish==MAT_Leather&&dye.r>.48&&dye.g<.265))
    vPigment.rgb=mix(vPigment.rgb,livery.rgb*.685,.87);
  if(trim>=3.) {
    if(trim==3. || trim==5.)vPigment.rgb=livery.rgb*(.79+.33*uv.y);
    float freeEnd=uv.x*uv.x;
    float breeze=uClock*(3.4+livery.w*4.5)+teamSlot*2.11-uv.x*5.75;
    if(trim>=5.) {
      worldPosition.xz+=toWorld[2].xz*freeEnd*(.083+.064*livery.w)*sin(breeze);
      worldPosition.y+=freeEnd*(.041*cos(breeze*.83)-.29*(1.-livery.w));
    } else {
      worldPosition.xz+=toWorld[0].xz*freeEnd*(.023+.042*livery.w)*sin(breeze);
      worldPosition.y+=freeEnd*.029*cos(breeze);
    }
  }
`;

function rigMaterials(source,table,count) {
  const uniforms={...source.uniforms,uProcession:{value:table}};
  const vertexShader=bands+source.vertexShader
    .replace('toWorld=toWorld*instanceMatrix;', 'toWorld=toWorld*placement();')
    .replace('vTile=uv;',silk+'\n  vTile=uv;');
  const paint=new ShaderMaterial({name:'Cavalcade · team livery',uniforms,defines:{...source.defines,TEAM_SWATCH:count*ROW_WIDTH},
    vertexShader,fragmentShader:source.fragmentShader,side:DoubleSide,lights:true});
  const depth=new MeshDepthMaterial({depthPacking:RGBADepthPacking,side:DoubleSide});
  depth.onBeforeCompile=shader=>{
    shader.uniforms.uProcession=uniforms.uProcession;
    shader.vertexShader=bands+shader.vertexShader.replace('#include <begin_vertex>',
      'vec3 transformed=(placement()*vec4(position,1.)).xyz;');
  };
  return {paint,depth};
}

// Quantise in the local joint frame, not in world coordinates. Retaining a
// representative per material prevents leather from bleeding into metalwork.
function reduce(shape,cell,leather) {
  const attr=shape.attributes;
  const indices=leather===null?shape.index.array:hitchedCab(shape,leather);
  const p=attr.position.array;
  const slot=attr.materialId.array;
  const map=new Map(),lookup=new Uint16Array(slot.length),vertices=[],faces=[];
  if(!cell)return {attr,indices,vertices:null,count:slot.length};
  for(let i=0;i<slot.length;i++) {
    const key=slot[i]*16777216+Math.floor(p[i*3]/cell)*65536+
      Math.floor(p[i*3+1]/cell)*256+Math.floor(p[i*3+2]/cell);
    let index=map.get(key);
    if(index===undefined) {
      index=vertices.length;
      vertices.push(i);map.set(key,index);
    }
    lookup[i]=index;
  }
  for(let i=0;i<indices.length;i+=3) {
    const a=lookup[indices[i]],b=lookup[indices[i+1]],c=lookup[indices[i+2]];
    if(a!==b&&b!==c&&a!==c)faces.push(a,b,c);
  }
  return {attr,indices:faces,vertices,count:vertices.length};
}

function streams(scenery,rig,level) {
  const pieces=[];
  let joint=0,size=0,elements=0;
  for(const [tag,bones] of rig.parts) {
    const shape=scenery.moving.get(tag)[0].models[0].geometry;
    // Ankles, knees and the leather straps are thinner than the wheel rim.
    const cell=GRID[level]*(tag.startsWith('HWTeamFront')||tag.startsWith('HWTeamBack')?.644:1);
    const piece=reduce(shape,cell,tag==='HWTeamCab'?scenery.slots.indexOf('Leather'):null);
    const trim=tag==='HWTeamTail'?1:tag==='HWTeamPoll'?2:0;
    for(let i=0;i<bones.length;i++) {
      pieces.push({piece,joint:joint++,trim});
      size+=piece.count;elements+=piece.indices.length;
    }
  }
  return {pieces,size,elements};
}

function combined(scenery,rig,level) {
  const {pieces,size,elements}=streams(scenery,rig,level);
  const detail=regalia(scenery.slots,level,rig.parts);
  const total=size+detail.joint.length;
  const data={
    position:new Float32Array(total*3),normal:new Int8Array(total*3),uv:new Float32Array(total*2),
    dye:new Uint8Array(total*4),materialId:new Uint8Array(total),joint:new Uint8Array(total),trim:new Uint8Array(total)
  };
  const Index=total>65535?Uint32Array:Uint16Array;
  const index=new Index(elements+detail.index.length);
  let destination=0,element=0;
  for(const {piece,joint,trim} of pieces) {
    const {attr,vertices,count,indices}=piece;
    for(const name of ['position','normal','uv','dye','materialId']) {
      const {array,itemSize}=attr[name];
      const target=data[name];
      if(!vertices)target.set(array,destination*itemSize);
      else {
        let cursor=destination*itemSize;
        for(const src of vertices)for(let n=0;n<itemSize;n++)target[cursor++]=array[src*itemSize+n];
      }
    }
    data.joint.fill(joint,destination,destination+count);
    data.trim.fill(trim,destination,destination+count);
    for(let k=0;k<indices.length;k++)index[element++]=destination+indices[k];
    destination+=count;
  }
  const result=new BufferGeometry();
  for(const [name,array] of Object.entries(data)) {
    const width=array.length/total;
    array.set(detail[name],size*width);
    result.setAttribute(name,new BufferAttribute(array,width,name==='normal'||name==='dye'));
  }
  for(const n of detail.index)index[element++]=n+size;
  result.setIndex(new BufferAttribute(index,1));
  return result;
}

// A dipped double pennant at the rear, and a striped fan pinned just between
// each horse's ears. Both flex about the seam rather than wobbling at the base.
function regalia(slots,level,parts) {
  const jointOf=(part,side)=>{
    let start=0;
    for(const [tag,bones] of parts){
      if(tag===part)return start+(side>0?1:0);
      start+=bones.length;
    }
    throw Error('Missing team joint '+part);
  };
  const out={position:[],normal:[],uv:[],dye:[],materialId:[],joint:[],trim:[],index:[]};
  const gold=color('inlay').convertLinearToSRGB().toArray().map(v=>Math.round(v*255));
  const shades={cloth:slots.indexOf('Leather'),metal:slots.indexOf('Brass')};
  function point(joint,trim,x,y,z,u,v,side,bright) {
    out.position.push(x,y,z);
    out.normal.push(-32,17,121*side);
    out.uv.push(u,v);
    out.dye.push(...gold,255);out.materialId.push(bright?shades.metal:shades.cloth);
    out.joint.push(joint);out.trim.push(trim);
  }
  function strip(samples,vertex) {
    const base=out.joint.length;
    for(let i=0;i<=samples;i++) {
      const a=base+i*2;
      vertex(i/samples,0);vertex(i/samples,1);
      if(i<samples)out.index.push(a,a+1,a+2,a+2,a+1,a+3);
    }
  }
  const knots=[14,8,5][level];
  for(const side of [-1,1]) {
    const head=jointOf('HWTeamPoll',side);
    const wheel=jointOf('HWTeamWheel',side);
    // Seven asymmetric rays follow the convex enamel cap. Their silhouette
    // gives the eye a reference for the inside and outside wheels' speeds.
    if(level<2)for(let n=0;n<7;n++)strip(level?4:9,(u,v)=>{
      const angle=n*TAU/7+.205*u+(.035+.076*Math.sin(u*Math.PI))*(2*v-1);
      const r=.101+.147*u;
      point(wheel,0,r*Math.cos(angle),r*Math.sin(angle),side*(.221-.79*r*r),u,v,side,true);
    });
    const feathers=level===2?3:7;
    for(let blade=0;blade<feathers;blade++) {
      const spread=blade/(feathers-1)*2-1;
      const bright=level<2&&blade===1;
      strip(knots,(u,v)=>{
        const flare=Math.sin(Math.PI*u)**.68;
        const x=.728+.295*spread*u-.272*u*u+flare*(v-.5)*(level===2?.219:.118);
        const y=.82+(.586-.18*spread*spread)*u+.059*flare;
        const z=side*(.009+.137*u*Math.sin(4.04*spread)+.126*flare*(v-.5));
        point(head,bright?4:3,x,y,z,u,v,side,bright);
      });
    }
    // A solid gilt socket penetrates the rear coaming. The cloth selvage
    // follows the pole right up to the finial, even with no forward motion.
    const staff=h=>[-.492-.186*h,.816+.668*h,side*(.752+.122*h)];
    const rings=[[0,.047],[.18,.046],[.212,.058],[.24,.023],[.955,.023],[.974,.054],[1.02,.056],[1.09,.009]];
    for(let n=0;n<rings.length-1;n++)strip(level?6:10,(u,v)=>{
      const [h,r]=rings[n+v];
      const [x,y,z]=staff(h);
      point(0,0,x+r*Math.cos(u*TAU),y,z+r*Math.sin(u*TAU),u,v,side,true);
    });
    const seaming=[[0,.063,true],[.063,.46,false],[.46,.507,true],[.507,.94,false],[.94,1,true]];
    for(const [low,high,bright] of seaming) {
      strip(knots,(u,v)=>{
        const h=v?high:low;
        const [start,top,edge]=staff(.413+.522*h);
        const extension=.681+.193*Math.abs(h-.49)*2;
        const x=start-extension*u;
        const y=top+.047*Math.sin(u*3.735)+(.5-h)*.058*u;
        const z=edge+side*(.096*u+.028*Math.sin(u*7.34));
        point(0,bright?6:5,x,y,z,u,h,side,bright);
      });
    }
  }
  return out;
}

// The paving is level throughout the inside lane. Soft contact at the hoof
// and wheel footprint remains visible on phones without directional shadows.
function grounding(scene,capacity) {
  const marksPerTeam=13;
  const geometry=new PlaneGeometry(2,2).rotateX(-Math.PI/2);
  const weights=new InstancedBufferAttribute(new Float32Array(capacity*marksPerTeam),1).setUsage(DynamicDrawUsage);
  geometry.setAttribute('weight',weights);
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      attribute float weight;
      varying vec3 shade;
      void main(){
        shade=vec3(uv*2.-1.,weight);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 shade;
      void main(){
        float contact=max(0.,1.-dot(shade.xy,shade.xy));
        gl_FragColor=vec4(vec3(0.),shade.z*contact*contact);
      }`
  });
  const marks=new InstancedMesh(geometry,material,capacity*marksPerTeam);
  marks.name='Cavalcade · contact';
  marks.frustumCulled=marks.visible=false;
  marks.instanceMatrix.setUsage(DynamicDrawUsage);
  scene.add(marks);
  const mat=new Matrix4();
  function stamp(basis,x,z,width,depth,opacity) {
    mat.makeScale(width,1,depth).setPosition(x,.009,z).premultiply(basis);
    marks.setMatrixAt(marks.count,mat);
    weights.setX(marks.count++,opacity);
  }
  function record(pair) {
    const basis=pair.basis;
    stamp(basis,0,0,1.926,1.801,.294);
    for(const horse of pair.rig.horses) {
      stamp(basis,3.29,horse.track,1.74,.796,.227);
      if(pair.detail===2)continue;
      stamp(basis,-.094,1.245*horse.side,.523,.296,.645);
      for(const leg of horse.legs) {
        const heel=leg.shoe.elements;
        const opacity=Math.max(0,.629-(heel[13]-pair.rig.cab.y-.19)*4);
        if(opacity<=0)continue;
        mat.makeScale(.247,1,.185).setPosition(heel[12],pair.rig.cab.y+.009,heel[14]);
        marks.setMatrixAt(marks.count,mat);weights.setX(marks.count++,opacity);
      }
    }
  }
  function end(){
    marks.visible=marks.count>0;
    if(!marks.visible)return;
    marks.instanceMatrix.needsUpdate=true;weights.needsUpdate=true;
  }
  return {begin(){marks.count=0},record,end,hide(){marks.visible=false}};
}

export function pageant(scenery,scene,entries) {
  const shade=grounding(scene,entries.length);
  const joints=entries[0].bones.length,columns=joints*ROW_WIDTH+2;
  const pixels=new Float32Array(columns*ROW_WIDTH*entries.length);
  const table=new DataTexture(pixels,columns,entries.length,RGBAFormat,FloatType);
  table.generateMipmaps=false;
  const {paint,depth}=rigMaterials(scenery.bodies.opaque,table,joints);
  for(const pair of entries) {
    const start=pair.i*columns*ROW_WIDTH+joints*stride;
    color(SILKS[pair.i%SILKS.length]).toArray(pixels,start);
    color(COATS[pair.i%COATS.length]).toArray(pixels,start+4);
  }
  const levels=GRID.map((_,level)=>{
    const geometry=combined(scenery,entries[0].rig,level);
    const slots=new InstancedBufferAttribute(new Float32Array(entries.length),1).setUsage(DynamicDrawUsage);
    geometry.setAttribute('teamSlot',slots);
    const mesh=new InstancedMesh(geometry,paint,entries.length);
    mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;
    mesh.customDepthMaterial=depth;
    mesh.receiveShadow=true;mesh.visible=false;
    mesh.name='Cavalcade · rig '+level;
    scene.add(mesh);
    return mesh;
  });
  function record(pair) {
    shade.record(pair);
    const mesh=levels[pair.detail];
    mesh.geometry.attributes.teamSlot.setX(mesh.count++,pair.i);
    let offset=pair.i*columns*ROW_WIDTH;
    for(const bone of pair.bones) {
      bone.toArray(pixels,offset);offset+=stride;
    }
    pixels[offset+3]=pair.power;
  }
  function end(shadows) {
    let visible=false;
    for(let i=0;i<levels.length;i++) {
      const mesh=levels[i];
      mesh.visible=mesh.count>0;
      if(!mesh.visible)continue;
      mesh.geometry.attributes.teamSlot.needsUpdate=true;
      mesh.castShadow=shadows&&i!==2;
      visible=true;
    }
    if(visible)table.needsUpdate=true;
    shade.end();
  }
  return {begin(){shade.begin();for(const mesh of levels)mesh.count=0},record,end,hide(){shade.hide();for(const mesh of levels)mesh.visible=false}};
}
