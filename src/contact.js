import {Box3, Matrix4, Ray, Vector3} from 'three';
import {clamp,fromField} from './field.js';

const BUCKET=12;
const NEAR_LIMIT=7;
const TILE=1.82;
const MIN_TRIANGLES=128;
const MAX_DIVS=94;
const RISE=.41;
const DROP=1.05;
const LEAN=.255;
const SOLE=.031;
const TRIANGLE_STEP=3;
const a=new Vector3(), b=new Vector3(), c=new Vector3(), side=new Vector3(), normal=new Vector3();
const end=new Vector3(), start=new Vector3(), result=new Vector3(), inLocal=new Ray();
const along=new Vector3(), direction=new Vector3(), trial=new Vector3(), candidate=new Vector3();
const key=(i,j)=>i*4096+j;
const snap=value=>Math.floor(value/BUCKET);
const square=(v)=>v*v;
// Decorative railings and rock shells stop the chase camera only. They do
// not add invisible walls to the player's route.
const cameraTrim=/^(?:ObsidianCrags|PaddockLamps|FieldDeckTrim|WeirCrown|WeirCantilever|FieldRoof|WeirParapet|CivicColonnades|ConservatoryRoof|StationCanopy|SummerJoinery|WeirDerrick)$/;
const passThrough = new Set(['HWGate0','HWGate1','HWClosure','HWWoodwork']);

// Each unique high-detail solid builds its triangle table just once, on first
// approach. Thousands of tree and rock instances share one such index.
function cellsOf(body) {
  const {box,points,indices}=body;
  if (indices.length < MIN_TRIANGLES*TRIANGLE_STEP) return null;
  const spanX=box.max.x-box.min.x, spanZ=box.max.z-box.min.z;
  const stride=Math.max(TILE,spanX/MAX_DIVS,spanZ/MAX_DIVS);
  const width=Math.floor(spanX/stride)+1, height=Math.floor(spanZ/stride)+1;
  const columns=width*height;
  const bin=x=>clamp(Math.floor((x-box.min.x)/stride),0,width-1);
  const row=z=>clamp(Math.floor((z-box.min.z)/stride),0,height-1);
  const counts=new Uint32Array(columns+1);
  const ranges=new Uint16Array(indices.length/3*4);
  for (let i=0,j=0;i<indices.length;i+=3,j+=4) {
    const v0=indices[i]*3,v1=indices[i+1]*3,v2=indices[i+2]*3;
    const lo=bin(Math.min(points[v0],points[v1],points[v2]));
    const hi=bin(Math.max(points[v0],points[v1],points[v2]));
    const top=row(Math.min(points[v0+2],points[v1+2],points[v2+2]));
    const base=row(Math.max(points[v0+2],points[v1+2],points[v2+2]));
    ranges[j]=lo;ranges[j+1]=hi;ranges[j+2]=top;ranges[j+3]=base;
    for(let z=top;z<=base;z++)for(let x=lo;x<=hi;x++)counts[x+z*width+1]++;
  }
  for(let i=1;i<=columns;i++)counts[i]+=counts[i-1];
  const offsets=counts.slice(), ids=new Uint32Array(counts[columns]);
  for(let i=0,j=0;i<indices.length;i+=3,j+=4) {
    for(let z=ranges[j+2];z<=ranges[j+3];z++)for(let x=ranges[j];x<=ranges[j+1];x++)ids[offsets[x+z*width]++]=i;
  }
  return {width,bin,row,counts,ids};
}

function scan(instance,ray,limit,walking,hit) {
  const {body,matrix,inverse,area}=instance;
  if (!ray.intersectsBox(area)) return limit;
  const {points,indices}=body;
  if (body.grid===undefined) body.grid=cellsOf(body);
  const grid=body.grid;
  inLocal.copy(ray).applyMatrix4(inverse);
  if (!inLocal.intersectsBox(body.box)) return limit;
  ray.at(limit,end).applyMatrix4(inverse);
  const origin=inLocal.origin;
  let col0=0,col1=0,row0=0,row1=0;
  if(grid) {
    col0=grid.bin(Math.min(origin.x,end.x));col1=grid.bin(Math.max(origin.x,end.x));
    row0=grid.row(Math.min(origin.z,end.z));row1=grid.row(Math.max(origin.z,end.z));
  }
  for(let iz=row0;iz<=row1;iz++) for(let ix=col0;ix<=col1;ix++) {
    const cell=grid?ix+iz*grid.width:0;
    const first=grid?grid.counts[cell]:0;
    const last=grid?grid.counts[cell+1]:indices.length;
    for (let n=first;n<last;n+=grid?1:3) {
      const i=grid?grid.ids[n]:n;
      const ai=indices[i],bi=indices[i+1],ci=indices[i+2];
      a.fromArray(points,3*ai);b.fromArray(points,3*bi);c.fromArray(points,3*ci);
      if(!inLocal.intersectTriangle(a,b,c,false,result)) continue;
      result.applyMatrix4(matrix);
      const length=ray.origin.distanceTo(result);
      if(length>=limit||length<.0001)continue;
      normal.subVectors(b,a).cross(side.subVectors(c,a)).transformDirection(matrix);
      if(walking && normal.y<.55)continue;
      limit=length;
      hit.length=length;hit.name=body.name;hit.slot=body.material[ai];hit.position.copy(result);
      hit.normal.copy(normal);
      if(hit.normal.dot(ray.direction)>0)hit.normal.negate();
    }
  }
  return limit;
}

