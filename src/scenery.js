import * as THREE from 'three';
import {bannerMesh} from './festival.js';
import {forumRow} from './forum.js';
import {stacksRow} from './stacks.js';
import {diningRow} from './dining.js';
import {hoistRow} from './hoist.js';
import {crossingsRow} from './crossings.js';
import {railworksRow} from './railworks.js';
import {atelierRow} from './atelier.js';
import {machinehallRow} from './machinehall.js';
import {gymRow} from './gym.js';
import {broadcastRow} from './broadcast.js';
import {beaconRow} from './beacon.js';
import {Contact} from './contact.js';
import {distantTree} from './botany.js';
import {clamp,fromField,getFile} from './field.js';

const scratch=new THREE.Matrix4(),center=new THREE.Vector3(),extent=new THREE.Vector3();
const ahead=new THREE.Vector3(),reach=new THREE.Sphere();
const frustum=new THREE.Frustum(), projection=new THREE.Matrix4();
const VISTA=1800;
const SMALL=1;
// These components belong to an interior or have finer details than their
// bounding box implies. Hide them while the containing building is still visible.
const nearbyOnly={
  AirlockKeys:61,Ornament:67,CrossedBriar:73,HarnessDisplay:82,ColourDrifts:136,
  WeirBreakwater:218,WeirTideline:196,WeirBedding:234,WeirHeather:51,
  RiverStandard:112,CalderUnderplanting:143,GlazedOffice:141,KestrelAirframe:238
};
// The service tunnel and launch chamber share a sealed deck. Keep actors,
// architecture, lift wells, water and shadow casters at the openings alive.
const overburden=/^(ColourDrifts|CalderUnderplanting|WeirPromontory|RidgeBody(?:_\d+)?|CinderTwigs|WeirHeadland|SkylightFissures|BellChannels|EmberMount)$/;
const tunnelPiece=/^(Airlock|TransferVault|Sump|Cables|LaunchHall|Underpass|LaunchColumn|SpineGate|Bore|ServiceLamps|PressureDoor|LowerRing)/;

function geometry(parts) {
  const shape=new THREE.BufferGeometry();
  shape.setAttribute('position',new THREE.BufferAttribute(parts.position,3));
  shape.setAttribute('normal',new THREE.BufferAttribute(parts.normal,3,true));
  shape.setAttribute('uv',new THREE.BufferAttribute(parts.uv,2));
  shape.setAttribute('dye',new THREE.BufferAttribute(parts.dye,4,true));
  shape.setAttribute('materialId',new THREE.BufferAttribute(parts.slot,1));
  shape.setIndex(new THREE.BufferAttribute(parts.indices,1));
  shape.computeBoundingBox();
  shape.computeBoundingSphere();
  return shape;
}

function makeLevel(row,parts,bodies,shape=geometry(parts)) {
  const total=parts.indices.length;
  const material=[];
  if(parts.solid) {
    shape.addGroup(0,parts.solid,material.length);
    material.push(bodies.opaque);
  }
  if(parts.solid<total) {
    shape.addGroup(parts.solid,total-parts.solid,material.length);
    material.push(bodies.lucent);
  }
  const node=new THREE.InstancedMesh(shape,material,row.n);
  node.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  node.name=row.key;
  node.frustumCulled=false;
  node.matrixAutoUpdate=false;
  node.receiveShadow=true;
  if(row.shadow && row.levels[0]===parts && parts.slot.some(id=>bodies.shaped.has(id)))
    node.customDepthMaterial=bodies.leafShade;
  node.castShadow=!!row.shadow && parts.solid>0;
  node.count=0;
  node.visible=false;
  return node;
}

