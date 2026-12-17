import {
  Matrix4,Vector3,BufferGeometry,BufferAttribute,BoxGeometry
} from 'three';
import {direction,TREAD,RISE} from './city-plans.js';
import {addresses} from './city-addresses.js';
import {FINISH as F,RANGE} from './city-works.js';

const ORIGIN=[0,0,0,0,1,1,1,0,0];
const UNIT=new BoxGeometry();
const CORNER=new Vector3(),UP=new Vector3(0,1,0);
const THERE=[-1,1];
const DECK=.39, FLOOR_FACE=.022, OPENING=2.43;
const SILL=1.153, BAND=1.47;
const WALL_DEPTH=1.12;
const EPS=.001;
const TEX=0;
export const ceilingHeight=address=>((address.storey??4)-DECK)*(address.vertical??address.scale)-FLOOR_FACE;
export const bayWidth=address=>address.bay??(address.nx?18:29)*address.scale/7;
export const clearWidth=address=>Math.min(2.086,bayWidth(address)*(1-(address.pier??.44))-.072);
export const doorHeight=OPENING;
export function roomFrame(address) {
  const {nx,nz,door}=address;
  return new Matrix4().makeBasis(new Vector3(nz,0,-nx),UP,new Vector3(nx,0,nz))
    .setPosition(door[0],door[3],door[1]);
}
export const addressOf=(block,face)=>{
  if(block.entry)return !face.tier&&direction(face)===block.entry.front?block.entry:null;
  if(block.key!=='Townhouse'||face.tier||Math.abs(block.base.x-575)>.1)return null;
  return addresses.find(a=>a.z===block.base.z&&a.nx===face.outward.x&&a.nz===face.outward.z)??null;
};

// One compact triangle list per room. Desks, window bays and walls share the
// same local coordinate frame and dimensions as their rendered geometry.
export class Hull {
  constructor(scenery,basis,tag) {
    this.scenery=scenery;this.basis=basis;this.tag=tag;
    this.points=[];this.indices=[];this.material=[];
  }
  box(x,y,z,w,h,d,surface='Oak') {
    if(w<=EPS||h<=EPS||d<=EPS)return;
    const first=this.points.length/3;
    const id=Math.max(TEX,this.scenery.slots.indexOf(surface));
    const p=UNIT.attributes.position;
    for(let i=0;i<p.count;i++) {
      CORNER.fromBufferAttribute(p,i);
      CORNER.set(x+CORNER.x*w,y+CORNER.y*h,z+CORNER.z*d).applyMatrix4(this.basis);
      this.points.push(CORNER.x,CORNER.y,CORNER.z);
      this.material.push(id);
    }
    for(const index of UNIT.index.array)this.indices.push(first+index);
  }
  attach() {
    if(!this.indices.length)return;
    const geometry=new BufferGeometry();
    geometry.setAttribute('position',new BufferAttribute(new Float32Array(this.points),3));
    geometry.setAttribute('materialId',new BufferAttribute(new Uint8Array(this.material),1));
    geometry.setIndex(this.indices);geometry.computeBoundingBox();
    this.scenery.contact.register({key:this.tag,motion:'',floor:true,n:1,placements:ORIGIN},geometry);
  }
}

