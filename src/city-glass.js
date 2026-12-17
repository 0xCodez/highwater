import {ShaderMaterial} from 'three';
import {color} from './field.js';
import {roomAtlas} from './city-shops.js';

// A face spans one setback of the original tower. Align the UV grid to its
// structural bays, carry wall-space eye direction for the room ray, and use
// world-space dimensions for the depth and orientation of the reflection.
const varying=`
varying vec2 vBay;
varying vec3 vWorld;
varying vec3 vView;
flat varying vec4 vPlan;
flat varying float vEntry;
flat varying vec2 vSize;
flat varying vec3 vNormal;
`;
const outside=`
uniform float uFar; // shared distance scale of the main scenery batch
attribute vec4 bounds; // host tower centre and radius
attribute float reach; // host tower cutoff, before the quality scale
attribute float entry; // retail floor with actual glazing and rooms
attribute vec4 plan; // number of bays, floor count, pier fraction, stable seed
`+varying+`
void main() {
  vec3 toTower=cameraPosition-bounds.xyz;
  float cutoff=reach*uFar+bounds.w;
  if(dot(toTower,toTower)>cutoff*cutoff) {
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  vec4 point=instanceMatrix*vec4(position,1.);
  vec3 across=instanceMatrix[0].xyz,up=instanceMatrix[1].xyz;
  vWorld=point.xyz;
  vPlan=plan;vEntry=entry;
  vBay=uv*plan.xy;
  vNormal=normalize(instanceMatrix[2].xyz);
  vec3 eye=cameraPosition-vWorld;
  vView=vec3(dot(normalize(across),eye),dot(normalize(up),eye),dot(vNormal,eye));
  vSize=vec2(length(across),length(up))/plan.xy;
  gl_Position=projectionMatrix*viewMatrix*point;
}
`;
const inside=`
uniform vec3 uSun;         // current sun radiance
uniform vec3 uToward;      // direction from a pane to the sun
uniform vec3 uSky;         // blue zenith
uniform vec3 uCloud;       // light passing through cloud cover
uniform vec3 uFog;         // distant horizon colour
uniform float uFill;       // diffuse skylight
uniform float uNight;      // time of day, zero through one
uniform sampler2D uNoise;  // shared, stable noise field
uniform sampler2D uRooms;  // 4 by 4 locally drawn surfaces and cutouts
uniform vec3 uSash;        // ebonised window frames
uniform vec3 uGold;        // metal edging
uniform vec3 uLamp;        // light inside a room
uniform vec3 uJade;        // tint of old glass
`+varying+`
float hash(vec2 p) {
  vec3 p3=fract(p.xyx*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
vec4 sheet(float tile,vec2 p) {
  vec2 offset=vec2(mod(tile,4.),3.-floor(tile*.25));
  return texture(uRooms,(offset+.012+.976*clamp(p,0.,1.))*.25);
}
// Intersect the window ray with a rectangular room. Its back wall, side
// walls, ceiling and furniture plane react differently when the player moves.
vec3 room(vec2 uv,vec2 delta,vec2 draw,float useLamp) {
  vec2 ends=(step(vec2(0.),delta)-uv)/mix(vec2(.00001),delta,step(vec2(.00001),abs(delta)));
  float back=min(1.,min(ends.x,ends.y));
  vec2 hit=uv+delta*back;
  vec3 paint=sheet(floor(draw.x*8.),hit).rgb;
  if(back<.999) {
    bool side=ends.x<ends.y;
    vec2 panel=side?vec2(back,hit.y):vec2(hit.x,back);
    vec3 wood=sheet(side||hit.y<.5?14.:15.,panel).rgb;
    float rim=side?smoothstep(0.,.21,hit.y)*(1.-smoothstep(.88,.995,hit.y)):1.;
    paint=wood*(.56+.35*rim)*(.36+.62*back);
    if(!side&&hit.y>.5) {
      vec2 d=(hit-vec2(.5,1.))+vec2(0.,back-.57);
      float lamp=exp(-18.*length(d));
      paint+=uLamp*(.5+useLamp)*lamp;
    }
    if(side&&hit.y>.44&&hit.y<.71&&back>.3&&back<.73)
      paint=mix(paint,uGold*.32+uLamp*.09,.42);
  }
  vec2 at=uv+delta*.265;
  vec4 chair=sheet(8.+floor(4.*draw.y),at);
  paint=mix(paint,chair.rgb,chair.a*step(.265,back));
  float reach=mix(.018,.363,draw.y*draw.y);
  float hem=reach+.019*sin(.8+uv.y*6.28+draw.x*9.);
  float linen=1.-smoothstep(hem,hem+.009,min(uv.x,1.-uv.x));
  vec3 curtain=sheet(draw.x<.69?12.:13.,uv).rgb;
  if(draw.x>.68) {
    float blades=sin(uv.y*156.);
    linen=step(uv.y,1.)*step(1.-draw.y*.84,uv.y);
    curtain*=.35+.20*blades;
  }
  paint=mix(paint,curtain,linen*.82);
  return paint*(.55+.45*smoothstep(.01,.12,min(uv.x,1.-uv.x)))*(.37+.63*smoothstep(.0,.18,1.-uv.y));
}

// The reflected scene is anchored in the street grid. Project onto the
// opposite block, then blend the upper silhouette into the actual sky.
vec3 street(vec3 ray,float face) {
  vec3 other=vWorld+ray*((31.+face*27.)/max(.32,dot(ray,vNormal)));
  float u=dot(other.xz,vec2(vNormal.z,-vNormal.x));
  float block=floor(u/24.);
  float rise=18.+hash(vec2(block,face))*78.;
  float x=abs(fract(u/24.)-.5);
  float street=1.-smoothstep(.36,.455,x);
  float skyline=rise-6.5*step(.29,x);
  float wall=street*(1.-smoothstep(skyline-.3,skyline+.3,other.y));
  float fins=step(.36,abs(fract(u*.264)-.5));
  float rows=step(.4,abs(fract(other.y*.24)-.5));
  vec3 reflection=mix(uJade*.23,uGold*.25,max(fins,rows))*(.87+uFill);
  float high=smoothstep(-.15,.69,ray.y);
  vec3 sky=mix(uFog*.76,uSky,high);
  sky=mix(sky,uCloud,.31*smoothstep(.29,.78,texture(uNoise,other.xz*.004).r));
  vec3 footing=mix(uJade*.37,uFog*.16,smoothstep(-.45,-.14,ray.y));
  return mix(footing,mix(sky,reflection,wall),smoothstep(1.,9.,other.y));
}
float line(float d,float width,float aa) {
  return 1.-smoothstep(width-aa,width+aa,abs(d));
}
void main() {
  vec2 index=floor(vBay),uv=fract(vBay);
  float seed=vPlan.w;
  if(vEntry>.5&&index.y<.5&&abs(index.x-floor(vPlan.x*.5))<1.5&&length(vView)<(vEntry>1.5?25.:44.))discard;
  vec2 draw=vec2(hash(index+seed),hash(index+seed+27.59));
  float lamp=step(draw.x*.83+draw.y*.17,.105+.57*uNight);
  float entrance=1.-step(.5,index.y);
  float sill=mix(.67,1.47,entrance)/vSize.y;
  float fitted=1.-vPlan.z;
  uv=(uv-vec2(.5*vPlan.z,sill))/vec2(fitted,1.-sill);
  vec2 metres=vSize*vec2(fitted,1.-sill);
  vec2 delta=-vView.xy/max(.04,vView.z)*3.1/metres;
  vec3 eye=normalize(cameraPosition-vWorld);
  float d=length(vView);
  float face=fract(seed*.123);
  float fill=.19+.21*uFill;
  vec3 paint=uJade*.7;
  float near=1.-smoothstep(70.,158.,d);
  if(near>.001)paint=mix(paint,room(clamp(uv,0.,1.),delta,draw,lamp),near);
  float sun=max(0.,dot(vNormal,uToward));
  vec3 lamps=uLamp*lamp*(.72+uNight*2.3);
  vec3 tint=mix(uSky*.66,uJade*1.23,face);
  vec3 rgb=paint*(fill*(.72+sun)+lamps)+lamps*.075;
  vec3 reflected=reflect(-eye,vNormal);
  vec2 bow=(uv-.5)*.009;
  reflected.xz+=vNormal.zx*bow.x;reflected.y+=bow.y;
  float facing=clamp(dot(eye,vNormal),0.,1.);
  float fresnel=.083+.56*pow(1.-facing,3.8);
  vec3 sky=street(normalize(reflected),face);
  float dust=texture(uNoise,vWorld.xy*.145+vWorld.zy*.112).r;
  float gleam=pow(max(0.,dot(reflected,uToward)),141.);
  rgb=mix(rgb,tint,.11)+sky*(fresnel+.03*dust)*(1.-uNight*.47)+gleam*uSun*.72;
  vec2 edge=min(uv,1.-uv);
  float seal=min(edge.x,edge.y);
  float aa=min(.059,.61*max(fwidth(vBay.x),fwidth(vBay.y)));
  float transom=mix(.72,.81,face);
  float lattice=line(uv.y-transom,.013,aa);
  float split=face>.55?.24:.0;
  lattice=max(lattice,line(abs(uv.x-.5)-split,.014,aa));
  if(uv.y>transom)lattice=max(lattice,line(abs(uv.x-.5)-.28,.008,aa));
  lattice=max(lattice,1.-smoothstep(.017-aa,.024+aa,seal));
  float trim=line(uv.y-transom-.016,.005,aa);
  trim=max(trim,line(abs(uv.x-.5)-split-.018,.004,aa));
  rgb*=.67+.33*smoothstep(.01,.137,seal);
  rgb=mix(rgb,uSash*(.75+fill+.24*sun),lattice*.91);
  rgb=mix(rgb,uGold*(.48+sun*.67),trim*.68*(1.-smoothstep(27.,94.,d)));
  float scatter=exp(-d*(.000705+uNight*.00068)-.00000074*d*d);
  vec3 haze=mix(uFog,uSky,.65*smoothstep(-.12,.68,-eye.y));
  gl_FragColor=vec4(mix(haze,rgb,scatter),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function glass(world) {
  const uFar={get value(){return Math.min(1,Math.max(.54,world.tuning.detail*1.34))}};
  const uniforms={...world.lights.state,uFar,uRooms:{value:roomAtlas()},uSash:{value:color('pupil')},
    uGold:{value:color('inlay')},uLamp:{value:color('worklight')},uJade:{value:color('smoked')}};
  const material=new ShaderMaterial({uniforms,vertexShader:outside,fragmentShader:inside});
  material.name='Meridian · projected rooms and street reflections';
  return material;
}
