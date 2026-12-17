import {replacesVillage} from './village-plan.js';
import {BODY,sweep} from './hull.js';
import {Ray, Vector3} from 'three';
import {clamp,fromField} from './field.js';

const BUCKET=12;
const NEAR_LIMIT=7;
const TILE=1.82;
const MIN_TRIANGLES=128;
const MAX_DIVS=94;
const RISE=.41;
const DROP=1.05;
const TRIANGLE_STEP=3;
const INSOLE=[[.131,0],[-.131,0],[0,.131],[0,-.131],[.09,.09],[-.09,-.09],[.09,-.09],[-.09,.09]];
const FLOOR_GAP=.173;
const a=new Vector3(), b=new Vector3(), c=new Vector3(), side=new Vector3(), normal=new Vector3();
const end=new Vector3(), start=new Vector3(), result=new Vector3(), inLocal=new Ray();
const along=new Vector3(), direction=new Vector3(), trial=new Vector3(), candidate=new Vector3();
const key=(i,j)=>i*4096+j;
const snap=value=>Math.floor(value/BUCKET);
const square=(v)=>v*v;
// Finish meshes also carry the visible edge of steps and railings. These
// block a body but cannot serve as a staircase or a place to spawn.
const barriers=new Set(`Balustrade Foundation PierJoinery Seams SunDeckLights SummerJoinery
  ObsidianCrags WeirCrown WeirParapet WeirCantilever WeirDerrick WeirGirders WeirTurbines
  WeirSwitchboard WeirGovernor WeirManifold WeirShutter WeirReduction WeirCollector WeirInspection
  WeirCabin WeirPressure WeirHaunch WeirFastenings WeirBreakwater BellmouthCrest
  RailheadTrim FrettedRail TurnedSpindles WalnutRail MillFittings MeridianFittings
  MillCanopy FieldDeckTrim FieldRoofRack FieldCrane FieldCorrugation FieldRidge KestrelStepsTrim
  KestrelPylon KestrelHatch TradeFront GalleryTooth GalleryStairTrim GalleryRotundaTrim GalleryDressingTable
  GalleryExchange MarketFrame SquareLamps PowerAndPhone MillPump BraidMicrophones
  SpringBanks PaddockLamps CivicColonnades MillHandwheel BoilerPipe
  WeirBus RedRidgeHouse StationCanopy`.split(/\s+/));
