// All four mirrors are coplanar. One asymmetric camera renders the occupied
// wardrobe and traveller only. It never traverses the city’s draw layers.
import {Box3,DoubleSide,Frustum,LinearFilter,Matrix4,Mesh,PerspectiveCamera,ShaderMaterial,
  Vector3,WebGLRenderTarget} from 'three';
import {BASE,CENTRE,HALL,WARD,Bench,finish as m,V,sides} from './atelier-craft.js';
import {VANITY,TIER,banks} from './atelier-layout.js';
import {color} from './field.js';

export const ARCH={radius:.607,spring:2.213,sill:1.153};
const LAYER=27,CLIP=.016;
const VERTEX=`
varying vec2 vPanel;
void main(){
  vPanel=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const FRAGMENT=`
varying vec2 vPanel;
uniform sampler2D uReflection; // linear reflected colour from behind the mirror
uniform vec3 uMist;           // silver and slight surface haze
uniform float uLive;          // no capture outside the vanity alcove
void main(){
  vec3 mirror=texture2D(uReflection,vPanel).rgb;
  float rim=smoothstep(.37,.5,abs(vPanel.y-.5));
  vec3 tint=mix(uMist*.13,mirror*.834,uLive)+uMist*(.021+.082*rim);
  gl_FragColor=vec4(tint,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// A doorway occupies only a few dozen reflected pixels. Give it real depth
// with the silhouette of the auditorium from the same tier coordinates. The
// mirror never needs a second set of detailed seats or the outside city.
function returns(room) {
  const vista=new Bench(false);
  const end=HALL-WARD;
  const rear=end+13.65;
  vista.block(m.shade,0,3.05,rear+.23,14.46,6.3,.31);
  vista.block(m.floor,0,-.07,end+6.82,14.46,.14,13.89);
  vista.block(m.velour,0,4.694,end-.021,14.41,1.871,.062);
  vista.block(m.ebony,1.238,2.456,-6.723,.349,4.92,2.386);
  vista.block(m.shade,4.497,2.738,-5.612,6.463,5.476,.128);
  for(const side of sides) {
    vista.block(m.ebony,side*4.588,1.86,end+.04,5.32,3.721,.092);
    vista.block(m.velour,side*7.129,3.1,end+6.83,.118,6.32,13.941);
    for(let i=0;i<4;i++)vista.block(m.lamp,side*(1.977+i*1.251),4.281,rear,.742,.046,.061);
  }
  const axis=V(0,0,end+TIER.centre);
  for(const {eye,start,span,height,seats} of banks) {
    const r=eye-.691;
    const profile=[[r,height-.36],[r,height+.71],[r+.01,height+.786],[r+.374,height+.786]];
    vista.arc(m.walnut,axis,profile,start,start+span*seats.length,seats.length);
    vista.arc(m.gold,axis,[[r-.01,height+.632],[r-.01,height+.704]],start,start+span*seats.length,seats.length);
    for(const [x,y,z,a] of seats) {
      vista.block(m.twill,x,y+.873,z+end,.581,.513,.22,a);
      vista.block(m.gilt,x,y+1.136,z+end,.547,.033,.211,a);
    }
  }
  for(let i=0;i<TIER.counts.length;i++) {
    const z=end+TIER.centre+TIER.first+i*TIER.run;
    const y=(i+1)*TIER.rise;
    vista.block(m.walnut,0,y*.5,z+.639,1.887,y,TIER.run);
    vista.block(m.gold,0,y-.014,z,1.81,.04,.057);
  }
  vista.disc(m.gold,V(0,4.655,rear),'z',.977,.23,20);
  vista.disc(m.shade,V(0,4.655,rear-.14),'z',.852,.096,20);
  room.add('Passage in glass',vista).layers.set(LAYER);
}

export function silverGlass(room,world) {
  const {scene,camera,renderer,tuning}=world;
  const {wall,mirror,halfWidth,halfHeight,first,step}=VANITY;
  const centreX=first+step*1.5;
  const panels=new Bench();
  for(let i=0;i<4;i++){
    panels.sheet(m.silver,32,1,(u,v)=>{
      const x=-ARCH.radius*Math.cos(u*Math.PI);
      const top=ARCH.spring+ARCH.radius*Math.sin(u*Math.PI);
      return V(first+i*step+x,ARCH.sill+(top-ARCH.sill)*v,wall);
    },null,(u,v,p)=>[.5-(p.x-centreX)/(2*halfWidth),.5+(p.y-mirror)/(2*halfHeight)]);
  }
  const uniforms={uLive:{value:0},uMist:{value:color('summer')},uReflection:{value:null}};
  const material=new ShaderMaterial({uniforms,side:DoubleSide,vertexShader:VERTEX,fragmentShader:FRAGMENT});
  const glass=new Mesh(panels.build(),material);
  glass.name='Atelier · four silver mirrors';
  const objects=[];
  // Geometry assigned to the reflection layer also keeps its normal layer 0.
  room.root.traverse(node=>{if(node.isMesh)node.layers.enable(LAYER)});
  returns(room);
  room.root.add(glass);
  const lead=world.cast.lead.model;
  lead.traverse(node=>objects.push(node));
  for(const child of scene.children)if(child.isLight)objects.push(child);
  const masks=objects.map(object=>object.layers.mask);
  const origin=V(CENTRE+centreX,BASE+mirror,WARD+wall);
  const bounds=new Box3().setFromCenterAndSize(origin,new Vector3(2*halfWidth,2*halfHeight,.042));
  const lens=new PerspectiveCamera(),projection=new Matrix4(),frustum=new Frustum();
  lens.layers.set(LAYER);lens.rotation.y=Math.PI;
  const previous=V(),lastFoot=V();
  let target=null,last=-Infinity;
  return t=>{
    const eye=camera.position,gap=eye.z-origin.z;
    if(gap<.056||gap>12.8||eye.x>CENTRE+1.39&&eye.z<WARD-1.472||
       !frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
         .intersectsBox(bounds)) {
      uniforms.uLive.value=0;last=-Infinity;
      return;
    }
    const hz=[9,12,18,24,30][tuning.level];
    const resolution=[464,576,704,928,1120][tuning.level];
    const moved=eye.distanceToSquared(previous)>.0025||lastFoot.distanceToSquared(world.actor.pos)>.0036;
    if(!world.frozen&&target&&t>=last&&t-last<1/hz&&!moved&&target.width===resolution)return;
    const height=Math.ceil(resolution*halfHeight/halfWidth);
    if(!target) {
      target=new WebGLRenderTarget(resolution,height,{minFilter:LinearFilter,generateMipmaps:false});
      target.texture.name='Atelier · reflected wardrobe';
      uniforms.uReflection.value=target.texture;
    } else if(target.width!==resolution)target.setSize(resolution,height);
    previous.copy(eye);lastFoot.copy(world.actor.pos);last=t;
    lens.position.set(eye.x,eye.y,origin.z-gap);
    lens.near=gap+CLIP;lens.far=gap+32.;
    const scale=lens.near/gap,dx=eye.x-origin.x,dy=origin.y-eye.y;
    lens.projectionMatrix.makePerspective((dx-halfWidth)*scale,(dx+halfWidth)*scale,
      (dy+halfHeight)*scale,(dy-halfHeight)*scale,lens.near,lens.far,lens.coordinateSystem);
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
    lens.updateMatrixWorld();
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse));
    room.select(lens.position,frustum,null);
    const old=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel();
    const shadow=renderer.shadowMap,auto=shadow.autoUpdate,dirty=shadow.needsUpdate,visible=lead.visible;
    try {
      for(let i=0;i<objects.length;i++) {
        masks[i]=objects[i].layers.mask;
        objects[i].layers.enable(LAYER);
      }
      lead.visible=true;
      shadow.autoUpdate=shadow.needsUpdate=false;
      renderer.setRenderTarget(target);
      renderer.render(scene,lens);
    } finally {
      renderer.setRenderTarget(old,face,mip);
      shadow.autoUpdate=auto;shadow.needsUpdate=dirty;
      lead.visible=visible;
      for(let i=0;i<objects.length;i++)objects[i].layers.mask=masks[i];
    }
    uniforms.uLive.value=1;
  };
}
