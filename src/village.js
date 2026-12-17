// The Lower Works. Rebuild after scenery.prepare and the city station pass.
// Calling code skips the original sealed contact rows via replacesVillage.
import {Group,Mesh,Vector3} from 'three';
import {smooth} from './field.js';
import {setUpSites,publicSites} from './village-plan.js';
import {Draft,Foundations} from './village-geometry.js';
import {prepareBank,house,industry,colours} from './village-build.js';
import {layout} from './village-layout.js';
import {printShop} from './village-print.js';
import {workshopLight} from './village-finish.js';
import {facade} from './village-facade.js';
import {familiar} from './village-kept.js';
import {room,hangings} from './village-rooms.js';
import {goods} from './village-provisions.js';
import {machine,rafters,drive} from './village-works.js';
export {replacesVillage} from './village-plan.js';

const CELL=23;
const BANDS=[
  {name:'Street joinery',radius:36,minimum:17,release:61},
  {name:'Fitted rooms',radius:15,minimum:9,release:32},
  {name:'Provisions',radius:7.5,minimum:4.6,release:15}
];
const RENDER={shadow:26,horizon:710,queue:3,initial:9};
const square=v=>v*v;
function byteCount(geometry) {
  let bytes=geometry.index.array.byteLength;
  for(const attr of Object.values(geometry.attributes))bytes+=attr.array.byteLength;
  return bytes;
}
function buildWork(site,scenery) {
  const {slots}=scenery;
  const work={site,slots,panels:[],windows:[],decks:[],colours:colours(site),
    layers:[],distance:Infinity};
  if(site.kind!=='kept') {
    work.hull=new Foundations(site,scenery);
    work.shell=new Draft(slots);work.glazing=new Draft(slots);
    if(site.kind==='house')house(work);else industry(work);
    layout(work);
  }
  return work;
}
function consolidate(work,batches) {
  const {x,z,basis}=work.site;
  const key=Math.floor(x/CELL)+' '+Math.floor(z/CELL);
  let batch=batches.get(key);
  if(!batch) {
    batch={body:new Draft(work.slots),glass:new Draft(work.slots)};
    batches.set(key,batch);
  }
  const m=basis.elements;
  const yaw=Math.atan2(m[8],m[0]);
  batch.body.put(work.shell,m[12],m[13],m[14],yaw);
  batch.glass.put(work.glazing,m[12],m[13],m[14],yaw);
  const count=work.hull.attach();
  work.shell=work.glazing=work.hull=null;
  return count;
}
function metrics(works) {
  return {structures:works.length,converted:works.filter(work=>work.site.kind!=='kept').length,
    openings:works.reduce((count,work)=>count+work.site.doors.length,0),
    staircases:works.filter(work=>work.site.stair).length,shops:works.filter(work=>work.site.trade).length,
    furnishings:works.reduce((count,work)=>count+(work.furniture?.length??0),0),
    lamps:works.reduce((count,work)=>count+(work.lamps?.length??0),0),
    contactTriangles:0,shellTriangles:0,triangles:0,bytes:0,meshes:0,
    cached:[0,0,0],visible:[0,0,0],waiting:0,builds:0};
}