const rivers=new Set(['AlderPools','Reach','SpringFlow','DrainageGully','UphillBrook','WeirStorage']);
const fluidOrigin=new Vector3(),downAxis=new Vector3(0,-1,0);
const lensY=new Vector3(),lateral=new Vector3(),west=new Vector3();
const CORNERS=[[0,0],[-1,-1],[1,-1],[-1,1],[1,1]];
// A narrow edge can sit between the five radial probes. Guard the final
// position with a volume enclosing the view's near rectangle as well.
const lensGuard={foot:-.054,head:.054,radius:.078};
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
      if(walking&&(normal.y<.55||body.material[ai]===body.upholstery))continue;
      limit=length;
      hit.length=length;hit.name=body.name;hit.slot=body.material[ai]??0;hit.position.copy(result);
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
    this.dynamic=[];this.fluids=[];this.support={};
    this.wetHit={length:Infinity,normal:new Vector3(),position:new Vector3()};
    this.ray=new Ray();
    this.hit={length:Infinity,normal:new Vector3(),position:new Vector3()};
    this.around=[];
    this.center=new Vector3(Infinity,0,Infinity);
    this.lastGround={name:'',slot:0};
  }
  register(row,geometry) {
    // The ground floors are cut into the old shell by architecture.js.
    // Its masonry, individual shop doors and interior props provide the hull.
    if(replacesVillage(row.key))return;
    if(/^(DawnSpire|Ministry|CivicCrown|Slender|BandTower|Townhouse)$/.test(row.key))return;
    // The native horizon mesh extends past the old playable bounds. Several
    // paths and occupied streets now use those outer terrain tiles as well.
    if(row.key.startsWith('Basin_'))row.floor=true;
    const fluid=rivers.has(row.key);
    const obstruction=barriers.has(row.key);
    if((!row.floor&&!obstruction&&!fluid&&!cameraTrim.test(row.key))||passThrough.has(row.motion))return;
    const body={lens:!row.floor&&!obstruction&&!fluid,trim:!row.floor,fluid,
      // A padded cabin lining can stop a shoulder but should never become a step.
      upholstery:row.key==='KestrelAirframe'?this.slots.indexOf('Cloth'):-1,
      box:geometry.boundingBox,points:geometry.attributes.position.array,
      indices:geometry.index.array,name:row.key,material:geometry.attributes.materialId?.array??[]};
    for(let i=0;i<row.n;i++) {
      const matrix=fromField(row.placements,i*9);
      const area=body.box.clone().applyMatrix4(matrix);
      const ref={body,matrix,inverse:matrix.clone().invert(),area};
      if(fluid)this.fluids.push(ref);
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
    for(const ref of this.around) {
      if(ground?ref.body.trim:!forLens&&(ref.body.lens||ref.body.fluid))continue;
      length=scan(ref,this.ray,length,ground,this.hit);
    }
    for(const ref of this.dynamic) {
      if(!ref.enabled||ground&&ref.body.trim||forLens&&ref.tag==='HWBoundary')continue;
      length=scan(ref,this.ray,length,ground,this.hit);
    }
    return this.hit.length<Infinity ? this.hit:null;
  }
  // The firing line may cross districts outside the short camera neighbourhood.
  sight(origin,axis,limit) {
    if(!(limit>0))return null;
    this.ray.set(origin,axis);
    this.hit.length=Infinity;
    const stride=BUCKET*.5;
    const visited=new Set();
    for(let step=0;step<=limit+stride;step+=stride) {
      const distance=Math.min(limit,step);
      const x=snap(origin.x+axis.x*distance),z=snap(origin.z+axis.z*distance);
      for(let i=x-1;i<=x+1;i++) for(let j=z-1;j<=z+1;j++) {
        const refs=this.buckets.get(key(i,j));
        if(!refs)continue;
        for(const ref of refs) {
          if(visited.has(ref))continue;
          visited.add(ref);
          limit=scan(ref,this.ray,limit,false,this.hit);
        }
      }
    }
    for(const ref of this.dynamic)if(ref.enabled)limit=scan(ref,this.ray,limit,false,this.hit);
    return Number.isFinite(this.hit.length)?this.hit.length:null;
  }
  // Sample the authored footprint. At the dam the upper pool and tailrace
  // share a mesh but have different elevations, separated by 24 metres.
  water(x,z) {
    let nearest=256;
    this.wetHit.length=Infinity;
    this.ray.set(fluidOrigin.set(x,148,z),downAxis);
    for(const ref of this.fluids) {
      const {min,max}=ref.area;
      if(x<min.x||x>max.x||z<min.z||z>max.z)continue;
      nearest=scan(ref,this.ray,nearest,false,this.wetHit);
    }
    return Number.isFinite(this.wetHit.length)?this.wetHit.position.y:null;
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
  // A foot has area. A ray through the gap between a landing and a wall
  // (or two planks) must not drop an entire person through the deck.
  supportAt(x,z,y,rise,drop) {
    let base=this.ground(x,z,y,rise,drop);
    if(base!=null&&base>=y-FLOOR_GAP)return base;
    const elevations=[];
    for(const [dx,dz] of INSOLE) {
      const hit=this.down(x+dx,z+dz,y,Math.min(.127,rise),Math.min(.26,drop));
      if(!hit||hit.position.y<y-.23)continue;
      const level=hit.position.y;
      if(elevations.some(near=>Math.abs(near-level)<.048)&&(base==null||level>base)) {
        this.lastGround.name=hit.name;
        this.lastGround.slot=this.slots[hit.slot];
        base=level;
      }
      elevations.push(level);
    }
    return base;
  }
  overlap(pos,shape=BODY) {
    this.focus(pos.x,pos.z);
    return sweep(this,pos,0,0,this.support,cellsOf,shape,true);
  }
  clear(pos,dx,dz,shape=BODY) {
    const steps=Math.ceil(Math.hypot(dx,dz)/BODY.step);
    if(!steps)return true;
    this.focus(pos.x,pos.z);
    for(let i=1;i<=steps;i++) {
      const wall=sweep(this,pos,dx*i/steps,dz*i/steps,this.support,cellsOf,shape);
      if(wall) {
        this.hit.normal.set(wall.nx,0,wall.nz);
        this.hit.name=wall.name;this.hit.slot=wall.slot;
        return false;
      }
    }
    return true;
  }
  move(pos,dx,dz,shape=BODY) {
    const steps=Math.ceil(Math.hypot(dx,dz)/BODY.step);
    if(!steps)return false;
    let moved=false;
    for(let i=0;i<steps;i++) {
      this.focus(pos.x,pos.z);
      let sx=dx/steps,sz=dz/steps;
      // Resolve in the tangent direction, including corners shared by meshes.
      for(let j=0;j<4;j++) {
        const wall=sweep(this,pos,sx,sz,this.support,cellsOf,shape);
        if(!wall) {
          pos.x+=sx;pos.z+=sz;
          moved=true;
          break;
        }
        const into=-(sx*wall.nx+sz*wall.nz);
        const push=Math.min(into,wall.overlap+BODY.skin);
        sx+=push*wall.nx;sz+=push*wall.nz;
        if(sx*sx+sz*sz<.00000001)break;
      }
    }
    return moved;
  }
  ceiling(pos,dy) {
    if (dy<=0)return false;
    start.set(pos.x,pos.y+1.4,pos.z);
    return !!this.cast(start,direction.set(0,1,0),dy+.38);
  }
  arm(pivot,goal,guard=.078) {
    this.focus(pivot.x,pivot.z);
    direction.subVectors(goal,pivot);
    const length=direction.length();
    if(length<.025)return;
    direction.normalize();
    let distance=length;
    trial.set(-direction.z,0,direction.x).normalize();
    // Sweep the lens as well as its optical centre. Include the upper and
    // lower corners so pitching up cannot put the camera through a deck.
    lateral.copy(trial).multiplyScalar(.109);
    lensY.crossVectors(trial,direction).normalize().multiplyScalar(.09);
    for(const [side,up] of CORNERS) {
      candidate.copy(pivot).addScaledVector(lateral,side).addScaledVector(lensY,up);
      const hit=this.cast(candidate,direction,distance+.115,false,true);
      if(hit)distance=Math.min(distance,Math.max(.054,hit.length-.145));
    }
    goal.copy(pivot).addScaledVector(direction,distance);
    lensGuard.radius=guard;
    lensGuard.head=guard;
    lensGuard.foot=-guard;
    const retreat=guard*1.25;
    for(let i=0;distance>.06&&i<12;i++) {
      if(!sweep(this,goal,0,0,this.support,cellsOf,lensGuard,true))break;
      distance=Math.max(.054,distance-retreat);
      goal.copy(pivot).addScaledVector(direction,distance);
    }
  }
}
