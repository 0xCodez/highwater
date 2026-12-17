// All the workshop drawings use east, south, height, in metres.
import {BoxGeometry,BufferAttribute} from 'three';
import {TAU} from './field.js';

export const ID='Hoist · ';
export const polar=(angle,r,height)=>[r*Math.cos(angle),r*Math.sin(angle),height];

// Turn an open profile on a lathe. Shared vertices soften rolled edges. A
// second point at a change of slope gives a tight highlight on a milled lip.
// The optional third coordinate in the profile is the local occlusion tint.
export function turn(parts,finish,at,axis,profile,steps=32,start=0,arc=TAU) {
  const count=profile.length,along=(axis+1)%3,across=(axis+2)%3;
  const heights=[0],tangents=[];
  for(let j=0;j<count;j++) {
    const prev=profile[Math.max(0,j-1)],next=profile[Math.min(count-1,j+1)];
    const dr=next[0]-prev[0],dz=next[1]-prev[1],length=Math.hypot(dr,dz)||1;
    tangents.push([dz/length,-dr/length]);
    if(j)heights.push(heights[j-1]+Math.hypot(profile[j][0]-prev[0],profile[j][1]-prev[1]));
  }
  const circumference=profile[0][0]*arc;
  parts.surface(finish,steps,count-1,(u,v,i,j)=>{
    const angle=start+u*arc,cos=Math.cos(angle),sin=Math.sin(angle);
    const [radius,depth,shade=1]=profile[j],normal=[0,0,0],point=at.slice();
    point[axis]+=depth;point[along]+=cos*radius;point[across]+=sin*radius;
    normal[axis]=tangents[j][1];normal[along]=cos*tangents[j][0];normal[across]=sin*tangents[j][0];
    return [point,normal,circumference*u,heights[j],shade];
  });
}

export function lip(parts,finish,r1,r2,height,edge=.009,count=56,start=0,arc=TAU) {
  const bevel=Math.min(edge,(r2-r1)*.28);
  turn(parts,finish,[0,0,height],2,[
    [r2,-edge,.62],[r2,0],[r2-bevel,bevel,1.08],[r1+bevel,bevel],[r1,0,.8],[r1,-edge,.52]
  ],count,start,arc);
}

export function model(parts,name,parent,count=1) {
  const mesh=parts.build(ID+name,parent,count);
  // Static, single-instance batches have a fixed local sphere. Moving
  // instance lists and shadow-only rows are culled by their owner.
  if(count===1)mesh.frustumCulled=true;
  return mesh;
}

// Compact contact proxies for the jambs and call boxes. Hardware such as
// screws and etched slips stays within the envelope of its parent casting.
export function blocks(world,key,placements,motion='',body=new BoxGeometry(1,1,1)) {
  body.setAttribute('materialId',new BufferAttribute(
    new Uint8Array(body.attributes.position.count).fill(world.scenery.slots.indexOf('Metal')),1));
  body.computeBoundingBox();
  const row={key,motion,n:placements.length,placements:placements.flat(),floor:true};
  world.scenery.contact.register(row,body);
  return row.contacts;
}
