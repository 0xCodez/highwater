import {DataTexture,DoubleSide,LinearFilter,LinearMipmapLinearFilter,RGBAFormat,ShaderMaterial,UnsignedByteType,Vector4} from 'three';
import {color,clamp} from './field.js';
import {SURFACE} from './village-geometry.js';
import {LOFT} from './village-plan.js';

const LAMPS=7;
const vertex=/* glsl */`
attribute float materialId;  // district swatch or a woven / fired finish
attribute vec4 dye;          // sRGB from the local Highwater palette
uniform float uClock;        // simulation time
uniform vec3 uToward;        // main light in the world
uniform vec3 uTraveller;     // moving floor contact in world coordinates
varying vec3 vP,vN,vEye,vSun,vRGB,vToFeet;
varying vec2 vUV;
flat varying int vSlot;
void main(){
  vec3 point=position;
  vSlot=int(materialId+.5);
  if(vSlot==V_ember) {
    float flicker=sin(21.*point.x+uClock*9.47)+sin(33.*point.z-uClock*13.3);
    point.y+=.023*flicker;
    point.x+=.016*sin(uClock*7.32+point.y*16.53);
  } else if(vSlot==V_drape) {
    float hem=1.-clamp(uv.y/1.381,0.,1.);
    point.xz+=normal.xz*hem*hem*(.013*sin(uClock*1.23+point.z*1.89)+.009*sin(uClock*.877+point.x*6.1));
  }
  vP=point;
  vN=normal;
  vRGB=pow(max(dye.rgb,vec3(.002)),vec3(2.2));
  vUV=uv;
  vec4 world=modelMatrix*vec4(point,1.);
  mat3 inverseRotation=transpose(mat3(modelMatrix));
  vEye=inverseRotation*(cameraPosition-world.xyz);
  vSun=inverseRotation*uToward;
  vToFeet=inverseRotation*(uTraveller-world.xyz);
  gl_Position=projectionMatrix*viewMatrix*world;
}
`;

