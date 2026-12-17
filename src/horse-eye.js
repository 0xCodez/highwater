import {DoubleSide,ShaderMaterial} from 'three';
import {clamp,color,mix,mulberry32,smooth} from './field.js';
import {SIDES} from './horse-skin.js';
import {prepared} from './horse-cache.js';
import {patches,trim} from './horse-craft.js';

// A broad horizontal pupil, a dark limbus and a second, wet corneal
// surface are resolved together. Only the actual sky colours and light
// vector are shared. The reflection changes with the camera and the poll.
const vertex=`
  varying vec2 glass;
  varying vec3 toEye;
  varying vec3 eyeNormal;
  varying float signSide;
  void main(){
    glass=uv;
    signSide=position.z;
    vec4 point=modelViewMatrix*vec4(position,1.);
    toEye=-point.xyz;
    eyeNormal=normalMatrix*normal;
    gl_Position=projectionMatrix*point;
  }`;
const fragment=`
  uniform vec3 pupil;      // darkest pigment
  uniform vec3 amber;      // brown iris
  uniform vec3 vein;       // canthus
  uniform vec3 sclera;     // rim of the eyeball
  uniform vec3 sky;        // daylight horizon tint
  uniform vec3 cloud;      // overhead light
  uniform vec3 sun;        // current directional tint
  uniform vec3 toward;     // world-space solar direction
  uniform float bounce;    // time of day
  uniform float shelter;   // covered ground
  uniform vec2 aim;        // motion relative to the orbital socket
  varying vec2 glass;
  varying vec3 toEye;
  varying vec3 eyeNormal;
  varying float signSide;
  uniform vec2 blink;      // aperture for the upper and lower lid
  float bristle(float a) {
    return .55*sin(171.*a+1.9*sin(a*19.))+.24*sin(a*337.)+.21*sin(a*97.33);
  }
  void main(){
    float shut=signSide<0.?blink.x:blink.y;
    float cap=sqrt(max(0.,1.-glass.x*glass.x));
    float over=mix(.913+.137*glass.x-.23*glass.x*glass.x,-.381+.071*glass.x,shut)*cap;
    float under=mix(-.721+.114*glass.x*glass.x-.039*glass.x,-.321+.071*glass.x,shut)*cap;
    if(glass.y>over+.044||glass.y<under-.044||shut>.995)discard;
    vec3 n=normalize(eyeNormal)*(gl_FrontFacing?1.:-1.);
    vec3 v=normalize(toEye);
    vec3 reflected=reflect(-v,n);
    vec3 local=reflected*mat3(viewMatrix);
    float rim=1.-max(0.,dot(v,n));
    vec2 iris=vec2((glass.x-.049)*1.487,(glass.y-.038)*.99)-aim;
    float r=length(iris);
    float angle=atan(iris.y,iris.x);
    float band=bristle(angle+r*.043);
    float spokes=bristle(angle+.043*bristle(angle/4.)+.073*r);
    float light=.783+.231*band+.273*spokes+.089*cos(57.*r+band*2.1);
    float edge=smoothstep(.716,.966,r);
    float irisLight=(.543-.393*iris.y)*light;
    vec3 pigment=mix(amber*irisLight,pupil,edge);
    float hole=length(vec2(iris.x/.624,iris.y/.351));
    hole+=.009*band+.024*sin(iris.x*37.)*smoothstep(.182,.319,iris.y);
    pigment=mix(pupil*.352,pigment,smoothstep(.875,1.097,hole));
    vec3 corner=mix(vein*.248,sclera*.119,(1.-smoothstep(-.761,-.354,glass.x))*.52);
    pigment=mix(pigment,corner,smoothstep(.982,1.21,r));
    pigment*=1.-smoothstep(.4,1.,abs(glass.x))*.69;
    float tear=smoothstep(.678,.931,glass.x)*(1.-smoothstep(.117,.427,glass.y));
    pigment=mix(pigment,vein*.344,tear);
    float water=exp(-163.*(glass.y-under-.046)*(glass.y-under-.046));
    water*=smoothstep(.011,.146,over-under)*(1.-smoothstep(.816,.992,abs(glass.x)));
    float lid=1.-smoothstep(.157,.937,glass.y);
    pigment*=.168+.728*lid;
    pigment*=.24+.76*smoothstep(.0,.272,over-glass.y);
    // Broken horizon line in the convex reflection. A dark fringe of
    // eyelashes partially occludes the top of the reflected sky.
    float heading=atan(local.z,local.x);
    float horizon=.037+.019*sin(9.*heading)+.009*sin(17.*heading+3.)+.007*bristle(heading);
    float altitude=local.y+.091-.273*glass.x*glass.x;
    float upper=smoothstep(horizon-.027,horizon+.073,altitude);
    float stripe=upper*(1.-smoothstep(.284,.623,altitude));
    float high=upper*smoothstep(.317,.779,altitude);
    float lashes=smoothstep(.231,.662,glass.y)*(.5+.5*bristle(2.421*glass.x+glass.y*.3));
    vec3 shine=mix(sky,cloud,.73)*(.069*high+.107*stripe);
    shine+=cloud*.523*stripe*exp(-38.*(altitude-.191)*(altitude-.191)-17.425*(glass.x+.031)*(glass.x+.031));
    shine*=exp(-4.117*glass.x*glass.x)*(1.-.477*lashes);
    shine*=smoothstep(.0,.188,over-glass.y);
    shine+=.021*sky*(.58+.42*band)*smoothstep(.446,.764,r)*(1.-smoothstep(.776,.971,r));
    float limbus=smoothstep(.788,.881,r)*(1.-smoothstep(.924,1.031,r));
    float wet=exp(-45.*(glass.x-.176)*(glass.x-.176));
    shine+=cloud*limbus*(.053+.126*wet)*smoothstep(.064,.432,-glass.y);
    shine+=sky*water*(.034+.071*wet+.067*tear)*(.822+.317*band);
    shine+=cloud*water*exp(-317.*(glass.x-.674)*(glass.x-.674))*.292;
    float glint=(glass.x+.191)*(glass.x+.191)+.327*(glass.y-.428)*(glass.y-.428);
    shine+=cloud*.937*exp(-582.*glint)*smoothstep(.087,.256,over-glass.y);
    float arc=dot(local,toward);
    float fill=bounce*(1.-.63*shelter);
    vec3 result=(pigment+shine+.117*rim*rim*sky)*fill;
    result+=sun*.61*pow(max(0.,arc),312.)*(1.-shelter);
    gl_FragColor=vec4(result,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
function glass(world,skull) {
  const group=patches();
  if(!prepared())for(const side of SIDES)group.cloth(29,19,(u,v)=>{
    const h=u*2-1;
    return orb(h,(v*2-1)*Math.sqrt(1-h*h),side);
  },color('pupil'),(u,v)=>[2*u-1,(v*2-1)*Math.sqrt(1-(2*u-1)**2)]);
  const state=world.lights.state;
  const aim={value:new Float32Array(2)},blink={value:new Float32Array(2)};
  const material=new ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side:DoubleSide,
    uniforms:{pupil:{value:color('pupil').multiplyScalar(.397)},
      amber:{value:color('seam').lerp(color('signal'),.371).multiplyScalar(.718)},
      vein:{value:color('signal').lerp(color('hair'),.413)},sclera:{value:color('sclera')},
      sky:state.uSky,cloud:state.uCloud,sun:state.uSun,toward:state.uToward,bounce:state.uFill,
      shelter:state.uShelter,aim,blink}});
  group.build('Mallow · corneas',material,skull);
  return {aim:aim.value,blink:blink.value};
}

const EYE={x:1.178,y:1.975,w:.0354,h:.0209};
function orb(u,v,side) {
  const z=.1566-.0117*u*u-.0059*v*v-.0043*u+.0023*v;
  return [EYE.x+EYE.w*u,EYE.y+EYE.h*v-.0061*u,z*side];
}
function gap(u,upper,shut) {
  const span=Math.sqrt(Math.max(0,1-u*u));
  const open=upper?.913+.137*u-.23*u*u:-.721+.114*u*u-.039*u;
  return mix(open,(upper?-.381:-.321)+.071*u,shut)*span;
}

function lid(skin,group,side,upper,noise) {
  const sign=upper?1:-1;
  const root=color('hair').lerp(color('coal'),.373);
  const black=color('pupil').multiplyScalar(.53);
  const rim=color('soot').lerp(color('flue'),.231);
  const brown=color('hide').lerp(color('hair'),upper?.237:.418);
  const contour=(t,f,shut)=>{
    const u=2*t-1;
    const h=gap(u,upper,shut);
    const margin=orb(u,h,side);
    const normal=Math.sin(Math.PI*t);
    const advance=.013*f;
    const x=margin[0]+advance*u;
    const edgeDrop=sign*(.009*Math.sqrt(normal)+.003*normal)*f;
    const y=mix(margin[1],EYE.y-.0091*u+sign*.02*normal**.562-.004*u*f,f)+edgeDrop;
    const edge=skin(x,y);
    const eyex=(x-EYE.x)/EYE.w,eyey=(y-EYE.y+.0061*eyex)/EYE.h;
    const curve=orb(eyex,eyey,1)[2];
    const roll=.0013*Math.sin(Math.PI*clamp(f*3.911))-.0014*Math.sin(Math.PI*clamp((f-.22)*4.41));
    const radius=curve+.00158+roll+.00059*Math.sin(f*4.72);
    const coverage=(1-smooth(f,.249,.873))*(1-smooth(Math.abs(eyex),.872,1.11));
    const z=edge+coverage*Math.max(.0006,radius-edge)-.0013*(1-coverage);
    return [x,y,z*side];
  };
  group.cloth(47,15,contour,(u,v)=>{
    const tone=black.clone().lerp(rim,smooth(v,.021,.137)).lerp(root,smooth(v,.14,.425));
    return tone.lerp(brown,smooth(v,.256,.913)).multiplyScalar(.747+.121*Math.cos(v*18.36+.91*Math.sin(u*5.28)));
  });
  const count=upper?49:24;
  for(let i=0;i<count;i++) {
    const t=.061+.873*(i+noise())/count;
    const length=(.0076+.0077*noise())*(.358+.725*Math.sin(t*Math.PI))*(upper?1:.496);
    const tilt=noise();
    const dye=black.clone().lerp(root,.658*noise());
    group.hair(4,[.882,.612,0],(s,shut)=>{
      const [x,y,z]=contour(t,.121,shut);
      const drop=upper?-.991-.281*shut:-.661;
      return [x+length*s*(1.257*t-.998+tilt*.311),
        y+length*s*(drop+(.796-.377*tilt)*s*s),z+side*length*(s+.026)];
    },upper?.000639:.000354,dye);
  }
  // Moist lid margin and the small fold towards the tear duct.
  group.cord(28,5,(u,shut)=>{
    const [x,y,z]=contour(.021+.958*u,.006,shut);
    return [x,y,z+.00021*side];
  },t=>.000284+.00047*Math.sin(t*Math.PI),upper?black:rim);
  // Loose skin gathers in short folds away from the moist margin.
  for(let i=0;i<(upper?1:2);i++) {
    const broad=i===0?.00144:.00072;
    const line=upper?brown:root;
    group.cord(18,4,(t,shut)=>{
      const u=(upper?.103:.184)+t*(upper?.709:.786);
      const [x,y,z]=contour(u,.437+.248*i+.065*Math.sin(5.846*t),shut);
      return [x,y+.0011*sign*Math.sin(t*4.771+i),side*Math.max(skin(x,y)-.00032,Math.abs(z)-.00023)];
    },u=>broad*(.197+.803*Math.sin(Math.PI*u)),line.clone().multiplyScalar(.624));
  }
  if(!upper)group.cord(9,4,t=>{
    const x=1.21+t*.016,y=1.968-.009*t;
    return [x,y,side*(skin(x,y)+.00046)];
  },u=>.00124*(1-.847*u),black);
}

export function eyes(world,skull,skin) {
  const {aim,blink}=glass(world,skull);
  const noise=mulberry32(39384);
  const lids=SIDES.map(side=>{
    const group=patches(true);
    if(!prepared())for(const upper of [true,false])lid(skin,group,side,upper,noise);
    return group.build('Mallow · wet lid margin '+side,trim(world,.427,0,.000147),skull,16);
  });
  return (time,pose)=>{
    // Each glance is followed by a short, staggered lid closure.
    aim[0]=.073*Math.tanh(5*Math.sin(.943*time))+.072*pose.turn;
    aim[1]=.043*Math.sin(1.58*time)+.024*Math.sin(.71*time);
    for(let i=0;i<2;i++) {
      const phase=(time+1.971+.082*Math.sin(.971*time)-.008*i)%4.396;
      const close=smooth(phase,0,.074)*(1-smooth(phase,.113,.226));
      blink[i]=lids[i].morphTargetInfluences[0]=close;
    }
  };
}
