// Swatch ids and surface ids are supplied by the same measured material table as Unreal.
const atmosphere=`
uniform vec3 uSun;       // key colour times irradiance
uniform vec3 uSky;       // zenith
uniform vec3 uCloud;     // lit atmosphere
uniform vec3 uFog;       // distant rock tint
uniform vec3 uToward;    // direction from ground toward sun
uniform float uClock;    // in-world seconds
uniform float uFill;     // indirect level at this time of day
uniform float uNight;    // 0 day, 0.5 amber, 1 blue
uniform sampler2D uNoise; // deterministic tileable noise
float clouds(vec2 p) {
  vec2 uv=p*.0024;
  mat2 wind=mat2(1.63,-1.27,1.27,1.63);
  float layer=texture(uNoise,uv).r*.53;
  uv=wind*uv;
  layer+=texture(uNoise,uv).r*.26;
  uv=wind*uv;
  layer+=texture(uNoise,uv).r*.139;
  uv=wind*uv;
  return layer+texture(uNoise,uv).r*.071;
}
vec3 horizon(vec3 ray) {
  float elevation=max(0.,ray.y);
  float sun=clamp(dot(ray,uToward),0.,1.);
  vec3 sky=mix(uFog,uSky,smoothstep(-.08,.47,elevation));
  sky*=1.12-.49*elevation;
  sky+=uSun*(.123*pow(sun,8.)+.21*pow(sun,63.));
  return sky;
}
`;
export const skyVertex=`
varying vec3 vDirection;
void main() {
  vDirection=position;
  vec4 ndc=projectionMatrix*modelViewMatrix*vec4(position,1.);
  gl_Position=ndc.xyww;
}
`;
export const skyFragment=atmosphere+`
varying vec3 vDirection;
void main() {
  vec3 ray=normalize(vDirection);
  float alignment=max(0.,dot(uToward,ray));
  vec2 offset=ray.xz/max(.042,ray.y+.028)*4.6 + uClock*vec2(.041,.008);
  float cloud=clouds(offset);
  float volume=smoothstep(.47,.78,cloud)*smoothstep(.015,.12,ray.y);
  vec3 air=horizon(ray);
  air=mix(air,uCloud*(.736+.83*cloud)+uSun*(.22*pow(alignment,3.)),volume);
  air+=uSun*(.713*pow(alignment,388.)+3.1*smoothstep(.99973,.99991,alignment));
  gl_FragColor=vec4(air,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
const player=`
uniform vec3 uTraveller; // actor soles in metres
uniform vec4 uStep;      // speed, heading, grounded, wading
uniform vec4 uScreen;    // field impact age, energy, lateral contact, spark intensity
uniform vec4 uWave;      // signal origin XZ, time since strike, intensity
uniform vec4 uFlow;      // stream, fountain, gate and fireplace levels
uniform vec4 uBeacon;    // show lights, horn pressure, phone, radio
uniform vec4 uWake;      // recent foot contact XZ, time, amplitude
`;
const fields=`
varying vec3 vPoint;
varying vec3 vNormalW;
varying vec4 vPigment;
varying vec2 vTile;
flat varying int vFinish;
`;
export const worldVertex=`
#include <common>
#include <shadowmap_pars_vertex>
attribute vec4 dye;
attribute float materialId;
uniform float uClock;  // elapsed simulation time
`+fields+player+`
void main() {
  mat4 toWorld=modelMatrix;
  #ifdef USE_INSTANCING
    toWorld=toWorld*instanceMatrix;
  #endif
  vec4 worldPosition=toWorld*vec4(position,1.);
  vFinish=int(materialId+.5);
  vPigment=vec4(pow(max(dye.rgb,vec3(.0001)),vec3(2.2)),dye.a);
  vTile=uv;
  vec3 p=worldPosition.xyz;
  bool flower=(vFinish==MAT_Petals||vFinish==MAT_Wild||vFinish==MAT_Sedge||vFinish==MAT_Rush
      ||vFinish==MAT_ChimeGarden||vFinish==MAT_Blooms||vFinish==MAT_ChimeSeed);
  if(flower||vFinish==MAT_Bough||vFinish==MAT_Spray||vFinish==MAT_Pennant||vFinish==MAT_Audience) {
    float height=(vFinish==MAT_Rush?clamp(uv.y,0.,1.):dye.a);
    float wind=sin(uClock*1.68+dot(p.xz,vec2(.53,1.04)))+.54*sin(uClock*2.34+p.z*.68);
    float branch=(vFinish==MAT_Bough||vFinish==MAT_Spray)?.071:.027;
    worldPosition.xz+=height*wind*branch*vec2(1.,.34);
    if(vFinish==MAT_Audience) {
      float wave=dot(p.xz,vec2(.4467,.2512));
      worldPosition.y+=height*height*.061*sin(wave*2.73+uClock*3.17+sin(wave*8.73));
    }
    vec2 away=p.xz-uTraveller.xz;
    float tread=(1.-smoothstep(.065,.63,length(away)))*(1.-smoothstep(1.,1.79,abs(uTraveller.y-p.y)));
    if(flower) {
      worldPosition.xz+=normalize(away+vec2(.0001))*height*tread*.179;
      worldPosition.y-=height*tread*.149;
    }
  }
  if(vFinish==MAT_Pollen||vFinish==MAT_Ceremony||vFinish==MAT_AshCloud||vFinish==MAT_JetSteam||vFinish==MAT_Plume) {
    float drift=sin(p.y*2.7+p.x*.329+uClock*1.383);
    worldPosition.xz+=vec2(.21,.067)*drift;
    worldPosition.y+=.124*sin(uClock+p.z);
  }
  if(vFinish==MAT_WaterJet)worldPosition.y-=6.8*(1.-uFlow.y);
  if(vFinish==MAT_JetMist)worldPosition.y-=.84*(1.-uFlow.y);
  if(vFinish==MAT_Flame)worldPosition.xz+=.015*vec2(sin(p.y*14.+uClock*11.),cos(p.x*34.+uClock*17.));
  vPoint=worldPosition.xyz;
  mat3 basis=mat3(toWorld);
  vec3 n=normal/vec3(max(dot(basis[0],basis[0]),.00001),max(dot(basis[1],basis[1]),.00001),max(dot(basis[2],basis[2]),.00001));
  vNormalW=normalize(basis*n);
  vec3 transformedNormal=mat3(viewMatrix)*vNormalW;
  vec4 mvPosition=viewMatrix*worldPosition;
  gl_Position=projectionMatrix*mvPosition;
  #include <shadowmap_vertex>
}
`;

export const worldFragment=`
#include <common>
#include <packing>
#include <shadowmap_pars_fragment>
uniform bool receiveShadow; // directional light mask, set from the instance
#include <shadowmask_pars_fragment>
precision highp sampler2DArray;
uniform sampler2DArray uSprigs; // fir, alder, grass and wildflower cutouts
uniform sampler2DArray uTrees;  // pairs of orthogonal tree elevations for the far bank
uniform sampler2DArray uAlbedo; // linear diffuse colour, ambient occlusion
uniform sampler2DArray uRelief; // tangent normal XY, roughness, metal
uniform vec4 uCoat[FINISH_COUNT]; // roughness, metal, relief, coverage
uniform vec4 uSwatch[FINISH_COUNT]; // mean diffuse and atlas layer
uniform vec4 uLight[LAMP_COUNT]; // practical position and reach
uniform vec3 uPower[LAMP_COUNT]; // local lamp colour and gain
uniform float uShelter; // indoor mix
uniform sampler2D uReflection; // last mirrored view of the opposite bank
uniform mat4 uMirror; // world to clip in the reflected camera
uniform vec4 uPlane; // reflected water height, available, clip pass, target width
`+atmosphere+fields+player+`
vec3 sampleInk(int layer,float scale) {
  return texture(uAlbedo,vec3(vTile*scale,float(layer))).rgb;
}
vec2 normalTile(int layer,float scale) {
  return texture(uRelief,vec3(vTile*scale,float(layer))).xy*2.-1.;
}
vec3 angled(vec3 N, vec2 offset) {
  vec3 px=dFdx(vPoint),py=dFdy(vPoint);
  vec2 tx=dFdx(vTile),ty=dFdy(vTile);
  vec3 v=cross(py,N),u=cross(N,px);
  vec3 tangent=v*tx.x+u*ty.x;
  vec3 bitangent=v*tx.y+u*ty.y;
  float gain=inversesqrt(max(1.e-10,max(dot(tangent,tangent),dot(bitangent,bitangent))));
  return normalize(N+gain*(tangent*offset.x-bitangent*offset.y));
}
vec3 pathSurface(vec4 dye,inout vec3 N,inout float gloss) {
  vec3 grass=sampleInk(TEX_Meadow,.39);
  vec3 lane=sampleInk(TEX_Grit,.298);
  vec3 bed=sampleInk(TEX_Earth,.254);
  vec3 stone=sampleInk(TEX_Slate,.135);
  float worn=dot(sampleInk(TEX_Hay,.057),vec3(.72,1.4,.85));
  float height=dot(grass,vec3(.25,.64,.11));
  float grit=dot(lane,vec3(.73,1.4,.49));
  float road=smoothstep(.17,.85,dye.r+.48*(grit-height));
  float crag=smoothstep(.11,.84,dye.g+.19*(1.-height));
  float earth=smoothstep(.06,.88,dye.b-.08*height);
  float drift=clamp((dye.a-.24)*1.52+.17*worn,0.,1.);
  vec3 field=grass*mix(vec3(.23,.43,.27),vec3(.48,.91,.396),drift);
  vec3 dirt=mix(field,bed*vec3(.4,.52,.68),earth);
  vec3 path=mix(mix(dirt,lane*vec3(.88,1.19,1.73),road),stone*vec3(.78,1.13,1.72),crag);
  vec2 turf=mix(normalTile(TEX_Meadow,.39),normalTile(TEX_Earth,.254),earth);
  vec2 bump=mix(mix(turf,normalTile(TEX_Grit,.298),road),normalTile(TEX_Slate,.135),crag);
  float town=smoothstep(-45.,-27.,vTile.x)*(1.-smoothstep(40.,69.,vTile.x));
  float edges=abs(vTile.y-.11*sin(vTile.x*.423)-.07*sin(vTile.x*.163));
  float groove=abs(edges-(1.041+.169*sin(vTile.x*.167)))+.147*height-.064*grit;
  float rain=town*road*(1.-smoothstep(.017,.419,groove))*(.28+.72*smoothstep(.36,.79,worn));
  gloss=mix(.819,.169,rain);
  N=angled(N,bump*(.72-.48*rain));
  return path*clamp(.58+.43*drift+.37*worn,.61,1.28)*mix(vec3(1.),vec3(.36,.46,.53),rain);
}
vec3 pond(vec3 dye,vec3 eye,inout vec3 N,inout float shine) {
  vec2 p=vPoint.xz;
  float t=uClock;
  vec2 a=vec2(p.x+.4*p.y,.7*p.y-.47*p.x)*vec2(.069,.153)+vec2(.039,.049)*t;
  vec2 b=vec2(.88*p.y-.23*p.x,1.08*p.x+.31*p.y)*vec2(.102,.31)+vec2(-.032,.068)*t;
  vec2 c=vec2(p.x-.7*p.y,p.y+.28*p.x)*vec2(.222,.56)+vec2(.074,.052)*t;
  vec2 low=texture(uRelief,vec3(a,float(TEX_Cured))).xy*2.-1.;
  vec2 high=texture(uRelief,vec3(b,float(TEX_Slate))).xy*2.-1.;
  vec2 fine=texture(uRelief,vec3(c,float(TEX_Cured))).xy*2.-1.;
  float tide=sin(p.x*.77+p.y*.98+.69*t)*.34+sin(p.x*.54-p.y*.57+.27*t)*.27;
  vec2 ripple=(low+high*.71+fine*.46+vec2(.34,.84)*tide)*.094;
  ripple+=.0086*vec2(sin(p.y*7.41+t*3.1),cos(p.x*4.571+p.y*1.98+t));
  vec2 foot=p-uWake.xy;
  float d=length(foot);
  float wave=sin(d*32.-uWake.z*9.)*(1.-smoothstep(.03,.5,abs(d-uWake.z*.57)))*uWake.w;
  ripple+=normalize(foot+vec2(.001))*wave*.129;
  N=normalize(N+vec3(ripple.x,0.,ripple.y));
  shine=.144;
  float flow=texture(uNoise,.043*p+vec2(.0,-.011)*uClock).r;
  float shoal=smoothstep(.139,.391,dye.g);
  vec3 body=mix(vec3(.004,.064,.079),vec3(.029,.207,.187),shoal);
  return body*mix(.773,1.082,flow)*(.942+.093*tide)+max(0.,wave)*.168;
}
vec3 reflectedSky(vec3 ray,vec3 normal) {
  vec3 sky=horizon(ray)*.626;
  if(uPlane.y<.5||abs(vPoint.y-uPlane.x)>.35)return sky;
  vec4 q=uMirror*vec4(vPoint,1.);
  vec2 uv=q.xy/q.w*.5+.5;
  float fade=smoothstep(0.,.047,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
  vec2 flutter=normal.xz*vec2(.178,.36)*clamp(17./length(cameraPosition-vPoint),.27,1.);
  vec3 bank=texture(uReflection,clamp(uv+flutter,vec2(.002),vec2(.998))).rgb;
  return mix(sky,bank*vec3(.75,.86,.906),fade*step(.0,q.w));
}
void main() {
  int id=vFinish;
  if(uPlane.z>.5 && (vPoint.y<=uPlane.x+.012||id==MAT_Lake||id==MAT_Brook))discard;
  vec3 N=normalize(vNormalW);
  vec3 eye=normalize(cameraPosition-vPoint);
  if(dot(eye,N)<0.)N=-N;
  vec3 colour=vPigment.rgb;
  float alpha=1.,shine=.68,metal=0.,ao=1.;
  vec3 emit=vec3(0.);
  float distanceToEye=distance(cameraPosition,vPoint);
  bool water=(id==MAT_Lake||id==MAT_Brook);
  bool distant=id>=FINISH_COUNT;
  int botanic=id==MAT_Bough?0:id==MAT_Spray?1:id==MAT_Sedge?2:id==MAT_Wild?3:-1;
  bool green=(distant||botanic>=0||id==MAT_Petals||id==MAT_Sedge||id==MAT_Wild||id==MAT_Blooms||id==MAT_ChimeGarden||id==MAT_ChimeSeed||id==MAT_Rush);
  if(id==MAT_Soil||id==MAT_CutGround) {
    if(id==MAT_CutGround) {
      vec2 p=vTile-vec2(600.,336.);
      float spacing=6.2831853/48.;
      float a=(floor(atan(p.y,p.x)/spacing)+.5)*spacing;
      if(min(length(p-vec2(cos(a),sin(a))*32.4),distance(vTile,vec2(538.,274.)))<.938)discard;
    }
    colour=pathSurface(vPigment,N,shine);
  } else if(id==MAT_Range) {
    vec3 stone=sampleInk(TEX_Slate,2.31);
    colour=mix(colour,stone*vec3(.86,1.,1.32),.24);
  } else if(water) {
    colour=pond(colour,eye,N,shine);
  } else if(green) {
    if(distant) {
      vec4 foliage=texture(uTrees,vec3(vTile,float(id-FINISH_COUNT)));
      if(foliage.a<.249)discard;
      colour=pow(foliage.rgb,vec3(2.2))*.94;
      N=normalize(vec3(vNormalW.x,1.47,vNormalW.z));
    } else if(botanic>=0) {
      vec4 blade=texture(uSprigs,vec3(vTile,float(botanic)));
      bool low=botanic>1;
      float shape=blade.a*(low?1.-smoothstep(.29,.487,abs(vTile.x-.5)):1.);
      float cut=low?(botanic==3?.184:.245):.396;
      float fade=mix(1.,low?.47:.46,smoothstep(3.,102.,distanceToEye));
      if(shape<cut*fade)discard;
      vec3 ink=pow(blade.rgb,vec3(2.2));
      float tips=vPigment.a;
      float freckles=dot(vPoint.xz,vec2(.37,1.26));
      float shadowing=(.666+.234*tips+.137*sin(freckles)+.139*cos(vPoint.x*2.13));
      vec3 body=colour*mix(vec3(.714,.874,.813),vec3(1.08,.94,.785),tips);
      if(botanic==3)body=mix(vec3(.095,.174,.032),colour,smoothstep(.42,.73,ink.g));
      float value=clamp(.173+1.66*ink.g,.213,1.34);
      colour=body*value*shadowing;
      colour*=mix(vec3(.87,1.,1.13),vec3(1.17,.971,.913),clamp((ink.r-ink.b)*3.61,0.,1.));
      N=normalize(mix(vNormalW,vec3(0.,1.,0.),low?.716:.464)+.189*vec3(ink.r,ink.g-.13,ink.b));
      float back=pow(max(0.,dot(uToward,-eye)),3.3);
      emit+=colour*mix(.11,.205,tips)*(.87+back)*(1.-uNight*.66);
    } else if(id==MAT_Blooms) {
      vec3 blades=sampleInk(TEX_Meadow,.94);
      vec3 loam=sampleInk(TEX_Earth,.681);
      colour=mix(loam*.47,blades*vec3(.451,.73,.43)+colour*.334,smoothstep(.23,.66,dot(blades,vec3(1.36,1.48,.19))));
      N=angled(N,normalTile(TEX_Grit,3.36)*.56);
    } else {
      float rib=sin(vTile.x*81.+1.36*cos(vTile.y*23.));
      float centre=1.-smoothstep(.013,.075,abs(vTile.x-.5));
      float prickles=texture(uNoise,vTile*.15).r;
      colour*=.763+.084*rib+.165*vPigment.a+.113*prickles+.115*centre;
      colour*=.8+.25*max(0.,dot(N,uToward));
    }
    shine=.826;
    float pulse=distance(vPoint.xz,uWave.xy)-uWave.z*12.;
    emit+=uWave.w*colour*1.53*(1.-smoothstep(.3,2.74,abs(pulse)));
  } else if(uSwatch[id].a>=0.) {
    vec4 finish=uCoat[id], pigment=uSwatch[id];
    vec4 diffuse=texture(uAlbedo,vec3(vTile,pigment.w));
    vec4 normalInfo=texture(uRelief,vec3(vTile,pigment.w));
    vec3 tint=clamp(diffuse.rgb/pigment.rgb,vec3(.047),vec3(2.75));
    colour*=mix(vec3(1.),tint,finish.w);
    ao=mix(.29,1.,min(1.,diffuse.a+.07));
    metal=finish.y*mix(.88,1.,normalInfo.w);
    shine=clamp(finish.x+.331*(normalInfo.z-.66)+.092*(1.-diffuse.a),.097,.98);
    vec2 bump=normalInfo.xy*2.-1.;
    N=angled(N,bump*finish.z*.78);
  }

  if(id==MAT_Lamp||id==MAT_Glow||id==MAT_Cold||id==MAT_Airwave||id==MAT_Strike) {
    emit=colour*(id==MAT_Lamp?1.06+uNight*3.53:id==MAT_Airwave?.5+uBeacon.x*.97:1.27);
  }
  if(id==MAT_LookingGlass) {
    vec3 mirror=reflect(-eye,N);
    colour=mix(colour,horizon(mirror),.41);
    shine=.139;metal=.58;
  }
  #if VEIL == 1
    float haze=texture(uNoise,vTile*.062+vec2(0.,uClock*.091)).r;
    if(id==MAT_Prism) {
      vec2 pane=vTile-vec2(uScreen.z,0.);
      float d=length(pane);
      float t=max(uScreen.x,0.);
      float live=step(0.,uScreen.x)*smoothstep(.0,.096,t)*(1.-smoothstep(1.85,3.6,t));
      float angle=atan(pane.y,pane.x);
      float ripple=.024*sin(51.*pane.x+4.41*uClock)*sin(pane.y*8.7+14.*d)+.031*sin(angle*13.+2.91*uClock)*sin(angle*9.+3.*d);
      float front=d+ripple*mix(.14,1.,live);
      vec3 wave=abs(front-vec3(3.32*t,2.67*(t-.23),2.17*(t-.562)));
      float glow=dot(exp(-wave*vec3(3.8,7.12,10.)),vec3(1.,.64,.39));
      float ring=dot(exp(-wave*vec3(24.,47.,52.)),vec3(1.,.54,.37));
      vec2 grid=5.2*(pane*.96+ripple*.36);
      vec2 space=vec2(1.,1.73205);
      vec2 one=fract(grid/space+.5)*space-.5*space;
      vec2 two=fract((grid+.5*space)/space+.5)*space-.5*space;
      vec2 cell=abs(dot(one,one)<dot(two,two)?one:two);
      float edge=.5-max(dot(cell,vec2(.5,.866025)),cell.x);
      float lattice=1.-smoothstep(0.,.017+max(.012,.76*fwidth(edge)),edge);
      float wake=live*exp(-abs(d-2.2*t)*1.4);
      float pulse=.147*uScreen.y*exp(-d*.85);
      float wire=lattice*(pulse+wake*.773);
      float core=live*(ring+.33*glow+pow(.5+.5*sin(38.*angle+11.*t),6.)*.14*glow);
      alpha=(1.-smoothstep(4.72,7.61,length(vTile*vec2(.82,1.))))*clamp(pulse*.29+wire*.789+core*.81,0.,1.);
      emit=mix(vec3(.061,.324,.88),vec3(.764,.914,1.),clamp(core*1.17+wire,.0,1.))*(1.12+core*2.37+wire);
    } else if(id==MAT_Strike) {
      alpha=uScreen.w*vPigment.a;
      emit=vec3(.714,.87,1.)*2.;
    } else if(id==MAT_Glass||id==MAT_RainGlass) {
      alpha=.124+pow(1.-clamp(dot(N,eye),0.,1.),3.)*.51;
      shine=.162;metal=.48;
      colour+=.099*horizon(reflect(-eye,N));
      if(id==MAT_RainGlass)alpha+=.24*smoothstep(.64,.88,haze);
    } else if(id==MAT_Flame||id==MAT_Fireline) {
      emit=colour*mix(1.3,3.3,haze);
      alpha=(.64+.35*haze)*uFlow.w;
    } else if(id==MAT_WaterJet||id==MAT_CascadeFoam||id==MAT_Spindrift||id==MAT_Runoff) {
      vec2 uv=vTile*vec2(.132,.032)-vec2(0.,uClock*.058);
      float rush=texture(uNoise,uv).r;
      alpha=(.342+vPigment.a*.45)*(.41+.77*rush);
      if(id==MAT_WaterJet)alpha*=uFlow.y;
      if(id==MAT_Runoff)alpha*=uFlow.z;
      colour=mix(colour,uCloud,.791);shine=.23;
      if(id==MAT_WaterJet||id==MAT_Runoff||id==MAT_CascadeFoam) {
        float stream=texture(uNoise,vPoint.xz*.116+vec2(vPoint.y*.004,uClock*.095)).r;
        alpha*=.85+stream*.38;
        emit+=vec3(.36,.48,.56)*(.67+stream*.46)*(1.-.63*uNight);
      }
    } else {
      float density=(id==MAT_Plume||id==MAT_JetSteam||id==MAT_AshCloud)?.284:.51;
      alpha=clamp(.08+.94*vPigment.a,0.,1.)*density*(.32+haze);
      if(id==MAT_JetMist)alpha*=uFlow.y;
      if(id==MAT_Pollen||id==MAT_Ceremony) {
        float radius=length((fract(vTile)-.5)*vec2(1.82,1.921));
        float atom=smoothstep(.08,.19,haze)*pow(max(0.,1.-radius),2.);
        alpha*=atom*(id==MAT_Ceremony?.27:.34);
        emit+=colour*.21;
      }
    }
    if(alpha<.022)discard;
  #endif
  float shadow=getShadowMask();
  float nv=clamp(dot(N,eye),0.,1.);
  float hemi=N.y*.39+.61;
  float highlight=max(0.,dot(N,uToward));
  vec3 bounce=mix(uFog,uCloud,hemi)*uFill;
  vec3 ambient=mix(vec3(.31,.286,.25),bounce,.73)*(.451+.338*hemi);
  ambient*=mix(1.,.79,uShelter);
  float diffuse=highlight;
  if(green)diffuse=mix(diffuse,.392+.53*max(0.,dot(N,uToward)),.79);
  float strength=shadow*(1.-.76*uShelter);
  vec3 lit=ambient+uSun*diffuse*strength*.745;
  vec3 reflected=reflect(-eye,N);
  float bevel=pow(max(0.,dot(reflected,uToward)),mix(168.,8.,shine*shine));
  float fresnel=pow(1.-nv,4.);
  vec3 alloy=mix(vec3(.043),colour,metal);
  vec3 skyRef=mix(vec3(.079),horizon(reflected),smoothstep(-.18,.32,reflected.y));
  vec3 glint=skyRef*mix(alloy,vec3(1.),fresnel)*(1.-shine)*(.74+.25*N.y);
  glint+=bevel*strength*uSun*alloy*mix(5.61,.26,shine);
  if(distanceToEye<51.) {
    for(int i=0;i<LAMP_COUNT;i++) {
      vec3 delta=uLight[i].xyz-vPoint;
      float d=length(delta);
      float att=max(0.,1.-d/max(.1,uLight[i].w));
      vec3 incoming=delta/max(.0001,d);
      vec3 energy=uPower[i]*att*att*(.27+uNight+uShelter*1.33);
      lit+=energy*max(0.,dot(incoming,N));
      glint+=energy*pow(max(.0,dot(incoming,reflected)),mix(129.,9.,shine))*alloy*(1.-shine);
    }
  }
  vec3 rgb=colour*lit*(1.-metal*.42)*ao+glint*ao+emit;
  if(water) {
    float weight=.075+.775*pow(1.-nv,3.75);
    vec3 deep=colour*(ambient*1.27+uSun*strength*.31);
    vec3 reflection=reflectedSky(reflected,N);
    float glitter=pow(max(0.,dot(reflected,uToward)),471.)*strength;
    rgb=mix(deep,reflection,weight)+glitter*uSun*1.87;
  }
  float shade=1.-smoothstep(.04,.67,length((vPoint.xz-uTraveller.xz)*vec2(1.02,.938)));
  shade*=(1.-smoothstep(.044,.63,abs(vPoint.y-uTraveller.y)))*uStep.z;
  rgb*=1.-.36*shade;
  float scatter=exp(-distanceToEye*(.000705+uNight*.00068));
  scatter*=exp(-.00000074*distanceToEye*distanceToEye);
  vec3 fog=mix(uFog,horizon(-eye),.67);
  rgb=mix(fog,rgb,clamp(scatter,0.,1.));
  gl_FragColor=vec4(rgb,clamp(alpha,0.,1.));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

