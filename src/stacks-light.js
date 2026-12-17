import {DoubleSide,ShaderMaterial} from 'three';
import {color} from './field.js';
import {M} from './stacks-joinery.js';

// Local practicals are shaded only on this room's surfaces. The shared sun
// state controls the transmitted light. This adds no scene lights or extra
// shadow maps to the city, and no new shader variants to the character rigs.
const vertex=/* glsl */`
attribute vec4 coat; // sRGB dye, finish
flat varying int surface;
varying vec3 point;
varying vec3 axisW;
varying vec3 pigment;
varying vec2 plate;
void main() {
  mat4 pose=modelMatrix;
  #ifdef USE_INSTANCING
    pose=pose*instanceMatrix;
  #endif
  vec4 p=pose*vec4(position,1.);
  point=p.xyz;
  axisW=mat3(pose)*normal;
  surface=int(coat.a+.5);
  pigment=pow(coat.rgb/255.,vec3(2.2));
  plate=uv;
  gl_Position=projectionMatrix*viewMatrix*p;
}`;

const fragment=/* glsl */`
uniform sampler2D uNoise;   // studio micrograin
uniform sampler2D uPaper;   // bindery plates
uniform float uNight;       // daylight to moonlight
uniform float uClock;       // game seconds
uniform vec3 uTraveller;    // contact with carpet and stone
uniform vec3 uAmber;        // lamp glass
uniform vec3 uCool;         // transmitted skylight
uniform vec3 uIvory;        // warm plaster bounce
uniform vec3 uWater;        // well enamel
flat varying int surface;
varying vec3 point;
varying vec3 axisW;
varying vec3 pigment;
varying vec2 plate;

float shadow(vec2 delta,vec2 width) {
  vec2 p=delta/width;
  return exp(-dot(p,p));
}
float pool(vec3 delta,float gain) {
  return 1./(1.+dot(delta,delta)*gain);
}
float torch(vec3 toLamp,vec3 n,vec3 reflected) {
  vec3 ray=normalize(toLamp);
  return (.42+max(dot(n,ray),0.)+.65*pow(max(dot(reflected,ray),0.),9.))*pool(toLamp,4.1);
}
void main() {
  vec3 eye=normalize(cameraPosition-point);
  vec3 n=normalize(axisW);
  if(dot(eye,n)<0.)n=-n;
  vec3 reflected=reflect(-eye,n);
  float facing=clamp(dot(n,eye),0.,1.);
  float rim=pow(1.-facing,3.);
  bool home=point.x<200.;
  bool stair=!home&&point.z<52.3;
  vec3 p=point-(home?vec3(68.,32.156,58.05):vec3(520.64,12.697,stair?39.91:59.91));
  vec2 grainUV=abs(n.y)>.71?p.xz:vec2(p.x+.83*p.z,p.y+.17*p.z);
  float grit=texture(uNoise,grainUV*.739).r;
  float fleck=texture(uNoise,grainUV*.183).r;
  float cloud=texture(uNoise,grainUV*.024).r;
  float tooth=.43*(grit-.5)+.34*(fleck-.5)+.23*(cloud-.5);
  vec3 albedo=pigment,hot=vec3(0.);
  float spec=.036,metal=0.,smoothness=18.;
  float day=1.-uNight;
  if(surface==WOOD) {
    vec2 grain=abs(n.y)>.65?p.xz:p.yx+vec2(0.,p.z*.91);
    float body=texture(uNoise,grain*vec2(.0024,.029)).r;
    float curl=sin(64.*grain.y+.89*sin(grain.x*3.9)+7.*body+cloud*5.);
    float fibres=texture(uNoise,grain*vec2(.014,.47)+.005*curl).r;
    albedo*=.63+.41*body+.25*fibres+.073*curl+.29*tooth;
    spec=.046+.092*rim;
  } else if(surface==GILT) {
    float tarnish=smoothstep(.37,.74,.67*cloud+.24*fleck+.09*grit);
    albedo*=.73+.46*tarnish+.29*tooth;
    spec=.85;metal=.87;smoothness=56.;
  } else if(surface==HIDE||surface==VELVET) {
    float grain=texture(uNoise,grainUV*1.26).r;
    albedo*=.87+.21*grain+.33*tooth;
    spec=surface==HIDE?.074:.032;smoothness=surface==HIDE?29.:13.;
    hot+=sqrt(pigment)*rim*.072;
  } else if(surface==STONE) {
    float vein=sin((grainUV.x-.286*grainUV.y)*4.37+cloud*4.5+fleck*.42);
    albedo*=1.+tooth*.29-.16*smoothstep(.92,.99,vein);
    spec=.058;
  } else if(surface==WOOL||surface==LINEN) {
    albedo*=1.+tooth*.37;
    spec=.014;
  } else if(surface==LIGHT) {
    hot=albedo*(1.07+.53*facing+.27*tooth);albedo*=.39;
    if(pigment.g>pigment.r) {
      hot*=.29+.33*max(0.,-n.y);
      spec=.23;smoothness=58.;
    }
  } else if(surface==ENAMEL||surface==PORCELAIN) {
    spec=.32+rim*.3;smoothness=77.;
    albedo*=1.+tooth*.11;
  } else if(surface==PAPER) {
    albedo*=1.+tooth*.16;
    spec=.01;
  } else if(surface==POOL) {
    float wave=.71*sin(length(p.xz)*32.-uClock*1.6+2.*cloud)
      +.29*sin(length(p.xz-vec2(.159,.478))*21.-uClock*1.21+4.*fleck);
    albedo=uWater*(.57+.226*wave+.49*fleck);
    hot=uIvory*(.047+.118*rim)*smoothstep(.64,.97,wave);
    spec=.43;smoothness=87.;
  } else {
    vec3 printColour=texture(uPaper,plate).rgb;
    albedo*=printColour;
    if(surface==GLASS) {
      float sun=day+.26*sin(3.14159*uNight*2.);
      float lead=smoothstep(.026,.129,max(printColour.r,printColour.g));
      hot=albedo*((.42+.87*sun)*(.91+.47*tooth+.17*cloud))*lead;
      albedo*=.48;spec=.12;smoothness=95.;
    } else if(surface==SPINE) {
      float foil=smoothstep(.301,.561,printColour.r);
      albedo*=1.+.26*tooth+.072*grit;
      spec=.054+.51*foil;metal=.69*foil;smoothness=39.;
    } else if(surface==CARPET) {
      albedo*=.95+.42*tooth;
      spec=.009;
    } else {albedo*=1.+.17*tooth;spec=.014;}
  }

  vec3 key=home?vec3(-.61,1.18,-.2):stair?vec3(-.61,4.3,-1.31):vec3(.0,4.7,-.39);
  vec3 direction=normalize(key-p);
  float keyLit=.22+.78*max(0.,dot(n,direction));
  float viewLit=max(dot(n,normalize(vec3(-.5,.85,-.41))),0.);
  float local=0.,occlusion=1.;
  vec3 fill=uIvory*(.28+.17*day+.082*n.y);
  if(home) {
    fill+=uCool*(.19+.76*day)*max(.0,dot(n,normalize(vec3(.27,.42,-.86))));
    local=1.64*pool(key-p,1.07)+.41;
    if(surface==CARPET)albedo=mix(albedo,vec3(dot(albedo,vec3(.26,.53,.21))),.23)*.48;
    if(surface==HIDE)albedo*=.58;
    if(surface==SPINE)albedo*=.71;
    if(p.y<-.73) {
      occlusion*=1.-.88*shadow(p.xz,vec2(.83));
      occlusion*=1.-.86*shadow(abs(p.xz)-vec2(1.059,.058),vec2(.369,.354));
      occlusion*=1.-.86*shadow(p.xz+vec2(.105,1.039),vec2(.33,.365));
    }
    if(abs(p.y)<.009) {
      occlusion*=1.-.63*shadow(p.xz-vec2(.0,.447),vec2(.232,.29));
      occlusion*=1.-.62*shadow(p.xz-vec2(.413,-.118),vec2(.24,.21));
      occlusion*=1.-.72*shadow(p.xz-vec2(-.392,-.243),vec2(.247,.151));
      occlusion*=1.-.77*shadow(p.xz-vec2(.1,-.521),vec2(.109,.093));
      if(p.y<.003)occlusion*=1.-.53*shadow(p.xz-vec2(.328,.253),vec2(.128,.131));
    }
  } else if(stair) {
    float skylight=.18+.58*day;
    fill+=uCool*skylight*(.16+.58*abs(n.x)+.31*max(0.,n.y));
    local=.29+.46*pool(key-p,.073);
    local+=1.28*torch(vec3(2.017-abs(p.x),4.37-p.y,7.38-p.z),n,reflected);
    float atWall=smoothstep(5.76,7.21,abs(p.x));
    occlusion*=1.-.58*atWall*(1.-smoothstep(.01,.97,p.y));
    if(surface==POOL)occlusion*=.47+.53*smoothstep(.018,.53,min(length(p.xz)-.41,2.229-length(p.xz)));
    if(p.y<.035) {
      float radius=length(p.xz);
      occlusion*=.27+.73*smoothstep(2.188,3.107,radius);
      occlusion*=.27+.73*smoothstep(.918,1.864,abs(radius-3.97)+max(0.,-p.x));
      occlusion*=.42+.58*smoothstep(.07,.93,min(abs(p.z+11.86),abs(p.z-8.05))+max(0.,1.95-abs(p.x)));
      local+=.24*day*abs(sin(1.18*p.z+.42*p.x));
    }
  } else {
    local=.18+.97*pool(key-p,.086);
    local+=1.47*torch(vec3(-.55,1.06,-.036)-p,n,reflected);
    local+=1.47*torch(vec3(1.342-abs(p.x),1.951-p.y,5.52-p.z),n,reflected);
    local+=.46*pool(vec3(0.,3.07,5.04)-p,.46);
    float onWall=smoothstep(5.89,7.34,length(p.xz));
    local+=onWall*(.19+.35*max(0.,sin(3.12*p.y)));
    fill+=uCool*(.095+.19*day)*viewLit;
    fill*=.83;
    if(surface==CARPET)albedo*=.62;
    if(surface==HIDE)albedo*=.63;
    if(surface==GILT)albedo*=.71;
    if(surface==SPINE)albedo*=.83;
    if(p.y>5.4&&surface==WOOD)albedo*=.71;
    if(p.y<3.25)occlusion*=1.-.31*onWall;
    if(abs(p.y-.54)<.011&&length(p.xz+vec2(0.,.277))<1.12) {
      occlusion*=1.-.79*shadow(p.xz-vec2(-.55,-.036),vec2(.16,.112));
      occlusion*=1.-.88*shadow(p.xz-vec2(-.055,-.574),vec2(.319,.169));
      occlusion*=1.-.88*shadow(p.xz-vec2(.467,-.023),vec2(.213,.172));
    }
    if(p.y<.046) {
      occlusion*=1.-.83*shadow(p.xz+vec2(0.,.277),vec2(1.04));
      occlusion*=1.-.96*shadow(abs(p.xz+vec2(0.,.23))-vec2(2.474,1.84),vec2(.92,.96));
      occlusion*=1.-.62*shadow(vec2(length(p.xz)-5.54,0.),vec2(.62,1.));
    }
  }
  if(abs(point.y-uTraveller.y)<.119)occlusion*=1.-.61*shadow(point.xz-uTraveller.xz,vec2(.39));
  vec3 lamp=mix(uAmber,uIvory,.54);
  vec3 light=fill+lamp*(.19+.52*keyLit)*local;
  light+=uIvory*(.11+.13*day)*viewLit;

  // Curved brass reflects both bright windows and darker panelling. The
  // moving stripe follows the real view vector at a stair turn.
  float lobe=pow(max(dot(direction,reflected),0.),smoothness);
  float slot=pow(abs(reflected.x),8.)*(.21+.79*smoothstep(-.4,.47,reflected.y));
  float upper=smoothstep(.33,.77,reflected.y);
  float band=pow(max(0.,1.-abs(reflected.y-.12)),15.);
  vec3 glint=lamp*(lobe*(2.04+metal)+.37*band+.17*upper);
  glint+=uCool*((.44+.51*day)*slot+.14*rim);
  glint*=spec*mix(vec3(1.),sqrt(albedo)*1.31,metal);
  float separation=1.-.32*exp(-max(0.,p.y)*2.3);
  if(!home&&p.y<1.68&&surface!=CARPET&&surface!=LIGHT)occlusion*=separation;
  vec3 rgb=(albedo*light+glint+hot)*occlusion;
  gl_FragColor=vec4(rgb,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function roomLight(world,paper) {
  const {uClock,uNight,uTraveller,uNoise}=world.lights.state;
  const defines=Object.fromEntries(Object.entries(M).map(([key,id])=>[key.toUpperCase(),id]));
  return new ShaderMaterial({
    name:'Meridian · reading light',side:DoubleSide,defines,vertexShader:vertex,fragmentShader:fragment,
    uniforms:{uClock,uNight,uTraveller,uNoise,uPaper:{value:paper},uAmber:{value:color('worklight')},
      uCool:{value:color('haze')},uIvory:{value:color('quartz')},uWater:{value:color('lake')}}
  });
}
