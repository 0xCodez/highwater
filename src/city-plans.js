// Street addresses follow the authored instance order in the Meridian bank.
// Each lease picks the façade with a continuous public approach. On the hills
// the stone foundation is raised to clear the land behind the front room.
// Fields: frontage, trade card, foundation lift (m), tread count, street drop (m).
export const LEASES={
  DawnSpire:[
    ['W',14,0,1,0.3],
  ],
  Ministry:[
    ['E',12,0,2,0.39],
    ['S',10,0,1,0.3],
    ['W',15,0,1,0.27],
  ],
  CivicCrown:[
    ['E',13,0.71,4,0.82],
    ['S',9,0,1,0.29],
    ['W',8,0,1,0.35],
    ['W',10,0.05,4,1.11],
    ['S',11,2.85,6,0.74],
    ['N',9,3.02,4,0.47],
    ['S',13,3.65,8,1.32],
    ['S',0,5.89,9,1.78],
  ],
  Slender:[
    ['S',4,0,0,0.15],
    ['N',1,0.02,0,0.14],
    ['S',4,7.85,1,-0.37],
    ['N',15,1.11,2,0.53],
    ['S',1,1.35,4,0.99],
    ['W',3,2.14,9,1.91],
    ['S',2,2.09,3,0.97],
    ['S',9,2.59,4,0.24],
    ['E',11,3.39,7,0.97],
  ],
  BandTower:[
    ['E',3,0,1,0.35],
    ['N',11,0,1,0.29],
    ['W',10,0,0,0.18],
    ['E',15,0,1,0.26],
    ['W',0,0,2,0.35],
    ['S',12,0,8,1.52],
    ['S',1,6.9,2,1.36],
    ['S',3,2.49,8,1.57],
    ['N',4,2.29,6,1.19],
    ['S',12,4,6,0.91],
    ['S',1,4.61,16,3.01],
    ['W',11,3.36,4,0.96],
  ],
  Townhouse:[
    ['N',3,1.46,9,1.67],
    ['S',0,0.85,6,1.13],
    ['W',9,0,4,0.54],
    null,
    null,
    ['W',4,0.51,5,1],
    ['W',1,0,11,2.4],
    ['W',3,0,7,1.71],
    ['N',11,1.74,4,0.18],
    ['W',0,1.3,6,1.24],
  ],
};

export function direction(face) {
  const {x,z}=face.outward;
  return Math.abs(x)>.5?(x>0?'E':'W'):(z>0?'S':'N');
}
export function footprint(block,face) {
  const m=block.matrix.elements;
  const scale=Math.hypot(m[0],m[1],m[2]);
  const bay=face.bay*scale;
  const width=3*bay-.065;
  const depth=Math.min(8.746,Math.max(6.119,width*.763));
  return {width,depth,bay,scale,offset:face.columns%2?0:bay*.5};
}

export const TREAD=.362;
export const RISE=.187;