export function village(world) {
  const scenery=world.scenery;
  const stage=new Group();
  stage.name='Lower Works · village';
  world.scene.add(stage);
  const sites=[...setUpSites(scenery.rows),...publicSites(scenery.rows)];
  const contact=prepareBank(scenery);
  const works=sites.map(site=>buildWork(site,scenery));
  const stats=metrics(works);
  stats.contactTriangles=contact;
  const batches=new Map(),street=[];
  const print=printShop(sites);
  for(const work of works)if(work.shell)stats.contactTriangles+=consolidate(work,batches);
  function track(node,amount) {
    stats.meshes+=amount;
    stats.triangles+=amount*node.geometry.index.count/3;
    stats.bytes+=amount*byteCount(node.geometry);
  }
  function append(draft,material,basis,name,nodes) {
    const geometry=draft.geometry();
    if(!geometry)return;
    const node=new Mesh(geometry,material);
    node.name=name;node.matrixAutoUpdate=false;
    if(basis)node.matrix.copy(basis);
    node.visible=false;
    node.receiveShadow=material===world.lights.opaque;
    nodes.push(node);track(node,1);
    stage.add(node);
  }
  for(const [key,batch] of batches) {
    const name='Village · street '+key;
    const nodes=[];
    append(batch.body,world.lights.opaque,null,name,nodes);
    append(batch.glass,world.lights.lucent,null,name+' · glass',nodes);
    street.push({nodes,bounds:nodes[0].geometry.boundingBox});
  }
  batches.clear();
  stats.shellTriangles=stats.triangles;
  function construct(work,band) {
    const {site,slots}=work;
    const layer={nodes:[],material:null,drive:null};
    const draft=new Draft(slots),nodes=layer.nodes;
    const name='Village · '+site.name+' · '+BANDS[band].name;
    if(band===0) {
      const signs=new Draft(slots);
      if(site.kind==='kept')familiar(work,draft,signs,print);
      else facade(work,draft,signs,print);
      append(draft,world.lights.opaque,site.basis,name,nodes);
      append(signs,print.material,site.basis,name+' · enamel',nodes);
    } else if(band===1) {
      const material=workshopLight(world,work,print);
      layer.material=material;
      room(work,draft,machine);
      rafters(work,draft);
      append(draft,material,site.basis,name,nodes);
      const motion=drive(work,world.lights.opaque);
      if(motion) {
        motion.node.receiveShadow=true;
        stage.add(motion.node);nodes.push(motion.node);track(motion.node,1);
        layer.drive=motion;
      }
    } else {
      goods(work,draft);hangings(work,draft,print);
      append(draft,work.layers[1].material,site.basis,name,nodes);
    }
    work.layers[band]=layer;
    stats.cached[band]++;stats.builds++;
    return layer;
  }
  function release(work,band) {
    const layer=work.layers[band];
    if(!layer)return;
    for(const node of layer.nodes) {
      stage.remove(node);track(node,-1);node.geometry.dispose();
    }
    layer.material?.dispose();
    work.layers[band]=undefined;stats.cached[band]--;
  }
  const requests=[];
  function show(work,band,shadows,t) {
    const layer=work.layers[band]??construct(work,band);
    stats.visible[band]++;
    for(const node of layer.nodes) {
      node.visible=true;
      node.castShadow=node.receiveShadow&&shadows&&work.distance<RENDER.shadow;
    }
    layer.drive?.update(t);
  }
  const lens=new Vector3();
  function distance(site,eye) {
    const {w,d,roof,basis}=site;
    const m=basis.elements;
    const dx=eye.x-m[12],dz=eye.z-m[14];
    const u=m[0]*dx+m[2]*dz,v=m[8]*dx+m[10]*dz;
    const height=eye.y-site.y;
    const ex=Math.max(0,Math.abs(u)-w*.5);
    const ez=Math.max(0,-v,v-d);
    const ey=Math.max(0,-height,height-roof);
    return Math.sqrt(ex*ex+ey*ey+ez*ez);
  }
  let previous=null,indoor=null,indoorLight=0;
  let lastX=Infinity,lastY=Infinity,lastZ=Infinity,aboard=false;
  function locate() {
    const pos=world.actor.pos;
    const riding=!!world.events?.vehicle;
    if(lastX===pos.x&&lastY===pos.y&&lastZ===pos.z&&riding===aboard)return;
    aboard=riding;
    lastX=pos.x;lastY=pos.y;lastZ=pos.z;
    indoor=null;indoorLight=0;
    if(pos.x>178||pos.x< -82||pos.z>91||pos.z< -112||aboard)return;
    for(const site of sites) {
      if(pos.y<site.y-.493||pos.y>=site.y+site.roof-.19)continue;
      const m=site.basis.elements;
      const dx=pos.x-m[12],dz=pos.z-m[14];
      const u=Math.abs(dx*m[0]+dz*m[2]);
      const v=dx*m[8]+dz*m[10];
      if(u>site.w*.5||v<0||v>site.d)continue;
      indoor=site;
      const open=['Summer','Still','Clock','Platform','Parcel'].includes(site.id);
      const depth=Math.min(site.w*.5-u,v,site.d-v);
      indoorLight=(open?.51:site.kind==='mill'?.79:.921)*smooth(depth,-.042,1.37);
      return;
    }
  }
  function step(dt,t=world.t??0) {
    locate();
    const eye=world.camera.position;
    const shadows=world.tuning.shadows;
    const detail=world.tuning.detail;
    let allowance=previous?RENDER.queue:RENDER.initial;
    if(!previous||previous.distanceToSquared(eye)>square(12))allowance=RENDER.initial;
    previous=lens.copy(eye);
    const near=eye.x<225&&eye.x> -147&&eye.z> -167&&eye.z<139;
    requests.length=0;
    stats.visible.fill(0);
    for(const parcel of street) {
      const reach=parcel.bounds.distanceToPoint(eye);
      for(const node of parcel.nodes) {
        node.visible=reach<(node.receiveShadow?RENDER.horizon:161);
        node.castShadow=node.receiveShadow&&shadows&&reach<RENDER.shadow;
      }
    }
    for(const work of works) {
      const {site,layers}=work;
      const gap=near?distance(site,eye):Infinity;
      work.distance=gap;
      for(let index=site.kind==='kept'?0:2;index>=0;index--) {
        const layer=layers[index],band=BANDS[index];
        if(gap>band.release) {
          if(layer)release(work,index);
          continue;
        }
        const reach=Math.max(band.minimum,band.radius*detail);
        if(gap>reach) {
          if(layer)for(const node of layer.nodes)node.visible=false;
          continue;
        }
        if(layer)show(work,index,shadows,t);
        else requests.push({work,index,priority:gap+index*1.05});
      }
    }
    requests.sort((a,b)=>a.priority-b.priority||a.index-b.index);
    stats.waiting=0;
    for(const {work,index} of requests) {
      // Immediate within walking distance and for the deterministic camera.
      // Farther trim is amortised over a few frames after a map jump.
      if(!world.frozen&&allowance<=0&&work.distance>4.5) {stats.waiting++;continue}
      show(work,index,shadows,t);allowance--;
    }
  }
  return {step,stats,sites,get inside(){locate();return indoor},get shelter(){locate();return indoorLight}};
}
