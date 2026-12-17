import {Vector3} from 'three';

// Player-space dimensions in metres. Step height applies only to the feet.
// The rest of the body is continuous, even when a pipe is only 12 mm thick.
export const BODY=Object.freeze({radius:.298,foot:.411,head:1.793,step:.116,eye:1.632,skin:.0012});
const FLAT=1e-8, TANGENT=.000002;
const p=new Vector3(),q=new Vector3(),r=new Vector3();
const center=new Vector3(),edge=new Vector3(),cross=new Vector3();
const triangle=[p,q,r];
const buffer=()=>Array.from({length:6},()=>new Vector3());
const under=buffer(),slice=buffer();
let stamp=0;
function clip(points,number,to,level,above) {
  let prev=points[number-1];
  let inside=above?prev.y>=level:prev.y<=level;
  let length=0;
  for(let i=0;i<number;i++) {
    const next=points[i];
    const keep=above?next.y>=level:next.y<=level;
    if(inside!==keep)to[length++].lerpVectors(prev,next,(level-prev.y)/(next.y-prev.y));
    if(keep)to[length++].copy(next);
    prev=next;inside=keep;
  }
  return length;
}

// Closest horizontal support of a triangle clipped to the actual body slab.
// Thin rails, the inner edge of a curved canopy and the top of a solid counter
// all give the same continuous contact. Never replace an arch by its AABB.
function face(state,ref,points,indices,index) {
  p.fromArray(points,indices[index]*3).applyMatrix4(ref.matrix);
  q.fromArray(points,indices[index+1]*3).applyMatrix4(ref.matrix);
  r.fromArray(points,indices[index+2]*3).applyMatrix4(ref.matrix);
  const {x,z,min,max,radius,dx,dz,stationary}=state;
  const floor=Math.min(p.y,q.y,r.y),ceiling=Math.max(p.y,q.y,r.y);
  if(ceiling<=min||floor>=max||
     Math.min(p.x,q.x,r.x)>x+radius||Math.max(p.x,q.x,r.x)<x-radius||
     Math.min(p.z,q.z,r.z)>z+radius||Math.max(p.z,q.z,r.z)<z-radius)return;
  let polygon=triangle,count=3;
  if(floor<min) {
    count=clip(polygon,count,under,min,true);
    if(!count)return;
    polygon=under;
  }
  if(ceiling>max){
    count=clip(polygon,count,slice,max,false);
    if(!count)return;
    polygon=slice;
  }
  let best=Infinity,nx=0,nz=0,positive=false,negative=false;
  let prev=polygon[count-1];
  for(let i=0;i<count;i++) {
    const next=polygon[i];
    const ex=next.x-prev.x,ez=next.z-prev.z;
    const ox=x-prev.x,oz=z-prev.z;
    const side=ox*ez-oz*ex;
    if(side>FLAT)positive=true;
    if(side< -FLAT)negative=true;
    const length=ex*ex+ez*ez;
    const u=length>FLAT?Math.max(0,Math.min(1,(ox*ex+oz*ez)/length)):0;
    const rx=ox-ex*u,rz=oz-ez*u;
    const sq=rx*rx+rz*rz;
    if(sq<best){best=sq;nx=rx;nz=rz}
    prev=next;
  }
  const inside=positive!==negative;
  if(!inside&&best>=radius*radius)return;
  let distance=Math.sqrt(best);
  if(distance>FLAT) {
    const factor=(inside?-1:1)/distance;
    nx*=factor;nz*=factor;
    if(inside)distance=-distance;
  } else {
    // A zero-distance seam is hit head on. Use the wall, not one of the
    // arbitrarily ordered triangle edges, as the slide plane.
    cross.subVectors(q,p).cross(edge.subVectors(r,p));
    const slope=Math.hypot(cross.x,cross.z);
    if(slope<FLAT){nx=0;nz=0}
    else {
      const sign=(cross.x*dx+cross.z*dz)>0?-1:1;
      nx=cross.x*sign/slope;nz=cross.z*sign/slope;
    }
  }
  // An avatar already touching the wall may back away or turn parallel.
  if(!stationary&&nx*dx+nz*dz>= -TANGENT)return;
  const overlap=radius-distance;
  if(overlap>state.overlap) {
    state.overlap=overlap;
    state.nx=nx;state.nz=nz;
    state.name=ref.body.name;
    state.slot=ref.body.material[indices[index]];
  }
}

function trace(ref,state,indexBody) {
  const {area,body}=ref;
  if(body.lens||body.fluid||body.probe||area.max.y<=state.min||area.min.y>=state.max||
     area.max.x<state.x-state.radius||area.min.x>state.x+state.radius||
     area.max.z<state.z-state.radius||area.min.z>state.z+state.radius)return;
  const {points,indices}=body;
  if(body.grid===undefined)body.grid=indexBody(body);
  const grid=body.grid;
  if(!grid) {
    for(let i=0;i<indices.length;i+=3)face(state,ref,points,indices,i);
    return;
  }
  const half=(state.max-state.min)*.5;
  center.set(state.x,state.min+half,state.z).applyMatrix4(ref.inverse);
  const inv=ref.inverse.elements;
  const rx=state.radius*Math.hypot(inv[0],inv[8])+half*Math.abs(inv[4]);
  const rz=state.radius*Math.hypot(inv[2],inv[10])+half*Math.abs(inv[6]);
  const left=grid.bin(center.x-rx),right=grid.bin(center.x+rx);
  const top=grid.row(center.z-rz),bottom=grid.row(center.z+rz);
  const token=++stamp;
  const seen=(grid.seen??=new Float64Array(indices.length/3));
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++) {
    const cell=j*grid.width+i;
    for(let k=grid.counts[cell];k<grid.counts[cell+1];k++) {
      const offset=grid.ids[k];
      if(seen[offset/3]===token)continue;
      seen[offset/3]=token;
      face(state,ref,points,indices,offset);
    }
  }
}

export function sweep(contact,pos,dx,dz,state,indexBody,shape=BODY,stationary=false) {
  state.x=pos.x+dx;state.z=pos.z+dz;
  state.dx=dx;state.dz=dz;
  state.min=pos.y+shape.foot;state.max=pos.y+shape.head;
  state.radius=shape.radius;
  state.stationary=stationary;
  state.overlap=0;
  for(const ref of contact.around)trace(ref,state,indexBody);
  for(const ref of contact.dynamic)if(ref.enabled)trace(ref,state,indexBody);
  return state.overlap>0?state:null;
}
