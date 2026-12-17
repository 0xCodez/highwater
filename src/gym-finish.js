// Local light and surface model, in hall metres. Lighting follows the world
// clock, sky, sun and exposure without another scene light or reflection pass.
import {DoubleSide,ShaderMaterial,Vector2,Vector4} from 'three';
import {color} from './field.js';
import {HALL,RIG,STALLS} from './gym-kit.js';
import {transfers} from './gym-prints.js';
import {floorFinish} from './gym-floor.js';

const varying=/* glsl */`
varying vec3 vP;
varying vec3 vN;
varying vec3 vEye;
varying vec2 vUV;
flat varying vec4 vTone;
`;
const vertex=/* glsl */`
attribute vec4 finish;     // linear colour bytes, then drive (3 bits) and surface (5)
uniform float uClock;      // game seconds
uniform mat4 uSwivel[3];   // hinged apparatus, also applied to its contact body
uniform vec2 uHands;       // additional ring motion after a jump under the apparatus
${varying}
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
  vec3 p=position*length(modelMatrix[0].xyz);
  vN=normal;vUV=uv;
  int drive=int(finish.w)>>5;
  vTone=vec4(finish.rgb/255.,float(int(finish.w)&31));
  if(drive>0&&drive<=3) {
    mat4 hinge=uSwivel[drive-1];
    p=(hinge*vec4(p,1.)).xyz;
    vN=mat3(hinge)*normal;
  } else if(drive==4) {
    float kick=p.x>0.?uHands.y:uHands.x;
    float a=.005*sin(uClock*1.968+p.x*3.451)+kick;
    vec2 pin=vec2(${HALL.pin},${RIG.z});
    p.yz=pin+turn(a)*(p.yz-pin);
    vN.yz=turn(a)*vN.yz;
  } else if(drive>=5) {
    // A regulation wall clock with a jumping second hand, starting at 10:08.
    float t=36480.+uClock;
    float a=6.2831853*(drive==5?t/43200.:drive==6?t/3600.:floor(t)/60.);
    vec2 pin=vec2(0.,${HALL.clock});
    p.xy=pin+turn(a)*(p.xy-pin);
    vN.xy=turn(a)*vN.xy;
  }
  vP=p;
  vec3 world=p+modelMatrix[3].xyz;
  vEye=cameraPosition-world;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`;