function configure(row,bank,stage) {
  if(beaconRow(row)===false)return;
  if(broadcastRow(row)===false)return;
  if(machinehallRow(row)===false)return;
  if(gymRow(row)===false)return;
  if(forumRow(row)===false)return;
  if(stacksRow(row)===false)return;
  if(diningRow(row)===false)return;
  if(hoistRow(row)===false)return;
  if(crossingsRow(row)===false)return;
  if(railworksRow(row)===false)return;
  if(atelierRow(row)===false)return;
  if(row.key==='FieldTransport'||row.key==='FieldRoofRack')return;
  // Spare teams can leave their display and join the live parade circuit.
  if(row.key==='HarnessDisplay')row.motion='HWParadeReserve';
  const mesh=geometry(row.levels[0]);
  const tree=row.key.startsWith('Crown_');
  const stem=row.key.startsWith('Stem_');
  const mountain=row.key.startsWith('Basin_');
  const rock=row.key.startsWith('Escarpment');
  if(tree)row.levels.push(distantTree(row,mesh.boundingBox,stage.bodies.species,stage.slots));
  const models=/^Surcoat[0-3]$/.test(row.key)?[bannerMesh(row,stage.bodies)]:row.levels.map((parts,i)=>makeLevel(row,parts,stage.bodies,i===0?mesh:undefined));
  for (const obj of models)stage.group.add(obj);
  stage.contact.register(row,mesh);
  const min=mesh.boundingBox.min,max=mesh.boundingBox.max;
  const radius=mesh.boundingSphere.radius;
  const longStructure=radius>68;
  const tiny=radius<.72;
  const maxRange=nearbyOnly[row.key] || row.d || (mountain||longStructure?VISTA:rock?1060:tree?945:stem?122:
    radius<.8?83:radius<2.5?181:radius<4.8?246:radius<8?383:720);
  const active=row.motion!=='';
  const low=mesh.boundingBox.max.y< -3&&row.n===1&&Math.abs(row.placements[2])<.01;
  const buried=low||tunnelPiece.test(row.key);
  const dress=bank==='inside'||bank==='train'&&!active;
  const finery=/^(Floret|Sprig|ReserveSpike|WeirFringe|Calyx|WeirLing)/.test(row.key);
  const local=mesh.index.count*row.n>17000&&!mountain&&!tree&&!stem&&maxRange<475;
  const smallDetail=mesh.index.count>10410&&row.n>1;
  const initial=new Float32Array(row.n*16), sphere=new Float32Array(row.n*4);
  const bounds=new THREE.Box3();
  for(let i=0;i<row.n;++i) {
    const matrix=fromField(row.placements,i*9,scratch);
    matrix.toArray(initial,i*16);
    const size=matrix.getMaxScaleOnAxis()*radius;
    center.copy(mesh.boundingSphere.center).applyMatrix4(matrix);
    center.toArray(sphere,4*i);sphere[4*i+3]=size;
    bounds.expandByPoint(center);
  }
  bounds.expandByScalar(radius*1.6);
  const source=active?initial.slice():initial;
  const item={key:row.key,bank,name:row.motion,n:row.n,models,initial,source,placements:row.placements,
    bounds,tree,stem,rock,tiny,active,buried,outdoors:overburden.test(row.key),dress,finery,local,smallDetail,radius,maxRange,sphere,contacts:row.contacts,center:mesh.boundingSphere.center,
    disabled:false,hidden:active?new Uint8Array(row.n):null,shadow:!!row.shadow&&row.levels[0].solid!==0};
  if (active) {
    const group=stage.moving.get(item.name)??[];
    group.push(item);stage.moving.set(item.name,group);
  }
  stage.rows.push(item);
}

const sphereOutside = (x,y,z,radius)=>{
  const p=frustum.planes;
  for(let k=0;k<6;k++) {
    const {normal,constant}=p[k];
    if(normal.x*x+normal.y*y+normal.z*z+constant<-radius)return true;
  }
  return false;
};

