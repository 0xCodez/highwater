// The same closed-form trajectory is used on the CPU to place shed embers.
// No screen pass: light only reaches a strand, a grain or its own smoke.
import {AIR} from './salute-score.js';

const flight=`
attribute vec3 seat;     // local xyz release point, metres
attribute vec4 motion;   // initial velocity, drag constant
attribute vec4 cue;      // birth, burn time, tail duration / star kind / blast, phase
attribute vec4 dye;      // linear pigment, physical diameter
uniform float uAge;      // seconds from this ignition
uniform float uHeight;   // pixels of this render target, including water reflections
uniform float uStrength; // tapered at exit, at the end of the phrase and in calm mode
uniform float uNight;    // interpolated time of day in the shared lighting rig
varying vec3 vColor;
varying float vPower;
const vec3 wind=vec3(${AIR.east},0.,${AIR.south});
const float gravity=${AIR.gravity};
vec3 terminal() {return wind-vec3(0.,gravity/motion.w,0.);}
vec3 path(float t) {
  float travel=(1.-exp(-motion.w*t))/motion.w;
  return seat+motion.xyz*travel+terminal()*(t-travel);
}
vec3 velocity(float t) {return mix(terminal(),motion.xyz,exp(-motion.w*t));}
float pixels(vec4 view) {return .5*uHeight*projectionMatrix[1][1]/max(.1,-view.z);}
vec2 tangent(vec4 view,float t) {
  vec3 v=mat3(modelViewMatrix)*velocity(t);
  return normalize(-view.z*v.xy+view.xy*v.z+vec2(.0001));
}
float visibility(vec4 view) {
  // Keep the chariot, horses and traveller clear of near-camera sparks.
  return uStrength*smoothstep(2.1,7.6,-view.z);
}
void parked() {
  gl_Position=vec4(2.,2.,2.,1.);
  gl_PointSize=1.;
}
`;
const light=`
uniform vec3 uHeat;   // white-hot metal from the studio's daylight palette
uniform vec3 uEmber;  // copper used at the cooling edge
uniform float uNight; // pigment remains opaque against midday clouds
varying vec3 vColor;
varying float vPower;
// Separate pigment and scattered light. Bluish overcast and the white faces
// of the clock towers need a deeper, more chromatic edge than a dark sky.
vec3 salt(vec3 tint) {
  vec3 pigment=min(vec3(1.),tint);
  return mix(pigment*pigment,pigment,.12+.36*uNight);
}
`;

// Measured width across the blade in pixels. The centre holds colour in
// daylight, and only the much fainter fringe uses additive light at dusk.
export const filamentVertex=flight+`
varying vec3 vBlade;
void main() {
  float age=uAge-cue.x;
  if(age<0.||age>cue.y+cue.z){parked();return;}
  float t=max(0.,age-cue.z*position.x);
  float warm=smoothstep(0.,.034,t)*(1.-smoothstep(.68,1.,t/cue.y));
  float tail=1.-smoothstep(.19,1.,position.x);
  vec4 view=modelViewMatrix*vec4(path(t),1.);
  float scale=pixels(view);
  vec2 along=tangent(view,t);
  float width=clamp(.5*scale*dye.w,1.97,12.);
  float fade=.91+.09*sin(27.*t+cue.w);
  float thickness=.29+.22*tail+.66/width;
  vBlade=vec3(position.y,thickness,tail);
  vPower=warm*tail*visibility(view)*fade;
  vColor=dye.rgb;
  view.xy+=vec2(-along.y,along.x)*position.y*width/scale;
  gl_Position=projectionMatrix*view;
}
`;
export const filamentFragment=light+`
varying vec3 vBlade;
void main() {
  float r=abs(vBlade.x);
  float core=1.-smoothstep(.09,vBlade.y,r);
  float veil=1.-smoothstep(.12,1.,r);
  float alpha=min(1.,core*.91+veil*.26)*vPower;
  vec3 tint=mix(uEmber*.78,salt(vColor),.38+.62*vBlade.z);
  tint=mix(tint,uHeat,pow(core,6.)*vBlade.z*(.19+.08*uNight));
  gl_FragColor=vec4(tint,alpha*(1.-(.075+.17*uNight)*(1.-core))*(1.-uNight*.115));
  #include <colorspace_fragment>
  gl_FragColor.rgb*=alpha;
}
`;

