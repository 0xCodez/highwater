import {
  Matrix4,Vector3,InstancedMesh,PlaneGeometry,InstancedBufferAttribute,BufferAttribute
} from 'three';
import {color} from './field.js';
import {shops} from './city-shops.js';
import {prepareLeases,clearFoundations} from './city-plans.js';
import {glass} from './city-glass.js';
import {masonry} from './city-works.js';
import {promenade} from './city-paving.js';
import {forum,southCourt} from './city-forum.js';
import {frontages} from './city-fronts.js';
import {skyline} from './city-roofs.js';
import {stations} from './city-stations.js';
import {cityInteriors} from './city-rooms.js';
import {addressOf,openMasonry} from './city-structure.js';

// Counts of bays and storeys between the original pilasters and bronze bands.
// Physical spans come directly from the bank, including its quantisation and
// the scale and rotation of each instance.
const TOWERS={
  DawnSpire: {columns:[10,9,8,6,5],floors:[8,9,9,6,3],pier:.347,stone:'quartz',metal:'inlay'},
  Ministry:  {columns:[7,6,5,4],floors:[5,9,7,3],pier:.208,stone:'mist',metal:'patina'},
  CivicCrown:{columns:[7,6,4],floors:[8,6,4],pier:.44,stone:'tag',metal:'brass'},
  Slender:   {columns:[5,5,4],floors:[5,10,4],pier:.44,stone:'iron',metal:'patina'},
  BandTower: {columns:[7,6,6],floors:[4,3,3],pier:.347,stone:'chalk',metal:'bronze'},
  Townhouse: {columns:[7,7],floors:[3,2],pier:.44,stone:'mill',metal:'tarnish'},
};
const PANELS=4;
const UP=new Vector3(0,1,0);
const faceBasis=new Matrix4(),right=new Vector3();

function facade(geometry,slots,design) {
  const {position,normal,dye,materialId}=geometry.attributes;
  const glassId=slots.indexOf('Glass'),occupiedId=slots.indexOf('Occupied');
  const index=geometry.index.array,solid=[],faces=[];
  const stone=slots.indexOf('Pale'),brass=slots.indexOf('Brass');
  const ink=color(design.stone).convertLinearToSRGB();
  const trim=color(design.metal).convertLinearToSRGB();
  function tint(i,rgb,strength) {
    const base=1-strength;
    dye.setXYZ(i,dye.getX(i)*base+rgb.r*strength,dye.getY(i)*base+rgb.g*strength,dye.getZ(i)*base+rgb.b*strength);
  }
  for(let i=0;i<position.count;i++){
    const slot=materialId.getX(i);
    if(slot===stone)tint(i,ink,.62);
    else if(slot===brass)tint(i,trim,.53);
  }
  dye.needsUpdate=true;
  for(let i=0;i<index.length;i+=3) {
    const id=index[i],slot=materialId.getX(id);
    if(slot===occupiedId)continue;
    if(slot!==glassId) {
      solid.push(id,index[i+1],index[i+2]);
      continue;
    }
    // Glass is a closed box. Retain its horizontal caps. The same wall plan
    // drives both the projected windows and the openings in the contact body.
    if(Math.abs(normal.getY(id))>.5) {
      solid.push(id,index[i+1],index[i+2]);
      continue;
    }
    const outward=new Vector3().fromBufferAttribute(normal,id).normalize();
    const min=new Vector3(Infinity,Infinity,Infinity),max=min.clone().negate();
    for(let j=0;j<3;j++) {
      const p=new Vector3().fromBufferAttribute(position,index[i+j]);
      min.min(p);max.max(p);
    }
    const centre=min.clone().lerp(max,.5);
    if(faces.some(face=>face.centre.distanceToSquared(centre)<.0001))continue;
    const width=Math.max(max.x-min.x,max.z-min.z);
    const height=max.y-min.y;
    faces.push({centre,outward,width,height});
  }
  faces.sort((a,b)=>a.centre.y-b.centre.y);
  if(faces.length!==design.columns.length*PANELS)return null;
  for(let i=0;i<faces.length;i++) {
    const tier=Math.floor(i/PANELS),face=faces[i];
    const columns=design.columns[tier],floors=design.floors[tier];
    face.tier=tier;face.floors=floors;face.columns=columns;
    face.bay=face.width/columns;face.storey=face.height/floors;
    face.pier=design.pier;
    right.crossVectors(UP,face.outward);
    face.local=faceBasis.makeBasis(right,UP,face.outward).setPosition(face.centre).clone();
  }
  geometry.setIndex(new BufferAttribute(new index.constructor(solid),1));
  geometry.clearGroups();
  geometry.addGroup(0,solid.length,0);
  return faces;
}

