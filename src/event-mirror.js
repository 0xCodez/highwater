import {
  Box3,DoubleSide,Frustum,LinearFilter,Matrix4,Mesh,PerspectiveCamera,PlaneGeometry,
  ShaderMaterial,Vector3,WebGLRenderTarget
} from 'three';
import {clamp,color,vec} from './field.js';

const LIMIT={near:.086,far:9.7,edge:.004,clip:.026,room:26};
const VERTEX=`
varying vec2 vPane;
void main() {
  vPane=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const FRAGMENT=`
uniform sampler2D uGlass; // Linear render from the viewpoint behind the pane
uniform vec3 uSilver;     // Tint of the existing silver backing
uniform float uAspect;    // Width/height of the physical frame
varying vec2 vPane;
void main() {
  vec2 p=(vPane-.5)*vec2(uAspect,1.);
  vec2 halfPane=vec2(uAspect,1.)*.5;
  const float radius=.038;
  vec2 corner=abs(p)-halfPane+radius;
  float edge=length(max(corner,0.))+min(0.,max(corner.x,corner.y))-radius;
  if(edge>0.)discard;
  vec3 reflected=texture2D(uGlass,vPane).rgb;
  float falloff=smoothstep(-.066,-.002,edge);
  float glint=.12*smoothstep(-.006,-.001,edge);
  vec3 polished=reflected*(.89-.12*falloff)+uSilver*(.012+glint);
  gl_FragColor=vec4(polished,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// The washroom uses an asymmetric camera with the glass itself as its near
// rectangle. The whole target is useful even when the player stands off axis.
export function washroom(world) {
  const {camera,renderer,scene,scenery,tuning,cast,lights}=world;
  const {center,half}=world.app.data.glass;
  const pane=vec(center);
  const [width,height]=half;
  const aspect=width/height;
  const material=new ShaderMaterial({
    uniforms:{uGlass:{value:null},uSilver:{value:color('glint')},uAspect:{value:aspect}},
    vertexShader:VERTEX,fragmentShader:FRAGMENT,side:DoubleSide
  });
  const glass=new Mesh(new PlaneGeometry(width*2,height*2),material);
  glass.name='Silvered washroom panel';
  glass.position.copy(pane);glass.position.z-=LIMIT.edge;
  glass.visible=false;
  scene.add(glass);
  const volume=new Box3().setFromCenterAndSize(pane,new Vector3(width*2,height*2,.02));
  const lens=new PerspectiveCamera();
  const planes=new Frustum(),projection=new Matrix4();
  const previous=new Vector3(Infinity,0,0),canopyPosition=new Vector3();
  let image=null,last=-Infinity;
  function reset() {
    glass.visible=false;last=-Infinity;
  }
  function render(t) {
    const eye=camera.position;
    const separation=glass.position.z-eye.z;
    if(separation<LIMIT.near||eye.distanceToSquared(pane)>LIMIT.far**2)return reset();
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(!planes.setFromProjectionMatrix(projection).intersectsBox(volume))return reset();
    const tier=clamp(tuning.level,0,4);
    const hz=[10,14,20,28,32][tier];
    if(image&&t-last<1/hz&&eye.distanceToSquared(previous)<.0011) {
      glass.visible=true;
      return;
    }
    const pixels=[288,384,512,768,960][tier];
    const rows=Math.round(pixels/aspect);
    if(!image) {
      image=new WebGLRenderTarget(pixels,rows,{depthBuffer:true,generateMipmaps:false,minFilter:LinearFilter});
      image.texture.name='Highwater · washroom reflection';
      material.uniforms.uGlass.value=image.texture;
    } else if(image.width!==pixels)image.setSize(pixels,rows);
    previous.copy(eye);last=t;
    lens.position.set(eye.x,eye.y,glass.position.z+separation);
    lens.near=separation+LIMIT.clip;
    lens.far=separation+LIMIT.room;
    lens.aspect=aspect;
    const extent=lens.near/separation;
    const dx=pane.x-eye.x,dy=pane.y-eye.y;
    lens.projectionMatrix.makePerspective(
      (dx-width)*extent,(dx+width)*extent,(dy+height)*extent,(dy-height)*extent,
      lens.near,lens.far,lens.coordinateSystem);
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
    lens.updateMatrixWorld();

    const original=renderer.getRenderTarget();
    const cubeFace=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel();
    const shadow=renderer.shadowMap,auto=shadow.autoUpdate,needs=shadow.needsUpdate;
    const lead=cast.lead.model,wasVisible=lead.visible;
    const equipment=scene.getObjectByName('Arms and equipment'),shown=equipment?.visible;
    const plane=lights.state.uPlane.value,reflection=plane.y;
    canopyPosition.copy(lights.canopy.position);
    try {
      glass.visible=false;
      plane.y=0;
      lead.visible=true;
      if(equipment&&!wasVisible)equipment.visible=false;
      lights.canopy.position.copy(lens.position);
      shadow.autoUpdate=false;
      shadow.needsUpdate=false;
      scenery.show(lens,.72,false);
      renderer.setRenderTarget(image);
      renderer.render(scene,lens);
    } finally {
      renderer.setRenderTarget(original,cubeFace,mip);
      shadow.autoUpdate=auto;shadow.needsUpdate=needs;
      lights.canopy.position.copy(canopyPosition);
      plane.y=reflection;
      lead.visible=wasVisible;
      if(equipment)equipment.visible=shown;
      scenery.show(camera,tuning.detail,tuning.shadows);
      glass.visible=true;
    }
  }
  return {reset,render};
}
