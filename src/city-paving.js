// The deck is the contact surface. All three wind roses, the causeway and
// the paved lanes share it, so not even the outer edge of a brass ring can
// cross a sole, a hoof or a tyre. No transparency, decals or depth bias.
import {
  DoubleSide,DynamicDrawUsage,InstancedMesh,Matrix4,PlaneGeometry,
  ShaderMaterial,UniformsLib,UniformsUtils
} from 'three';
import {color} from './field.js';

const settings={
  centre:592,             // centre of the Forum in the authored field grid
  spacing:44,             // distance between the roundels in metres
  radius:9.78,
  start:514,              // where the causeway joins the flat stone slab
  halfWidth:12.743,
};
// Entry lines of the Calder side passage, following the authored 8+8 strips.
const gallery={axis:600,offset:2.281,start:7.528,spacing:7.152,span:6.944,count:8,halfWidth:.0415,
  rise:74.92,crest:158,half:4.57};
const pavement=`
#include <common>
#include <packing>
#include <shadowmap_pars_fragment>
uniform bool receiveShadow; // the street receives the same shadow map as the quays
#include <shadowmask_pars_fragment>
uniform vec3 uSun;          // directional radiance
uniform vec3 uSky;          // zenith
uniform vec3 uCloud;        // skylight
uniform vec3 uFog;          // distant haze
uniform vec3 uToward;       // ground to sun
uniform float uFill;        // indirect illumination
uniform float uNight;       // twilight and blue hour
uniform vec3 uTraveller;    // boot level
uniform vec4 uStep;         // pace, heading, grounded, wading
uniform vec4 uPlane;        // water plane and reflection pass
uniform sampler2D uNoise;   // stable mineral grain and oxidisation
uniform highp sampler2DArray uAlbedo; // shared marble and light granite
uniform highp sampler2DArray uRelief; // corresponding normal field
uniform vec4 uLight[LAMP_COUNT];      // local lamp position and reach
uniform vec3 uPower[LAMP_COUNT];      // colour of the lamp
uniform vec3 uGreen;  // verde antico
uniform vec3 uCream;  // polished limestone
uniform vec3 uIron;   // dark slate
uniform vec3 uGold;   // old brass
uniform vec3 uGrey;   // grey road setts
uniform vec3 uTaupe;  // brown marble on the fountain and hall roundels
varying vec3 vPoint;
varying vec3 vNormalW;
varying vec4 vPigment;
const float centre=${settings.centre}.;
const float spacing=${settings.spacing}.;
const float radius=${settings.radius};
const float west=${settings.start}.;
const float curb=${settings.halfWidth};
const float runnerCentre=${gallery.axis}.;
const float runnerOffset=${gallery.offset};
const float runnerStart=${gallery.start};
const float runnerStep=${gallery.spacing};
const float runnerLength=${gallery.span};
const float runnerHalf=${gallery.halfWidth};
const float runnerEnd=${gallery.crest}.;
const float inclineStart=${gallery.rise};
const float inclineHalf=${gallery.half};
const float turn=6.2831853;
float variation(vec2 id) {
  vec3 p=fract(id.xyx*vec3(.1471,.1327,.1943));
  p+=dot(p,p.yzx+8.713);
  return fract((p.x+p.z)*p.y);
}
float ink(float edge,float aa) {
  return 1.-smoothstep(-aa,aa,edge);
}
// Repeating lead joints, measured in metres. Fade unresolved joints to
// their average coverage instead of allowing them to flicker at a distance.
float grid(float x,float period) {
  return abs(fract(x/period+.5)-.5)*period;
}
float degree(float unit,float radius,float count) {
  return grid(unit,1./count)*turn*radius;
}
float ring(float r,float middle,float width) {
  return abs(r-middle)-width;
}
// Convert the compass to local polar coordinates. A wide dark bed at each
// bearing holds a two-tone brass point with a pale stone shadow on one side.
vec3 roundel(vec2 p,float r,float place,float aa,out float gold,out float joint) {
  float unit=atan(p.y,p.x+.000001)/turn;
  float wedge=fract(unit*8.+.5)-.5;
  float sector=r*turn*abs(wedge)/8.;
  float inner=degree(unit,r,16.);
  float halfWind=mod(floor(unit*16.+.5),2.);
  float reach=mix(6.84,5.11,halfWind);
  float ray=max(max(2.158-r,r-reach),inner-.405*(reach-r)/(reach-2.158));
  float centreMark=max(r-1.386,sector-.163*(1.386-r));
  float compass=min(ray,centreMark);
  float track=min(min(ring(r,1.904,.044),ring(r,2.162,.055)),min(ring(r,7.22,.051),ring(r,8.8,.067)));
  track=min(track,min(ring(r,9.47,.046),ring(r,.322,.035)));
  track=min(track,ring(r,radius-.048,.042));
  float ticks=max(max(7.26-r,r-8.76),degree(unit,r,64.)-.047);
  float shortTicks=max(max(8.25-r,r-8.74),degree(unit,r,128.)-.024);
  float detail=1.-smoothstep(.031,.138,aa);
  float wire=min(min(track,compass),min(ticks,shortTicks));
  float outer=ink(abs(r-9.15)-.317,aa);
  float belt=ink(abs(r-2.032)-.115,aa);
  float chapter=ink(abs(r-8.02)-.796,aa);
  float bead=abs(r-9.134)+.91*degree(unit,r,48.)-.149;
  wire=min(wire,bead);
  float inset=ink(wire-.032,aa);
  gold=ink(wire,aa);
  float spoke=ink(compass,aa);
  float direction=step(.5,fract(unit*(r<1.79?8.:16.)+.5));
  gold*=1.-.45*direction*spoke-.24*ink(ticks,aa);
  float rings=floor((r-2.159)/1.266);
  float pieces=r<2.159?8.:r<4.69?16.:32.;
  float offset=mod(rings,2.)*.5;
  vec2 slab=vec2(rings,floor(unit*pieces+offset));
  float cut=min(grid(r-2.159,1.266),degree(unit+offset/pieces,r,pieces));
  joint=cut+step(r,.327);
  vec3 field=abs(place)<.5?uGreen:uTaupe;
  vec3 stone=field*(.852+.219*variation(slab));
  stone=mix(stone,uIron,.71*outer+.49*belt+.29*chapter);
  stone=mix(stone,uCream*.547,spoke*direction*.95);
  stone*=1.-.59*detail*(inset-ink(wire,aa));
  return stone;
}
void main() {
  if(uPlane.z>.5&&vPoint.y<=uPlane.x+.012)discard;
  vec2 p=vPoint.xz;
  vec3 N=normalize(vNormalW);
  vec3 toEye=cameraPosition-vPoint;
  float dist=length(toEye);
  vec3 eye=normalize(toEye);
  if(dot(eye,N)<0.)N=-N;
  float aa=clamp(.49*max(length(dFdx(p)),length(dFdy(p))),.00093,.21);
  float detail=1.-smoothstep(16.,44.,dist);
  vec2 local=p-vec2(centre,0.);
  float id=clamp(floor(local.x/spacing+.5),-1.,1.);
  vec2 centreline=local-vec2(id*spacing,0.);
  float r=length(centreline);
  bool bridge=p.x<west;
  bool incline=p.y>=inclineStart&&abs(p.x-runnerCentre)<=inclineHalf+.003;
  bool plaza=abs(p.y)<curb||bridge||incline;
  vec3 stone;
  float gold=0.,joint=1.,band=0.;
  if(r<radius&&N.y>.71) {
    stone=roundel(centreline,r,id,aa,gold,joint);
  } else if(N.y>.71) {
    vec2 tile=plaza?vec2(1.667,1.159):vec2(.68,.456);
    vec2 field=vec2(p.x-west,p.y)/tile;
    if(incline)field=vec2(p.y-inclineStart,p.x-runnerCentre)/tile;
    field.x+=.5*mod(floor(field.y),2.);
    float tint=variation(floor(field));
    vec2 grout=(.5-abs(fract(field)-.5))*tile;
    joint=min(grout.x,grout.y);
    float dark=mod(floor(p.y/2.318),2.);
    stone=plaza?uCream*(.78+.125*tint+.08*dark):uGrey*(.73+.35*tint);
    if(incline) {
      float margin=inclineHalf-abs(p.x-runnerCentre);
      float seam=grid(p.y-inclineStart,6.668);
      band=max(ink(margin-.348,aa),ink(seam-.034,aa));
      stone=mix(stone,uIron,band*.836);
      gold=ink(min(abs(margin-.292)-.024,abs(margin-.416)-.018),aa);
    } else if(plaza) {
      float ribbon=bridge?abs(abs(p.y)-7.934):grid(p.y+1.159,4.636);
      float transom=grid(p.x-west,6.668);
      float shoulder=abs(p.y);
      float outside=ink(abs(shoulder-(curb-.253))-.249,aa);
      float width=min(abs(shoulder-(curb-.132))-.026,ribbon-.032);
      width=min(width,abs(ribbon-.081)-.008);
      band=max(ink(transom-.035,aa),outside);
      stone=mix(stone,uIron,band*.91);
      stone*=1.-.47*(ink(width-.018,aa)-ink(width,aa));
      gold=ink(width,aa);
    }
  } else {
    stone=vPigment.rgb;
  }
  // The narrow pair of guide strips from the open plaza to the south
  // gallery are let into the same slab, even before that district streams.
  float sideRun=p.y-runnerStart;
  if(sideRun>=0.&&p.y<runnerEnd) {
    float u=abs(abs(p.x-runnerCentre)-runnerOffset);
    float v=mod(sideRun,runnerStep);
    float edge=max(u-runnerHalf,abs(v-.5*runnerLength)-.5*runnerLength);
    float insert=ink(edge,aa);
    stone*=1.-.43*(ink(edge-.019,aa)-insert);
    gold=max(gold,insert);
  }
  vec2 marble=mat2(.316,.211,-.134,.425)*local;
  vec3 texturePoint=vec3(marble,float(TEX_Atrium));
  vec3 veins=texture(uAlbedo,texturePoint).rgb;
  float cloud=dot(veins,vec3(.276,.546,.178));
  vec2 wash=length(centreline)<radius?centreline:local;
  float stain=texture(uNoise,wash*vec2(.0136,.0062)).r;
  float grain=texture(uNoise,local*.276).r;
  float rough=texture(uNoise,local*.074).r;
  float high=1.-smoothstep(.012,.082,aa);
  float patina=1.-smoothstep(.247,.456,stain+.119*(rough-.5));
  float seams=ink(joint-.0052-(rough-.5)*.006,aa)*high;
  float bevel=(ink(joint-.018,aa)-seams)*high;
  float fleck=smoothstep(.737,.96,grain)*detail;
  vec2 ripple=texture(uRelief,texturePoint).xy*2.-1.;
  if(detail>0.) {
    vec2 chips=texture(uRelief,vec3(local*.931,float(TEX_Grit))).xy*2.-1.;
    ripple+=chips*(plaza?.21:.55);
    stone*=1.+.159*(grain-.5)*detail-.167*fleck;
  }
  stone*=clamp(.211+1.418*cloud+.129*stain+.124*rough,.408,1.37);
  stone*=1.-.674*seams-.165*bevel-.119*patina;
  vec3 brass=mix(uGold,uGreen,.46*patina)*(.772+.213*rough+.19*grain);
  vec3 pigment=mix(stone,brass,gold);
  float relief=dot(pigment,vec3(.043,.067,.031))+.025*gold-.038*seams;
  // A shallow screen-space bump for chipped edges and burnished inlays.
  vec3 tangent=cross(dFdy(vPoint),N),across=cross(N,dFdx(vPoint));
  vec3 gradient=tangent*dFdx(relief)+across*dFdy(relief);
  float area=max(.000001,abs(dot(dFdx(vPoint),tangent)));
  N=normalize(N+vec3(ripple.x,0.,ripple.y)*(.086+.097*detail)-clamp(.067*gradient/area,-.25,.25)*detail);
  vec3 ray=reflect(-eye,N);
  float sun=max(0.,dot(N,uToward));
  float shadow=getShadowMask();
  float sheen=pow(1.-clamp(dot(N,eye),0.,1.),3.);
  float gleam=pow(max(0.,dot(ray,uToward)),mix(54.,104.,gold));
  vec3 sky=mix(uFog,uSky,smoothstep(.0,.64,ray.y));
  vec3 irradiance=mix(uFog,uCloud,.67)*uFill*.54+uSun*sun*shadow*.74;
  vec3 glint=(sky*(.022+.127*sheen)+uSun*gleam*shadow*.245)*(.73+.32*rough);
  glint+=gold*uGold*((.121+.248*sheen)*uFill+.77*gleam*shadow);
  if(dist<44.) {
    for(int i=0;i<LAMP_COUNT;i++) {
      vec3 delta=uLight[i].xyz-vPoint;
      float d=length(delta);
      float att=max(0.,1.-d/max(.1,uLight[i].w));
      vec3 from=delta/max(.0001,d);
      vec3 energy=uPower[i]*att*att*(.27+uNight);
      irradiance+=energy*max(0.,dot(from,N));
      glint+=energy*pow(max(.0,dot(from,ray)),37.)*(.165+.485*gold);
    }
  }
  float boot=length((p-uTraveller.xz)*vec2(1.02,.938));
  float contact=(1.-smoothstep(.071,.626,boot))*(1.-smoothstep(.04,.63,abs(vPoint.y-uTraveller.y)))*uStep.z;
  vec3 rgb=(pigment*irradiance+glint*(1.-.753*seams))*(1.-.61*contact);
  float scatter=exp(-dist*(.000705+uNight*.00068)-.00000074*dist*dist);
  gl_FragColor=vec4(mix(uFog,rgb,scatter),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;


// A soft, contact-sized occlusion under the nearby crowd remains legible on
// the low shadow preset. One draw, no new shadow maps or render targets.
const contactVertex=`
uniform vec4 uPlane; // the mirrored pass deliberately omits pedestrians
varying vec2 outline;
void main() {
  outline=uv*2.-1.;
  if(uPlane.z>.5){gl_Position=vec4(2.,2.,2.,1.);return;}
  gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
}
`;
const contactFragment=`
varying vec2 outline;
void main() {
  float r=dot(outline,outline);
  float shade=(1.-smoothstep(.0,.96,r))*(.134+.243*exp(-r*5.6));
  gl_FragColor=vec4(vec3(0.),shade);
}
`;
const FOOT_LIMIT=42;
const SHADE_RANGE=38;
function contactShades(world,level) {
  const material=new ShaderMaterial({
    vertexShader:contactVertex,fragmentShader:contactFragment,transparent:true,
    uniforms:{uPlane:world.lights.state.uPlane},
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  });
  const shadows=new InstancedMesh(new PlaneGeometry(1.236,1.118).rotateX(-Math.PI*.5),material,FOOT_LIMIT);
  shadows.name='Forum · contact beneath the crowd';
  shadows.instanceMatrix.setUsage(DynamicDrawUsage);
  shadows.frustumCulled=false;
  shadows.visible=false;
  world.scene.add(shadows);
  const pose=new Matrix4();
  return ()=>{
    const eye=world.camera.position;
    let count=0;
    if(eye.x>settings.start-SHADE_RANGE&&eye.x<678+SHADE_RANGE&&Math.abs(eye.z)<76+SHADE_RANGE) {
      for(const person of world.cast.people) {
        const rig=person.rig.model;
        if(!rig.visible)continue;
        const p=rig.position;
        if(Math.abs(p.y-level)>.035||p.x<settings.start||p.x>678||Math.abs(p.z)>75.5)continue;
        if(eye.distanceToSquared(p)>SHADE_RANGE*SHADE_RANGE)continue;
        shadows.setMatrixAt(count++,pose.makeTranslation(p.x,level+.001,p.z));
        if(count===FOOT_LIMIT)break;
      }
    }
    shadows.count=count;
    shadows.visible=count!==0;
    if(count) {
      shadows.instanceMatrix.clearUpdateRanges();
      shadows.instanceMatrix.addUpdateRange(0,count*16);
      shadows.instanceMatrix.needsUpdate=true;
    }
  };
}

// GalleryTooth also contains the real safety railings farther south. Seat
// only the sixteen trim bars in the quays. The visible geometry and collision
// use the same position buffer. Moving them vertically preserves the XZ grid.
function galleryBed(scenery,level) {
  const brass=scenery.slots.indexOf('Brass');
  let count=-1,seated=false;
  return ()=>{
    if(seated||count===scenery.rows.length)return;
    count=scenery.rows.length;
    const galleryRow=scenery.rows.find(row=>row.key==='GalleryTooth');
    if(!galleryRow)return; // streamed on first approach from another district
    const limit=gallery.start+gallery.spacing*gallery.count;
    for(const mesh of galleryRow.models) {
      const {position,materialId}=mesh.geometry.attributes;
      for(let i=0;i<position.count;i++) {
        if(materialId.getX(i)!==brass)continue;
        const x=position.getX(i),z=position.getZ(i),y=position.getY(i);
        if(z<gallery.start-.011||z>limit||y<level+.024||y>level+.106)continue;
        if(Math.abs(Math.abs(x-gallery.axis)-gallery.offset)>gallery.halfWidth+.003)continue;
        position.setY(i,y-.109);
      }
      position.needsUpdate=true;
    }
    seated=true;
  };
}

export function promenade(world) {
  const {scenery,lights}=world;
  const ground=scenery.rows.find(r=>r.key==='Quays');
  const art=scenery.rows.find(r=>r.key==='PavementArt');
  if(!ground||!art)return ()=>{};
  const shared=lights.opaque;
  const swatches={uGreen:'patina',uCream:'facade',uIron:'smoked',uGold:'inlay',uGrey:'granite',uTaupe:'pavement'};
  const uniforms={...UniformsUtils.clone(UniformsLib.lights),...lights.state};
  for(const [key,token] of Object.entries(swatches))uniforms[key]={value:color(token)};
  const street=new ShaderMaterial({
    uniforms,lights:true,side:DoubleSide,defines:shared.defines,forceSinglePass:true,
    vertexShader:shared.vertexShader,fragmentShader:pavement
  });
  street.name='Forum · limestone, verde antico and inset brass';
  const incline=scenery.rows.find(row=>row.key==='SidePassage');
  for(const model of ground.models)model.material[0]=street;
  if(incline)for(const model of incline.models)model.material[0]=street;
  art.disabled=true;
  const level=ground.models[0].geometry.boundingBox.max.y;
  const supports=galleryBed(scenery,level);
  const contact=contactShades(world,level);
  supports();
  return ()=>{supports();contact()};
}