// Raise only the original shell. The street-facing stair, projected rooms,
// trim and furniture are all subsequently built in this same transform.
export function prepareLeases(blocks,shops) {
  for(const block of blocks) {
    const lease=LEASES[block.key]?.[block.index];
    if(!lease)continue;
    const [side,trade,lift,steps,drop]=lease;
    const face=block.faces.find(item=>!item.tier&&direction(item)===side);
    if(!face)continue;
    const {row,index,matrix}=block;
    const {width,depth,scale,bay,offset}=footprint(block,face);
    if(lift>0) {
      block.base.y+=lift;
      row.placements[index*9+2]+=lift;
      matrix.elements[13]=row.initial[index*16+13]=block.base.y;
      row.sphere[index*4+1]+=lift;
      row.bounds.max.y=Math.max(row.bounds.max.y,row.sphere[index*4+1]+row.sphere[index*4+3]);
    }
    const outward=face.outward.clone().transformDirection(matrix);
    const {x:nx,z:nz}=outward;
    const middle=face.centre.clone().applyMatrix4(matrix);
    const east=middle.x+1.12*scale*nx+nz*offset,south=middle.z+1.12*scale*nz-nx*offset;
    const vertical=matrix.elements[5];
    const y=block.base.y+vertical*.39+.022;
    const heading=Math.atan2(-nz,-nx)*180/Math.PI;
    function place(across,inside,turn=0) {
      return [east+across*nz-inside*nx,south-across*nx-inside*nz,heading+turn,y];
    }
    function local(x,z) {
      return [(x-east)*nz-(z-south)*nx,-(x-east)*nx-(z-south)*nz];
    }
    const outside=place(0,-Math.max(3.31,steps*TREAD+1.9));
    outside[3]-=drop;
    const id=block.key+'-'+index;
    const branch=shops.findIndex(row=>row[3]===id);
    const sign=branch<0?trade:branch;
    const [name,label]=shops[sign];
    block.entry={id,kind:'lobby',name,label,trade,sign,front:side,
      counterDepth:depth*.71,door:place(0,0),outside,place,local,nx,nz,vertical,
      width,depth,scale,bay,offset,pier:face.pier,steps,storey:face.storey,seed:block.id};
  }
}


// Old forest placements predate the eastern terraces. Cull only roots inside
// a building or its stair court. The crown, trunk and physics capsule must be
// retired together. All three use exactly the same position from grove.bank.
export function clearFoundations(scenery,blocks) {
  const cameraLength=4.12;
  const crownRadius=3.18;
  const sites=blocks.map(block=>{
    const basis=block.matrix.clone().invert();
    const front=block.faces.find(face=>direction(face)==='S');
    const side=block.faces.find(face=>direction(face)==='E');
    return {x:block.base.x,z:block.base.z,m:basis.elements,w:front.width*.5+1.94,
      d:side.width*.5+1.94,entry:block.entry};
  });
  function occupied(x,z) {
    if(x<470||x>799||z<-226||z>205)return false;
    for(const site of sites) {
      if(Math.abs(x-site.x)>40||Math.abs(z-site.z)>40)continue;
      const {m,w,d,entry}=site;
      const u=m[0]*x+m[8]*z+m[12],v=m[2]*x+m[10]*z+m[14];
      if(Math.abs(u)<w&&Math.abs(v)<d)return true;
      if(entry) {
        const [lateral,dist]=entry.local(x,z);
        // Reserve the sightline from a shoulder camera, too. Some fir crowns
        // reached the player from behind the steps, with clear feet below.
        const approach=Math.max(entry.steps*TREAD+1.9,3.31);
        if(dist<0&&dist>-(approach+cameraLength+.635)&&Math.abs(lateral)<crownRadius)return true;
      }
    }
    return false;
  }
  const hidden=new Set();
  for(const row of scenery.rows) {
    const woody=row.stem||row.tree;
    if(!woody&&!/^(Copse|Escarpment|Tuft|Chamomile)/.test(row.key))continue;
    let keep=0;
    for(let i=0;i<row.n;i++) {
      const x=row.placements[i*9],z=row.placements[i*9+1];
      if(occupied(x,z)) {
        if(woody)hidden.add(x+'/'+z);
        continue;
      }
      if(keep!==i) {
        row.initial.copyWithin(keep*16,i*16,i*16+16);
        row.sphere.copyWithin(keep*4,i*4,i*4+4);
        row.placements.copyWithin(keep*9,i*9,i*9+9);
      }
      keep++;
    }
    row.n=keep;
  }
  const contact=scenery.contact;
  if(hidden.size) {
    for(const refs of contact.buckets.values()) {
      for(let i=refs.length-1;i>=0;i--) {
        const ref=refs[i];
        if(!ref.body.name.startsWith('Stem_'))continue;
        const p=ref.matrix.elements;
        if(hidden.has(p[12]+'/'+p[14]))refs.splice(i,1);
      }
    }
    contact.center.x=Infinity;
  }
  return hidden.size;
}
