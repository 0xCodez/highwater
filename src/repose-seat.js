import {
  BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, CylinderGeometry,
  DataTexture, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial,
  PlaneGeometry, RepeatWrapping, ShaderMaterial, SphereGeometry, TubeGeometry, Vector3
} from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {clamp,color,fromField,mulberry32,TAU} from './field.js';

export const SEATS=[
  [599.15,6.76],[599.15,-6.76],
  [627,10.25],[627,-10.25],[642,10.25],[642,-10.25]
];
export const FLOOR=12.617;
const SEAT_TOP=.449;
const HALL={width:2.50,front:.334,rear:-.348,arms:1.128};
const NEAR=18,FAR=62;
const point=(...xyz)=>new Vector3(...xyz);
const sides=[-1,1];

// One tile contains lengthwise growth rings with an occasional knot, the
// highlights of worn fibres and the grain of sand casting. No external maps.
function veneers() {
  const width=512,height=128,rng=mulberry32(5613509);
  const grain=new Uint8Array(width*height*4);
  const rows=Array.from({length:height},()=>rng());
  for(let j=0;j<height;j++)for(let i=0;i<width;i++) {
    const u=i/width,v=j/height;
    const bend=Math.sin(u*TAU+.36*Math.sin(v*TAU));
    const swirl=Math.sin(u*2*TAU+v*TAU);
    const delta=u-.67,across=v-.432;
    const hollow=Math.exp(-168*delta*delta-76*across*across);
    const y=v+.034*bend+.011*swirl+.091*hollow;
    const ring=.5+.5*Math.sin(y*TAU*10+1.806*Math.sin(TAU*y*3));
    const fine=rows[Math.floor(y*height+height)%height];
    const mark=.38+.226*ring+.192*fine+.133*rng()-.363*hollow;
    const k=(j*width+i)*4;
    grain[k]=Math.round(255*clamp(mark));
    grain[k+1]=Math.floor(256*rng());
    grain[k+2]=Math.round(255*clamp(.851*ring+.149*fine));
    grain[k+3]=255;
  }
  const map=new DataTexture(grain,width,height);
  map.wrapS=map.wrapT=RepeatWrapping;
  map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}
const joineryVertex=`
uniform vec3 pressure;      // Occupied XZ and contact intensity.
varying vec3 vContact;      // Local offset from the occupied seat, and weight.
attribute vec3 coating;     // Roughness, metalness, and a wood mask.
varying vec3 vCoating;      // Material settings shared by both LODs.
varying vec2 vSaw;          // Surface coordinates in the slat's frame.
`;
const joineryFragment=`
varying vec3 vContact;
uniform sampler2D timber;   // Ring pattern, fine grain and pore mask.
varying vec3 vCoating;
varying vec2 vSaw;
`;
function surface(occupancy) {
  const finish=new MeshStandardMaterial({vertexColors:true,roughness:.51});
  const grain=veneers();
  finish.customProgramCacheKey=()=>'highwater-bench-joinery';
  finish.onBeforeCompile=shader=>{
    shader.uniforms.timber={value:grain};
    shader.uniforms.pressure={value:occupancy};
    shader.vertexShader=joineryVertex+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vec2 xz=(modelMatrix*instanceMatrix*vec4(position,1.)).xz;
        vContact=vec3(xz-pressure.xy,pressure.z);
        vCoating=coating; vSaw=uv;`);
    shader.fragmentShader=joineryFragment+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 veneer=texture2D(timber,vSaw).rgb;
        float wear=veneer.g-.5;
        float growth=veneer.r-.637;
        diffuseColor.rgb*=1.+.087*wear+vCoating.z*(growth*.939+wear*.081);
        diffuseColor.gb*=1.+vCoating.z*growth*.224;
        float gap=length(vContact.xy*vec2(1.13,.57));
        diffuseColor.rgb*=1.-.547*vContact.z*(1.-smoothstep(.081,.42,gap));`)
      .replace('#include <roughnessmap_fragment>',
        'float roughnessFactor=vCoating.x+wear*.082+vCoating.z*(veneer.b-.5)*.094;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=vCoating.y;');
  };
  return finish;
}