function display(item,camera,detail,shadowLimit,sealed) {
  const {models,sphere,source,active,radius,tree,stem,tiny}=item;
  const eye=camera.position;
  const farScale=clamp(detail*1.34,.54,1);
  const boundRange=item.dress?Math.min(129,item.maxRange):item.maxRange;
  const cutoff=boundRange*(boundRange<400?detail:farScale);
  const cheap=!active&&item.n>10;
  const invisible=item.disabled||(sealed&&item.outdoors)||item.buried&&eye.y>3.31&&!(eye.z>263&&eye.z<395&&eye.x>524&&eye.x<661)||(!active&&item.bounds.distanceToPoint(eye)>cutoff);
  if(invisible) {
    for(const node of models)node.visible=false;
    return;
  }
  const near=tree?98*detail:item.finery?9.7*detail:14*detail;
  const upper=27*detail;
  let closest=Infinity;
  for (const node of models)node.count=0;
  for(let i=0;i<item.n;++i) {
    if(active&&item.hidden[i])continue;
    const p=4*i;
    const x=sphere[p],y=sphere[p+1],z=sphere[p+2],r=sphere[p+3];
    const dx=x-eye.x,dy=y-eye.y,dz=z-eye.z;
    const d2=dx*dx+dy*dy+dz*dz;
    if(d2>(cutoff+r)*(cutoff+r))continue;
    if((!item.shadow||d2>(r+shadowLimit)*(r+shadowLimit))&&sphereOutside(x,y,z,r+SMALL))continue;
    const distance=Math.sqrt(d2)-r;
    if(item.key==='AirlockKeys'&&eye.y>4.8)continue;
    if(item.finery&&distance>33*detail&&i%3)continue;
    if(item.local&&detail<.54&&distance>Math.max(11,r*3)&&item.n>115&&i%2)continue;
    if(item.smallDetail&&distance>100*detail&&r<3.9)continue;
    if(item.rock&&distance>583*farScale&&i%2)continue;
    if (cheap && !tree && !stem && distance>31*detail && item.n>300 && r<.32 && i%2)continue;
    if (cheap && tiny && r/Math.max(1,distance)<.0023/detail)continue;
    const index=distance<near?0:models.length<3 ? models.length-1 : distance<upper?1:2;
    closest=Math.min(closest,distance);
    const obj=models[index];
    const offset=obj.count++*16;
    const matrix=obj.instanceMatrix.array;
    for(let j=0;j<16;j++)matrix[offset+j]=source[i*16+j];
  }
  for(let i=0;i<models.length;i++) {
    const obj=models[i];
    obj.visible=obj.count>0;
    if(!obj.visible)continue;
    obj.castShadow=!!(item.shadow&&i===0&&closest<shadowLimit && !item.key.startsWith('Basin_'));
    if(active||item.n>1||!obj.instanceMatrix.version) {
      obj.instanceMatrix.clearUpdateRanges();
      obj.instanceMatrix.addUpdateRange(0,16*obj.count);
      obj.instanceMatrix.needsUpdate=true;
    }
  }
}

class Decoder {
  constructor() {
    this.worker=new Worker(new URL('./bank-worker.js',import.meta.url),{type:'module',name:'Highwater'});
    this.callbacks=new Map();
    this.worker.onmessage=event=>{
      const {name,error,records}=event.data;
      const call=this.callbacks.get(name);
      if(!call)return;
      this.callbacks.delete(name);
      if(error)call.reject(new Error(error));
      else call.resolve(records);
    };
    this.worker.onerror=event=>{
      for(const {reject} of this.callbacks.values())reject(new Error(event.message||'Scenery reader'));
      this.callbacks.clear();
    };
  }
  unpack(name,buffer) {
    return new Promise((resolve,reject)=>{
      this.callbacks.set(name,{resolve,reject});
      this.worker.postMessage({name,buffer},[buffer]);
    });
  }
  close(){this.worker.terminate()}
}