export const starVertex=flight+`
varying vec4 vGlare;
void main() {
  float t=uAge-cue.x;
  if(t<0.||t>cue.y){parked();return;}
  float age=t/cue.y;
  vec4 view=modelViewMatrix*vec4(path(t),1.);
  vec2 axis=tangent(view,t);
  float head=step(.5,cue.z),flash=step(1.5,cue.z);
  float diameter=pixels(view)*dye.w;
  float flicker=.51+.49*pow(.5+.5*cos(24.*t+cue.w),2.);
  float hull=smoothstep(0.,mix(.08,.23,flash),age)*(1.-smoothstep(mix(.53,.24,flash),1.,age));
  float streak=clamp(length(velocity(t))*.038,.12,.72);
  gl_PointSize=clamp(diameter*(1.27+streak*(1.-head)),mix(3.1,8.3,head),mix(39.,154.,flash));
  vGlare=vec4(axis.x,-axis.y,mix(1.+streak,1.,head),cue.z);
  vPower=visibility(view)*hull*mix(flicker,1.,head);
  vColor=dye.rgb;
  gl_Position=projectionMatrix*view;
}
`;
export const starFragment=light+`
varying vec4 vGlare;
void main() {
  vec2 p=gl_PointCoord*2.-1.;
  vec2 axis=vGlare.xy;
  float head=step(.5,vGlare.w),flash=step(1.5,vGlare.w);
  float r=length(vec2(dot(p,axis),dot(p,vec2(-axis.y,axis.x))*vGlare.z));
  float core=1.-smoothstep(.062,mix(.68,.36,head)-.20*flash,r);
  float corona=pow(max(0.,1.-r),2.25);
  vec2 rays=abs(p);
  float gleam=pow(max(0.,1.-min(rays.x,rays.y)*9.),3.)*corona*head;
  float alpha=vPower*min(1.,.92*core+.47*corona+.38*gleam);
  vec3 hue=mix(salt(vColor),uHeat,core*core*(.53+.18*head));
  gl_FragColor=vec4(hue,alpha*mix(.91-.53*uNight,1.-.22*uNight,core));
  #include <colorspace_fragment>
  gl_FragColor.rgb*=alpha;
}
`;

export const plumeVertex=flight+`
uniform vec4 uFlow;       // y = the animated pressure level of the basin
varying vec4 vMist;
varying float vSpray;
void main() {
  float t=uAge-cue.x;
  if(t<0.||t>cue.y){parked();return;}
  float age=t/cue.y;
  vec3 drift=path(t);
  // Buoyant smoke follows the same wind, with gravity cancelled out.
  drift.y+=gravity/motion.w*(t-(1.-exp(-motion.w*t))/motion.w)+.56*t;
  vSpray=step(cue.z,0.);
  drift.y-=vSpray*6.8*(1.-uFlow.y);
  vec4 view=modelViewMatrix*vec4(drift,1.);
  float size=dye.w*(.19+.81*sqrt(age));
  vec2 rotor=vec2(cos(cue.w+age*.39),sin(cue.w+age*.39));
  view.xy+=.5*size*vec2(dot(position.xy,rotor),dot(position.xy,vec2(-rotor.y,rotor.x)));
  vMist=vec4(position.xy,cue.w,age);
  vPower=visibility(view)*smoothstep(.0,.086,age)*(1.-smoothstep(.25,1.,age));
  vPower*=mix(1.,uFlow.y*(.43+.36*uNight),vSpray);
  vColor=dye.rgb*abs(cue.z)*mix(.092+.91*exp(-2.38*t),1.,vSpray);
  gl_Position=projectionMatrix*view;
}
`;
export const plumeFragment=light+`
uniform sampler2D uNoise; // same seeded tile used by the game's clouds
uniform vec3 uAsh;        // unlit smoke in moonlight
uniform vec3 uMist;       // unlit smoke in sunshine
varying vec4 vMist;
varying float vSpray;
void main() {
  vec2 p=vMist.xy;
  vec2 uv=p*.016+vec2(vMist.z,vMist.w*.016);
  float fold=texture2D(uNoise,uv).r*.56+texture2D(uNoise,uv*2.34).r*.29+texture2D(uNoise,uv*5.74).r*.15;
  float edge=length(p)+.49*(.54-fold);
  float density=(1.-smoothstep(.23,.96,edge))*smoothstep(.21,.74,fold);
  float alpha=vPower*density*.36;
  vec3 tint=mix(uMist,uAsh,uNight)*(.4+.64*fold)+vColor*(1.44-.82*length(p));
  gl_FragColor=vec4(tint,alpha*(1.-vSpray*.73));
  #include <colorspace_fragment>
  gl_FragColor.rgb*=alpha;
}
`;