const fragment=/* glsl */`
precision highp sampler2DArray;
uniform highp sampler2DArray uAlbedo; // local linear diffuse and cavity atlas
uniform highp sampler2DArray uRelief; // local normal XY and roughness atlas
uniform vec4 uCoat[FINISH_COUNT];    // roughness, metal, relief, pigment strength
uniform vec4 uSwatch[FINISH_COUNT];  // mean diffuse and array layer
uniform sampler2D uPrint;            // enamel signs and code-drawn landscapes
uniform sampler2D uContacts;         // top-down furniture occlusion on two floors
uniform sampler2D uApertures;        // glazed openings of four elevations
uniform float uDesign;               // textile repeat chosen by the address
uniform vec4 uRoom;                  // width, roof, depth, second floor or zero
uniform vec4 uLamps[V_LAMPS];        // local light coordinates, negative energy for a fire
uniform vec3 uSun,uCloud,uSky;        // shared sunlight and atmosphere
uniform vec3 uFlame,uWarm,uCotton;   // palette light colours
uniform float uNight,uFill,uClock;    // sky state and simulation time
varying vec3 vP,vN,vEye,vSun,vRGB,vToFeet;
varying vec2 vUV;
flat varying int vSlot;

float seam(float x,float width) {
  float distance=abs(fract(x+.5)-.5);
  float px=max(.001,fwidth(x));
  return (1.-smoothstep(width*.32,width+px,distance))*(1.-smoothstep(.19,.54,px));
}
float hash(vec2 p) {
  return fract(52.982*fract(dot(p,vec2(.06711,.0058388))));
}
vec3 fibres(vec3 dye,bool cover) {
  vec2 uv=vUV;
  vec2 edge=abs(uv-.5)*2.;
  float border=max(edge.x,edge.y);
  float thread=(1.-smoothstep(.05,.31,fwidth(uv.x)))*sin(641.*uv.x)*sin(418.*uv.y);
  if(cover) {
    vec2 stripe=uv*vec2(9.,12.);
    float squares=mod(floor(stripe.x)+floor(stripe.y),2.);
    float stitches=max(seam(stripe.x,.021),seam(stripe.y,.018));
    vec3 c=mix(dye,dye*.43+uCotton*.255,.36*squares+.46*stitches);
    return c*(.95+.053*thread+.049*sin(26.*uv.y));
  }
  vec2 p=(uv-.5)*vec2(7.,5.);
  vec2 a=vec2(p.x+p.y,p.x-p.y);
  float braid=seam(2.*a.x,.131)*seam(2.*a.y,.131);
  float medallion=abs(p.x)+abs(p.y);
  float frame=seam((border-.813)*11.,.195)*step(.768,border);
  float vine=max(max(frame,seam(medallion,.063)),braid);
  if(uDesign>2.5) {
    vec2 diamonds=abs(fract(a*.73)-.5);
    vine=max(frame,seam(max(diamonds.x,diamonds.y)*3.38,.093));
  } else if(uDesign>1.5) {
    float borderThread=seam(border*12.3,.111)*step(.719,border);
    float stem=max(seam(p.x*2.,.09),seam(p.y,.074));
    vine=max(borderThread,(.391+.541*braid)*stem);
  } else if(uDesign>.5) {
    float field=seam(length(p)+.168*cos(8.*atan(p.y,p.x+.0001)),.074);
    vine=max(max(frame,field*(1.-smoothstep(1.,2.11,medallion))),.571*braid);
  }
  vec3 c=mix(dye,uWarm*.62+uCotton*.29,clamp(.04+.644*vine,0.,1.));
  return c*(.869+.069*thread+.11*step(.82,border));
}
// Intersect a ray in room space with the first wall and project the exact
// sash mask onto the floor, furniture and plaster. An upper slab stops the
// beam before it can leak through the ceiling of the ground floor.
vec2 windowLight(vec3 sun,float ceiling) {
  vec2 bounds=uRoom.xz*.5;
  vec2 source=vP.xz-vec2(0.,bounds.y);
  vec2 reach=(bounds-sign(sun.xz)*source)/max(vec2(.001),abs(sun.xz));
  float dist=min(reach.x,reach.y);
  vec3 q=vP+sun*max(0.,dist);
  float panel=reach.x<reach.y?(sun.x>0.?3.:2.):(sun.z>0.?1.:0.);
  float u=reach.x<reach.y?q.z/uRoom.z:q.x/uRoom.x+.5;
  vec2 uv=vec2(clamp(u,.002,.998),(panel+clamp(q.y/uRoom.y,.002,.998))*.25);
  vec2 aperture=texture2D(uApertures,uv).rg;
  return aperture*(1.-smoothstep(ceiling-.096,ceiling+.035,q.y));
}
void main(){
  int slot=vSlot;
  vec3 n=normalize(vN),view=normalize(vEye);
  if(dot(n,view)<0.)n=-n;
  vec3 pigment=vRGB;
  vec3 glow=vec3(0.);
  float metal=.0,rough=.71,ao=1.;
  bool lamp=slot==V_pendant||slot==MAT_Lamp||slot==MAT_Glow;
  vec3 absN=abs(n);
  bool flatFace=absN.y>.68;
  vec2 plane=flatFace?vP.xz:absN.x>.68?vP.zy:vP.xy;
  if(slot==V_print) {
    pigment=texture2D(uPrint,vUV).rgb;
    glow=.111*pigment;
  } else if(slot==V_ember||lamp) {
    float burn=.86+.131*sin(8.82*uClock+vP.z*94.)+.046*sin(16.1*uClock+vP.x*83.);
    float centre=pow(max(.0,dot(n,view)),2.83);
    glow=pigment*(slot==V_ember?(1.41+2.281*centre)*burn:.518+1.081*centre+uNight*.43);
    if(lamp)pigment*=.183;
    rough=.39;
  } else {
    int id=slot;
    if(slot==V_runner||slot==V_cover||slot==V_drape)id=MAT_Cloth;
    else if(slot==V_parquet)id=MAT_Oak;
    else if(slot==V_wallpaper)id=MAT_Cured;
    else if(slot==V_bricks)id=MAT_Fired;
    else if(slot==V_stone)id=MAT_Concrete;
    else if(slot==V_iron)id=MAT_Metal;
    else if(slot>=FINISH_COUNT)id=MAT_FineStone;
    vec4 swatch=uSwatch[id],coat=uCoat[id];
    if(swatch.a>=0.) {
      vec2 tile=vUV;
      if(slot==V_parquet)tile=plane.yx*vec2(.44,.32);
      else if(slot==V_stone)tile=plane*.32;
      else if(slot==V_wallpaper)tile=plane*.52;
      else if(slot==V_bricks)tile=plane*.35;
      else if(slot==V_runner||slot==V_cover)tile=plane*1.721;
      vec4 base=texture(uAlbedo,vec3(tile,swatch.a));
      vec4 detail=texture(uRelief,vec3(tile,swatch.a));
      vec3 grit=clamp(base.rgb/max(swatch.rgb,.003),vec3(.123),vec3(2.38));
      if(slot==V_runner||slot==V_cover)pigment=fibres(pigment,slot==V_cover);
      float wear=slot==V_parquet?.694:slot==V_bricks?.859:1.;
      pigment*=mix(vec3(1.),grit,coat.w*wear);
      rough=clamp(coat.x+.264*(detail.z-.66),.118,.96);
      metal=coat.y;
      ao*=.56+.44*base.a;
      vec2 bump=(detail.xy*2.-1.)*coat.z*.517;
      n=normalize(n+(flatFace?vec3(bump.x,0.,bump.y):absN.x>.68?vec3(0.,bump.y,bump.x):vec3(bump,0.)));
    }
    if(slot==V_parquet) {
      float course=vP.z*4.677;
      vec2 board=vec2(vP.x*.399+hash(vec2(floor(course),.177)),course);
      float joints=max(seam(course,.013),seam(board.x,.0018));
      pigment*=(.824+.296*hash(floor(board)))*(1.-.516*joints);
      rough=.403+.17*joints;
    } else if(slot==V_wallpaper) {
      vec2 repeats=plane*vec2(3.318,2.516);
      float leaf=cos(repeats.x*6.283)*cos(repeats.y*6.283);
      float flower=smoothstep(.681,.96,leaf);
      pigment*=.902+.118*leaf+.041*cos(repeats.x*12.566);
      pigment=mix(pigment,uWarm*.467,flower*.393);
    } else if(slot==V_stone) {
      vec2 tiles=plane*.819;
      float seamValue=max(seam(tiles.x,.003),seam(tiles.y,.003));
      pigment*=(.87+.14*hash(floor(tiles)))*(1.-.59*seamValue);
    }
  }
  bool upper=uRoom.w>.1&&vP.y>uRoom.w-.071;
  float base=upper?uRoom.w:0.;
  float head=(!upper&&uRoom.w>.1)?uRoom.w-.167:uRoom.y;
  vec2 st=vec2(vP.x/uRoom.x+.5,vP.z/uRoom.z);
  vec4 contact=texture2D(uContacts,clamp(st,.002,.998));
  float foot=upper?contact.g:contact.r;
  float wallGap=min(uRoom.x*.5-abs(vP.x),min(uRoom.z-vP.z,vP.z));
  float ceilAO=.702+.298*smoothstep(.0,.5,head-vP.y);
  float floorAO=.657+.343*smoothstep(.01,.389,vP.y-base);
  float sideAO=.632+.368*smoothstep(.107,.623,wallGap);
  ao*=ceilAO*floorAO*sideAO;
  bool decking=n.y>.621&&(vP.y-base<.16||slot==V_stone||slot==V_iron);
  if(decking) {
    ao*=mix(.346,1.,foot);
    float gap=dot(vToFeet.xz,vToFeet.xz);
    float shoes=exp(-gap*15.11)+.614*exp(-gap*2.32);
    ao*=1.-.419*shoes*exp(-abs(vToFeet.y)*3.1);
  }
  vec3 sun=normalize(vSun);
  vec2 win=windowLight(sun,head);
  if(decking&&win.x>.014) {
    // Two height channels share the occlusion map. Trace a short segment
    // towards the sun, giving tables and cabinets a cast shadow in a sunbeam.
    float mask=1.;
    for(int i=0;i<4;i++) {
      float reach=.274+float(i)*.394;
      vec3 q=vP+sun*reach;
      vec2 uv=st+sun.xz*reach/uRoom.xz;
      vec4 block=textureLod(uContacts,uv,0.);
      float obstacle=base+(upper?block.a:block.b)*min(8.,uRoom.y-uRoom.w);
      mask=min(mask,smoothstep(-.101,.137,q.y-obstacle));
    }
    win.x*=.141+.859*mask;
  }
  float incident=max(.0,dot(n,sun));
  vec3 light=mix(.155*uCloud,.241*uCotton,.534)*(.591+.519*uFill)*(.861+.226*n.y);
  light+=mix(uCloud,uSky,.38)*(.165+.187*max(.0,n.y))*(1.-uNight*.806)*
      (.182+exp(-max(wallGap,.0)*.55));
  light+=uSun*(.82*win.x*incident+.058*win.y)*(1.-uNight*.711);
  vec3 shine=reflect(-view,n);
  vec3 glints=uSun*win.x*pow(max(.0,dot(shine,sun)),max(7.,121.*(1.-rough)));
  if(slot==V_parquet&&shine.y>.009) {
    vec2 pane=windowLight(shine,head);
    glints+=uCloud*(pane.y*.981+pane.x*.792)*(1.-.784*uNight);
  }
  for(int i=0;i<V_LAMPS;i++) {
    vec4 bulb=uLamps[i];
    if(bulb.w==0.)break;
    if(uRoom.w>.1&&((bulb.y>uRoom.w)!=upper))continue;
    vec3 delta=bulb.xyz-vP;
    float d2=max(.042,dot(delta,delta));
    vec3 toward=delta*inversesqrt(d2);
    bool fire=bulb.w<0.;
    float pulse=fire?.877+.079*sin(9.48*uClock+bulb.x)+.048*sin(17.21*uClock+bulb.y):1.;
    vec3 flux=(fire?uFlame:mix(uWarm,uCotton,.258))*abs(bulb.w)*pulse/(.54+d2);
    light+=flux*(.088+.831*max(0.,dot(toward,n)));
    glints+=flux*pow(max(.0,dot(shine,toward)),mix(116.,11.,rough));
  }
  float edge=pow(1.-clamp(dot(n,view),0.,1.),4.);
  vec3 spec=mix(vec3(.045),pigment,metal);
  vec3 gloss=spec*(.089+.251*max(shine.y,0.)+.31*win.y)+(spec+.17*edge)*glints;
  vec3 lit=pigment*light*(1.-metal*.34)*ao+(1.-rough)*gloss+glow;
  gl_FragColor=vec4(lit,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function texture(bytes,w,h,name) {
  const map=new DataTexture(bytes,w,h,RGBAFormat,UnsignedByteType);
  map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;map.name=name;
  return map;
}
function footprint(work) {
  const {w,d,kind}=work.site;
  const edge=kind==='mill'?112:72;
  const texels=new Uint8Array(edge*edge*4);
  for(let i=0;i<texels.length;i+=4)texels[i]=texels[i+1]=255;
  const upper=work.site.levels===2?LOFT.rise:0;
  const scale=255/Math.min(8,work.site.roof-upper);
  for(const item of work.furniture) {
    if(['runner','mat','mantel'].includes(item.type))continue;
    const {x,z,y,yaw}=item;
    const side=item.w*.5,end=item.d*.5;
    const layer=upper&&y>=upper-.1?1:0;
    const height=Math.round(clamp((y+item.h-layer*upper)*scale,0,255));
    const radius=Math.max(side,end)+.57;
    const a=Math.max(0,Math.floor(((x-radius)/w+.5)*edge)),b=Math.min(edge,Math.ceil(((x+radius)/w+.5)*edge));
    const c=Math.max(0,Math.floor((z-radius)/d*edge)),e=Math.min(edge,Math.ceil((z+radius)/d*edge));
    const cos=Math.cos(yaw),sin=Math.sin(yaw);
    for(let j=c;j<e;j++)for(let i=a;i<b;i++) {
      const dx=((i+.5)/edge-.5)*w-x,dz=(j+.5)/edge*d-z;
      const px=Math.abs(dx*cos-dz*sin)-side,pz=Math.abs(dz*cos+dx*sin)-end;
      const r=Math.max(px,pz);
      const opacity=.903*Math.exp(-Math.max(0,r+.034)*7.822);
      const k=(i+j*edge)*4+layer;
      texels[k]=Math.round(texels[k]*(1-opacity));
      if(r<=0)texels[k+2]=Math.max(texels[k+2],height);
    }
  }
  return texture(texels,edge,edge,'Village · furniture contact');
}
// Four elevations occupy consecutive horizontal strips in this tiny mask.
// Red carries direct sun, green carries skylight. Mullions cast distinct bars.
function aperture(work) {
  const site=work.site;
  const cols=site.kind==='house'?192:256,rows=112;
  const ink=new Uint8Array(cols*rows*4*4);
  function opening(side,u,sill,head,width,nx,ny) {
    const span=side<2?site.w:site.d;
    const start=u-width*.5+(side<2?span*.5:0);
    const x0=Math.floor(cols*start/span),x1=Math.ceil(cols*(start+width)/span);
    const y0=Math.floor(rows*sill/site.roof),y1=Math.ceil(rows*head/site.roof);
    for(let y=Math.max(0,y0);y<Math.min(rows,y1);y++)for(let x=Math.max(0,x0);x<Math.min(cols,x1);x++) {
      const a=((x+.5)/cols*span-start)/width*nx;
      const b=((y+.5)/rows*site.roof-sill)/(head-sill)*ny;
      const cross=Math.abs(a-Math.round(a))*width/nx<.033||Math.abs(b-Math.round(b))*(head-sill)/ny<.037;
      const k=(x+cols*(side*rows+y))*4;
      ink[k]=cross?8:255;ink[k+1]=255;ink[k+3]=255;
    }
  }
  for(const window of work.windows) {
    opening(window.face.side,window.u,window.sill,window.head,window.w,
      site.kind==='mill'?5:window.w>1.664?3:2,site.kind==='mill'?5:3);
  }
  for(const entry of site.doors)opening(entry.back?1:0,entry.u,entry.height,entry.height+(site.kind==='mill'?4.1:2.38),entry.width,1,1);
  return texture(ink,cols,rows*4,'Village · glazed elevations');
}
export function workshopLight(world,work,press) {
  const {w,d,roof,levels}=work.site;
  const {state,opaque}=world.lights;
  const {uAlbedo,uRelief,uSwatch,uCoat,uNight,uClock,uSun,uSky,uCloud,uToward,uFill,uTraveller}=state;
  const defines={...opaque.defines,V_LAMPS:LAMPS};
  for(const [key,id] of Object.entries(SURFACE))defines['V_'+key]=id;
  const lights=Array.from({length:LAMPS},(_,i)=>{
    const bulb=work.lamps[i];
    return bulb?new Vector4(bulb.x,bulb.y,bulb.z,bulb.kind==='fire'?-bulb.power:bulb.power):new Vector4(0,0,0,0);
  });
  const contact=footprint(work),windows=aperture(work);
  const material=new ShaderMaterial({defines,uniforms:{
    uAlbedo,uRelief,uSwatch,uCoat,uNight,uClock,uSun,uSky,uCloud,uToward,uFill,uTraveller,
    uDesign:{value:work.style.seed%4},
    uRoom:{value:new Vector4(w,roof,d,levels===2?LOFT.rise:0)},
    uLamps:{value:lights},uWarm:{value:color('worklight')},uFlame:{value:color('wax').multiplyScalar(2.5)},
    uCotton:{value:color('quartz')},uPrint:{value:press.texture},uContacts:{value:contact},uApertures:{value:windows}
  },vertexShader:vertex,fragmentShader:fragment,side:DoubleSide});
  material.name='Village · window and firelight';
  material.addEventListener('dispose',()=>{contact.dispose();windows.dispose()});
  return material;
}