export class Contact {
  constructor(slots) {
    this.slots=slots;
    this.buckets=new Map();
    this.dynamic=[];
    this.ray=new Ray();
    this.hit={length:Infinity,normal:new Vector3(),position:new Vector3()};
    this.around=[];
    this.center=new Vector3(Infinity,0,Infinity);
    this.lastGround={name:'',slot:0};
  }
  register(row,geometry) {
    if((!row.floor&&!cameraTrim.test(row.key))||passThrough.has(row.motion))return;
    const body={lens:!row.floor,box:geometry.boundingBox,points:geometry.attributes.position.array,
       indices:geometry.index.array,name:row.key,material:geometry.attributes.materialId.array};
    for(let i=0;i<row.n;i++) {
      const matrix=fromField(row.placements,i*9);
      const area=body.box.clone().applyMatrix4(matrix);
      const ref={body,matrix,inverse:matrix.clone().invert(),area};
      if(row.motion) {
        ref.index=i;ref.tag=row.motion;ref.enabled=true;
        (row.contacts??=[]).push(ref);
        this.dynamic.push(ref);
        continue;
      }
      for(let z=snap(area.min.z);z<=snap(area.max.z);z++) for(let x=snap(area.min.x);x<=snap(area.max.x);x++) {
        const index=key(x,z);
        let entries=this.buckets.get(index);
        if(!entries) this.buckets.set(index,entries=[]);
        entries.push(ref);
      }
    }
    this.center.x=Infinity;
  }
  update(ref,matrix) {
    ref.matrix.copy(matrix);
    ref.inverse.copy(matrix).invert();
    ref.area.copy(ref.body.box).applyMatrix4(matrix);
  }
  focus(x,z) {
    if (square(this.center.x-x)+square(this.center.z-z)<square(2.1))return;
    const limit=NEAR_LIMIT+2.1;
    this.center.set(x,0,z);
    const nearby=new Set();
    for(let i=snap(x-limit);i<=snap(x+limit);i++) for(let j=snap(z-limit);j<=snap(z+limit);j++) {
      const group=this.buckets.get(key(i,j));
      if(!group) continue;
      for(const ref of group) {
        const {min,max}=ref.area;
        if(max.x>=x-limit&&min.x<=x+limit&&max.z>=z-limit&&min.z<=z+limit)nearby.add(ref);
      }
    }
    this.around=[...nearby];
  }
  cast(origin,axis,length,ground=false,forLens=false) {
    this.ray.set(origin,axis);
    this.hit.length=Infinity;
    for (const ref of this.around)if(!ref.body.lens||forLens)length=scan(ref,this.ray,length,ground,this.hit);
    for (const ref of this.dynamic)if(ref.enabled&&(!forLens||ref.tag!=='HWBoundary'))length=scan(ref,this.ray,length,ground,this.hit);
    return this.hit.length<Infinity ? this.hit:null;
  }
  down(x,z,y,rise=RISE,drop=DROP) {
    start.set(x,y+rise,z);
    return this.cast(start,direction.set(0,-1,0),rise+drop,true);
  }
  ground(x,z,y,rise=RISE,drop=DROP) {
    this.focus(x,z);
    const found=this.down(x,z,y,rise,drop);
    if(!found)return null;
    this.lastGround.name=found.name;
    this.lastGround.slot=this.slots[found.slot];
    return found.position.y;
  }
  // Three heights across the cylinder let its feet climb kerbs and stairs.
  clear(pos,dx,dz) {
    const distance=Math.hypot(dx,dz);
    if(distance<.00001)return true;
    along.set(dx/distance,0,dz/distance);
    for(const height of [RISE+.024,.97,1.54]) {
      for (const bias of [0,-.162,.162]) {
        start.set(pos.x-along.z*bias,pos.y+height,pos.z+along.x*bias);
        const stop=this.cast(start,along,distance+Math.sqrt(LEAN*LEAN-bias*bias));
        if(stop&&Math.abs(stop.normal.y)<.65&&stop.normal.dot(along)<-.13)return false;
      }
    }
    return true;
  }
  move(pos,dx,dz) {
    this.focus(pos.x,pos.z);
    if(!this.clear(pos,dx,dz)) {
      const wall=this.hit.normal;
      const force=dx*wall.x+dz*wall.z;
      const sx=dx-force*wall.x,sz=dz-force*wall.z;
      if(this.clear(pos,sx,sz)) {dx=sx; dz=sz}
      else if(this.clear(pos,dx,0))dz=0;
      else if(this.clear(pos,0,dz))dx=0;
      else return false;
    }
    pos.x+=dx;pos.z+=dz;
    return true;
  }
  ceiling(pos,dy) {
    if (dy<=0)return false;
    start.set(pos.x,pos.y+1.4,pos.z);
    return !!this.cast(start,direction.set(0,1,0),dy+.38);
  }
  arm(pivot,goal) {
    this.focus(pivot.x,pivot.z);
    direction.subVectors(goal,pivot);
    const length=direction.length();
    if(length<.025)return;
    direction.normalize();
    let distance=length;
    trial.set(-direction.z,0,direction.x).normalize();
    for(const offset of [0,-.107,.107]) {
      candidate.copy(pivot).addScaledVector(trial,offset);
      const hit=this.cast(candidate,direction,distance+.115,false,true);
      if(hit)distance=Math.min(distance,Math.max(.054,hit.length-.145));
    }
    goal.copy(pivot).addScaledVector(direction,distance);
  }
}

