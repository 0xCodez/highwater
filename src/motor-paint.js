// One local sheet of signwriting, baked once for the fleet. The backing of
// each transfer is transparent. Chips expose the actual enamel underneath.
import {CanvasTexture,DoubleSide,MeshStandardMaterial,ShaderMaterial,SRGBColorSpace,Vector4} from 'three';
import {TOKENS} from './runtime/tokens.js';
import {color,mulberry32,palette,TAU} from './field.js';

const DEPOTS=[
  ['HIGHWATER','A I R F I E L D    •    G R O U N D   C R E W','signal','HW'],
  ['MERIDIAN','E X P R E S S    P A R C E L   P O S T','lake','MP'],
  ['NORTH QUAY','L I N E    &    C A B L E   S E R V I C E','smoked','NQ'],
  ['WESTBANK','L O W E R    W O R K S    •    M I L L    Nº 4','oil','LW']
];
export function signs(fleet,small) {
  const sheet=document.createElement('canvas'),scale=small?.75:1;
  sheet.width=1536*scale;sheet.height=1024*scale;
  const pen=sheet.getContext('2d');
  const random=mulberry32(56709);
  pen.scale(scale,scale);
  pen.textAlign='center';pen.textBaseline='middle';
  function text(line,x,y,height,ink,span,style='800') {
    pen.font=style+' '+height+'px '+TOKENS.font.display;
    pen.fillStyle=palette[ink];pen.fillText(line,x,y,span);
  }
  function disc(x,y,r,ink) {
    pen.fillStyle=palette[ink];pen.beginPath();pen.arc(x,y,r,0,TAU);pen.fill();
  }
  function bar(x,y,w,h,ink) {
    pen.fillStyle=palette[ink];pen.fillRect(x,y,w,h);
  }
  function wings(x,y,ink) {
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const span=89-16*i;
      bar(x+side*34,y-17+i*16,side*span,10,ink);
    }
  }
  DEPOTS.forEach(([name,trade,ink,monogram],i)=>{
    pen.save();
    pen.translate(0,256*i);
    wings(167,126,ink);
    disc(167,126,67,ink);disc(167,126,61,'tag');disc(167,126,54,ink);
    text(monogram,167,128,54,'quartz',94,'italic 800');
    bar(322,45,648,4,ink);
    text(name,646,116,113,ink,648,'italic 900');
    bar(322,171,648,3,ink);
    text(trade,646,198,26,ink,620);
    disc(1152,128,116,'facade');disc(1152,128,108,ink);
    disc(1152,128,101,'facade');disc(1152,128,97,ink);
    text(monogram,1152,121,94,'quartz',155,'italic 800');
    for(const side of [-1,1])bar(1152+side*25,175,side*24,4,'quartz');
    disc(1152,177,7,'quartz');
    pen.globalCompositeOperation='destination-out';
    for(let n=0;n<1340;n++){
      pen.globalAlpha=.17+.61*random();
      bar(1274*random(),256*random(),.8+random()**4*14,.8+random()*2.43,'coal');
    }
    pen.restore();
  });
  fleet.forEach(({number,depot},i)=>{
    const x=1280,y=i*88;
    bar(x,y,256,88,'pupil');
    pen.lineWidth=2;pen.strokeStyle=palette.twine;
    pen.strokeRect(x+6,y+5,244,78);
    text(DEPOTS[depot][3]+' · '+number,x+128,y+47,53,'quartz',209);
    for(const side of [-1,1])disc(x+128+side*111,y+44,4,'silver');
  });
  // The spare row below the registration plates carries the two small
  // gauges. Their needles are dimensional fittings in front of the print.
  for(const [index,label,lo,hi] of [[0,'FUEL','E','F'],[1,'TEMP','C','H']]){
    pen.save();pen.translate(1312+64*index,736);
    disc(0,0,32,'pupil');disc(0,0,29,'raised');
    for(let i=0;i<=10;i++) {
      pen.save();pen.rotate((i/10-.5)*2.65);
      bar(-.91,-26,1.82,i%5?4:7,index?i>8?'poppy':'tag':i<2?'poppy':'tag');
      pen.restore();
    }
    text(lo,-19,3,10,'tag',11);text(hi,19,3,10,'tag',11);
    text(label,0,14,8,'quartz',30);
    pen.restore();
  }
  pen.save();pen.translate(1408,896);
  disc(0,0,128,'pupil');disc(0,0,122,'brass');disc(0,0,119,'raised');
  for(let n=0;n<=40;n++) {
    const a=(n/40-.5)*Math.PI*1.45;
    pen.save();pen.rotate(a);
    bar(n%5?-1:-2,-111,n%5?2:4,n%5?8:17,n>34?'poppy':'tag');
    pen.restore();
    if(!(n%5))text(String(n*2),79*Math.sin(a),-79*Math.cos(a),19,'quartz',33);
  }
  text('K M / H',0,36,15,'inlay',80);
  bar(-44,55,88,22,'pupil');text('0 4 7 2 1',0,66,15,'cloud',75);
  text('A L D E R',0,-36,12,'tag',72);
  pen.restore();
  const print=new CanvasTexture(sheet);print.colorSpace=SRGBColorSpace;
  print.name='Alder · coach transfers and speedometer';print.anisotropy=small?2:4;
  return print;
}