// The two full-footprint stone and metal slabs sealed every street door.
// Keep the structural deck. Rebuild both skirts in sections around openings.
function rebuildBase(world,row) {
  const original=row.models[0].geometry;
  const {position,materialId}=original.attributes;
  const source=original.index.array;
  const slots=world.scenery.slots;
  const keep=[];
  for(let i=0;i<source.length;i+=3) {
    const a=source[i],b=source[i+1],c=source[i+2],slot=slots[materialId.getX(a)];
    if(slot==='Pale'||slot==='Metal') {
      const top=Math.max(position.getY(a),position.getY(b),position.getY(c));
      const span=Math.max(
        Math.abs(position.getX(a)-position.getX(b)),Math.abs(position.getX(b)-position.getX(c)),
        Math.abs(position.getZ(a)-position.getZ(b)),Math.abs(position.getZ(b)-position.getZ(c)));
      if(top<1.5&&span>8)continue;
    }
    keep.push(a,b,c);
  }
  original.setIndex(keep);
  original.clearGroups();
  original.addGroup(0,keep.length,0);
  const {n,placements}=row;
  world.scenery.contact.register({key:'CanalMasonry',motion:'',floor:true,n,placements},original);
}
function stairs(kit,hull,address) {
  const {steps,offset}=address;
  if(!steps)return;
  const width=Math.max(2.78,clearWidth(address)+1.49);
  const footing=(steps+1)*RISE+1.46;
  const rail=steps>=4;
  kit.reach(RANGE.terrace);
  for(let i=0;i<steps;i++) {
    const z=(i+.5)*TREAD,top=-(i+1)*RISE;
    const y=(top-footing)*.5,h=top+footing;
    kit.box('granite',offset,y,z,width,h,TREAD,F.stone);
    kit.box('tag',offset,top-.04,z+.014,width+.043,.084,TREAD+.024,F.stone);
    kit.box('bronze',offset,top-.073,z+TREAD*.5+.029,width-.171,.033,.021);
    // Overlap the tread footprints by a few mm. The outermost facades sit
    // nearly 800 m from zero, where packed vertex positions can separate.
    hull.box(offset,y,z,width,h,TREAD+.016,'Pale');
    if(!rail)continue;
    for(const hand of THERE) {
      const x=offset+hand*(width*.5-.081);
      kit.box('smoked',x,top+.089,z,.18,.179,TREAD);
      if(i%2===0||i===steps-1) {
        kit.box('patina',x,top+.534,z,.086,.891,.092);
        kit.box('brass',x,top+.897,z,.119,.113,.128);
      }
      hull.box(x,top+.51,z,.148,1.02,TREAD,'Metal');
    }
  }
  if(rail)for(const hand of THERE) {
    const x=offset+hand*(width*.5-.081);
    const angle=Math.atan2(RISE,TREAD);
    for(const level of [.538,.964]) {
      kit.box(level>.8?'inlay':'patina',x,level-RISE*(steps+1)*.5,TREAD*steps*.5,.102,.081,
        Math.hypot(RISE,TREAD)*steps,F.alloy,angle);
    }
  }
}
function baseWalls(world,kit,block) {
  const m=block.matrix.elements,vertical=m[5];
  const scale=Math.hypot(m[0],m[1],m[2]);
  const centre=block.base.y+vertical*DECK+FLOOR_FACE;
  const origin=new Matrix4(),shift=new Matrix4();
  const depth=WALL_DEPTH*scale;
  for(const face of block.faces) {
    const basis=origin.multiplyMatrices(block.matrix,face.local);
    basis.multiply(shift.makeScale(1/scale,1/vertical,1/scale));
    basis.elements[13]=centre;
    basis.multiply(shift.makeTranslation(0,0,depth));
    const hull=new Hull(world.scenery,basis,'CanalFront');
    const address=addressOf(block,face);
    const w=face.width*scale+2*depth;
    const offset=address?.offset??0;
    const gap=address?clearWidth(address):0;
    const h1=(SILL-DECK)*vertical-FLOOR_FACE,h2=(BAND-DECK)*vertical-FLOOR_FACE;
    const top=face.height*vertical-(face.tier?0:vertical*DECK+FLOOR_FACE);
    if(face.tier) {
      basis.elements[13]=block.base.y+(face.centre.y-face.height*.5)*vertical;
      hull.box(0,top*.5,-depth,w-depth,top,.092,'Glass');
      hull.attach();
      continue;
    }
    kit.set(basis,0,0,0,w*.5);
    kit.reach(RANGE.crown);
    const skirt=Math.max(.41,(block.base.y-12)*.53);
    if(skirt>.6){
      kit.box('pavement',0,-skirt*.5-.182,-depth*.58,w-.142,skirt,depth*.741,F.stone);
      kit.box('tarnish',0,-.646,-.138,w-.04,.179,.231);
      hull.box(0,-skirt*.5-.182,-depth*.58,w-.142,skirt,depth*.741,'Concrete');
    }
    for(const hand of THERE) {
      const x=hand*(w+gap)*.25+offset*.5,width=(w-gap)*.5-hand*offset;
      kit.box('chalk',x,(h1-.41)*.5,-depth*.5,width,h1+.41,depth,F.stone);
      kit.box('smoked',x,(h2+h1)*.5,-depth*.5,width,h2-h1,depth);
      kit.box('inlay',x,h2-.046,-.019,width,.036,.079);
      hull.box(x,(h2-.4)*.5,-depth*.5,width,h2+.4,depth,'Pale');
      hull.box(x,(h2+top)*.5,-depth,width,top-h2,.084,'Glass');
    }
    if(address) {
      stairs(kit,hull,address);
      hull.box(offset,-.052,-.091,gap,.104,.311,'Pale');
      hull.box(offset,(OPENING+top)*.5,-depth*.5,gap,top-OPENING,depth,'Oak');
      for(const hand of THERE)hull.box(offset+hand*(gap*.5+.057),OPENING*.5,-depth*.5,.114,OPENING,depth,'Oak');
    }
    hull.attach();
  }
}
export function openMasonry(world,blocks,kit) {
  for(const row of new Set(blocks.map(block=>block.row)))rebuildBase(world,row);
  for(const block of blocks)baseWalls(world,kit,block);
}