const common=/* glsl */`
${varying}
uniform sampler2D uNoise; // seeded linear noise shared with the world
uniform sampler2D uPage;  // 4 by 4 sheet of clock, lettering and labels
uniform vec3 uSky;        // live sky colour
uniform vec3 uCloud;      // live diffuse daylight
uniform vec3 uSun;        // live direct sunlight
uniform vec3 uToward;     // sun direction in world metres
uniform float uNight;     // day, dusk and night blend
uniform vec3 uWarm;       // brass and opal lights
uniform vec3 uLinen;      // light paint and canvas
uniform vec3 uLake;       // teal enamel
uniform vec3 uCord;       // maple parquet
uniform vec3 uInk;        // rubber and grout
uniform vec3 uRed;        // oxide and lining
uniform vec3 uBrass;      // inlay
float grain(vec2 p){return texture(uNoise,p/256.).r-.5;}
float edge(float dist,float halfWidth,float aa){
  float feather=max(.0001,aa);
  return smoothstep(-feather,feather,dist+halfWidth)-smoothstep(-feather,feather,dist-halfWidth);
}
float seams(float s,float radius,float aa){return edge(abs(fract(s+.5)-.5),radius,aa);}
float hash(float n){return fract(sin(n*12.143)*512.73);}
float day(){return 1.-smoothstep(.21,.983,uNight)*.936;}
vec3 opal(){return mix(uWarm,uLinen,.541-.312*uNight);}
vec3 skyLight(){return mix(uSky,uCloud,.673)*day();}
vec3 label(int slot,vec2 uv){
  float tile=float(slot-16);
  vec2 start=vec2(mod(tile,4.),3.-floor(tile*.25));
  vec2 dims=vec2(slot==16?2.:1.,1.);
  return texture(uPage,(start+.009+(dims-.018)*uv)*.25).rgb;
}
// A soft-edged bronze colonnade breaks up the light at the open north side.
// The projected upper sash bars cross the rubbed strip along the east wall.
float daylight(vec3 p){
  float reach=max(.001,(p.z+7.27)/max(.189,-uToward.z));
  vec2 sky=p.xy+reach*uToward.xy;
  float opening=(1.-smoothstep(8.01,8.38,abs(sky.x)))*(1.-smoothstep(5.233,5.923,sky.y));
  float column=1.-seams((sky.x+1.138)/5.445,.115,.036);
  float beam=opening*column;
  return beam*day();
}
float highWindow(vec3 p){
  float delta=9.399-p.x;
  vec2 sky=vec2(p.z-.507*delta,p.y+.601*delta);
  float frame=(1.-smoothstep(5.51,6.038,sky.y))*smoothstep(3.55,4.09,sky.y);
  float outer=1.-smoothstep(6.428,7.136,abs(sky.x));
  float jamb=1.-.884*seams(sky.x/2.761+.5,.047,.046)-.289*seams(sky.x/.46,.082,.079);
  return frame*outer*jamb*(.61+.39*smoothstep(.026,.19,abs(sky.y-4.427)))*day();
}
// Static room-scale lighting. A wood grain sample also modulates the
// varnish normals. No albedo photographs or screen-space colour inputs.
float oak(vec2 uv) {
  float warp=grain(uv*vec2(2.21,.716))+.123*grain(uv*vec2(7.,1.326));
  float f=uv.x*73.+warp*2.171;
  float streak=grain(vec2(f*1.144,uv.y*2.385));
  float fibre=sin(f*4.17+2.03*streak)*(1.-smoothstep(.085,.942,fwidth(f)));
  return .978+.223*warp+.231*streak+.046*fibre+.083*grain(vec2(f*4.66,uv.y*28.));
}
`;
const body=/* glsl */`
uniform float uTraining; // round in progress, drives the clock's red pilot
vec3 casement(vec3 p,vec3 n,vec3 look,vec2 uv){
  // Outside the opalescent glass are two depths of diffused roofline.
  // The rays intersect both at different heights as the viewer walks.
  vec3 ray=-look;
  float cosine=max(.17,-dot(n,ray));
  float rib=grain(uv*vec2(39.3,.849));
  float dust=grain(uv*4.442)+.437*grain(uv*vec2(2.13,.91));
  vec2 slope=vec2(abs(n.x)>.7?ray.z:ray.x,ray.y)/cosine;
  vec2 town=uv+slope*10.31+vec2(rib*.334,dust*.228);
  vec2 distant=uv+slope*22.67;
  float skyHeight=smoothstep(1.8,14.21,town.y);
  vec3 sky=mix(uCloud*1.156,uSky*.829,skyHeight);
  float ridge=7.42+7.386*hash(floor(distant.x/5.091));
  float roof=1.-smoothstep(ridge-1.119,ridge+1.244,distant.y);
  float block=floor(town.x/3.983);
  float cap=1.-smoothstep(.123,.496,abs(fract(town.x/3.983)-.5));
  float tower=3.678+hash(block+4.213)*5.714+cap*.426;
  float city=1.-smoothstep(tower-.327,tower+.809,town.y);
  vec2 lamps=town/vec2(.989,1.761);
  vec2 centre=fract(lamps)-.5;
  float lit=exp(-13.2*dot(centre,centre))*step(.647,hash(floor(lamps.x)+21.12*floor(lamps.y)));
  vec3 dayGlass=mix(sky,uSky*.548,.379*roof+.468*city)*(.924+.141*rib+.161*dust);
  vec3 evening=mix(uSky*.837,uInk,.236*roof+.641*city)+(.035+.354*lit)*uWarm*city;
  vec3 shine=reflect(ray,n);
  float strips=pow(max(0.,dot(shine,normalize(vec3(-.913,.274,-.851)))),22.);
  float glow=pow(max(0.,dot(shine,normalize(vec3(.203,.337,-.671)))),31.);
  float wire=seams((uv.x+uv.y)*7.4,.023,.048)*seams((uv.x-uv.y)*7.4,.23,.094);
  float frame=.628+.372*smoothstep(3.189,4.327,p.y);
  vec3 rgb=mix(evening,dayGlass,day())+(.027+strips*.212+glow*.311)*opal();
  return rgb*frame*(1.-.169*wire);
}
// Soft contact of the Swedish ladders, ribs and sprung leather on the
// backing wall. Evaluate only inside the actual bays that receive it.
float wallShade(vec3 p){
  if(p.z>6.973&&p.y<3.291){
    float width=p.x<0.?1.5345:1.023;
    float x=p.x-(p.x<0.?${STALLS[0][0]}:${STALLS[1][0]})-.071;
    float end=1.-smoothstep(width,width+.146,abs(x));
    float posts=seams((x+width)/1.023,.071,.118);
    float rungs=seams((p.y-.223)/.234,.152,.326);
    float bars=end*(.391*posts+.216*rungs+.134);
    float bench=1.-smoothstep(.613,1.651,p.y);
    return (1.-bars)*(1.-.314*bench);
  }
  if(p.z>6.991&&abs(p.x)<3.081) {
    float rim=length(vec2(p.x-.042,p.y-${HALL.clock}+.093));
    return .539+.461*smoothstep(.912,1.196,rim);
  }
  if(p.x>9.171&&p.y<3.574){
    float braces=seams((p.z+7.013)/2.814,.087,.084);
    float drop=1.-smoothstep(.04,.647,3.427-p.y);
    float bags=exp(-3.38*pow(abs(abs(p.z)-2.89),2.))*(1.-smoothstep(.376,1.032,abs(p.y-1.183)));
    return (1.-.616*drop)*(1.-.498*braces)*(1.-.338*bags);
  }
  return 1.;
}
void main(){
  vec3 n=normalize(vN);
  vec3 eye=normalize(vEye);
  if(dot(n,eye)<0.)n=-n;
  vec3 absN=abs(n);
  vec2 uv=absN.y>.681?vP.xz:absN.x>.681?vP.zy:vP.xy;
  float speck=grain(uv*91.);
  float cloud=grain(uv*1.837);
  float mid=grain(uv*12.534);
  vec3 base=vTone.rgb;
  vec3 glow=vec3(0.);
  float metal=.021,gloss=.352;
  int slot=int(vTone.w+.5);
  if(slot>=16) {
    bool roundel=slot==18||slot>=24&&slot<=27;
    if(roundel&&length(vUV-.5)>.494)discard;
    base=label(slot,vUV)*(.939+.167*speck+.14*cloud);
    if(slot==16)glow=base*(.281+.115*uNight);
    if(slot==18)glow=base*(.63+.168*uNight);
    if(slot==23)gloss=.126;
  } else if(slot==8){
    glow=casement(vP,n,eye,uv);
    base=vec3(0.);gloss=.085;
  } else if(slot==7){
    glow=opal()*mix(2.23,1.113,1.-abs(dot(n,eye)));
    base*=.177;
  } else if(slot==15){
    glow=base*(.27+uTraining*3.34);gloss=.786;
  } else if(slot==1||slot==6) {
    if(slot==6){
      float rib=uv.x/.142;
      float seam=seams(rib,.064,min(.39,fwidth(rib)*.54));
      float line=seams(rib-.131,.035,min(.39,fwidth(rib)*.54));
      base*=.747+.308*hash(floor(rib))-.401*seam+.193*line;
    }
    base*=oak(uv);
    gloss=slot==1?.534:.214;
  } else if(slot==2||slot==11) {
    float woven=grain(vUV*vec2(197.,31.));
    base*=.961+.197*speck+.097*mid+.11*woven;
    gloss=.117;
  } else if(slot==3||slot==10) {
    metal=slot==3?.818:.172;
    gloss=slot==3?.878:.649;
    base*=.972+.071*cloud+.146*grain(uv*vec2(119.,3.1));
  } else if(slot==4||slot==9) {
    float patina=mid*.14+cloud*.118+speck*.071;
    base*=.967+patina;
    if(slot==4) {
      vec2 brick=uv*vec2(2.594,5.188);
      brick.x+=.5*mod(floor(brick.y),2.);
      vec2 aa=min(vec2(.24),.614*fwidth(uv)*vec2(2.594,5.188));
      float edgeX=seams(brick.x,.008,aa.x);
      float edgeY=seams(brick.y,.016,aa.y);
      base*=.977+.112*hash(floor(brick.x)+floor(brick.y)*31.12)-.368*max(edgeX,edgeY);
      gloss=.431;
    }
  } else if(slot==5||slot==13){
    float rough=grain(uv*71.)+.49*mid;
    base*=1.+.214*rough+.156*cloud;
    base=mix(base,uCord,.147*smoothstep(.279,.68,rough+cloud*.453));
    gloss=.559+.213*mid;
    if(slot==13){
      float layer=vUV.y*2.+.086*sin(vUV.x*12.566);
      float radial=vUV.x*6.+.317*sin(vUV.y*6.283);
      float stitch=max(seams(layer,.018,min(.13,.54*fwidth(layer))),
        seams(radial,.021,min(.17,.61*fwidth(radial))));
      base*=1.-.68*stitch;gloss-=.221*stitch;
    }
    // The knuckle-height shoulder of each bag has worn smoother.
    if(vP.x>7.62&&vP.x<8.99){
      float rubbed=exp(-8.287*(vP.y-1.31)*(vP.y-1.31))*max(.0,-n.x);
      gloss+=.134*rubbed;
      base=mix(base,uCord,.123*rubbed*(.793+cloud));
    }
    n=normalize(n+vec3(rough,speck,mid)*.057);
  } else if(slot==14) {
    base*=1.+.263*speck+.086*mid;
    gloss=.262;
  }
  vec3 shine=reflect(-eye,n);
  float vertical=n.y*.5+.5;
  float nearFront=1.-smoothstep(-7.,5.8,vP.z);
  float lampSide=1.-smoothstep(.27,4.6,abs(vP.x-8.15));
  float rear=1.-smoothstep(.12,3.4,7.14-vP.z);
  vec3 light=(.054+.168*vertical)*mix(uLinen,vec3(1.),.71)*(1.-.462*uNight);
  float key=max(.0,dot(n,normalize(vec3(-.54,.663,-.493))));
  light+=skyLight()*(.119+.516*nearFront)*(.149+.841*max(0.,-n.z));
  light+=skyLight()*.362*key;
  light+=uSun*daylight(vP)*max(0.,dot(uToward,n))*.672;
  light+=skyLight()*max(.0,n.x)*highWindow(vP)*.68;
  float lobes=mix(8.,113.,gloss);
  float flare=0.;
  // Closest lamp on a regular grid, plus grazing light from the gallery
  // fascia. The fluted wood behind the clock receives a separate wall wash.
  vec3 at=vec3(6.104*clamp(floor(vP.x/6.104+.5),-1.,1.),4.861,
    -4.89+3.431*clamp(floor((vP.z+4.89)/3.431+.5),0.,3.));
  vec3 delta=at-vP;
  float power=4.319/(2.314+dot(delta,delta));
  vec3 incident=normalize(delta);
  light+=opal()*power*(.082+1.014*max(0.,dot(n,incident)));
  flare+=power*pow(max(0.,dot(shine,incident)),lobes)*1.438;
  float wash=exp(-1.352*abs(vP.y-2.439))*rear;
  float pools=1.-smoothstep(.021,.919,abs(fract(vP.x/1.766+.5)-.5)*1.766);
  float cone=abs(fract((vP.z+7.013-.671)/1.407+.5)-.5)*1.407;
  float scatter=clamp((3.38-vP.y)*.281,.068,.786);
  float lampPool=(1.-smoothstep(.027,scatter,cone))*smoothstep(-.611,2.327,vP.y);
  vec3 rail=normalize(vec3(-.576,.829,.193));
  float railLight=lampSide*(.283+.743*lampPool)*(.257+.935*max(0.,dot(n,rail)));
  light+=opal()*(.079*rear+.644*wash*pools+.081*vertical+.547*railLight);
  flare+=.641*lampSide*pow(max(.0,dot(shine,rail)),lobes*.679);
  flare+=.728*pow(max(0.,dot(shine,normalize(vec3(-.276,.492,-.94)))),lobes);
  flare+=.656*pow(max(0.,dot(shine,normalize(vec3(.817,.391,.032)))),lobes*.673);
  float edgeLight=pow(1.-clamp(dot(n,eye),0.,1.),3.);
  float radius=min(9.506-abs(vP.x),7.224-vP.z);
  float ao=(.64+.36*smoothstep(-.073,.68,radius))*(.57+.43*smoothstep(.03,.47,vP.y));
  ao*=wallShade(vP)*(.637+.363*smoothstep(.019,.38,6.436-vP.y));
  if(slot==13)ao*=.637+.363*smoothstep(-.693,.546,n.y);
  // Narrow bright highlights through the specular reflections of the brass.
  float strip=pow(max(0.,1.-abs(shine.y-.31)*1.32),12.);
  vec3 reflection=mix(vec3(.046),base,metal);
  float crown=smoothstep(.012,.115,shine.y);
  vec3 spec=reflection*(.069+.303*crown+.705*strip+flare*2.364);
  vec3 rgb=(base*light*(1.-metal*.58)+gloss*(spec+.056*edgeLight))*ao+glow;
  gl_FragColor=vec4(rgb,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const glass=/* glsl */`
