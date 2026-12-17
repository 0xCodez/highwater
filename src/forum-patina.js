// The underplanting, pleated fans and their metalwork share one draw per
// detail level. The folded leaflets are opaque and cast their own outlines.
import {
  DoubleSide,ShaderMaterial,UniformsLib,UniformsUtils
} from 'three';
import {color} from './field.js';

const gardenVertex=`
#include <common>
#include <shadowmap_pars_vertex>
attribute vec3 finish;           // roughness, metalness, surface class
uniform float uClock;            // simulation seconds
uniform float breeze;            // sheltered wind or reduced motion
varying vec3 point;
varying vec3 grain;
varying vec3 tint;
varying vec2 seam;
varying vec2 coat;
varying float level;
flat varying int kind;
void main(){
  mat4 basis=modelMatrix*instanceMatrix;
  vec4 worldPosition=basis*vec4(position,1.);
  vec3 loc=worldPosition.xyz;
  kind=int(finish.z+.5);
  if(kind>=2){
    // The stems flex together first. Additional twist starts only beyond
    // the knuckle of a frond so its fingers stay joined in the wind.
    float sway=sin(uClock*1.227+loc.x*.71+loc.z*.57)+.37*sin(uClock*2.17-loc.z*.682);
    float trunk=smoothstep(.92,4.12,position.y);
    float tip=kind==4?uv.y*uv.y:0.;
    float ripple=sin(3.129*uClock+3.671*loc.z+1.386*loc.x);
    worldPosition.xz+=vec2(1.,.374)*breeze*(sway*(.031*trunk+.007*tip)+.016*tip*ripple);
    worldPosition.y+=breeze*(.014*ripple+.017*sway)*tip;
  }
  level=position.y;
  tint=color;
  if(kind==3||kind==4){
    float age=sin(basis[3].x+1.097*basis[3].z+1.39*position.x+.83*position.z);
    tint*=vec3(.99+.142*age,1.068+.051*age,1.063-.159*age);
  }
  coat=finish.xy/255.;
  seam=uv;
  // The urn diameter and tree height vary independently. Transform the
  // normals with the inverse scale before rotating each instance.
  mat3 axes=mat3(basis);
  vec3 scale2=vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
  grain=normalize(axes*(normal/scale2));
  point=worldPosition.xyz;
  vec3 transformedNormal=mat3(viewMatrix)*grain;
  vec4 mvPosition=viewMatrix*worldPosition;
  gl_Position=projectionMatrix*mvPosition;
  #include <shadowmap_vertex>
}`;

