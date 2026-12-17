import {DoubleSide,ShaderMaterial,Vector4} from 'three';
import {color} from './field.js';
import {origin,mode} from './broadcast-kit.js';
import {printShop} from './broadcast-print.js';

// All surfaces (including the glass objective, perforated speaker cloth,
// engraved vinyl and brushed metal) share the same compact vertex format.
const vertex=`
attribute vec3 finish;     // byte roughness, metalness, surface operation
uniform vec3 uOrigin;      // threshold of the pavilion
varying vec3 vRoom;
varying vec3 vLocal;
varying vec3 vNormal;
varying vec3 vBase;
varying vec2 vPlate;
flat varying vec3 vFinish;
void main(){
  mat4 model=modelMatrix;
  #ifdef USE_INSTANCING
    model=model*instanceMatrix;
  #endif
  vec4 point=model*vec4(position,1.);
  vRoom=point.xyz-uOrigin;
  vLocal=position;
  vNormal=mat3(model)*normal;
  vBase=color;
  vPlate=uv;
  vFinish=vec3(finish.xy/255.,finish.z);
  gl_Position=projectionMatrix*viewMatrix*point;
}
`;
const fragment=`
uniform vec3 uOrigin;     // world metres
uniform vec3 uTraveller;  // feet in the authored world coordinate system
uniform vec4 uStep;       // grounded flag in z
uniform vec3 uWarm;       // tungsten source, from studio tokens
uniform vec3 uCool;       // fill on the opposite wing
uniform vec3 uNoon;       // diffusion silk
uniform vec3 uRed;        // tower tally
uniform vec3 uMint;       // dial illumination
uniform float uClock;     // game clock, seconds
uniform float uNight;     // outdoor daylight interpolation
uniform vec4 uBeacon;     // authored broadcast fade (x) and radio switch (w)
uniform sampler2D uNoise; // shared seeded material grain
uniform sampler2D uPrint; // lettering and posters, 2048 x 1024
uniform sampler2D uFeed;  // one pair of local stage plates, no recursive view
uniform vec4 uCrop;       // pan and tilt within each plate
varying vec3 vRoom;
varying vec3 vLocal;
varying vec3 vNormal;
varying vec3 vBase;
varying vec2 vPlate;
flat varying vec3 vFinish;
const float TAU=6.28318530718;
float stripe(float x,float width) {
  float pixel=max(.00003,fwidth(x)*.65);
  return 1.-smoothstep(width-pixel,width+pixel,abs(x));
}
float gaussian(vec2 p) {return exp(-dot(p,p));}
float program(float cameraSide){
  float which=sin(.407*uClock+.83)>0.?1.:-1.;
  return uBeacon.x*step(.0,which*cameraSide);
}
vec3 monitor(vec2 xy,float side) {
  vec2 pan=side>0.?uCrop.zw:uCrop.xy;
  vec2 uv=(xy-.5)*.69+.5+pan;
  uv.x=uv.x*.5+(side>0.?.5:0.);
  vec3 plate=texture2D(uFeed,uv).rgb;
  vec2 p=abs(xy-.5);
  float centre=max(stripe(p.x,.0031)*step(p.y,.064),stripe(p.y,.0046)*step(p.x,.035));
  float safe=max(stripe(p.x-.424,.002)*step(.303,p.y)*step(p.y,.392),
                 stripe(p.y-.392,.003)*step(.379,p.x)*step(p.x,.425));
  float lamp=1.-smoothstep(.018,.024,length((xy-vec2(.104,.842))*vec2(1.77,1.)));
  float level=.33+.38*abs(sin(uClock*3.5+side)*sin(uClock*1.247));
  float meters=step(.894,xy.x)*step(xy.x,.92)*step(.21,xy.y)*step(xy.y,level+.16);
  float scan=sin(639.*xy.y)*(1.-smoothstep(.004,.016,fwidth(xy.y)));
  return plate*(.84+.42*uBeacon.x+.052*scan)+uCool*.064+max(safe,centre)*.86+
    uRed*uRed*lamp*program(side)*7.16+uMint*meters*1.61;
}
// Reflections of two long soft boxes and the overhead light bridge. Using
// direction rather than an environment capture keeps highlights view-dependent.
vec3 softbox(vec3 r,float rough) {
  float vertical=abs(r.y-.43);
  float strip=1.-smoothstep(.015,.057+rough*.29,vertical);
  float slot=1.-smoothstep(.06,.147+rough*.35,abs(r.x+.43*r.z));
  float back=1.-smoothstep(.006,.051+rough*.12,abs(r.y+.164));
  vec3 room=mix(uCool*.078,uNoon*.23,smoothstep(-.05,.61,r.y));
  return room+uNoon*(strip*.91+back*.23)+uCool*slot*.97+uWarm*pow(max(0.,r.y),5.)*.66;
}
vec3 optics(vec2 uv,vec3 r,float facing) {
  float angle=TAU*uv.x;
  vec2 p=vec2(cos(angle),sin(angle))*uv.y;
  float radius=length(p);
  // A recessed iris, two groups of coated glass, and displaced reflections.
  float blades=cos(9.*angle-3.2*radius)*.5+.5;
  float stopRadius=.344+.021*cos(9.*angle);
  float iris=smoothstep(stopRadius,stopRadius+.024,radius);
  vec3 glass=mix(uMint*.048,uCool*.094,blades)*iris;
  vec2 q=p+.28*r.xy;
  glass+=uMint*.275*gaussian((q-vec2(-.18,.52))*vec2(1.61,4.73));
  glass+=uRed*.33*gaussian((q-vec2(.29,-.37))*4.2);
  glass+=uCool*(stripe(radius-.802,.016)*.32+stripe(radius-.515,.009)*.14+stripe(radius-.955,.035)*.084);
  glass+=uNoon*gaussian((q-vec2(.32,.47))*vec2(6.1,19.))*1.81;
  glass+=uCool*gaussian((q-vec2(-.51,-.43))*vec2(12.6,9.))*.62;
  return glass+softbox(r,.11)*(.059+.22*pow(1.-facing,3.));
}
void main(){
  int kind=int(vFinish.z+.5);
  vec3 eye=normalize(cameraPosition-(vRoom+uOrigin));
  vec3 n=vNormal*inversesqrt(max(.000001,dot(vNormal,vNormal)));
  if(dot(n,eye)<0.)n=-n;
  float facing=clamp(dot(n,eye),0.,1.);
  float rim=pow(1.-facing,4.);
  vec3 r=reflect(-eye,n);
  float rough=vFinish.x,metal=vFinish.y;
  vec3 base=vBase,emit=vec3(0.);
  float live=uBeacon.x;
  float radio=uBeacon.w;
  vec2 texturePoint=vec2(vLocal.x+.579*vLocal.z,vLocal.y-.313*vLocal.z);
  float grain=texture2D(uNoise,texturePoint*1.75).r;
  float tooth=texture2D(uNoise,texturePoint*.092).r;
  if(kind==OP_cloth||kind==OP_velvet||kind==OP_rug) {
    float weave=.878+.263*grain;
    base*=weave;
    base+=vBase*(.042+.26*tooth)*pow(1.-facing,2.);
    if(kind==OP_velvet){
      float pool=sin(1.297*vRoom.x+.25)*.5+.5;
      base*=.42+.54*pool+(.42+.86*live)*exp(-.19*vRoom.y);
    }
    if(kind==OP_rug){
      float radius=vPlate.y*3.923;
      float motif=cos(vPlate.x*TAU*48.);
      float edge=abs(radius-3.56);
      float band=stripe(edge-.239,.013)+stripe(edge-.181,.022)+stripe(edge-.284,.013);
      float leaf=1.-smoothstep(.055,.076,abs(edge-.083*motif));
      base=mix(base,uWarm*.57*weave,clamp(.91*band+leaf*.82,0.,1.));
      base*=.83+.17*smoothstep(.71,1.91,radius);
    }
  } else if(kind==OP_wood){
    float fibre=texture2D(uNoise,texturePoint*vec2(.092,.006)).r;
    base*=.81+.21*fibre+.099*tooth+.069*sin(138.*texturePoint.x+8.*fibre+tooth);
  } else if(kind==OP_light) {
    emit=base*(.87+.63*live);
  } else if(kind==OP_key) {
    emit=base*(.47+2.18*live);
  } else if(kind==OP_red) {
    float on=program(sign(vRoom.x));
    base*=.24+.09*on;
    emit=uRed*uRed*6.35*on;
  } else if(kind==OP_radio) {
    base*=.19+.81*radio;
    emit=base*radio*2.12;
  } else if(kind==OP_mesh){
    vec2 cell=texturePoint*213.;
    float attenuation=1.-smoothstep(.27,.71,length(fwidth(cell)));
    base*=1.+(.42-1.24*smoothstep(.14,.26,length(fract(cell)-.5)))*attenuation+.12*grain;
  } else if(kind==OP_marquee){
    float dash=sin(1.33*vRoom.x+vRoom.z*.87+vRoom.y*3.3-.85*uClock);
    float on=.64+.67*live*(.51+.49*dash);
    emit=base*on*(.68+1.14*facing*facing);
  } else if(kind==OP_record){
    float groove=1157.*vPlate.y;
    float cut=sin(groove)*(1.-smoothstep(.31,2.69,fwidth(groove)));
    float sheen=pow(abs(cos(vPlate.x*TAU-.89+dot(eye.xz,vec2(.94,-.12)))),13.);
    emit=(.051+.022*cut)*sheen*uCool;
    base*=1.07+.22*cut;
  } else if(kind==OP_stage) {
    vec2 p=vRoom.xz-vec2(0.,10.09);
    float radius=length(p);
    float pool=gaussian((abs(p)-vec2(1.65,.37))*vec2(.52,.44));
    base*=.71+.53*pool+.073*tooth;
    float band=max(stripe(radius-3.747,.018),stripe(radius-3.664,.009));
    float tick=1.-smoothstep(.062,.108,abs(sin(72.*atan(p.y,p.x))));
    band=max(band,tick*stripe(radius-3.56,.073));
    base=mix(base,uWarm*.59,band);
    emit+=uWarm*pool*(.018+.066*live);
  } else if(kind==OP_view||kind==OP_program) {
    float side=kind==OP_view?sign(vRoom.x):sign(vPlate.x-1.5);
    emit=monitor(vec2(fract(vPlate.x),vPlate.y),side);
    base*=.019;
  } else if(kind==OP_letter||kind==OP_sign||kind==OP_onAir||kind==OP_meter||kind==OP_screen){
    vec4 texel=texture2D(uPrint,vec2(vPlate.x/2048.,1.-vPlate.y/1024.));
    if(texel.a<.46)discard;
    base=texel.rgb;
    if(kind==OP_sign)emit=base*.84;
    if(kind==OP_onAir){emit=base*live*1.97;base*=.43+.5*live;}
    if(kind==OP_meter)emit=base*radio*.87;
    if(kind==OP_screen)emit=base*.69;
  }
  float salon=1.-smoothstep(-12.,-10.,vRoom.x);
  float passage=smoothstep(14.51,16.86,vRoom.z);
  float under=1.-.67*passage;
  vec3 key=normalize(vec3(-.53,.76,-.41));
  vec3 fill=normalize(vec3(.67,.38,.54));

  float hot=gaussian((vRoom.xz-vec2(0.,10.))*vec2(.21,.263));
  vec3 main=mix(uNoon,vec3(1.),.61)*(.798+.563*hot+.82*live*hot);
  vec3 sky=mix(uCool,uWarm,.72*salon);
  // Soft local fill survives the night setting. Only the daylight leaking
  // through the arcade changes with the outdoor cycle.
  vec3 ambient=(vec3(.19)+sky*(.206+.163*n.y))*(.99-.28*uNight)*under;
  vec3 light=ambient+under*max(dot(n,key),0.)*main;
  light+=sky*(.55+.34*live)*max(dot(n,fill),0.)*under;
  light+=uWarm*(.18+.29*salon)*max(0.,.62-n.y);
  float gloss=1.-rough;
  vec3 spec=mix(vec3(.039),base,metal);
  vec3 polished=softbox(r,rough)*mix(spec,vec3(.79),rim)*gloss*(.94+.12*grain);
  float spot=pow(max(0.,dot(r,key)),mix(165.,7.,rough*rough));
  polished+=spec*spot*main*(.54+gloss);
  vec3 total=base*light*(1.-metal*.37)+polished*under+emit;
  if(kind==OP_lens)total=optics(vPlate,r,facing);
  if(kind==OP_red)total=base*light*.41+polished*.15+emit;
  if(kind==OP_stage||kind==OP_rug){
    vec3 delta=vRoom+uOrigin-uTraveller;
    float stance=gaussian(delta.xz*vec2(2.86,2.361))*(1.-smoothstep(.044,.54,abs(delta.y)));
    total*=1.-.58*stance*uStep.z;
  }
  gl_FragColor=vec4(total,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function studioLight(world) {
  const {uClock,uNight,uBeacon,uNoise,uTraveller,uStep}=world.lights.state;
  return new ShaderMaterial({
    name:'The Relay · velvet, enamel and spun brass',side:DoubleSide,vertexColors:true,
    uniforms:{uClock,uNight,uBeacon,uNoise,uTraveller,uStep,uOrigin:{value:origin},uWarm:{value:color('worklight')},
      uCool:{value:color('summer')},uNoon:{value:color('noon')},uRed:{value:color('poppy')},
      uMint:{value:color('inlet')},uPrint:{value:printShop()},uFeed:{value:null},uCrop:{value:new Vector4()}},
    defines:Object.fromEntries(Object.entries(mode).map(([name,index])=>['OP_'+name,index])),
    vertexShader:vertex,fragmentShader:fragment
  });
}

// Elliptical contact patches under feet, stools, wheels and cables are merged
// into one local sheet. No extra light/shadow map or scene-wide pass.
export function contactLight(){
  return new ShaderMaterial({
    name:'The Relay · contact penumbrae',side:DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false,
    uniforms:{uTint:{value:color('undershirt')}},
    vertexShader:`
      varying vec2 vPatch;
      varying float vWeight;
      attribute vec3 finish;
      void main(){
        vPatch=uv*2.-1.;
        vWeight=finish.x/255.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 vPatch;
      varying float vWeight;
      uniform vec3 uTint; // neutral shadow
      void main(){
        float f=1.-smoothstep(.08,1.,dot(vPatch,vPatch));
        gl_FragColor=vec4(uTint*.37,f*f*vWeight);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}