// Unobstructed sight lines extend well past the walls. Decorative assets load
// before the traveller reaches a district. Walkable terrain and moving parts
// are always resident, including when someone follows a saved map link.
const BOUNDS={
  inside:[478,-80,701,134],parade:[424,-242,762,-59],
  games:[484,219,714,438],valley:[406,202,833,585],weir:[482,367,790,568]
};
const STREAM={arrival:54,anticipate:149,flight:248,retry:24};
function visibleFrom(zone,x,z,margin) {
  const box=BOUNDS[zone];
  return !box||x>=box[0]-margin&&x<=box[2]+margin&&z>=box[1]-margin&&z<=box[3]+margin;
}
export class Scenery {
  constructor(scene,bodies,manifest) {
    this.group=new THREE.Group();
    this.group.name='Highwater';
    scene.add(this.group);
    this.rows=[];
    this.bodies=bodies;
    this.slots=manifest.slots;
    this.banks=manifest.banks;
    this.contact=new Contact(this.slots);
    this.moving=new Map();
    this.decoder=new Decoder();
    this.loaded=new Set();
    this.jobs=new Map();
    this.retryAt=new Map();
    this.details=Object.keys(manifest.banks).filter(name=>manifest.banks[name].detail);
  }
  load(name) {
    if(!this.jobs.has(name)) {
      const job=(async()=>{
        const file=await getFile('./world/'+name+'.bank');
        const records=await this.decoder.unpack(name,await file.arrayBuffer());
        const length=records.length;
        if(length!==this.banks[name].items)throw Error('Incomplete scene '+name);
        for (let i=0;i<length;++i) {
          configure(records[i],this.banks[name].detail??name,this);
          if((i+1)%26===0)await new Promise(resolve=>setTimeout(resolve,0));
        }
        this.loaded.add(name);
        if(this.loaded.size===Object.keys(this.banks).length)this.decoder.close();
      })().catch(error=>{this.jobs.delete(name);throw error});
      this.jobs.set(name,job);
    }
    return this.jobs.get(name);
  }
  relevant(spot,margin=STREAM.arrival) {
    const [x,z]=spot;
    return this.details.filter(name=>!this.loaded.has(name)&&visibleFrom(this.banks[name].detail,x,z,margin));
  }
  approach(pos,t,vehicle=false) {
    for(const bank of this.relevant([pos.x,pos.z],vehicle?STREAM.flight:STREAM.anticipate)) {
      if(this.jobs.has(bank)||t<(this.retryAt.get(bank)??-1))continue;
      this.load(bank).catch(()=>this.retryAt.set(bank,t+STREAM.retry));
    }
  }
  async prepare(spot,progress,full=false) {
    const [x,z]=spot;
    const first=x<270?['west','works','ridge','grove']:z>200?['south','games','east','valley','weir']:['east','meridian','parade','inside'];
    const near=full?this.details:this.relevant(spot);
    const mandatory=Object.keys(this.banks).filter(name=>!this.banks[name].detail);
    const queue=[...new Set([...first,'water','skyline','meridian','train','east','grove',...mandatory,...near])]
      .filter(name=>!this.loaded.has(name));
    if(!queue.length){progress(1);return}
    const total=queue.reduce((sum,k)=>sum+this.banks[k].bytes,0);
    let loaded=0;
    const supply=async()=>{
      while(queue.length) {
        const bank=queue.shift();
        await this.load(bank);
        loaded+=this.banks[bank].bytes;
        progress(loaded/total);
      }
    };
    await Promise.all(Array.from({length:Math.min(5,queue.length)},supply));
  }
  // Animation code writes just the matrices affected by a mechanism.
  each(tag,fn) {
    const rows=this.moving.get(tag);
    if(!rows)return;
    for(const row of rows)for(let i=0;i<row.n;i++) {
      scratch.fromArray(row.initial,i*16);
      const visible=fn(scratch,i,row)!==false;
      row.hidden[i]=+!visible;
      scratch.toArray(row.source,i*16);
      center.copy(row.center).applyMatrix4(scratch).toArray(row.sphere,i*4);
      row.sphere[i*4+3]=row.radius*scratch.getMaxScaleOnAxis();
      if(row.contacts) {
        row.contacts[i].enabled=visible;
        if(visible)this.contact.update(row.contacts[i],scratch);
      }
    }
  }
  show(camera,detail=1,shadows=true) {
    camera.updateMatrixWorld();
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projection);
    const {x,y,z}=camera.position;
    const sealed=y<-11.8&&x>528&&x<647&&z>264&&z<383&&camera.matrixWorld.elements[9]>-.4;
    for(const item of this.rows)display(item,camera,detail,shadows?24:5,sealed);
  }
}