// Pack all opaque parts into one instance batch per detail level. A new
// length of wood gets a different cut from the common, seamless grain tile.
function bench(detail) {
  const rng=mulberry32(855412);
  const vertices=[],normals=[],indices=[],uv=[],colours=[],coating=[];
  const timber={base:color('mill').lerp(color('wax'),.51),rough:.436,metal:.018,wood:1};
  const heartwood={...timber,base:color('hide').lerp(color('seam'),.46)};
  const paint={base:color('smoked').lerp(color('lake'),.291).multiplyScalar(.615),rough:.392,metal:.417};
  const iron={base:color('coal').lerp(color('pine'),.441),rough:.594,metal:.511};
  const brass={base:color('inlay').lerp(color('straw'),.191).multiplyScalar(1.146),rough:.283,metal:.716};
  const antique={base:color('bronze').lerp(color('tarnish'),.235),rough:.416,metal:.592};
  const seal={base:color('lake').lerp(color('inlet'),.216),rough:.301,metal:.318};
  function batch(part,finish,place=null,angle=0,grain=null) {
    const start=vertices.length/3;
    const {position,normal}=part.attributes;
    const {base,rough,metal,wood}=finish;
    const c=Math.cos(angle),s=Math.sin(angle);
    for(let i=0;i<position.count;i++) {
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      const px=x+(place?.[0]??0),py=y*c-z*s+(place?.[1]??0),pz=z*c+y*s+(place?.[2]??0);
      vertices.push(px,py,pz);
      const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
      normals.push(nx,ny*c-nz*s,nz*c+ny*s);
      let shade=.846+.154*clamp(py*1.93);
      if(grain) {
        // Dark at the iron mounts and below each rounded lip. The narrow
        // end-grain is cut across the lengthwise fibre.
        const across=grain.back?y:z;
        const edge=Math.abs(across)/grain.half;
        shade*=grain.tint*(1-.106*edge*edge-.166*(1-clamp(Math.abs(Math.abs(x)-1.062)*18)));
        uv.push((x+(grain.back?z:y)*.542)*.373+grain.seed,across*5.7+grain.seed*.65);
      } else uv.push(px+.71*pz,py-.35*pz);
      colours.push(base.r*shade,base.g*shade,base.b*shade);
      coating.push(rough,metal,wood??0);
    }
    const list=part.index;
    for(let i=0;i<(list?.count??position.count);i++)indices.push(start+(list?list.getX(i):i));
  }
  function beam(finish,size,at,angle=0,bevel=.006,grain=null) {
    const part=detail&&bevel>0?new RoundedBoxGeometry(...size,1,bevel):new BoxGeometry(...size);
    batch(part,finish,at,angle,grain);
  }
  function pipe(finish,points,radius,steps=10,sides=7) {
    const path=new CatmullRomCurve3(points.map(coords=>point(...coords)));
    const part=new TubeGeometry(path,detail?steps:Math.max(2,Math.floor(steps*.417)),radius,detail?sides:4);
    batch(part,finish);
  }
  function dome(finish,at,wide,tall,depth,segments=9) {
    const cap=new SphereGeometry(1,segments,detail?5:3).scale(wide,tall,depth);
    batch(cap,finish,at);
  }
  function coin(finish,at,radius,length,axis=0) {
    const disc=new CylinderGeometry(radius,radius,length,detail?18:8);
    if(axis===1)disc.rotateX(Math.PI*.5);
    if(axis===2)disc.rotateZ(Math.PI*.5);
    batch(disc,finish,at);
  }
  const straps=[-1.062,0,1.062];
  const boardLength=2.474;
  for(let i=0;i<8;i++) {
    const z=-.157+i*.065;
    const top=SEAT_TOP+.008*Math.sin((i-2)*.621)-.019*(i===7?1:0);
    const angle=i===7?.34:i===6?.105:i<3?-.052:0;
    const sample={half:.0298,tint:.902+.21*rng(),seed:rng()*4};
    beam(timber,[boardLength,.041,.0596],[0,top-.0205,z],angle,.006, sample);
    if(detail)for(const x of straps)dome(antique,[x,top-.0009,z],.0072,.0038,.0072,6);
  }
  // Canted back boards pick up the shape of the arch behind the Forum.
  for(let i=0;i<5;i++) {
    const y=.575+i*.093,z=-.19-.02*i;
    const sample={back:true,half:.0431,tint:.917+.17*rng(),seed:rng()*3.82};
    beam(timber,[boardLength,.0862,.0345],[0,y,z],-.207,.0057,sample);
    if(detail)for(const x of straps) {
      dome(antique,[x,y+.002,z+.0155],.0091,.0091,.0054,8);
      beam(iron,[.0095,.00196,.0011],[x,y+.002,z+.0211],0,0);
    }
  }
  beam(heartwood,[HALL.width,.062,.064],[0,1.014,-.293],-.132,.012);
  beam(brass,[2.487,.0071,.0071],[0,1.003,-.257],0,0);
  beam(heartwood,[2.413,.057,.047],[0,.394,.266],.063,.005);
  beam(antique,[2.414,.008,.01],[0,.386,.29],0,0);
  beam(paint,[2.159,.041,.042],[0,.186,-.089],0,.004);
  for(const x of straps) {
    beam(paint,[.059,.041,.526],[x,.395,.052],0,.004);
    pipe(paint,[[x,.386,-.157],[x,.514,-.202],[x,.717,-.249],[x,1.014,-.321]],.023,7);
    if(detail)pipe(brass,[[x,.366,-.179],[x,.55,-.237],[x,.789,-.287],[x,.986,-.34]],.0043,8,5);
    for(const sign of sides) {
      const foot=.245*sign;
      beam(iron,[.114,.025,.125],[x,.0126,foot],0,.008);
      beam(antique,[.085,.015,.1],[x,.032,foot],0,.005);
      pipe(paint,[[x,.032,foot],[x,.134,sign*.207],[x,.281,sign*.135],[x,.383,sign*.218]],.032,9);
      if(detail) {
        pipe(antique,[[x+.026,.053,foot],[x+.029,.205,sign*.162],[x+.029,.282,sign*.139],[x+.026,.365,sign*.21]],.006,8,6);
        for(const side of sides)dome(brass,[x+.038*side,.026,foot],.0053,.0039,.0053,6);
      }
    }
    pipe(iron,[[x,.209,-.17],[x,.317,-.111],[x,.333,.044],[x,.284,.122],[x,.222,.162]],.018,11);
    if(detail)coin(antique,[x,.279,-.048],.022,.044,2);
  }
  for(const side of sides) {
    const x=HALL.arms*side;
    pipe(paint,[[x,.406,-.131],[x,.587,-.189],[x,.722,-.222]],.034,8);
    pipe(paint,[[x,.41,.196],[x,.459,.227],[x,.583,.281],[x,.651,.233],[x,.691,.143],[x,.706,-.033],[x,.71,-.211]],.031,18,9);
    if(detail) {
      const outer=x+side*.025;
      pipe(brass,[[outer,.453,.222],[outer,.567,.282],[outer,.652,.239],
        [outer,.687,.14],[outer,.705,-.026],[outer,.713,-.207]],.0073,16);
      pipe(antique,[[x,.428,-.102],[x,.559,-.071],[x,.609,.03],[x,.562,.138],
        [x,.516,.093],[x,.541,.046]],.012,20);
      dome(brass,[x,.543,.045],.02,.018,.018);
      coin(antique,[x,.57,.27],.033,.07,2);
      coin(brass,[outer+side*.012,.57,.27],.02,.004,2);
    }
    pipe(heartwood,[[x,.695,.181],[x,.733,.029],[x,.738,-.19]],.031,11);
    dome(antique,[x,.694,.177],.032,.032,.034);
    dome(brass,[x,.738,-.19],.031,.031,.027);
    coin(antique,[side*1.215,1.022,-.293],.033,.072);
    dome(brass,[side*1.215,1.063,-.293],.022,.025,.022);
  }
  // An enamel and brass compass is inlaid over the top rail, well above
  // the backpack. Its points repeat the eight-way pattern in the paving.
  coin(antique,[0,.983,-.246],.066,.02,1);
  coin(brass,[0,.983,-.235],.057,.01,1);
  coin(seal,[0,.983,-.228],.049,.007,1);
  if(detail) {
    for(let i=0;i<8;i++) {
      const angle=TAU*i/8;
      const ray=.039-(i%2)*.014;
      const part=new CylinderGeometry(.0007,.0081,ray,4);
      part.rotateZ(angle);
      batch(part,brass,[-Math.sin(angle)*ray*.5,.983+Math.cos(angle)*ray*.5,-.222]);
    }
    dome(brass,[0,.983,-.219],.009,.009,.006);
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(vertices),3));
  geometry.setAttribute('normal',new BufferAttribute(new Float32Array(normals),3));
  geometry.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));
  geometry.setAttribute('color',new BufferAttribute(new Float32Array(colours),3));
  geometry.setAttribute('coating',new BufferAttribute(new Float32Array(coating),3));
  geometry.setIndex(indices);
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return geometry;
}

