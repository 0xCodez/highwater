import {DoubleSide,ShaderMaterial,Vector3} from 'three';
import {color} from './field.js';
import {BASE,CENTRE,HALL,WOOD,PILE,SATIN,OPAL,PAPER,PROJECTION,OPTICS,STONE,TALLY,SCREEN,MARQUETRY,FIGURED} from './atelier-craft.js';

const VERTEX=`
attribute vec3 finish;      // packed roughness, metal fraction, surface treatment
uniform vec3 uOrigin;       // origin of the corresponding room, metres
varying vec3 vLocal;
varying vec3 vNormal;
varying vec3 vTint;
varying vec2 vUv;
varying vec2 vFinish;
flat varying int vTreatment;
void main() {
  mat4 placed=modelMatrix;
  #ifdef USE_INSTANCING
    placed=placed*instanceMatrix;
  #endif
  vec4 world=placed*vec4(position,1.);
  vLocal=world.xyz-uOrigin;
  vNormal=mat3(placed)*normal;
  vTint=color;
  vUv=uv;
  vTreatment=int(finish.z+.5);
  vFinish=finish.xy/255.;
  gl_Position=projectionMatrix*viewMatrix*world;
}`;

const FRAGMENT=`
uniform vec3 uOrigin;       // room floor at local (0, 0, 0)
uniform vec3 uWarm;         // opal lamps and brass strips
uniform vec3 uSky;          // blue light from the high clerestories
uniform vec3 uThread;       // gold warp in the brocade
uniform sampler2D uInk;     // canvas of stationery, plates and survey
uniform sampler2D uNoise;   // shared studio noise field
uniform vec3 uVisitor;      // soles, world coordinates, for the contact pool
uniform float uClock;       // seconds since the game began
uniform float uNight;       // 0 at noon through 1 in moonlight
varying vec3 vLocal;
varying vec3 vNormal;
varying vec3 vTint;
varying vec2 vUv;
varying vec2 vFinish;
flat varying int vTreatment;

float band(float x,float width){
  float aa=max(fwidth(x),.0001);
  return 1.-smoothstep(max(0.,width-aa),width+aa,abs(x));
}
float noiseAt(vec2 uv){return texture2D(uNoise,uv/256.).r-.5;}
float square(float value){return value*value;}
float focus(vec2 p){return 1./(1.+dot(p,p));}
// A marker advances over the same four rail sections drawn on the plate.
vec3 projector(vec3 print) {
  const vec2 stations[5]=vec2[5](vec2(136.,255.),vec2(417.,296.),
    vec2(703.,193.),vec2(1019.,244.),vec2(1338.,150.));
  float t=4.-abs(mod(uClock/3.65,8.)-4.);
  int section=min(3,int(floor(t)));
  vec2 spot=mix(stations[section],stations[section+1],smoothstep(.11,.93,t-float(section)));
  vec2 xy=vec2(vUv.x,1.-vUv.y)*vec2(2048.,1024.);
  float d=length(xy-spot);
  float ripple=fract(uClock*.72);
  float pulse=band(d-18.-ripple*66.,3.6)*(1.-ripple);
  float lens=1.13-.28*square((xy.x-768.)/768.)-.17*square((xy.y-240.)/240.);
  return print*lens*1.29+uWarm*(focus((xy-spot)*.089)*1.8+pulse*.81);
}
void main(){
  int kind=vTreatment;
  vec3 view=normalize(cameraPosition-uOrigin-vLocal);
  vec3 normal=vNormal*inversesqrt(max(dot(vNormal,vNormal),.00001));
  if(dot(normal,view)<0.)normal=-normal;
  float grazing=1.-clamp(dot(normal,view),0.,1.);
  vec3 ray=reflect(-view,normal);
  float rough=vFinish.x,metal=vFinish.y;
  vec3 base=vTint;
  vec3 light=vec3(0.);
  vec2 face=vec2(vLocal.x+vLocal.z*.866,vLocal.y+vLocal.z*.5-vLocal.x*.16);
  float speck=noiseAt(face*421.);
  float gloss=0.;
  float occlusion=1.;
  float varnish=.0;
  if(kind==PAPER||kind==PROJECTION||kind==SCREEN) {
    vec3 print=texture2D(uInk,vUv).rgb;
    if(kind==PROJECTION)light=projector(print);
    if(kind==SCREEN)light=print*1.42;
    base*=kind==PAPER?print:vec3(.016);
  } else if(kind==WOOD) {
    vec2 grain=abs(normal.y)>.65?vLocal.xz:vec2(vLocal.x+vLocal.z,vLocal.y);
    float whorl=noiseAt(grain*vec2(1.7,6.8));
    grain.y+=whorl*.021+.014*sin(grain.x*3.1+whorl);
    float fibre=noiseAt(grain*vec2(4.3,213.));
    float fiddle=sin(93.*grain.y+22.*whorl+3.*sin(grain.x*5.));
    base*=.92+.63*whorl+.61*fibre+.14*speck+.056*fiddle;
    rough=clamp(rough+.22*fibre,.16,1.);
    varnish=.08+.029*fiddle;
  } else if(kind==PILE||kind==SATIN||kind==FIGURED) {
    float weave=face.y*340.-face.x*117.;
    float thread=cos(weave*6.28318)*(1.-smoothstep(.16,.54,fwidth(weave)));
    base*=1.+speck*.29+thread*.113+noiseAt(face*46.)*.08;
    if(kind==FIGURED) {
      // Gilt quills woven along the meridians, bending with each panel.
      vec2 repeat=vec2(vUv.x*9.,vUv.y*4.);
      vec2 p=fract(repeat)-.5;
      float edge=abs(p.x)-(.14+.08*cos(6.283*p.y))*(.79-p.y);
      float motif=band(edge,.018)*(1.-smoothstep(.34,.44,abs(p.y)))
        +band(p.x,.014)*(.68+.32*cos(p.y*12.56));
      float antialias=1.-smoothstep(.23,.65,max(fwidth(repeat.x),fwidth(repeat.y)));
      base=mix(base,uThread,clamp(motif*antialias*.51,0.,1.));
    }
    float sheen=pow(1.-abs(view.y),2.)*square(dot(normal,vec3(.68,.21,-.69)));
    base*=.85+.23*sheen;
    gloss=kind==PILE?.16:.94;
  } else if(kind==STONE) {
    float vein=noiseAt(face*3.1)+noiseAt(face*18.)*.28;
    base*=.98+vein*.15+.143*speck-.145*band(vein-.19,.027);
  } else if(kind==MARQUETRY) {
    float radius=length(vLocal.xz-vec2(0.,3.214));
    float fan=cos(24.*atan(vLocal.z-3.214,vLocal.x+.0001)+radius*.97);
    base*=.9+.075*fan+.085*speck;
  } else if(kind==OPAL){
    float edge=1.-square(grazing);
    light=base*(.69+.68*edge+.071*cos(face.x*36.)+.062*speck);
    base*=.093;
  } else if(kind==TALLY){
    light=base*(3.4+.31*cos(uClock*5.2));
  } else if(kind==OPTICS) {
    float strip=band(ray.y-.32-ray.x*.52,.054);
    light=base*(.19+.32*ray.y)+uSky*(.52*strip+.19*square(grazing));
    base*=.17;
  } else {
    base*=1.+speck*.094;
  }

  // The two rooms have their own bounced light. The key falls towards the
  // stage, and drops off in the aisles. This never changes an outdoor light.
  #ifdef BRIEFING
    vec3 pool=vec3(0.,4.2,2.718);
    float theatre=focus((vLocal.xz-pool.xz)*.43);
    vec3 key=normalize(vec3(-vLocal.x*.36-1.19,3.9,-2.28));
    float local=.65+.61*theatre;
    float lift=.22+.78*smoothstep(-.04,.89,vLocal.y+.11);
    // Each acoustic bay has five lamps. Most of their warm spill lands on
    // the wall immediately behind the brass sockets.
    float reach=abs(vLocal.x);
    float station=clamp(round((vLocal.z-.949)/1.766),0.,7.);
    vec3 lampAt=vec3(6.76,2.916+station*.2326,.949+1.766*station);
    vec3 delta=vec3(reach,vLocal.yz)-lampAt;
    float sconce=1./(1.+dot(delta,delta)*3.7);
    float distanceToWall=max(0.,6.98-reach);
    float radial=length(vLocal.xz-vec2(0.,2.718));
    float lower=clamp(floor((radial-3.24)/1.284)+1.,0.,5.)*.316;
    float seatY=vLocal.y-lower;
    float lip=1.-smoothstep(.04,.32,abs(seatY-.645));
    if(radial>3.15&&vLocal.z>3.01&&reach>.95&&vLocal.y<2.98) {
      occlusion*=.66+.34*smoothstep(-.19,.42,seatY);
      occlusion*=1.-.21*lip;
    }
    if(reach>6.03){
      occlusion*=.74+.26*smoothstep(.0,.231,distanceToWall);
      local+=.41*sconce;
      light+=uWarm*sconce*sconce*.38;
    }
    occlusion*=1.-.4*exp(-abs(14.1-vLocal.z)*3.2)*exp(-abs(vLocal.y-2.55));
    if(11.974<vLocal.z&&reach<1.227&&vLocal.y<1.602)
      occlusion*=1.-.69*focus((vLocal.xz-vec2(0.,13.466))*vec2(2.61,1.952));
  #else
    vec3 pool=vec3(0.,3.86,3.214);
    float stage=focus((vLocal.xz-pool.xz)*.43);
    float mirror=focus(vec2((vLocal.x+3.15)*.25,(vLocal.z+6.18)*.6));
    vec3 key=normalize(vec3(-vLocal.x*.45+1.54,3.7,-1.91));
    float local=.61+.72*stage+.63*mirror;
    float lift=.27+.73*smoothstep(-.12,.89,vLocal.y+.04);
    float side=abs(vLocal.x);
    float distanceToWall=min(7.13-side,8.75-vLocal.z);
    float ringDistance=length(vLocal.xz-pool.xz);
    // Two pools of warm light and cool side fill on the fitting forms.
    float dress=focus((vec2(side,vLocal.z)-vec2(1.444,2.89))*1.89);
    if(vLocal.y<2.29&&ringDistance<2.42) {
      if(vLocal.y<.441){
        occlusion*=.753-.56*dress;
      } else {
        local+=dress*.33;
        occlusion*=.55+.45*smoothstep(.431,.954,vLocal.y);
      }
    }
    if(vLocal.y<.048) {
      float rack=focus(vec2((side-5.28)*2.22,(abs(vLocal.z-3.444)-2.02)*.991));
      float column=round((vLocal.x+5.775)/1.743)*1.743-5.775;
      float stool=focus((vLocal.xz-vec2(column,-5.912))*3.467);
      occlusion*=.809-.354*rack-.446*stool;
      occlusion*=.65+.35*smoothstep(0.,1.102,distanceToWall);
    }
    float slot=round((vLocal.x+5.775)/1.743);
    float seatX=slot*1.743-5.775;
    vec2 sill=vec2(abs(vLocal.x-seatX),vLocal.z+7.034);
    if(vLocal.y>.984&&vLocal.y<1.087&&sill.y<.656) {
      float tray=focus((sill-vec2(.466,-.08))*vec2(5.43,9.56));
      float jar=focus((sill-vec2(.171,.193))*vec2(8.1,11.73));
      occlusion*=.854-.39*tray-.18*jar;
    }
    if(vLocal.z< -6.36&&vLocal.y>1.09&&vLocal.y<3.4) {
      float halo=abs(length(vec2(sill.x,max(0.,vLocal.y-2.213)))-.733);
      float spread=exp(-halo*5.81)*smoothstep(1.073,1.287,vLocal.y);
      light+=uWarm*spread*.244;
    }
    float rackSide=abs(vLocal.x);
    if(rackSide>4.6&&vLocal.z>-.4&&vLocal.y<2.73)
      occlusion*=.57+.43*smoothstep(.1,1.68,vLocal.y);
    if(vLocal.z>7.619){
      float shelf=fract((vLocal.y-.437)/.817);
      occlusion*=.58+.42*smoothstep(.039,.51,shelf);
      light+=uWarm*.103*pow(shelf,4.)*smoothstep(.14,1.,abs(vLocal.x)-1.965);
    }
    float over=exp(-abs(5.61-vLocal.y));
    local*=1.-.198*over;
  #endif
  float downlight=max(dot(normal,key),0.);
  vec3 fill=normalize(vec3(-.89,.39,.86));
  float bounce=max(dot(normal,fill),0.);
  float up=smoothstep(-.73,.94,normal.y);
  float depth=1.-uNight*.124;
  vec3 cool=mix(uSky,vec3(1.),.36);
  vec3 lamp=mix(uWarm,vec3(1.),.43);
  vec3 lighting=(cool*(.205+.173*up+.34*bounce)+lamp*(.159+.96*downlight))*local*depth;
  vec3 diffuse=base*lighting*(1.-.46*metal);
  // Reflected rail lights are fixed in the room, independent of head turn.
  float belt=exp(-abs(ray.y-.31)*mix(37.,7.,rough));
  float sky=smoothstep(.32,.86,ray.y);
  float rails=pow(max(dot(ray,normalize(vec3(.39,.77,-.48))),0.),mix(92.,13.,rough));
  float spot=pow(max(dot(ray,key),0.),mix(144.,11.,rough));
  float horizon=.27+.29*smoothstep(-.12,.06,ray.y);
  float trim=band(ray.y+.321,.027)*.65+band(ray.y-.434,.042);
  float mullion=pow(max(0.,cos(ray.x*18.+ray.z*12.+vLocal.x*.47)),6.);
  vec3 shine=lamp*(horizon*.44+.56*sky+1.36*belt+rails*1.24+spot*1.78+trim*.572)
    +cool*(.116+.103*ray.y+.67*mullion*sky);
  vec3 glint=mix(vec3(.019+.071*square(grazing)),base,metal);
  vec3 specular=glint*shine*(1.-rough*.72)*local;
  specular+=sqrt(max(base,vec3(0.)))*gloss*(.43*spot+.36*rails+.31*square(grazing));
  specular+=varnish*lamp*(.163*belt+.57*rails+.62*spot+.13*trim);
  float contact=focus((uVisitor.xz-uOrigin.xz-vLocal.xz)*3.32);
  float feet=1.-.69*contact*(1.-smoothstep(.01,.38,abs(uVisitor.y-uOrigin.y-vLocal.y)));
  float ambient=mix(lift,1.,.48+.52*up)*feet;
  gl_FragColor=vec4((diffuse+specular)*ambient*occlusion+light,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function surface(world,z,plate) {
  const state=world.lights.state;
  const material=new ShaderMaterial({
    vertexShader:VERTEX,fragmentShader:FRAGMENT,side:DoubleSide,vertexColors:true,
    defines:{WOOD,PILE,SATIN,OPAL,PAPER,PROJECTION,OPTICS,STONE,TALLY,SCREEN,
      MARQUETRY,FIGURED,...(z===HALL?{BRIEFING:1}:{})},
    uniforms:{
      uOrigin:{value:new Vector3(CENTRE,BASE,z)},uWarm:{value:color('noon')},
      uThread:{value:color('inlay')},uSky:{value:color('summer')},uInk:{value:plate},
      uClock:state.uClock,uNoise:state.uNoise,uNight:state.uNight,uVisitor:state.uTraveller
    }
  });
  material.name='Atelier · local illumination';
  return material;
}