function planBlocks(world) {
  const blocks=[];
  for(const row of world.scenery.rows) {
    const design=TOWERS[row.key];
    if(!design)continue;
    const shape=row.models[0].geometry;
    const faces=facade(shape,world.scenery.slots,design);
    if(!faces)continue;
    for(let i=0;i<row.n;i++){
      const matrix=new Matrix4().fromArray(row.initial,16*i);
      const base=new Vector3().setFromMatrixPosition(matrix);
      const id=blocks.length;
      blocks.push({id,index:i,key:row.key,matrix,base,faces,design,row});
    }
  }
  return blocks;
}
function windows(world,blocks) {
  const count=blocks.reduce((sum,block)=>sum+block.faces.length,0);
  const geometry=new PlaneGeometry(),material=glass(world);
  const plan=new InstancedBufferAttribute(new Float32Array(4*count),4);
  geometry.setAttribute('plan',plan);
  const limits=new InstancedBufferAttribute(new Float32Array(4*count),4);
  geometry.setAttribute('bounds',limits);
  const distance=new InstancedBufferAttribute(new Float32Array(count),1);
  geometry.setAttribute('reach',distance);
  const shop=new InstancedBufferAttribute(new Float32Array(count),1);
  geometry.setAttribute('entry',shop);
  const windows=new InstancedMesh(geometry,material,count);
  const panel=new Matrix4(),size=new Vector3();
  let i=0,rooms=0;
  for(const block of blocks)for(const face of block.faces) {
    panel.multiplyMatrices(block.matrix,face.local).scale(size.set(face.width,face.height,1));
    windows.setMatrixAt(i,panel);
    const sphere=block.row.sphere,offset=block.index*4;
    limits.setXYZW(i,sphere[offset],sphere[offset+1],sphere[offset+2],sphere[offset+3]);
    distance.setX(i,block.row.maxRange);
    plan.setXYZW(i,face.columns,face.floors,face.pier,block.id*11.61+face.tier*.419+i*.131);
    const address=addressOf(block,face);
    shop.setX(i,address?(address.kind==='lobby'?2:1):0);
    rooms+=face.columns*face.floors;i++;
  }
  windows.name='Meridian · glazed bays';
  windows.computeBoundingSphere();
  world.scene.add(windows);
  return {rooms,panels:count};
}
export function architecture(world) {
  const blocks=planBlocks(world);
  prepareLeases(blocks,shops);
  const clearings=clearFoundations(world.scenery,blocks);
  const stats={clearings,blocks:blocks.length,...windows(world,blocks)};
  const details=masonry(world);
  const street=promenade(world);
  forum(details,world.scenery);
  southCourt(details,world.scenery);
  openMasonry(world,blocks,details);
  for(const block of blocks){frontages(details,block);skyline(details,block)}
  stations(details,world.scenery);
  const interiors=cityInteriors(world,details,blocks);
  const show=details.build(stats);
  return {stats,entries:interiors.entries,get inside(){return interiors.inside},get shelter(){return interiors.shelter},
    step(dt){interiors.step(dt);street();show()}};
}