// One near-field pass for the contact beneath all six cast feet. This stays
// subtle in daylight and anchors the ironwork on devices without shadow maps.
function beneath(world) {
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    uniforms:{ink:{value:color('pupil')},plane:world.lights.state.uPlane},
    vertexShader:`
      uniform vec4 plane;    // Exclude floor marks from the water reflection.
      varying vec2 offset;
      void main(){
        offset=position.xz;
        if(plane.z>.5){gl_Position=vec4(2.,2.,2.,1.);return;}
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec3 ink;      // Darkened floor contact.
      varying vec2 offset;
      void main(){
        vec2 p=abs(offset);
        vec2 delta=vec2(min(p.x,abs(p.x-1.062)),abs(p.y-.245));
        float foot=1.-smoothstep(.041,.127,length(delta));
        vec2 under=vec2(max(0.,p.x-.872),p.y);
        float seat=1.-smoothstep(.027,.371,length(under));
        gl_FragColor=vec4(ink,.168*seat+.443*foot);
        #include <colorspace_fragment>
      }`
  });
  const plate=new PlaneGeometry(HALL.width,.746).rotateX(-Math.PI*.5).translate(0,.001,0);
  const shadow=new InstancedMesh(plate,material,SEATS.length);
  shadow.name='Meridian · bench contact';
  shadow.visible=false;
  shadow.frustumCulled=false;
  world.scene.add(shadow);
  return shadow;
}

