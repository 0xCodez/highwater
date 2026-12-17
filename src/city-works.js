// The whole district shares a small shape library. Visible cohorts are compacted
// only when crossing a distance threshold or turning a corner. Reuse the existing
// world noise and tree layers for gardens instead of shipping another mesh bank.
import {
  BoxGeometry,PlaneGeometry,InstancedBufferAttribute,InstancedMesh,DynamicDrawUsage,
  Euler,Matrix4,Quaternion,Vector3,Sphere,Frustum,ShaderMaterial,DoubleSide
} from 'three';
import {color,clamp} from './field.js';
import {signAtlas,bloomAtlas,signGrid} from './city-shops.js';
import {lancet} from './city-lancets.js';

export const FINISH={alloy:0,stone:1,wood:2,cloth:3,lamp:4,glass:5,clock:6,cityPanel:7,millPanel:8,fanlight:9,sign:10,bloom:60,tree:64};
export const RANGE={knob:29,door:64,shop:104,balcony:132,terrace:211,crown:545};
const EXTRA_RADIUS=2.4;
const vertex=`
attribute vec4 finish; // linear base and finish index
varying vec3 vPoint;
varying vec3 vNormal;
flat varying vec4 vInk;
varying vec2 vTile;
varying vec2 vEdge;
flat varying vec3 vAcross; // horizontal tile tangent, in world coordinates
void main() {
  vec4 point=instanceMatrix*vec4(position,1.);
  vPoint=point.xyz;
  vNormal=normalize(mat3(instanceMatrix)*normal);
  vec3 localS=abs(normal.x)>.5?vec3(0.,0.,-normal.x):vec3(normal.z<-.5?-1.:1.,0.,0.);
  vAcross=normalize(mat3(instanceMatrix)*localS);
  vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  vec2 extent=abs(normal.x)>.5?size.zy:abs(normal.y)>.5?size.xz:size.xy;
  vTile=uv;
  vEdge=extent;
  vInk=finish;
  if(finish.w>=10.&&finish.w<60.&&normal.z<.99)vInk.w=0.;
  gl_Position=projectionMatrix*viewMatrix*point;
}
`;
const fragment=`
uniform vec3 uSun;            // direct radiance
uniform vec3 uCloud;          // cloud bank
uniform vec3 uSky;            // zenith sky colour
uniform vec3 uFog;            // haze towards the horizon
uniform vec3 uToward;         // ground to sun
uniform float uFill;          // current skylight level
uniform float uNight;         // daylight interpolation
uniform float uClock;         // elapsed seconds
uniform sampler2D uNoise;     // shared high-frequency surface noise
uniform sampler2D uSigns;     // local lettering sheet
uniform highp sampler2DArray uAlbedo; // original limestone, wood and canvas
uniform highp sampler2DArray uTrees; // shared foliage silhouettes
uniform vec3 uGilt;           // polished trim
uniform sampler2D uBloom;    // four seasonal flower boxes
uniform vec3 uPaper;          // cream fabric
varying vec3 vPoint;
varying vec3 vNormal;
flat varying vec4 vInk;
varying vec2 vTile;
varying vec2 vEdge;
flat varying vec3 vAcross; // horizontal tile tangent, in world coordinates
const float TAU=6.2831853;
${signGrid}
${lancet}
float needle(vec2 p,float angle,float reach,float width) {
  vec2 axis=vec2(sin(angle),cos(angle));
  float along=dot(axis,p);
  float away=abs(dot(p,vec2(axis.y,-axis.x)));
  return (1.-smoothstep(width,width+.012,away))*step(-.055,along)*step(along,reach);
}
vec3 clockFace(vec2 uv) {
  vec2 p=uv-.5;
  float angle=atan(p.x,p.y);
  float radius=length(p);
  if(radius>.5)discard;
  float outer=smoothstep(.428,.448,radius);
  float hours=step(.37,radius)*step(.88,cos(angle*12.));
  float minutes=step(.398,radius)*step(.81,cos(angle*60.));
  float motion=.75+uClock*TAU/3600.;
  float hands=max(needle(p,motion/12.-1.1,.26,.016),needle(p,motion,.365,.009));
  vec3 face=uPaper*(.75+.16*cos(radius*6.));
  face=mix(face,face*.038,max(max(hours,minutes),hands));
  return mix(face,uGilt*(.72+.28*sin(radius*210.)),outer);
}
void main() {
  int kind=int(vInk.w+.5);
  vec3 N=normalize(vNormal);
  vec3 eye=normalize(cameraPosition-vPoint);
  if(dot(eye,N)<0.)N=-N;
  float d=distance(vPoint,cameraPosition);
  vec2 toEdge=min(vTile,1.-vTile)*vEdge;
  float bevel=min(toEdge.x,toEdge.y);
  // Roll the highlight over a centimetre of the trim. At street level,
  // this gives the brass handrail a narrow lip without changing its hull.
  float range=1.-smoothstep(14.,43.,d);
  if(range>0.&&(kind<=2||kind==7||kind==8)){
    vec2 radius=min(vEdge*.246,vec2(kind==1?.017:.011));
    vec2 curve=(1.-smoothstep(vec2(0.),radius,toEdge))*sign(vTile-.5)*range;
    vec3 axis=cross(vNormal,vAcross);
    N=normalize(N+.91*(curve.x*vAcross+curve.y*axis));
  }
  vec3 reflected=reflect(-eye,N);
  float metal=kind==0?.7:.0;
  float sun=max(.0,dot(N,uToward));
  vec3 base=vInk.rgb;
  vec3 emit=vec3(0.);
  vec2 tile=vec2(vPoint.x+vPoint.z,vPoint.y);
  float noise=texture(uNoise,tile*.038).r;
  float weather=texture(uNoise,tile*vec2(.006,.002)).r;
  if(kind>=64) {
    vec4 leaf=texture(uTrees,vec3(vTile.x,1.-vTile.y,float(kind-64)));
    if(leaf.a<.29)discard;
    vec3 dye=pow(leaf.rgb,vec3(2.2));
    base=dye*mix(vec3(1.69),base*3.61,.23)+base*.075;
    sun=.41+.31*sun;
  } else if(kind>=60) {
    float index=float(kind-60);
    vec2 box=vec2(mod(index,2.),1.-floor(index*.5));
    vec4 blossom=texture(uBloom,(box+vTile)*.5);
    if(blossom.a<.29)discard;
    base=blossom.rgb;
    sun=.38+.31*sun;
  } else if(kind>=10) {
    float index=float(kind-10);
    base=texture(uSigns,letterpress(index,vTile)).rgb;
    emit=base*(.32+uNight*.83);
  } else if(kind==9) {
    emit=fanWindow(base,N,eye,reflected);
    base=vec3(0.);
  } else if(kind==7||kind==8) {
    vec2 inset=min(vTile,1.-vTile);
    float edge=min(inset.x,inset.y*1.65);
    vec2 centre=(vTile-.5)*vec2(1.,1.65);
    float r=length(centre);
    float angle=atan(centre.y,centre.x);
    float rays=pow(.5+.5*cos(angle*(kind==7?16.:12.)),8.);
    float fan=rays*smoothstep(.106,.135,r)*(1.-smoothstep(.274,.303,r));
    float rim=1.-smoothstep(.031,.059,edge);
    float lip=1.-smoothstep(.003,.009,abs(edge-.079));
    float pin=1.-smoothstep(.018,.031,length(inset*vec2(1.,1.65)-.037));
    float iris=1.-smoothstep(.081,.102,r);
    base*=.84+.12*noise+.18*weather;
    base=mix(base,uGilt*.54,clamp(.36*rim+.36*lip+.72*pin+fan*.35+iris*.57,0.,1.));
    metal=.5;
  } else if(kind==6) {
    base=clockFace(vTile);
    emit=base*(.16+.69*uNight);
  } else if(kind==5) {
    float facing=clamp(dot(N,eye),0.,1.);
    float shine=pow(1.-facing,3.);
    base=base*(.46+.28*weather);
    emit=mix(uSky,uCloud,clamp(reflected.y*.88,0.,1.))*(.036+.28*shine)*uFill;
  } else if(kind==4) {
    emit=base*(.85+1.56*uNight);
  } else if(kind==3) {
    float repeat=fract(vTile.x*8.);
    float band=smoothstep(.39,.42,repeat)*(1.-smoothstep(.57,.61,repeat));
    base=mix(base,uPaper,band*.78);
    base*=.91+.09*cos(repeat*6.283);
  } else if(kind==2) {
    base*=.89+.14*noise+.079*sin(vPoint.y*106.+weather*4.);
  } else {
    base*=.78+.19*weather+.15*noise;
    if(kind==1) {
      base*=.83+.17*smoothstep(.0,.044,bevel);
      if(d<126.) {
        vec2 slab=abs(N.x)>.73?vPoint.zy:abs(N.z)>.73?vPoint.xy:vPoint.xz;
        vec3 stone=texture(uAlbedo,vec3(slab*.632,float(TEX_Atrium))).rgb;
        float strata=dot(stone,vec3(.19,.63,.18));
        vec2 blocks=slab*vec2(.414,1.241);
        blocks.x+=.5*mod(floor(blocks.y),2.);
        vec2 dist=abs(fract(blocks)-.5);
        float groove=max(smoothstep(.492,.5,dist.x),smoothstep(.478,.5,dist.y));
        float shape=.55+.863*strata+.117*noise-.288*groove;
        base*=mix(shape,1.,smoothstep(68.,126.,d));
      }
    } else base+=uGilt*(1.-smoothstep(.001,.009,bevel))*.11;
  }
  float gleam=pow(max(0.,dot(reflected,uToward)),118.);
  vec3 ambient=mix(uFog,uCloud,.53+.36*N.y)*(.28+.16*N.y)*uFill;
  vec3 light=base*(ambient+uSun*.676*sun);
  light+=metal*(uSun*gleam*.52+uSky*.061*(.72+.34*N.y));
  if(range>0.&&metal>0.){
    float horizon=smoothstep(-.15,.12,reflected.y);
    float edge=pow(1.-clamp(dot(N,eye),0.,1.),3.);
    vec2 mill=vTile*vEdge;
    vec2 grain=vEdge.x>vEdge.y?mill:mill.yx;
    float polish=texture(uNoise,grain*vec2(.097,1.914)).r;
    float wear=(1.-smoothstep(.0008,.009,bevel))*polish;
    float patina=(1.-smoothstep(.05,.31,weather))*.19;
    vec3 glint=mix(uSky,uCloud,.7)*(.12+.183*edge)*horizon;
    light+=metal*range*(glint*(.074+base)+uGilt*(.19*wear+.048*polish)-base*patina);
  }
  float shade=.87+.13*smoothstep(11.,41.,vPoint.y);
  vec3 rgb=light*shade+emit;
  float scatter=exp(-d*(.000705+uNight*.00068)-.00000074*d*d);
  vec3 haze=mix(uFog,uSky,.65*smoothstep(-.12,.68,-eye.y));
  gl_FragColor=vec4(mix(haze,rgb,scatter),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function hardware(world) {
  const uniforms={...world.lights.state,uSigns:{value:signAtlas()},uPaper:{value:color('quartz')},
    uGilt:{value:color('inlay')},uBloom:{value:bloomAtlas()},
    uVerde:{value:color('lake')},uAmber:{value:color('worklight')},uLead:{value:color('pupil')}};
  const material=new ShaderMaterial({uniforms,defines:world.lights.opaque.defines,vertexShader:vertex,fragmentShader:fragment,side:DoubleSide,
      forceSinglePass:true});
  material.name='Meridian · bronze, striped canvas and stone';
  return material;
}
const registers=new Map();
function pigment(name) {
  if(!registers.has(name))registers.set(name,color(name));
  return registers.get(name);
}

function batch(world,material,geometry,label) {
  const groups=[];
  let mesh,finish,group,count=0;
  function begin(centre,radius,reach) {
    group={sphere:new Sphere(centre,radius),reach,inside:null,matrix:[],tone:[]};
    groups.push(group);
  }
  function add(matrix,name,kind) {
    const tint=pigment(name);
    matrix.toArray(group.matrix,group.matrix.length);
    group.tone.push(tint.r,tint.g,tint.b,kind);
    count++;
  }
  function build() {
    for(let i=groups.length-1;i>=0;i--) {
      const g=groups[i];
      if(!g.matrix.length) {groups.splice(i,1);continue}
      g.matrix=new Float32Array(g.matrix);
      g.tone=new Float32Array(g.tone);
    }
    mesh=new InstancedMesh(geometry,material,count);
    mesh.name=label;mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    finish=new InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(DynamicDrawUsage);
    geometry.setAttribute('finish',finish);
    world.scene.add(mesh);
  }
  function step(frustum,eye,budget) {
    let dirty=false;
    for(const g of groups) {
      const radius=g.sphere.radius+g.reach*budget;
      const inside=g.sphere.center.distanceToSquared(eye)<radius*radius&&frustum.intersectsSphere(g.sphere);
      if(g.inside!==inside){g.inside=inside;dirty=true}
    }
    if(!dirty)return mesh.count;
    let n=0;
    for(const g of groups)if(g.inside) {
      mesh.instanceMatrix.array.set(g.matrix,n*16);
      finish.array.set(g.tone,n*4);n+=g.tone.length/4;
    }
    mesh.count=n;mesh.visible=n!==0;
    if(n)for(const attr of [mesh.instanceMatrix,finish]) {
      attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true;
    }
    return n;
  }
  return {begin,add,build,step};
}

export function masonry(world) {
  const material=hardware(world);
  const boxes=batch(world,material,new BoxGeometry(),'Meridian · architectural details');
  const planes=batch(world,material,new PlaneGeometry(),'Meridian · signs, clocks, and gardens');
  const basis=new Matrix4(),local=new Matrix4(),projection=new Matrix4(),frustum=new Frustum();
  const position=new Vector3(),rotation=new Quaternion(),angles=new Euler(),size=new Vector3();
  let active=-1,centre,radius;
  function set(matrix,x,y,z,extent) {
    basis.copy(matrix);active=-1;
    centre=new Vector3(x,y,z).applyMatrix4(basis);
    radius=basis.getMaxScaleOnAxis()*extent+EXTRA_RADIUS;
  }
  function reach(distance) {
    if(distance===active)return;
    boxes.begin(centre,radius,distance);
    planes.begin(centre,radius,distance);
    active=distance;
  }
  function transform(x,y,z,w,h,d,rx,ry,rz) {
    position.set(x,y,z);size.set(w,h,d);
    rotation.setFromEuler(angles.set(rx,ry,rz,'YXZ'));
    return local.compose(position,rotation,size).premultiply(basis);
  }
  function box(name,x,y,z,w,h,d,kind=FINISH.alloy,rx=0,ry=0,rz=0) {
    boxes.add(transform(x,y,z,w,h,d,rx,ry,rz),name,kind);
  }
  function panel(name,x,y,z,w,h,kind,turn=0) {
    planes.add(transform(x,y,z,w,h,1,0,turn,0),name,kind);
  }
  function shrub(x,y,z,width,height,species) {
    panel('willow',x,y+height*.43,z,width,height,FINISH.tree+species);
    panel('leaf',x,y+height*.43,z,width,height,FINISH.tree+species+1,Math.PI*.5);
  }
  function build(stats) {
    boxes.build();planes.build();
    return function step(){
      const {camera,tuning}=world;
      projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(projection);
      const budget=clamp(tuning.detail,.38,1);
      stats.pieces=boxes.step(frustum,camera.position,budget);
      stats.plantsAndSigns=planes.step(frustum,camera.position,budget);
    };
  }
  return {set,reach,box,panel,shrub,build,signs:material.uniforms.uSigns};
}