void main(){
  vec3 eye=normalize(vEye),n=normalize(vN);
  vec3 ray=reflect(-eye,n);
  bool dial=int(vTone.w+.5)==18;
  float rim=dial?.5-length(vUV-.5):min(min(vUV.x,vUV.y),min(1.-vUV.x,1.-vUV.y));
  if(rim<0.)discard;
  float grazing=pow(1.-clamp(abs(dot(eye,n)),0.,1.),3.);
  float bevel=1.-smoothstep(.002,.011,rim);
  float textureGate=grain(vUV*vec2(137.,4.124));
  float run=(vP.z+7.245)/max(.096,-ray.z);
  vec3 opposite=vP+ray*run;
  float panes=(1.-seams(opposite.x/5.445,.103,.037))*smoothstep(.096,.261,-ray.z);
  panes*=1.-smoothstep(8.164,9.347,abs(opposite.x));
  float through=panes*smoothstep(.11,2.6,opposite.y)*(1.-smoothstep(5.252,5.74,opposite.y));
  float shaft=pow(max(0.,dot(ray,normalize(vec3(-.426,.711,-.383)))),43.);
  float smudge=grain(vP.zy*vec2(17.,5.48));
  float frost=(1.-smoothstep(.018,.061,abs(vUV.y-.271)))*.246;
  vec3 rgb=mix(uLake*.748,uSky,.413)+opal()*(.623*through+shaft*2.3+bevel);
  float tint=.263+.27*grazing+.394*bevel+.042*textureGate+.043*smudge+frost;
  float alpha=dial?.051+.21*bevel:tint;
  gl_FragColor=vec4(rgb,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function finishes(world,pose,print){
  const {uNoise,uSun,uCloud,uSky,uClock,uNight,uToward,uTraveller}=world.lights.state;
  const uniforms={uNoise,uSun,uCloud,uSky,uClock,uNight,uToward,uTraveller,
    uPage:{value:transfers(world.small)},uFloor:{value:print.finish()},uSwivel:{value:pose},
    uTraining:{value:0},uHands:{value:new Vector2()},uBrix:{value:new Vector4()},
    uWarm:{value:color('worklight')},uLinen:{value:color('quartz')},uLake:{value:color('lake')},
    uInk:{value:color('pupil')},uCord:{value:color('cord')},uBrass:{value:color('inlay')},
    uRed:{value:color('poppy').lerp(color('wax'),.371)}};
  const material=(name,fragment,transparent=false)=>new ShaderMaterial({
    name:'Movement hall · '+name,uniforms,vertexShader:vertex,fragmentShader:common+fragment,
    transparent,depthWrite:!transparent,side:DoubleSide,forceSinglePass:true});
  return {uniforms,opaque:material('joinery and apparatus',body),
    glass:material('observation glass',glass,true),floor:material('maple and canvas',floorFinish)};
}