const gardenFragment=`
#include <common>
#include <packing>
#include <shadowmap_pars_fragment>
uniform bool receiveShadow;
#include <shadowmask_pars_fragment>
uniform vec3 uSun;         // direct radiance
uniform vec3 uToward;      // direction toward the sun
uniform vec3 uCloud;       // reflected daylight
uniform vec3 uSky;         // upper sky
uniform vec3 uFog;         // distant extinction colour
uniform float uFill;       // bounced light
uniform float uNight;      // moonlight mix
uniform vec4 uPlane;       // lake clip plane
uniform sampler2D uNoise;  // existing grain, pores and casting marks
uniform vec3 brass;        // edges of the lip
uniform vec3 water;        // oxide between chased flutes
uniform vec3 straw;        // dry leaf tips
uniform vec3 amber;        // light from the planter's glazed studs
varying vec3 point;
varying vec3 grain;
varying vec3 tint;
varying vec2 seam;
varying vec2 coat;
varying float level;
flat varying int kind;
void main(){
  if(uPlane.z>.5&&point.y<=uPlane.x+.012)discard;
  vec3 view=cameraPosition-point;
  float d=length(view);
  view/=max(.0001,d);
  vec3 N=normalize(grain);
  if(dot(view,N)<0.)N=-N;
  float shade=getShadowMask();
  float side=dot(N,uToward);
  float glancing=1.-clamp(dot(view,N),.0,1.);
  float fresnel=glancing*glancing*glancing;
  vec3 refl=reflect(-view,N);
  vec2 p=vec2(point.x+.793*point.z,point.y-.317*point.x);
  float detail=1.-smoothstep(5.,24.,d);
  float tooth=texture2D(uNoise,p*.72).r-.5;
  float streak=texture2D(uNoise,p*.126).r-.5;
  vec3 pigment=tint*(1.+tooth*.151*detail+streak*.154);
  float rough=clamp(coat.x+tooth*.087,.117,.97);
  float metal=coat.y;
  vec3 sky=mix(uFog,uCloud,.47+.376*N.y);
  vec3 diffuse=sky*(uFill*.585)+uSun*max(.0,side)*shade*.708;
  vec3 specular=vec3(.0);
  float high=pow(max(.0,dot(refl,uToward)),mix(139.,12.,rough));
  if(kind<2){
    // The colonnade reflects in polished bands; pores hold flecks of
    // verdigris. A dark approach leaves the ribs legible against limestone.
    float col=.5+.5*sin(17.*refl.x-14.*refl.z+.33*streak);
    float roof=smoothstep(.084,.137+rough*.349,refl.y);
    vec3 bright=mix(uCloud*.917,uSky,smoothstep(.08,.831,refl.y));
    vec3 reflection=mix(mix(uFog*.142,brass*.77,col*col),bright,roof);
    reflection+=uCloud*.773*exp(-abs(refl.y+.105)*15.);
    float oxide=smoothstep(.123,.324,streak+tooth*.36)*detail;
    pigment=mix(pigment,water*.433,oxide*metal*.39);
    vec3 alloy=mix(vec3(.066),pigment,metal);
    specular=mix(alloy,vec3(1.),fresnel)*reflection*(1.-rough)*1.067;
    specular+=alloy*uSun*high*shade*(2.74-rough*1.541);
    diffuse*=1.-metal*.47;
    if(kind==1)specular+=brass*.043*uNight;
  }else if(kind==2){
    // Emery-coloured cut bases remaining around the palm stem.
    pigment*=1.+texture2D(uNoise,p*vec2(1.07,.077)).r*.38-.17;
  }else{
    float central=abs(seam.x-.5);
    float line=1.-smoothstep(.026,.069,central);
    float reach=1.-smoothstep(.017,.49,fwidth(seam.x));
    float striae=.5+.5*cos(seam.x*34.6+.467*streak);
    pigment*=1.+reach*detail*(.169*striae+.169*line-.077);
    if(kind==4) {
      float margin=smoothstep(.421,.495,central);
      float ripening=smoothstep(.832,.997,seam.y)*(streak+.48);
      pigment=mix(pigment,straw,.261*ripening+margin*.061*detail);
    }
    // Forward scattering through a blade; flower petals are thinner.
    float scatter=(.167+.803*max(.0,-side))*shade;
    float vein=1.-.419*line*detail;
    diffuse+=uSun*scatter*vein*(kind==5?.827:.515);
    diffuse+=sky*(.137+.136*uFill);
    specular=uSun*high*shade*.092+sky*fresnel*.058;
  }
  // Shielded amber lamps sit beneath the low rim and wash the canopy
  // from below, retaining cool shadows on the back of each leaflet.
  float wall=1.-smoothstep(.084,.51,abs(level-.731));
  diffuse+=amber*(.053+.414*uNight)*(.26+wall);
  if(kind>=3)diffuse+=amber*(.087+uNight*.419)*(.56-.39*N.y);
  vec3 lit=pigment*diffuse+specular;
  if(kind==6)lit+=amber*(.361+2.07*uNight);
  float haze=1.-exp(-d*(.0017+.0019*uNight));
  vec3 shoulder=max(lit-.664,vec3(.0));
  lit=min(lit,vec3(.664))+shoulder/(1.+3.1*shoulder);
  gl_FragColor=vec4(mix(lit,uFog,haze),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function gardenFinish(world) {
  const uniforms={...UniformsUtils.clone(UniformsLib.lights),...world.lights.state,
    breeze:{value:1},water:{value:color('patina')},brass:{value:color('inlay')},straw:{value:color('straw')},amber:{value:color('worklight')}};
  return new ShaderMaterial({
    name:'Meridian · fan palm, blossom and chased copper',
    vertexShader:gardenVertex,fragmentShader:gardenFragment,
    lights:true,uniforms,vertexColors:true,side:DoubleSide
  });
}
