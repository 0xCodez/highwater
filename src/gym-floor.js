// Actual dimensions of the two original semicircles. All chalkwork is
// filtered in screen space, so the ring stays quiet during a dodge.
import {HALL} from './gym-kit.js';

export const floorFinish=/* glsl */`
uniform sampler2D uFloor; // low-frequency contact and shoe scuffs
uniform vec3 uTraveller;  // world position of the traveller's soles
uniform vec4 uBrix;       // local feet and visibility of the real challenger

float oval(vec2 p,float run){
  return length(vec2(max(0.,abs(p.x)-run),p.y));
}
float shadow(vec2 delta){
  float d2=dot(delta,delta);
  float boot=.548*exp(-6.39*d2);
  float trail=dot(delta,vec2(.667,.745));
  float across=dot(delta,vec2(.745,-.667));
  return boot+.197*exp(-1.443*(trail-.48)*(trail-.48)-6.6*across*across);
}
vec3 mat(vec2 p,float radius,float aa,float wear,float stain,float speck) {
  float boundary=${HALL.radius}-radius;
  float ball=length(vec2(abs(p.x)-2.345,p.y));
  vec2 uv=vec2(p.x/1.183,p.y/2.363);
  float joint=max(seams(uv.x+.5,.003,aa),seams(uv.y+.5,.002,aa*.6));
  // Slightly squash the creases where a pad's cover turns around the lip.
  float turn=exp(-7.*abs(boundary));
  float curl=sin(121.*boundary+stain*2.71)+sin(36.*p.x+24.*p.y+stain*6.9);
  float variation=.988+.102*stain+speck*.099+turn*(curl*.052-.19);
  vec3 cover=mix(uRed,uCord,.061)*variation;
  float burnish=exp(-abs(ball-1.391)*2.32);
  cover=mix(cover,uCord,.127*wear+.093*burnish);
  float band=1.-smoothstep(.118-aa,.118+aa,boundary);
  cover=mix(cover,uInk*.49+uRed*.262,band*.863);
  float track=edge(boundary-.186,.027,aa)+edge(boundary-.257,.009,aa);
  float ring=edge(ball-1.467,.026,aa);
  float mark=edge(abs(p.x)-1.367,.029,aa)*(1.-smoothstep(.724,.731+aa,abs(p.y)));
  float centre=edge(p.x,.025,aa)*(1.-smoothstep(.772,.779+aa,abs(p.y)));
  float goal=edge(abs(p.y)-.163,.021,aa)*(1.-smoothstep(.057,.104+aa,abs(p.x)));
  float stripe=clamp(mark+centre+ring+track+goal,0.,1.);
  vec2 logo=vec2(.5-p.x*.368,.5+(abs(p.y)-2.529)*.623);
  if(p.y>0.)logo.x=1.-logo.x;
  // Keep the outer gutter off the adjacent print at oblique mip levels.
  vec2 crop=1.-smoothstep(vec2(.421,.21),vec2(.477,.318),abs(logo-.5));
  float enamel=smoothstep(.048,.768,label(30,clamp(logo,.02,.98)).r);
  stripe=max(stripe,enamel*crop.x*crop.y*.643);
  cover=mix(cover,uLinen,clamp(stripe*(.827+.127*stain-.529*wear),0.,1.));
  return cover*(1.-.283*joint);
}
vec3 track(vec2 p,float run,float aa,float wear,float grain) {
  float lane=(run-3.875)/.487;
  float strip=mod(floor(lane),2.);
  float outer=edge(run-5.823,.032,aa);
  float inner=edge(run-3.875,.032,aa);
  float stripe=seams(lane,.037,aa/.487)*step(3.873,run)*step(run,5.829);
  float stagger=p.x+sign(p.y)*(floor(lane)-1.5)*.261;
  float staggered=edge(stagger+1.192,.023,aa)*smoothstep(3.86,3.927,run)*step(run,5.81);
  float lap=edge(abs(p.x)-1.854,.037,aa)*step(run,5.81)*smoothstep(3.864,3.944,run);
  float interval=1.-smoothstep(.139,.153+aa,abs(fract(lane)-.5));
  float tick=edge(fract(p.x*1.983)-.5,.046,aa*1.983)*interval*step(abs(p.x),1.65);
  vec3 colour=mix(uLake*.688,uLake*1.086,strip);
  colour*=.929+.122*grain+.19*wear;
  colour=mix(colour,uBrass,(staggered+.48*tick)*.874);
  colour=mix(colour,uLinen,max(stripe*.772,max(lap,max(outer,inner)))*(.786-.531*wear));
  return colour;
}
vec3 planks(vec2 p,float aa) {
  vec2 uv=p*vec2(.521,6.068);
  float row=floor(uv.y);
  float seed=hash(row);
  uv.x+=seed;
  float panel=hash(floor(uv.x)+row*472.34);
  float seamX=seams(uv.x,.0023,aa*.54);
  float seamY=seams(uv.y,.013,min(.255,aa*6.068));
  float joint=max(seamX,seamY);
  float grain=oak(p.yx+vec2(seed,panel));
  return mix(uCord,uInk,.115)*(.644+.281*panel+.326*seed)*grain*(1.-.54*joint);
}

void main(){
  vec2 p=vP.xz;
  float run=oval(p,2.233);
  float rim=oval(p,${HALL.run});
  float aa=clamp(max(fwidth(p.x),fwidth(p.y))*.586,.001,.074);
  float mark=texture(uFloor,vec2(.5+p.x/20.,.5+p.y/16.)).r;
  float wear=clamp((.926-mark)*2.41,0.,1.);
  float speck=grain(128.*p);
  float stain=grain(3.056*p)+.487*grain(12.134*p)+.577*grain(p*.987);
  bool sprung=vTone.w>11.5;
  bool lane=!sprung&&run<5.918;
  vec3 paint=sprung?mat(p,rim,aa,wear,stain,speck):
    lane?track(p,run,aa,wear,stain+1.24*speck):planks(p,aa);
  float nearEdge=1.-smoothstep(-.18,.034,rim-${HALL.radius});
  float markShade=sprung?mix(1.,mark,nearEdge*.391):mark;
  float ao=clamp(.061+1.021*markShade,.073,1.);
  ao*=.463+.537*smoothstep(.051,.618,min(9.473-abs(p.x),7.214-p.y));
  vec3 traveller=uTraveller-vec3(${HALL.x},${HALL.y},${HALL.z});
  ao*=1.-shadow(p-traveller.xz)*(1.-smoothstep(.064,.865,abs(traveller.y-vP.y)));
  ao*=1.-shadow(p-uBrix.xz)*uBrix.w*.551;
  vec3 n=normalize(vN);
  if(dot(n,vEye)<0.)n=-n;
  n=normalize(n+vec3(stain,0.,speck)*.022);
  vec3 eye=normalize(vEye);
  vec3 bounce=reflect(-eye,n);
  float window=highWindow(vP);
  float shaft=daylight(vP);
  float front=1.-smoothstep(-7.48,1.42,p.y);
  float area=exp(-.018*dot(p,p));
  float halo=exp(-.173*(abs(p.x)-3.658)*(abs(p.x)-3.658)-.104*p.y*p.y);
  vec2 lamp=p-vec2(0.,-4.89);
  lamp-=vec2(6.104,3.431)*clamp(floor(lamp/vec2(6.104,3.431)+.5),vec2(-1.,0.),vec2(1.,3.));
  float pool=exp(-dot(lamp,lamp)*.292);
  vec3 light=(.098+.086*day())*uLinen+(.074+.153*area+.196*halo+.142*pool)*opal();
  light+=skyLight()*(.146+.248*front+.514*window);
  light+=uSun*shaft*max(.0,dot(n,uToward))*.477;
  // Brushed, low-frequency reflections of the gallery, pendants and high
  // fanlights. Canvas and rubber carry less specular energy than the wood.
  float sheen=sprung?.352:lane?.41:.829;
  float scale=4.78/max(.22,bounce.y);
  vec2 projection=p+bounce.xz*scale;
  vec2 bulb=projection-vec2(0.,-4.89);
  bulb-=vec2(6.104,3.431)*clamp(floor(bulb/vec2(6.104,3.431)+.5),vec2(-1.,0.),vec2(1.,3.));
  float highlight=exp(-dot(bulb,bulb)*.679)*smoothstep(.067,.33,bounce.y);
  float fenestration=1.-smoothstep(.95,2.591,abs(projection.y-7.119));
  fenestration*=smoothstep(3.17,4.111,abs(projection.x))*(1.-smoothstep(8.5,10.18,abs(projection.x)));
  float metallic=pow(1.-clamp(dot(eye,n),0.,1.),3.);
  float sun=pow(max(0.,dot(uToward,bounce)),73.)*shaft;
  vec3 spec=opal()*(highlight*.121+metallic*.108)+skyLight()*(fenestration*.232+window*.076)+uSun*sun*.11;
  vec3 rgb=(paint*light*(.732+.268*max(n.y,.0))+sheen*spec*(1.+.22*speck+.114*stain))*ao;
  gl_FragColor=vec4(rgb,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
