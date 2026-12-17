import {BufferGeometry,DoubleSide,Float32BufferAttribute,Mesh,ShaderMaterial,Vector3,Vector4} from 'three';
import {color} from './field.js';
import {M,local} from './dining-craft.js';

// Room-space light positions stay put when an object is instanced. Normal
// transforms only need rotation because a repeated piece is scaled uniformly.
const vertex=`
attribute vec4 dye;         // sRGB pigment from the studio palette
attribute float materialId; // finish or a cell of the signwriter's sheet
uniform float uClock;       // simulation seconds
uniform vec3 uOrigin;       // local room frame, in the district grid
varying vec3 vNormal,vP,vInk;
varying vec2 vTile;
flat varying int vFinish;
void main(){
  mat4 basis=modelMatrix;
  #ifdef USE_INSTANCING
    basis=basis*instanceMatrix;
  #endif
  vec3 point=position,n=normal;
  vFinish=int(materialId+.5);
  if(vFinish==SECOND||vFinish==WINDER){
    float t=vFinish==SECOND?floor(uClock)*.104719755:1.31*uClock;
    mat2 rotor=mat2(cos(t),sin(t),-sin(t),cos(t));
    point.xy=rotor*point.xy;
    n.xy=rotor*n.xy;
    vFinish=METAL;
  }
  vec4 world=basis*vec4(point,1.);
  vP=world.xyz-uOrigin;
  vNormal=normalize(mat3(basis)*n);
  vTile=uv;
  vInk=pow(max(dye.rgb,vec3(.0001)),vec3(2.2));
  gl_Position=projectionMatrix*viewMatrix*world;
}`;
const fragment=`
uniform highp sampler2DArray uAlbedo; // local Highwater material atlas
uniform highp sampler2DArray uRelief; // relief and roughness for the same layers
uniform sampler2D uNoise;            // repeatable brushed and woven detail
uniform sampler2D uPrint;            // original wall painting, menus and tickets
uniform vec3 uOrigin;                // room origin in world metres
uniform vec3 uTraveller;             // soles, also used by mirror cameras
uniform vec3 uBounds;                // half-width, ceiling, half-length
uniform vec4 uLamp[8];               // practical fixtures, xyz and luminous flux
uniform vec3 uWarm,uIvory,uCool,uDark,uGold; // studio pigments and lamp colours
uniform vec3 uSun,uToward,uCloud;     // shared exterior light
uniform float uNight;                // zero for daylight, one for night
uniform float uDoor;                 // half-width of the corridor opening
varying vec3 vNormal,vP,vInk;
varying vec2 vTile;
flat varying int vFinish;

float line(float d,float width) {
  float aa=max(.00015,fwidth(d)*.65);
  return 1.-smoothstep(width-aa,width+aa,abs(d));
}
float grid(vec2 p,float width) {
  vec2 d=abs(fract(p+.5)-.5);
  vec2 aa=max(vec2(.0001),fwidth(p)*.64);
  vec2 seam=1.-smoothstep(width-aa,width+aa,d);
  return max(seam.x,seam.y);
}
float fleck(vec2 p){
  return texture(uNoise,p).r-.5;
}
vec3 surface(int slot,vec2 plane,vec3 nAxis,inout vec3 n,inout float rough,inout float alloy,out vec3 emission){
  vec3 dye=vInk;
  emission=vec3(0.);
  if(slot>=PRINT) {
    int id=slot-PRINT;
    vec2 base=vec2(id%4,3-id/4);
    vec2 uv=(base+.006+.988*vTile)*.25;
    dye=texture(uPrint,uv).rgb;
    if(id==4&&vP.z>4.3) {
      // A curved warm CRT. The fine scanline fades at subpixel spacing.
      float lines=vTile.y*138.;
      float edge=dot(vTile-.5,vTile-.5);
      dye*=1.03-.41*edge+.091*sin(6.283*lines)*(1.-smoothstep(.11,.61,fwidth(lines)));
      emission=.61*dye+uCool*.012;
      rough=.119;
      return dye;
    }
    emission=dye*(id==0?.55:id==1?.36:id==2||id==3?.197:.087);
    rough=.61;
    return dye;
  }
  if(slot==LIGHT||slot==GLOBE||slot==SHADE||slot==PANE) {
    float level=slot==GLOBE?1.71:slot==LIGHT?2.47:slot==PANE?.63:.972;
    if(slot==SHADE)level*=.91+.165*cos(vTile.x*138.23);
    if(slot==PANE) {
      float flute=sin(plane.x*170.);
      level*=.84+.13*flute+.17*fleck(plane*.19);
      level*=1.-.51*uNight;
    }
    emission=dye*(level+.19*uNight);
    rough=.291;
    return dye*.57;
  }
  bool oak=slot==WOOD||slot==PLANK;
  bool brass=slot==METAL;
  bool stone=slot==STONE||slot==TILE||slot==WALL;
  bool thread=slot==LINEN||slot==QUILT||slot==RUNNER||slot==STITCH||slot==SHADECLOTH||slot==PATTERN||slot==RUG;
  if(oak||brass||thread||stone||slot==VELVET) {
    int layer=oak?TEX_Oak:brass?TEX_Tin:thread?TEX_Cloth:stone?TEX_Atrium:TEX_Leather;
    vec2 tile=plane*(oak?vec2(.74,.53):brass?vec2(.98,.33):stone?vec2(.475):vec2(2.81));
    if(slot==PLANK) {
      tile=vec2(plane.x-plane.y,plane.x+plane.y)*vec2(.66,.49);
      tile.y+=fract(.41*floor(tile.x*5.697));
    }
    vec4 swatch=texture(uAlbedo,vec3(tile,float(layer)));
    vec4 relief=texture(uRelief,vec3(tile,float(layer)));
    float brightness=dot(swatch.rgb,vec3(.28,.54,.18));
    float mean=oak?.132:brass?.189:thread?.14:stone?.372:.038;
    float spread=oak?.78:brass?.19:thread?.32:stone?.28:.25;
    dye*=mix(1.,clamp(brightness/mean,.321,1.69),spread);
    vec2 bump=(relief.xy*2.-1.)*(thread?.258:oak?.18:stone?.119:brass?.039:.22);
    n=normalize(n+(nAxis.y>.71?vec3(bump.x,0.,bump.y):nAxis.x>.709?vec3(0.,bump.y,bump.x):vec3(bump,0.)));
    rough=(oak?.372:brass?.194:thread?.841:stone?.282:.527)+.182*(relief.z-.5);
    if(brass)alloy=.89;
    if(slot==TILE){
      // Alternating stone cabochons in octagonal mosaic tiles.
      vec2 module=plane*2.86;
      vec2 corner=abs(fract(module+.5)-.5);
      float diamond=corner.x+corner.y;
      float edge=1.-smoothstep(.138,.194,diamond);
      dye=mix(dye,uDark*1.58,edge);
      dye*=1.-.48*max(grid(module,.008)*(1.-edge),line(diamond-.164,.01));
      float veins=sin(plane.y*9.7+plane.x*4.51+swatch.b*13.+relief.r*4.);
      dye*=.88+.15*veins*veins;
    }else if(slot==PLANK) {
      vec2 h=vec2(plane.x-plane.y,plane.x+plane.y)*3.76;
      float column=floor(h.x),seed=fract(column*.338);
      h.y=h.y*.162+seed;
      dye*=(.79+.32*seed)*(1.-.6*grid(h,.009));
    }else if(slot==WALL){
      vec2 brick=plane*vec2(3.83,7.66);
      brick.x+=.5*mod(floor(brick.y),2.);
      float join=grid(brick,.016);
      dye*=.94+.19*fleck((floor(brick)+.5)/256.)-.48*join;
      vec2 curve=sin(brick*6.283);
      vec2 bevel=curve*pow(abs(2.*fract(brick)-1.),vec2(4.))*.74;
      n=normalize(n+(nAxis.x>.709?vec3(0.,bevel.y,bevel.x):vec3(bevel.xy,0.)));
      rough+=join*.493;
    }else if(slot==QUILT||slot==RUNNER||slot==PATTERN){
      vec2 uv=slot==RUNNER?vTile*vec2(4.,20.):vTile*vec2(5.,8.);
      vec2 p=fract(uv)-.5;
      float radius=length(p),theta=atan(p.y,p.x);
      float angular=cos(theta*4.);
      float edge=abs(p.x)+abs(p.y);
      float flower=radius-.224-.077*angular;
      float motif=line(flower,.019)+line(edge-.46,.017)+line(radius-.054,.037);
      float border=max(abs(vTile.x-.5),abs(vTile.y-.5));
      float stitch=line(border-.457,.006)+line(border-.47,.002);
      float warp=grid(uv*2.,.013);
      float loom=cos(uv.x*6.283)*cos(uv.y*6.283);
      dye*=.951+.085*loom-.18*warp;
      if(slot==PATTERN)motif=line(abs(p.x)-.243,.022)+.63*line(p.y,.091);
      dye=mix(dye,mix(uGold,uIvory,.48),clamp(stitch+motif*.72,0.,.866));
    }else if(slot==RUG) {
      float r=vTile.y;
      vec2 loom=fract(plane*3.62)-.5;
      float seed=line(abs(loom.x)+abs(loom.y)-.28,.023);
      float band=step(.89,r);
      float ribbon=line(r-.887,.006)+line(r-.877,.002)+line(r-.985,.004);
      vec2 knot=vec2(abs(fract(vTile.x*72.)-.5),abs(r-.938)*9.7);
      float diamond=line(knot.x+knot.y-.394,.046);
      dye=mix(dye*.785,dye*.386,band);
      dye=mix(dye,mix(uIvory,uGold,.56),clamp(.124*seed*(1.-band)+.781*ribbon+.657*diamond,0.,1.));
    }else if(slot==STITCH) {
      vec2 p=plane*vec2(18.2,18.);
      float band=line(abs(fract(p.x*.333)-.5)-.18,.035);
      dye=mix(dye,uIvory,band*.48);
    }
  }else if(slot==BROTH){
    // Specks of thyme and glints on emulsion, fading into the liquid colour
    // when a drop is smaller than a pixel.
    vec2 field=vP.xz*116.;
    vec2 seed=texture(uNoise,(floor(field)+.5)/256.).rg;
    vec2 dotUV=fract(field)-.5-(seed-.5)*.54;
    float oil=1.-smoothstep(.073,.187,length(dotUV));
    float fade=1.-smoothstep(.13,.94,length(fwidth(field)));
    dye*=1.+.32*fleck(vP.xz*.38)+.52*oil*fade;
    dye=mix(dye,uDark*.62,step(.786,seed.x)*oil*fade*.78);
    n=normalize(n+vec3(dotUV.x,0.,dotUV.y)*oil*fade*.47);
    rough=.21;
  }else if(slot==CHINA||slot==TEA||slot==CREAM){
    rough=slot==CHINA?.138:slot==TEA?.069:.264;
    dye*=1.+.049*fleck(plane*1.7);
  }else if(slot==FOOD||slot==BREAD){
    float crumbs=fleck(plane*5.7);
    float toast=fleck(plane*.63);
    dye*=1.+.48*crumbs+.31*toast;
    rough=slot==BREAD?.718:.443;
    if(slot==BREAD)dye*=.86+.214*n.y;
    n=normalize(n+vec3(crumbs,.04,toast)*.154);
  }else if(slot==PEG){
    vec2 hole=fract(plane*26.5)-.5;
    dye*=.31+.69*smoothstep(.053,.117,length(hole));
  }else if(slot==ETCH){
    vec2 p=plane*vec2(22.,.5);
    dye*=.75+.21*cos(p.x*6.283);
    alloy=.36;
  }
  return dye;
}
void main(){
  vec3 eye=normalize(cameraPosition-uOrigin-vP);
  vec3 n=normalize(vNormal);
  if(dot(n,eye)<0.)n=-n;
  vec3 face=abs(n);
  vec2 plane=face.y>.71?vP.xz:face.x>.709?vP.zy:vP.xy;
  float rough=.46,metal=0.;
  vec3 emit;
  vec3 dye=surface(vFinish,plane,face,n,rough,metal,emit);
  vec3 ray=reflect(-eye,n);
  float rim=pow(1.-clamp(dot(n,eye),0.,1.),4.);
  float depth=uBounds.z+vP.z;
  float fromBack=uBounds.z-vP.z;
  float fromSide=uBounds.x-abs(vP.x);
  float ceiling=uBounds.y-vP.y;
  float edge=min(fromBack,fromSide);
  float ao=.54+.46*smoothstep(.0,.498,edge+.066);
  ao*=.6+.4*smoothstep(.0,.31,ceiling+.07);
  ao*=.63+.37*smoothstep(.0,.38,vP.y+.08);
  float floorMask=1.-smoothstep(.035,.096,vP.y);
  vec3 foot=uTraveller-uOrigin;
  vec2 delta=(foot.xz-vP.xz)*vec2(1.9,2.3);
  ao*=1.-.69*exp(-dot(delta,delta)*1.73)*floorMask*(1.-smoothstep(.03,.41,abs(foot.y)));
  // A cool pool spills in through the corridor. Projection along the shared
  // sun direction lets the shaft move with the sky without lighting the roof.
  float daylight=(1.-.85*uNight)*exp(-.298*max(0.,depth));
  float portal=1.-smoothstep(uDoor-.14,uDoor+.93,abs(vP.x));
  float inward=depth/max(.21,-uToward.z);
  vec2 aperture=vP.xy+uToward.xy*inward;
  float shaft=(1.-smoothstep(2.92,3.61,aperture.y))*(1.-smoothstep(uDoor-.31,uDoor+.07,abs(aperture.x)));
  vec3 key=uSun*daylight*shaft*.48*max(0.,dot(uToward,n));
  vec3 light=mix(uCool,uIvory,.46)*(.206+.143*n.y);
  light+=uCloud*daylight*(.115+.43*portal)*(.62+.38*max(0.,-n.z))+key;
  vec3 shine=vec3(0.);
  float smoothness=1.-rough;
  vec3 temperature=mix(uWarm,uIvory,.43);
  for(int i=0;i<8;i++){
    vec3 to=uLamp[i].xyz-vP;
    float d2=max(.016,dot(to,to));
    vec3 incoming=to*inversesqrt(d2);
    vec3 energy=temperature*(uLamp[i].w/(.63+d2));
    float diffuse=max(0.,dot(incoming,n));
    light+=energy*(.094+.843*diffuse);
    float spec=pow(max(0.,dot(incoming,ray)),mix(9.,157.,smoothness*smoothness));
    shine+=energy*spec*1.42;
  }
  float reflected=pow(max(0.,dot(ray,normalize(vec3(.62,.46,-.74)))),46.);
  float strip=pow(1.-abs(ray.y-.463)*.653,11.);
  vec3 film=mix(vec3(.045),dye*.79,metal);
  vec3 glints=film*(shine+uIvory*(.13+reflected*2.45+strip*.89)+uCloud*(.24+.36*max(0.,ray.y)));
  glints+=rim*(shine*.75+uIvory*.085);
  // Hard edges in the reflected environment pick out a turned metal rim.
  float slotLine=1.-smoothstep(.027,.082,abs(ray.y-.29));
  float shoulder=smoothstep(.43,.56,ray.x)*smoothstep(-.24,.61,ray.y);
  float reflection=.34+.51*smoothstep(-.13,.29,ray.y)+.91*slotLine+1.12*shoulder;
  vec3 rgb=dye*light*(1.-.51*metal)+glints*smoothness*mix(1.,reflection,metal);
  if(vFinish==VELVET)rgb+=rim*dye*.4;
  gl_FragColor=vec4(rgb*ao+emit,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function finish(world,origin,room,sheet) {
  const {uAlbedo,uRelief,uNoise,uSun,uToward,uCloud,uTraveller,uNight,uClock}=world.lights.state;
  const uniforms={uAlbedo,uRelief,uNoise,uSun,uToward,uCloud,uTraveller,uNight,uClock,
    uOrigin:{value:new Vector3(...origin)},uBounds:{value:new Vector3(...room.bounds)},uPrint:{value:sheet},
    uDoor:{value:room.door??1.74},uLamp:{value:room.lights.map(p=>new Vector4(...p))},
    uWarm:{value:color('worklight')},uCool:{value:color('summer')},uIvory:{value:color('quartz')},
    uDark:{value:color('smoked')},uGold:{value:color('inlay')}};
  const defines=Object.fromEntries(Object.entries(M).map(([k,v])=>[k.toUpperCase(),v]));
  for(const [key,value] of Object.entries(world.lights.opaque.defines))if(key.startsWith('TEX_'))defines[key]=value;
  return new ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,defines,side:DoubleSide,
    name:'Dining · enamel, timber, linen and opal'});
}

// Contact shade on real floors, work surfaces and vertical panels. One
// batch covers feet, washcloths, saucers, cutlery, napkins and serving dishes.
const shadeVertex=`
attribute vec2 falloff; // maximum shade, shape from rectangular to round
varying vec2 vShape,vUV;
void main(){
  vShape=falloff;
  vUV=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const shadeFragment=`
varying vec2 vShape,vUV;
void main(){
  vec2 p=abs(vUV);
  float dist=mix(max(p.x,p.y),length(p),vShape.y);
  float density=.78*(1.-smoothstep(.146,.918,dist));
  gl_FragColor=vec4(vec3(0.),density*vShape.x);
}`;
export function contactShade(prints){
  const positions=[],uv=[],falloff=[],indices=[];
  for(const [x,y,z,w,d,strength,heading,round,vertical] of prints){
    const start=positions.length/3;
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      const [a,b]=local(x,z,heading,u*w*.854,vertical?0:v*d*.854);
      positions.push(a,y+(vertical?v*d*.854:.0012),b);uv.push(u,v);falloff.push(strength,round);
    }
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geo.setAttribute('falloff',new Float32BufferAttribute(falloff,2));
  geo.setIndex(indices);
  const mat=new ShaderMaterial({vertexShader:shadeVertex,fragmentShader:shadeFragment,
    side:DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,polygonOffset:true,
    polygonOffsetFactor:-.5,polygonOffsetUnits:-1});
  const model=new Mesh(geo,mat);
  model.renderOrder=1;
  return model;
}