// Shared collision hull. The top is a standable surface at the actual seat
// height, with a separate back and two armrests. The aisle stays open.
function shell(slot) {
  const positions=[],faces=[];
  function solid(size,at) {
    const box=new BoxGeometry(...size).translate(...at);
    const start=positions.length/3;
    positions.push(...box.attributes.position.array);
    for(const id of box.index.array)faces.push(start+id);
  }
  solid([HALL.width,SEAT_TOP-.024,HALL.front+.226],[0,(SEAT_TOP+.024)/2,(HALL.front-.226)/2]);
  solid([HALL.width,.617,-HALL.rear-.193],[0,.734,(HALL.rear-.193)/2]);
  for(const side of sides)solid([.063,.299,.507],[HALL.arms*side,.595,.036]);
  const hull=new BufferGeometry();
  hull.setAttribute('position',new BufferAttribute(new Float32Array(positions),3));
  hull.setAttribute('materialId',new BufferAttribute(new Uint8Array(positions.length/3).fill(slot),1));
  hull.setIndex(faces);hull.computeBoundingBox();
  return hull;
}
export function seating(world) {
  const {scene,scenery}=world;
  const placements=SEATS.flatMap(([x,z])=>[x,z,FLOOR,z>0?180:0,1,1,1,0,0]);
  const row={key:'ForumBench',floor:true,n:SEATS.length,placements};
  const wood=Math.max(0,scenery.slots.indexOf('Wood'));
  scenery.contact.register(row,shell(wood));
  const matrices=SEATS.map((_,i)=>fromField(placements,9*i));
  const occupancy=point(0,0,0),material=surface(occupancy);
  const shadow=beneath(world);
  const groups=[false,true].map(detail=>{
    const group=new InstancedMesh(bench(detail),material,SEATS.length);
    group.name=detail?'Meridian · joinery':'Meridian · seating';
    group.receiveShadow=true;
    group.frustumCulled=false;
    group.visible=false;
    scene.add(group);
    return group;
  });
  const selection=new Int8Array(SEATS.length).fill(-1);
  const last=point(Infinity,0,Infinity);
  return function update(x,z,weight) {
    occupancy.set(x,z,weight);
    const at=world.actor.pos;
    groups[1].castShadow=world.tuning.shadows;
    if(last.distanceToSquared(at)<.23)return;
    last.copy(at);
    let changed=false;
    for(let i=0;i<SEATS.length;i++) {
      const [x,z]=SEATS[i];
      const distance=(at.x-x)**2+(at.z-z)**2+(at.y-FLOOR)**2;
      const next=distance>FAR*FAR?-1:distance<NEAR*NEAR?1:0;
      changed ||= selection[i]!==next;
      selection[i]=next;
    }
    if(!changed)return;
    for(let lod=0;lod<groups.length;lod++) {
      const batch=groups[lod];
      let count=0;
      for(let i=0;i<selection.length;i++)if(selection[i]===lod)batch.setMatrixAt(count++,matrices[i]);
      batch.count=count;
      batch.visible=count>0;
      batch.instanceMatrix.needsUpdate=true;
    }
    shadow.count=groups[1].count;
    shadow.visible=shadow.count>0;
    shadow.instanceMatrix.copyArray(groups[1].instanceMatrix.array);
    shadow.instanceMatrix.needsUpdate=true;
  };
}