// Reflection is evaluated in a fixed world frame. Close to the hangar the
// sawtooth roof and its window mullions replace the outdoor horizon.
const sky=`
uniform vec3 uSky;      // sky and cloud, linear scene values
uniform vec3 uCloud;
uniform vec3 uSun;      // sun radiance and direction
uniform vec3 uToward;
uniform float uNight;   // noon, sunset, night
uniform sampler2D uNoise; // seeded surface noise from the shared lighting rig
varying vec3 vPosition;   // coordinates in the stamping
varying vec3 vStreet;     // world-space location, in metres
varying vec2 vDecal;
vec3 coachReflection(vec3 ray,float blur) {
  float floorLine=smoothstep(-.076-blur*.24,.087+blur*.24,ray.y);
  vec3 dome=mix(uCloud*.69,uSky,smoothstep(.08,.68,ray.y));
  float edge=exp(-abs(ray.y-.12)*7.);
  vec3 outdoor=mix(uCloud*.132,dome,floorLine)+uCloud*edge*.195;
  float sunGlint=pow(max(0.,dot(ray,uToward)),mix(170.,19.,blur));
  outdoor+=uSun*sunGlint*.78;
  vec2 bay=abs(vStreet.xz-vec2(512.5,-123.));
  float indoors=(1.-smoothstep(18.,23.,bay.x))*(1.-smoothstep(12.,18.,bay.y));
  vec2 wall=vec2(dot(ray.xz,vec2(4.26,-3.1))+vStreet.x*.049,ray.y);
  float panes=smoothstep(.05,.1,abs(fract(wall.x)-.5));
  float band=smoothstep(.02,.058,wall.y)*(1.-smoothstep(.34,.416,wall.y));
  float strip=exp(-abs(wall.y-.47)*62.);
  vec3 high=mix(uSky*.102,uCloud*1.12,band*(.38+.62*panes)+strip*.61);
  vec3 inside=mix(uCloud*.091,high,floorLine);
  return mix(outdoor,inside,indoors)*(1.-.63*uNight);
}
`;
const features=`
uniform vec3 uBase;    // lower tone, roof and contrasting paint
uniform vec3 uCream;
uniform vec3 uBand;
uniform vec4 uRunning; // dipped beams, brake light, reverse, beacon
uniform vec2 uFleet;   // depot and registration index on the sheet
uniform sampler2D uSigns;
uniform vec3 uMud;     // dry road dirt
varying vec3 vFinish;  // roughness, metalness, enamelling operation
vec4 transfer(vec2 offset,vec2 extent) {
  vec2 p=offset+mix(vec2(1.5),extent-1.5,clamp(vec2(vDecal.x,1.-vDecal.y),0.,1.));
  return texture2D(uSigns,vec2(p.x/1536.,1.-p.y/1024.));
}
`;
const painting=`
  float operation=floor(vFinish.z+.5);
  vec2 gritUV=vec2(vPosition.x+.62*vPosition.z,vPosition.y+.167*vPosition.z);
  float spots=texture2D(uNoise,gritUV*.18).r;
  float grit=texture2D(uNoise,gritUV*1.63).r;
  float dust=0.;
  if(operation>=1.&&operation<=6.){
    vec3 body=operation==2.||operation==4.?uCream:operation==3.?uBand:uBase;
    if(operation>=4.){
      vec4 print=operation==4.?transfer(vec2(0.,256.*uFleet.x),vec2(1024.,256.)):
        operation==5.?transfer(vec2(1024.,256.*uFleet.x),vec2(256.)):
        transfer(vec2(1280.,uFleet.y*88.),vec2(256.,88.));
      body=mix(body,print.rgb,print.a*(operation==6.?1.:.962));
    }
    float ground=1.-smoothstep(.17,.91,vPosition.y+spots*.157);
    float salt=smoothstep(.59,.88,spots*.6+grit*.4);
    dust=(.135+.52*salt)*ground;
    float age=1.-.051*spots-.078*grit;
    diffuseColor.rgb*=mix(body*age,uMud,dust)*mix(.69,1.,smoothstep(.22,.77,vPosition.y));
  } else if(operation==11.||operation==15.||operation==16.){
    diffuseColor.rgb=operation==11.?transfer(vec2(1280.,768.),vec2(256.)).rgb:
      transfer(vec2(1280.+64.*(operation-15.),704.),vec2(64.)).rgb;
    totalEmissiveRadiance+=diffuseColor.rgb*(.19+.53*uNight);
  } else if(operation>6.){
    float light=0.;
    if(operation==7.)light=.29+uRunning.x*1.23;
    if(operation==8.)light=.36+uRunning.y*3.6+uRunning.x*.32;
    if(operation==9.)light=.29+uRunning.x*.31;
    if(operation==10.)light=.06+uRunning.z*2.37;
    if(operation==12.)light=.24+uRunning.w*2.;
    if(operation==13.)diffuseColor.rgb*=.79+.35*grit;
    if(operation==14.)light=.23+1.17*uNight;
    totalEmissiveRadiance+=diffuseColor.rgb*light;
  }
`;
const polish=`
  vec3 eye=normalize(vViewPosition);
  vec3 ray=transformDirectionByInverseViewMatrix(reflect(-eye,normal),viewMatrix);
  float grazing=pow(1.-clamp(dot(eye,normal),0.,1.),4.);
  vec3 reflected=coachReflection(ray,material.roughness);
  float gloss=1.-smoothstep(.22,.67,material.roughness);
  vec3 film=mix(vec3(.058+.29*grazing),diffuseColor.rgb*.98,metalnessFactor);
  reflectedLight.indirectSpecular+=reflected*film*gloss*(1.-dust*.9);
`;
export function coachPaint(world,print,spec,index) {
  const {state}=world.lights;
  const surface=new MeshStandardMaterial({vertexColors:true,side:DoubleSide});
  const running=new Vector4();
  const [base,cream,band]=spec.tones;
  surface.name='Alder · '+spec.name+' '+spec.number;
  surface.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{
      uRunning:{value:running},uBase:{value:color(base)},uCream:{value:color(cream)},uBand:{value:color(band)},
      uSigns:{value:print},uFleet:{value:[spec.depot,index]},uMud:{value:color('pavement')}
    });
    for(const id of ['uSky','uCloud','uSun','uToward','uNight','uNoise'])shader.uniforms[id]=state[id];
    shader.vertexShader=`
      attribute vec3 finish;
      varying vec3 vPosition;
      varying vec3 vStreet;
      varying vec3 vFinish;
      varying vec2 vDecal;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vPosition=position;
      vDecal=uv;
      vFinish=vec3(finish.xy/255.,finish.z);
      vec4 p=vec4(position,1.);
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
      #endif
      vStreet=(modelMatrix*p).xyz;
    `);
    shader.fragmentShader=sky+features+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+painting)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=min(1.,vFinish.x+.049*grit+.35*dust);')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=vFinish.y;')
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+polish);
  };
  surface.customProgramCacheKey=()=> 'highwater-coach-enamel';
  return {surface,running};
}

