import {AdditiveBlending,BufferAttribute,BufferGeometry,Points,ShaderMaterial} from 'three';
import {color,mulberry32,TAU} from './field.js';

const VERTEX=`
attribute vec4 motion; // launch velocity in metres/second, airborne lifetime
attribute vec4 detail; // delay, radius in metres, phase, brightness
attribute vec3 dye;    // linear pigment selected at emission
uniform float uAge;    // local seconds since release
uniform float uHeight; // actual backing-buffer height in pixels
varying vec3 vDye;
varying vec2 vAxis;
varying float vAspect;
varying float vLight;
vec3 trajectory(float t) {
  #ifdef POLLEN
    float phase=detail.z+t*2.48;
    vec3 curl=vec3(.236*sin(phase)+.19*t,.121*sin(phase*1.34),.205*cos(phase*.752));
    return position+motion.xyz*(1.-exp(-t*1.28))*.78125+curl*smoothstep(0.,.35,t);
  #else
    vec3 p=position+motion.xyz*(1.-exp(-t*.78))/.78;
    p.y-=t*t*.76;
    return p;
  #endif
}
void main() {
  float age=uAge-detail.x;
  if(age<0.||age>motion.w) {
    gl_Position=vec4(-3.,-3.,-3.,1.);
    gl_PointSize=1.;
    return;
  }
  float a=age/motion.w;
  vec4 v=modelViewMatrix*vec4(trajectory(age),1.);
  vec4 p=projectionMatrix*v;
  float diameter=detail.y*uHeight*projectionMatrix[1][1]/max(.1,-v.z);
  vLight=detail.w*smoothstep(0.,.075,a)*(1.-smoothstep(.48,1.,a));
  vDye=dye;
  #ifdef POLLEN
    vAxis=vec2(0.,1.);
    vAspect=.84;
    gl_PointSize=clamp(diameter,1.5,16.);
  #else
    vec4 q=projectionMatrix*modelViewMatrix*vec4(trajectory(age+.018),1.);
    vec2 delta=q.xy/max(.001,q.w)-p.xy/max(.001,p.w);
    delta.x*=projectionMatrix[1][1]/projectionMatrix[0][0];
    vAxis=normalize(delta*vec2(1.,-1.)+vec2(.00001));
    float streak=uHeight*.5*length(delta);
    gl_PointSize=clamp(max(diameter,streak),2.,25.);
    vAspect=clamp(diameter/gl_PointSize,.115,.62);
    vLight*=.85+.15*sin(age*48.+detail.z);
  #endif
  gl_Position=p;
}`;
const FRAGMENT=`
varying vec3 vDye;
varying vec2 vAxis;
varying float vAspect;
varying float vLight;
void main() {
  vec2 uv=gl_PointCoord-.5;
  float axis=dot(uv,vAxis);
  float crosswise=dot(uv,vec2(-vAxis.y,vAxis.x))/vAspect;
  float r=length(vec2(axis,crosswise));
  float alpha=(1.-smoothstep(.03,.47,r))*vLight;
  if(alpha<.009)discard;
  gl_FragColor=vec4(vDye,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// A single soft-particle draw for a moving valve bank or a boundary strike.
// Trajectories are evaluated in the shader, with no per-frame CPU allocations.
export function emitter(world,type,seed) {
  const pollen=type==='pollen';
  const count=(pollen?198:372)/(world.small?2:1);
  const geometry=new BufferGeometry();
  const positions=[],motions=[],details=[],pigments=[];
  const random=mulberry32(seed);
  const cool=color(pollen?'thistle':'ocean'),warm=color(pollen?'pollen':'summer');
  const white=color('glint');
  for(let i=0;i<count;i++) {
    const angle=random()*TAU;
    if(pollen) {
      const r=.12*random(),v=.439+random()*.49;
      positions.push(r*Math.cos(angle),.36+.15*random(),r*Math.sin(angle));
      motions.push(Math.cos(angle)*v,1.15+1.69*random(),Math.sin(angle)*v,1.71+1.67*random());
      details.push(.316*(i%3)+.198*random(),.008+.021*random(),random()*TAU,.67+.31*random());
    } else {
      const r=.07+.27*random(),v=2.68+3.14*random();
      positions.push(-.087,r*Math.cos(angle),r*Math.sin(angle));
      motions.push(-.17-1.62*random(),Math.cos(angle)*v,Math.sin(angle)*v,.429+1.24*random());
      details.push(.36*random(),.009+.024*random(),random()*TAU,.73+.27*random());
    }
    const pigment=cool.clone().lerp(warm,random()).lerp(white,random()*.61);
    pigment.multiplyScalar(pollen?1.86:3.17);
    pigments.push(pigment.r,pigment.g,pigment.b);
  }
  const add=(name,values,width)=>geometry.setAttribute(name,new BufferAttribute(new Float32Array(values),width));
  add('position',positions,3);
  add('motion',motions,4);
  add('detail',details,4);
  add('dye',pigments,3);
  const material=new ShaderMaterial({
    defines:pollen?{POLLEN:1}:{},uniforms:{uAge:{value:0},uHeight:{value:720}},
    transparent:true,depthWrite:false,blending:AdditiveBlending,
    vertexShader:VERTEX,fragmentShader:FRAGMENT
  });
  const particles=new Points(geometry,material);
  particles.name=pollen?'Brass vent pollen':'Mica sparks';
  particles.visible=particles.frustumCulled=false;
  particles.renderOrder=4;
  world.scene.add(particles);
  const life=pollen?4.33:2.03;
  function update(age,origin) {
    particles.visible=age>=0&&age<life;
    if(!particles.visible)return;
    particles.position.copy(origin);
    material.uniforms.uAge.value=age;
    material.uniforms.uHeight.value=world.renderer.domElement.height;
  }
  return {update,hide(){particles.visible=false}};
}
