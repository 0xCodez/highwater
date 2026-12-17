// A contact print beneath furniture and a warm, local lighting model for the
// few occupied rooms. The surface samples come from the existing district atlas.
import {BufferGeometry,CanvasTexture,DoubleSide,Float32BufferAttribute,Mesh,ShaderMaterial,Vector3} from 'three';
import {color,palette} from './field.js';
import {ceilingHeight} from './city-structure.js';
import {wallPrints} from './city-print.js';
import {signGrid} from './city-shops.js';

const vertex=`
attribute vec4 finish; // linear RGB bytes, then a shop surface slot
uniform vec3 uDrive;    // pendulum origin and length, or display spindle
uniform float uClock;   // world seconds
varying vec3 vP;
varying vec3 vN;
varying vec3 vEye;
varying vec2 vUV;
flat varying vec4 vTone;
void main() {
  // Fixed geometry has a uniform sub-millimetre scale. Door leaves use metres.
  float scale=length(modelMatrix[0].xyz);
  vP=position*scale;
  vN=normal;
  vTone=vec4(finish.rgb/255.,finish.w);
  vUV=uv;
  vec3 local=position;
  if(finish.w>=15.&&finish.w<18.) {
    // Animated brass parts stay in the opaque room batch.
    if(finish.w<15.5){
      float hand=sign(vP.x);
      vec2 pin=vec2(hand*uDrive.x,uDrive.y);
      float a=.109/uDrive.z*sin(uClock*sqrt(9.81/uDrive.z)+hand*.62);
      mat2 swing=mat2(cos(a),sin(a),-sin(a),cos(a));
      vP.xy=pin+swing*(vP.xy-pin);
      vN.xy=swing*vN.xy;
    }else if(finish.w<16.5){
      float a=uClock*.453;
      mat2 orbit=mat2(cos(a),sin(a),-sin(a),cos(a));
      vP.xz=uDrive.xz+orbit*(vP.xz-uDrive.xz);
      vN.xz=orbit*vN.xz;
    }else{
      float a=-floor(uClock)*6.2831853/60.;
      mat2 tick=mat2(cos(a),sin(a),-sin(a),cos(a));
      vP.xy=uDrive.xy+tick*(vP.xy-uDrive.xy);
      vN.xy=tick*vN.xy;
    }
    local=vP/scale;
    vTone.w=3.;
  }
  vec4 world=modelMatrix*vec4(local,1.);
  vEye=transpose(mat3(modelMatrix))*(cameraPosition-world.xyz);
  gl_Position=projectionMatrix*viewMatrix*world;
}
`;
const fragment=`
uniform vec3 uSteps;       // local foot position and weight above floor
uniform vec3 uDay;         // sunlight, transformed into the room basis
uniform vec3 uSun;         // exterior sunlight irradiance
uniform vec3 uBounds;      // interior width, clear storey, depth
uniform vec3 uWarm;        // fitted warm-white lamps
uniform vec3 uLinen;       // light stone and cotton
uniform vec3 uDark;        // the darker ceramic tiles
uniform vec3 uSky;         // exterior light from the shopfront
uniform vec3 uCloud;       // diffuse daylight
uniform float uNight;      // daylight interpolation
uniform int uWall;         // wall finish chosen by the tenant
uniform sampler2D uSigns;  // the district's lettering
uniform sampler2D uPrint;  // trade cards, printed maps and paintings
uniform sampler2D uFloor;  // contact falloff beneath furniture
uniform highp sampler2DArray uAlbedo; // shared material swatches
uniform highp sampler2DArray uRelief; // shared normals and roughness
varying vec3 vP;
varying vec3 vN;
varying vec3 vEye;
varying vec2 vUV;
flat varying vec4 vTone;
${signGrid}
void main(){
  int slot=int(vTone.w+.5);
  vec3 n=normalize(vN);
  vec3 eye=normalize(vEye);
  if(dot(n,eye)<0.)n=-n;
  vec3 albedo=vTone.rgb;
  vec3 emission=vec3(0.);
  float metal=slot==3?.83:0.;
  float finish=slot==3?.25:slot==8?.217:.58;
  float depth=-vP.z;
  vec3 absN=abs(n);
  vec2 plane=absN.y>.686?vP.xz:absN.x>.685?vP.zy:vP.xy;
  vec2 floorUV=vec2(.5+vP.x/uBounds.x,1.+vP.z/uBounds.z);
  float contact=texture(uFloor,clamp(floorUV,0.,1.)).r;
  if(slot>=80) {
    float id=vTone.w-80.;
    vec2 uv=vec2(mod(id,4.),3.-floor(id*.25));
    albedo=texture(uPrint,(uv+.007+vUV*.986)/vec2(4.,4.)).rgb;
    emission=albedo*.112;
  } else if(slot>=20) {
    float id=vTone.w-20.;
    albedo=texture(uSigns,letterpress(id,vUV)).rgb;
    emission=albedo*.42;
  } else if(slot==14) {
    vec2 p=abs(vUV-.5)*2.;
    vec2 uv=(vUV-.5)*2.;
    float k=atan(uv.y,uv.x);
    float radius=length(p);
    float motif=cos(k*8.);
    float points=radius-.384-.083*cos(k*8.)-.036*sin(k*16.);
    float tuft=sin(plane.x*301.)*cos(plane.y*313.);
    float hem=max(p.x,p.y);
    float border=1.-smoothstep(.021,.041,abs(hem-.812));
    float petals=1.-smoothstep(.006,.023,abs(points));
    float ring=1.-smoothstep(.009,.021,abs(radius-.613));
    float core=1.-smoothstep(.006,.018,abs(radius-.214+.042*motif));
    float trim=step(.846,hem)*step(hem,.917)*(.71+.29*cos(min(p.x,p.y)*127.));
    float petal=1.-smoothstep(.015,.027,abs(radius-.283+.061*cos(k*12.)));
    albedo*=.732+.22*cos(k*24.)*exp(-abs(radius-.4)*13.);
    albedo=mix(albedo,uWarm*.632,clamp(trim+.488*border+.627*ring+petals+.62*core+.49*petal,.0,.83));
    albedo*=.94+.071*tuft;
    finish=.828;
  } else if(slot==7) {
    emission=albedo*vec3(3.22,2.63,1.95);
  } else if(slot!=0&&slot!=9) {
    int layer=slot==1||slot==11?TEX_Oak:slot==2?TEX_Cloth:slot==3?TEX_Tin:
      slot==4||slot==10||slot==8||slot==13?TEX_Atrium:slot==5?TEX_Leather:TEX_Cured;
    vec2 tile=plane*(slot==2||slot==5?2.23:slot==1?.792:slot==3?.446:.483);
    vec4 swatch=texture(uAlbedo,vec3(tile,float(layer)));
    vec4 bump=texture(uRelief,vec3(tile,float(layer)));
    float value=dot(swatch.rgb,vec3(.2126,.7152,.0722));
    float neutral=layer==TEX_Oak?.133:layer==TEX_Cured?.423:layer==TEX_Tin?.239:
      layer==TEX_Atrium?.474:layer==TEX_Leather?.094:.164;
    float contrast=slot==1||slot==11?.72:slot==4?.55:slot==3?.16:.28;
    albedo*=mix(1.,clamp(value/neutral,.28,1.94),contrast);
    vec2 relief=(bump.xy*2.-1.)*(slot==2?.24:slot==3?.036:.137);
    vec3 scuff=absN.y>.686?vec3(relief.x,0.,relief.y):absN.x>.685?vec3(0.,relief.y,relief.x):vec3(relief,0.);
    n=normalize(n+scuff);
    finish=clamp(finish+.19*(bump.z-.5),.12,.91);
    if(slot==13) {
      vec2 outer=abs(fract(vP.xz*vec2(.87,1.162))-.5);
      float joint=smoothstep(.482,.498,max(outer.x,outer.y));
      float calcite=.5+.5*sin(plane.x*2.35+plane.y*6.3+swatch.b*12.+bump.r*7.);
      albedo*=.68+.47*value+.314*pow(calcite,16.);
      albedo=mix(albedo,uDark*.18,joint);
      float edge=min(uBounds.x*.5-abs(vP.x),min(depth,uBounds.z-depth));
      float inlay=1.-smoothstep(.017,.032,abs(edge-.613));
      albedo=mix(albedo,uWarm,inlay*.641);
      finish=.291;
    } else if(slot==10) {
      vec2 tileXY=vec2(vP.x+vP.z,vP.x-vP.z)*1.55;
      vec2 seam=abs(fract(tileXY)-.5);
      float squares=mod(floor(tileXY.x)+floor(tileXY.y),2.);
      albedo=mix(albedo,uDark*(.92+.32*value),squares);
      albedo*=1.-.65*smoothstep(.477,.496,max(seam.x,seam.y));
      finish=.236;
    } else if(slot==11) {
      float row=floor(vP.x*4.92);
      float grain=fract(sin((row+13.)*.951)*98.);
      vec2 seam=abs(fract(vec2(vP.x*4.92,vP.z*.562+grain))-.5);
      albedo*=.87+grain*.226;
      albedo*=1.-.568*max(smoothstep(.468,.497,seam.x),smoothstep(.494,.499,seam.y));
      finish=.327;
    } else if(slot==12) {
      vec2 paper=plane*vec2(2.76,2.12);
      if(uWall==1) {
        float span=abs(fract(paper.x*.57)-.5);
        float pin=1.-smoothstep(.006,.016,abs(span-.33));
        albedo*=.96+.11*step(.35,span);
        albedo=mix(albedo,uWarm*.32,pin*.66);
      }else if(uWall==2) {
        vec2 leaf=fract(paper*.72)-.5;
        float r=length(leaf);
        float thread=.152+.05*sin(atan(leaf.y,leaf.x)*6.);
        float petal=1.-smoothstep(.0,.038,abs(thread-r));
        albedo*=.91+.15*petal;
        albedo=mix(albedo,uWarm*.66,.39*(1.-smoothstep(.015,.048,r)));
      }else if(uWall==3) {
        vec2 grout=abs(fract(paper*1.23)-.5);
        float line=smoothstep(.482,.497,max(grout.x,grout.y));
        albedo*=1.-.36*line;
        finish=.312+.372*line;
      }else{
        float floral=cos(paper.x*6.283)*cos(paper.y*6.283);
        albedo*=.95+.193*floral;
        albedo=mix(albedo,uWarm*.55,.35*step(.88,floral));
      }
    }
  }
  float side=uBounds.x*.5-abs(vP.x);
  float back=uBounds.z+vP.z;
  float headroom=uBounds.y-vP.y;
  float fall=exp(-max(.0,depth)*.31);
  float occlusion=(.73+.27*smoothstep(0.,.55,side))*(.68+.32*smoothstep(0.,.54,back));
  occlusion*=.71+.29*smoothstep(.0,.29,headroom);
  occlusion*=.65+.35*smoothstep(.0,.26,vP.y);
  float floorArea=step(.72,n.y)*(1.-smoothstep(.026,.061,vP.y));
  vec2 footprint=(vP.xz-uSteps.xy)*vec2(1.8,2.273);
  float shoe=exp(-1.54*dot(footprint,footprint))*uSteps.z;
  float ao=mix(.074,1.,contact)*(1.-.773*shoe);
  occlusion*=mix(1.,ao,floorArea);
  vec3 light=vec3(.149,.153,.176)+.101*max(.0,n.y)*uLinen;
  light+=mix(uSky,uCloud,.72)*(.39+.74*max(n.z,0.))*fall*(1.-.89*uNight);
  vec3 glints=vec3(0.);
  float incidence=0.;
  if(uDay.z>.035&&depth>.02) {
    vec2 glass=vP.xy+uDay.xy*(depth/uDay.z);
    float bay=uBounds.x/3.;
    float crossBar=abs(fract(glass.x/bay+.5)-.5);
    float sash=smoothstep(.013,.034,crossBar)*(1.-smoothstep(.217,.269,crossBar));
    float height=smoothstep(.93,1.11,glass.y)*(1.-smoothstep(uBounds.y-.31,uBounds.y-.14,glass.y));
    incidence=sash*height*(1.-smoothstep(.397,.46,abs(glass.x)/uBounds.x));
    light+=.393*uSun*incidence*max(.0,dot(n,uDay));
  }
  vec3 shine=reflect(-eye,n);
  for(int i=0;i<4;i++) {
    vec3 lamp=vec3(i%2==0?-.271:.271,0.,i<2?-.32:-.693)*uBounds;
    lamp.y=uBounds.y-.527;
    vec3 to=lamp-vP;
    float d2=max(.073,dot(to,to));
    vec3 incoming=to*inversesqrt(d2);
    vec3 flux=mix(uWarm,uLinen,.395)*3.82/(1.304+d2);
    light+=flux*(.092+.89*max(0.,dot(incoming,n)));
    glints+=flux*pow(max(0.,dot(shine,incoming)),mix(136.,17.,finish));
  }
  float edge=pow(1.-clamp(dot(n,eye),0.,1.),3.8);
  vec3 spec=mix(vec3(.044),albedo*.891,metal);
  vec3 reflected=spec*(.054+.32*max(.0,shine.y)+.67*max(.0,shine.z)*fall);
  float streak=pow(max(0.,dot(shine,normalize(vec3(.46,.74,.51)))),76.);
  float rimLight=pow(max(.0,dot(shine,normalize(vec3(-.79,.13,-.43)))),39.);
  reflected+=spec*(streak*2.46+rimLight*1.77+.412*edge);
  if(metal>.5)light*=.49;
  float fleck=pow(max(0.,dot(uDay,shine)),51.)*incidence;
  vec3 rgb=albedo*light*occlusion+emission+((reflected+glints*(spec+edge))+uSun*spec*fleck)*(1.-finish)*occlusion;
  gl_FragColor=vec4(rgb,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function sharedCraft(world,kit) {
  const {uAlbedo,uRelief,uSky,uCloud,uNight,uSun,uToward}=world.lights.state;
  const {defines}=world.lights.opaque;
  const uniforms={uAlbedo,uRelief,uSky,uCloud,uNight,uSun,uClock:world.lights.state.uClock,uSigns:kit.signs,uPrint:{value:wallPrints()},
    uWarm:{value:color('worklight')},uLinen:{value:color('quartz')},uDark:{value:color('iron')}};
  const glass=new ShaderMaterial({
    vertexShader:paneVertex,fragmentShader:paneFragment,
    uniforms:{uSky,uCloud,uNight,uSun,uToward,uNoise:world.lights.state.uNoise},
    transparent:true,depthWrite:false,side:DoubleSide,forceSinglePass:true,
  });
  glass.name='Meridian · polished entrance glass';
  return {uniforms,defines,glass,uToward};
}
export function interiorFinish(address,shared,pattern) {
  const {width,depth}=address;
  const sizes=new Vector3(width,ceilingHeight(address),depth);
  const sheet=document.createElement('canvas');
  const pitch=24;
  sheet.width=Math.ceil(width*pitch);sheet.height=Math.ceil(depth*pitch);
  const brush=sheet.getContext('2d');
  brush.fillStyle=palette.glint;brush.fillRect(0,0,sheet.width,sheet.height);
  const texture=new CanvasTexture(sheet);
  texture.name=address.name+' · soft furniture contact';
  const day=new Vector3();
  const light=shared.uToward;
  const uniforms={...shared.uniforms,uDrive:{value:new Vector3()},uWall:{value:pattern},uBounds:{value:sizes},uSteps:{value:new Vector3()},
    uDay:{get value(){
      const {x,y,z}=light.value;
      return day.set(address.nz*x-address.nx*z,y,address.nx*x+address.nz*z);
    }},uFloor:{value:texture}};
  const material=new ShaderMaterial({uniforms,defines:shared.defines,vertexShader:vertex,fragmentShader:fragment});
  material.name=address.name+' · fitted lamps';
  function mark(x,z,w,d) {
    brush.save();
    brush.translate((x+width*.5)*pitch,-z*pitch);
    brush.shadowColor=palette.pupil;
    brush.shadowBlur=pitch*.24;
    brush.shadowOffsetX=pitch*.095;
    brush.shadowOffsetY=pitch*.14;
    brush.fillStyle=palette.pupil+'cb';
    brush.fillRect(-w*pitch*.5,-d*pitch*.5,w*pitch,d*pitch);
    brush.shadowColor='transparent';
    brush.scale((w+.623)*pitch*.775,(d+.623)*pitch*.781);
    const grad=brush.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,palette.pupil);grad.addColorStop(.56,palette.coal+'c1');grad.addColorStop(1,palette.coal+'00');
    brush.fillStyle=grad;brush.fillRect(-1,-1,2,2);brush.restore();
  }
  return {material,mark,texture};
}

// Real panes behind the pilasters stay transparent on both sides. A faint
// reflection peaks at grazing angles and fades under the canopy.
const paneVertex=`
varying vec3 vDirection;
varying vec3 vFront;
varying vec2 vTile;
void main(){
  vec4 world=modelMatrix*vec4(position,1.);
  vDirection=cameraPosition-world.xyz;
  vFront=normalize(modelMatrix[2].xyz);
  vTile=uv;
  gl_Position=projectionMatrix*viewMatrix*world;
}
`;
const paneFragment=`
uniform vec3 uSky;        // current sky colour
uniform vec3 uCloud;      // lit side of the cloud sheet
uniform vec3 uSun;        // incoming sun irradiance
uniform vec3 uToward;     // heading to the sun
uniform float uNight;     // day-to-night interpolation
uniform sampler2D uNoise; // high-frequency streaks in cast glass
varying vec3 vDirection;
varying vec3 vFront;
varying vec2 vTile;
void main() {
  vec3 eye=normalize(vDirection);
  vec3 ray=reflect(-eye,vFront);
  float edge=pow(1.-abs(dot(eye,vFront)),3.);
  float smudge=texture(uNoise,vTile*vec2(.327,.079)).r;
  float puffs=texture(uNoise,ray.xz*.56).r;
  vec3 mirror=mix(uSky,uCloud,puffs)+.91*uSun*pow(max(0.,dot(ray,uToward)),139.);
  mirror*=.33+.51*smoothstep(-.112,.508,ray.y)+.071*smudge;
  vec2 rim=min(vTile,1.-vTile);
  float bevel=1.-smoothstep(.002,.006,min(rim.x,rim.y));
  gl_FragColor=vec4(mirror,(.084+.29*edge+.338*bevel+.067*smudge)*(1.-.4*uNight));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// A single camera-facing strip per cup. Each curl has a local phase and
// follows the world vertical, even with the view pitched down over the table.
const vapourVertex=`
varying vec2 vStrip;
varying float vAngle;
varying float vPhase;
void main(){
  vStrip=uv;
  vPhase=dot(position.xz,vec2(17.27,7.817));
  vec4 centre=modelViewMatrix*vec4(position,1.);
  vec3 up=modelViewMatrix[1].xyz;
  vAngle=(1.-smoothstep(7.,12.,length(centre.xyz)))*length(cross(up,normalize(centre.xyz)));
  centre.xyz+=up*uv.y*.31;
  centre.x+=(uv.x-.5)*.21;
  gl_Position=projectionMatrix*centre;
}
`;
const vapourFragment=`
uniform float uClock;   // world seconds
uniform vec3 uMilk;     // cool light diffused by the condensed droplets
varying vec2 vStrip;
varying float vAngle;
varying float vPhase;
void main(){
  float height=vStrip.y;
  float phase=vPhase-uClock*2.51+height*8.;
  float curl=sin(phase)*(.044+.111*height)+cos(phase*.71)*.074;
  float width=.118+.228*height;
  float curve=(vStrip.x-.5-curl)/width;
  float body=exp2(-4.6*curve*curve)*(.61+.39*sin(phase*1.2));
  float plume=exp2(-1.7*curve*curve);
  float fade=smoothstep(.0,.109,height)*(1.-smoothstep(.21,.97,height));
  gl_FragColor=vec4(uMilk,(.188*body+.045*plume)*fade*vAngle);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
export function cupVapour(world,room) {
  const positions=[],uvs=[],index=[];
  for(const cup of room.b.cups) {
    const base=positions.length/3;
    positions.push(...cup,...cup,...cup,...cup);
    uvs.push(0,0,1,0,1,1,0,1);
    index.push(base,base+1,base+2,base,base+2,base+3);
  }
  const material=new ShaderMaterial({
    vertexShader:vapourVertex,fragmentShader:vapourFragment,
    uniforms:{uClock:world.lights.state.uClock,uMilk:{value:color('glint')}},
    transparent:true,depthWrite:false
  });
  const strips=new BufferGeometry();
  strips.setAttribute('position',new Float32BufferAttribute(positions,3));
  strips.setAttribute('uv',new Float32BufferAttribute(uvs,2));
  strips.setIndex(index);strips.computeBoundingSphere();
  strips.boundingSphere.radius+=.32;
  const mesh=new Mesh(strips,material);
  mesh.name=room.a.name+' · fresh coffee';
  mesh.matrix.copy(room.basis);mesh.matrixAutoUpdate=false;
  return mesh;
}