export function safetyGlass(world) {
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,side:DoubleSide,forceSinglePass:true,
    uniforms:{...world.lights.state,uTint:{value:color('smoked')}},
    vertexShader:`
      varying vec3 vPosition;
      varying vec3 vStreet;
      varying vec2 vDecal;
      varying vec3 vN;
      void main(){
        vN=normalize(mat3(modelMatrix)*normal);
        vPosition=position;vDecal=uv;
        vStreet=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(vStreet,1.);
      }`,
    fragmentShader:sky+`
      uniform vec3 uTint; // green edge tint of laminated safety glass
      varying vec3 vN;
      void main(){
        vec3 eye=normalize(cameraPosition-vStreet);
        vec3 normal=normalize(vN);
        vec3 ray=reflect(-eye,normal);
        float edge=pow(1.-abs(dot(normal,eye)),3.);
        float grime=texture2D(uNoise,vPosition.xy*.42+vPosition.zy*.26).r;
        float pane=smoothstep(.76,1.41,distance(cameraPosition,vStreet));
        vec3 gleam=coachReflection(ray,.091);
        vec3 tint=mix(uTint,gleam,.19+.35*edge+.12*grime);
        gl_FragColor=vec4(tint,(.084+pane*.24+.36*edge)*(.97+.06*grime));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  material.name='Alder · curved laminated glass';
  return material;
}
