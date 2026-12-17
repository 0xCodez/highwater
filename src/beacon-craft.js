// Every part of the heliostat uses the same material program. Cast bronze,
// peened gold and enamel have distinct edges, reflections and physical wear.
import {DoubleSide,InstancedMesh,Matrix4,ShaderMaterial,Vector4} from 'three';
import {Bench,V,line,sides,part} from './atelier-craft.js';
import {TAU,color} from './field.js';
export {Bench,V,line,sides,part};
export const paints={
  teal:part('lake',.187,.263,0,.659),ink:part('smoked',.292,.171,0,.372),
  oxide:part('patina',.49,.31,0,.886),opal:part('quartz',.36,.131,0,.927),
  gold:part('inlay',.238,.812,0,1.132),brass:part('brass',.31,.761),
  bronze:part('honey',.422,.718,0,.709),band:part('noon',.197,.783),
  edge:part('pollen',.231,.736,1),lamp:part('worklight',.219,.484,2),
  core:part('pollen',.28,.436,3,.752),glass:part('inlet',.098,.567,4),
  petal:part('quartz',.182,.314,5),lattice:part('inlay',.22,.82,6)
};
export const polar=(radius,angle,h)=>V(radius*Math.cos(angle),h,radius*Math.sin(angle));
export const angles=(count,start=0)=>Array.from({length:count},(_,i)=>start+TAU*i/count);
const metalVertex=`
attribute vec3 finish;      // roughness, metalness, gilding or enamel treatment
varying vec3 vPosition;
varying vec3 vN;
varying vec3 vBase;
varying vec2 vUv;
varying vec2 vAlloy;
flat varying int vKind;
void main(){
  mat4 transform=modelMatrix*instanceMatrix;
  vec4 world=transform*vec4(position,1.);
  vPosition=world.xyz;
  vN=mat3(transform)*normal;
  vBase=color;
  vUv=uv;
  vAlloy=finish.xy/255.;
  vKind=int(finish.z+.5);
  gl_Position=projectionMatrix*viewMatrix*world;
}
`;
const metalFragment=`
uniform vec3 uSun;          // light irradiance at the valley
uniform vec3 uToward;       // direction to the sun
uniform vec3 uSky;          // reflected sky
uniform vec3 uFog;          // distant haze
uniform vec3 uCloud;        // bright part of the sky
uniform float uFill;        // available ambient light
uniform float uNight;       // noon, dusk and night
uniform vec4 uPlane;        // lake clip plane
uniform vec3 origin;        // centre and elevation of the dais
uniform vec4 signal;        // age, opening fraction, pulse, iris height
uniform vec3 flame;         // gold hot wire
uniform vec3 cream;         // opaline glass
uniform sampler2D uNoise;   // shared field of small surface scratches
varying vec3 vPosition;
varying vec3 vN;
varying vec3 vBase;
varying vec2 vUv;
varying vec2 vAlloy;
flat varying int vKind;

float band(float mark,float reach){
  float blur=min(reach*2.76,max(.0003,fwidth(mark)*.644));
  return 1.-smoothstep(max(.0,reach-blur),reach+blur,abs(mark));
}
void main(){
  if(uPlane.z>.5&&vPosition.y<uPlane.x+.012)discard;
  vec3 p=vPosition-origin;
  vec3 eye=normalize(cameraPosition-vPosition);
  float depth=distance(cameraPosition,vPosition);
  vec3 N=vN*inversesqrt(max(.00001,dot(vN,vN)));
  if(dot(N,eye)<0.)N=-N;
  float grazing=1.-clamp(dot(N,eye),0.,1.);
  float fresnel=grazing*grazing*grazing*grazing;
  float rough=vAlloy.x;
  float metal=vAlloy.y;
  vec3 pigment=vBase;
  vec3 emit=vec3(0.);
  vec2 face=vec2(p.x+p.z*.612,p.y+p.z*.718-p.x*.187);
  float wear=texture2D(uNoise,face*vec2(.48,1.88)).r-.5;
  float pores=texture2D(uNoise,face*.179).r-.5;
  pigment*=1.+wear*.17+pores*.132;
  rough+=wear*.052;
  vec3 ray=reflect(-eye,N);
  float bright=clamp(dot(N,uToward),0.,1.);
  float arch=smoothstep(-.292,.302,ray.y);
  float valley=sin(ray.x*8.1+ray.z*6.75)+.728*sin(ray.z*22.8);
  float ridge=smoothstep(.042,.07+.371*rough,ray.y-.051*valley);
  vec3 above=mix(uCloud*1.13,uSky*1.226,smoothstep(.19,.64,ray.y));
  vec3 horizon=mix(pigment*.117+uFog*.212,above,ridge);
  horizon+=uCloud*(1.-rough)*(.174+1.169*band(ray.y-.242-.036*valley,.06))*arch;
  float sun=pow(max(.0,dot(ray,uToward)),mix(371.,33.,rough));
  float upright=smoothstep(1.32,7.,p.y);
  float open=signal.y;
  float ignition=signal.z;
  float radius=length(p.xz);
  float shade=mix(.763,1.,upright)*mix(.82,1.,smoothstep(-.2,.83,N.y));
  float back=1.-smoothstep(2.88,5.62,radius);
  if(vKind==1){
    float path=clamp((p.y-1.31)/12.,.0,1.);
    float time=signal.x-(.537+.599*path);
    float lift=1.-smoothstep(.055,.348,abs(time));
    if(p.y>12.65){
      lift=max(lift,1.-smoothstep(.03,.191,abs(signal.x-1.321-.032*radius)));
    }
    emit+=flame*(lift*4.73+.327*open+.181*uNight);
  }else if(vKind==2){
    emit+=mix(flame,cream,.108)*(.484+.387*uNight+open*.816+ignition*.653);
  }else if(vKind==3){
    float centre=1.-grazing;
    float glint=.728+.215*sin(p.x*6.+p.y*4.+p.z*8.)+.057*pores;
    emit+=mix(flame,cream,centre*centre*.688)*(.386+open*.755+ignition*.586)*glint;
  }else if(vKind==4){
    emit+=uCloud*vec3(.012,.129,.142)*(.36+open*1.262);
  }else if(vKind==5){
    // Combed metal foil beneath a milky white lacquer.
    float rib=abs(2.*vUv.x-1.);
    float feather=abs(fract((vUv.y+.11*rib)*17.)-.5);
    float ribbing=1.-smoothstep(.0,.126,feather);
    float fine=1.-smoothstep(.021,.184,fwidth(vUv.y));
    pigment*=1.-ribbing*fine*.172-.263*pow(rib,6.);
    emit+=flame*(.029+.109*open+.183*ignition);
  }else if(vKind==6){
    float wave=1.-smoothstep(.0,.292,abs(signal.x-.746+radius*.019));
    emit+=flame*(.066+.097*uNight+1.916*wave+open*.257);
  }
  if(vKind==7){
    float theta=atan(p.z,p.x);
    float rose=abs(sin(theta*5.));
    float tick=abs(sin(theta*60.));
    float needle=abs(sin(theta*10.));
    float lobe=radius-(1.19+.884*pow(1.-rose,1.2));
    float petal=band(lobe,.145);
    float outside=step(2.68,radius)*step(radius,3.125);
    float hour=outside*band(tick,.113+.117*step(radius,2.76));
    float spoke=band(needle,.14)*(1.-smoothstep(2.54,2.67,radius));
    float disc=1.-smoothstep(.464,.498,radius);
    float filigree=clamp(petal+hour+spoke+disc+band(radius-.64,.031)+band(radius-2.424,.023),.0,1.);
    pigment=mix(pigment,flame*.827,filigree);
    metal=mix(metal,.743,filigree);
    emit+=flame*(open*.664+ignition*.965)*filigree;
  }
  if(vKind==8){
    // Ground-glass bell lamp. Lay the wire cage over the refracted glow
    // instead of flattening the entire oval into an emissive silhouette.
    float latitude=abs(p.y-5.541)*.678;
    float bearing=atan(p.z,p.x);
    float wire=abs(sin(bearing*5.+.727*latitude));
    float fillet=1.-smoothstep(.033,.127,wire);
    float spar=1.-smoothstep(.004,.014,abs(latitude-.308));
    float cap=smoothstep(.442,.48,latitude);
    float detail=1.-smoothstep(.088,.364,fwidth(bearing));
    float cage=max(cap,max(spar,fillet)*detail);
    float soft=(.354+.543*(1.-grazing))*(.691+wire*.309);
    pigment*=mix(.79,.316,cage);
    metal=mix(.24,.77,cage);
    emit+=mix(flame,cream,.347)*(1.-cage)*soft*(.728+.794*open+.619*ignition);
  }
  vec3 alloy=mix(vec3(.042),pigment,metal);
  vec3 ambient=mix(uFog,uCloud,.5+.36*N.y)*uFill*.529+vec3(.107);
  vec3 lit=pigment*(ambient+uSun*bright*.722)*(1.-metal*.565);
  lit+=horizon*mix(alloy,vec3(1.),fresnel*.752)*(1.-rough)*1.219;
  lit+=uSun*alloy*sun*(3.86-rough*2.528);
  float wash=back*smoothstep(6.,14.,p.y)*(.039+open*.473+ignition*.89);
  float lightPool=(1.-smoothstep(1.6,4.1,radius))*(1.-smoothstep(1.4,4.6,p.y));
  vec3 colour=lit*shade+emit+flame*pigment*(wash+lightPool*open*.326);
  vec3 shoulder=max(colour-.658,vec3(.0));
  colour=min(colour,vec3(.658))+shoulder/(1.+shoulder*2.92);
  float air=1.-exp(-depth*(.000857+uNight*.000936)-depth*depth*.00000117);
  gl_FragColor=vec4(mix(colour,uFog,air),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function foundry(world,root) {
  const signal=new Vector4();
  const material=new ShaderMaterial({
    vertexShader:metalVertex,fragmentShader:metalFragment,vertexColors:true,side:DoubleSide,
    uniforms:{...world.lights.state,origin:{value:root.position},signal:{value:signal},
      flame:{value:color('worklight').lerp(color('pollen'),.38)},cream:{value:color('quartz')}}
  });
  material.name='Calder · burnished metal and guilloché';
  const list=[];
  function batch(title,shape,phases=[0],range=Infinity,detailRange=82) {
    const levels=[];
    function level(fine) {
      const detail=+(typeof shape==='function'&&fine);
      levels[detail]??=(typeof shape==='function'?shape(fine):shape).build();
      return levels[detail];
    }
    const near=world.camera.position.distanceToSquared(root.position)<detailRange**2;
    const mesh=new InstancedMesh(level(near&&world.tuning.level>=2),material,phases.length);
    mesh.name='Calder · '+title;
    const matrix=new Matrix4();
    for(let i=0;i<phases.length;i++)mesh.setMatrixAt(i,matrix.makeRotationY(-phases[i]));
    root.add(mesh);
    list.push({mesh,range,detailRange,level});
    return mesh;
  }
  function select(eyeDistance,full) {
    for(const {mesh,range,detailRange,level} of list) {
      mesh.visible=eyeDistance<range*(full?1:.674);
      if(!mesh.visible)continue;
      mesh.geometry=level(full&&eyeDistance<detailRange);
      mesh.castShadow=full&&eyeDistance<52&&world.tuning.shadows;
    }
  }
  return {batch,select,signal};
}
