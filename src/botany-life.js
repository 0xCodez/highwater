// A short layer beneath the authored flowers and sedges. One instanced draw,
// sampled from the actual ground triangles. No writes to collision, navigation
// or the scene's own LOD rows. All scattering is keyed to world grid cells.
import * as THREE from 'three';
import {color,mulberry32,smooth,TAU} from './field.js';

const GRID={spacing:.348,seed:290569,guard:1.43,update:.128};
const RADII=[0,5.3,7.4,8.86,10.58];
const BLADES=15;
const overlaysInField=new Set([
  'PathThroughAlders','HouseDrive','GullyCrossing','CantileverGate','BirchGrove',
  'AshBanks','ObsidianShelf','CairnIsle','BlueLanding','WatchOak','PetalBanks',
  'CornflowerBank','WeirRoad','SpringBanks','SpringFord','DrainageGully','UphillBrook',
  'FishingPier','BellmouthCatwalk','BellmouthCliffWalk','WeirPromontory'
]);
const obstacles=/^(Erratic[0-9]+|(?:Mill|Kiln)_[0-9]+|MillStop|ViaductArch|ViaductPillar|StartPad|SunCourt|SummerDeck|CopperHearth|BoughShelter)$/;

function tuftGeometry(rush) {
  const random=mulberry32(GRID.seed);
  const position=[],normal=[],uv=[],dye=[],index=[];
  const bases=['larch','pine','leaf','clover'];
  const tips=['clover','willow','moss','straw'];
  function vertex(x,y,z,nx,nz,u,v,tone) {
    position.push(x,y,z);normal.push(nx,.59,nz);uv.push(u,v);
    dye.push(tone.r,tone.g,tone.b,v);
  }
  for(let blade=0;blade<BLADES;blade++) {
    // Two overlapping fans, some broader leaves at the roots and a few
    // upright dry tips. Blades have a curved spine and a tapering cross-section.
    const broad=blade<4;
    const heading=random()*TAU;
    const cosine=Math.cos(heading),sine=Math.sin(heading);
    const fan=blade%2?-.047:.059;
    const x=(random()-.5)*.084+fan,z=(random()-.5)*.127;
    const height=broad?.059+random()*.059:.096+random()*.157;
    const lean=(broad?.115:.067)*(.46+random());
    const width=broad?.0098+random()*.0067:.0046+random()*.0048;
    const root=color(bases[blade%bases.length]).multiplyScalar(.756).convertLinearToSRGB();
    const tip=color(tips[blade===BLADES-1?3:Math.floor(random()*3)]).convertLinearToSRGB();
    const half=root.clone().lerp(tip,.685);
    const base=position.length/3;
    for(const side of [-1,1]) {
      const spread=side*width;
      vertex(x-spread*sine,-.033,z+spread*cosine,cosine,sine,side>0?1:0,0,root);
    }
    for(const side of [-1,1]) {
      const spread=side*width*(broad?1.16:.734);
      vertex(x+lean*.297*cosine-spread*sine,height*.617,z+lean*.297*sine+spread*cosine,
        cosine-side*sine*.34,sine+side*cosine*.34,side>0?1:0,.456,half);
    }
    vertex(x+lean*cosine,height,z+lean*sine,cosine,sine,.5,1,tip);
    index.push(base,base+1,base+2,base+2,base+1,base+3,base+2,base+3,base+4);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('dye',new THREE.Float32BufferAttribute(dye,4));
  geometry.setAttribute('materialId',new THREE.Uint8BufferAttribute(new Uint8Array(position.length/3).fill(rush),1));
  geometry.setIndex(index);
  return geometry;
}

// Survey quads have non-uniform spacing, increasing X within each row and Z
// between rows. Bracket each axis, then interpolate the actual triangle under
// the seed, including the colour channels that define the painted road edges.
function terrainGrid(geometry) {
  const {position,dye}=geometry.attributes;
  const p=position.array;
  let width=1;
  while(width<position.count&&p[width*3+2]===p[2])width++;
  const height=position.count/width;
  if(width<2||!Number.isInteger(height)||height<2||p[2]!==p[5])return null;
  const xAxis=Float32Array.from({length:width},(_,i)=>p[i*3]);
  const zAxis=Float32Array.from({length:height},(_,i)=>p[i*width*3+2]);
  if(xAxis[0]>=xAxis.at(-1)||zAxis[0]>=zAxis.at(-1))return null;
  return {p,dye:dye.array,width,xAxis,zAxis,box:geometry.boundingBox};
}

function bin(axis,value) {
  let lo=0,hi=axis.length-1;
  while(hi-lo>1) {
    const i=(lo+hi)>>1;
    if(value<axis[i])hi=i;
    else lo=i;
  }
  return lo;
}

function ground(grid,x,z,target) {
  const {width,p,xAxis,zAxis,dye}=grid;
  const col=bin(xAxis,x),row=bin(zAxis,z);
  const spanX=xAxis[col+1]-xAxis[col],spanZ=zAxis[row+1]-zAxis[row];
  const u=(x-xAxis[col])/spanX,v=(z-zAxis[row])/spanZ;
  const a=row*width+col,b=a+(u>=v?1:width),c=a+width+1;
  const wa=1-Math.max(u,v),wb=Math.abs(u-v),wc=Math.min(u,v);
  const ya=p[3*a+1],yb=p[3*b+1],yc=p[3*c+1];
  target.y=wa*ya+wb*yb+wc*yc;
  target.dx=(u>=v?yb-ya:yc-yb)/spanX;
  target.dz=(u>=v?yc-yb:yb-ya)/spanZ;
  const paint=dye[a*4]*wa+dye[b*4]*wb+dye[c*4]*wc;
  const cliff=dye[a*4+1]*wa+dye[b*4+1]*wb+dye[c*4+1]*wc;
  const bare=dye[a*4+2]*wa+dye[b*4+2]*wb+dye[c*4+2]*wc;
  // The vertex colours on disk use sRGB, not the linear weights of the shader.
  target.growth=1-smooth(Math.max(paint,cliff,bare*.86)/255,.19,.685);
}

// A few paths, the pier and the burnt grove have their own thin overlay above
// the terrain, independent of the terrain paint. Conservatively mask touched
// cells from the projected triangles. Build only on first approach.
function paved(geometry) {
  const p=geometry.attributes.position.array,index=geometry.index.array;
  const scale=1/GRID.spacing;
  const {min,max}=geometry.boundingBox;
  const originX=Math.floor(min.x*scale),originZ=Math.floor(min.z*scale);
  const width=Math.floor(max.x*scale)-originX+1,height=Math.floor(max.z*scale)-originZ+1;
  // One bit per cell within the local footprint, no per-cell objects.
  const mask=new Uint8Array(Math.ceil(width*height/8));
  for(let i=0;i<index.length;i+=3) {
    const a=3*index[i],b=3*index[i+1],c=3*index[i+2];
    const minX=Math.floor(Math.min(p[a],p[b],p[c])*scale);
    const maxX=Math.floor(Math.max(p[a],p[b],p[c])*scale);
    const minZ=Math.floor(Math.min(p[a+2],p[b+2],p[c+2])*scale);
    const maxZ=Math.floor(Math.max(p[a+2],p[b+2],p[c+2])*scale);
    for(let z=minZ;z<=maxZ;z++) {
      const row=(z-originZ)*width-originX;
      for(let key=row+minX;key<=row+maxX;key++)mask[key>>>3]|=1<<(key&7);
    }
  }
  return (i,j)=>{
    const x=i-originX,z=j-originZ;
    if(x<0||x>=width||z<0||z>=height)return false;
    const key=z*width+x;
    return (mask[key>>>3]&(1<<(key&7)))!==0;
  };
}

// Check both whole scattering windows and individual cells against the mown
// civic ground, the village floor, the bore entrances and the dam.
function meadow(x,z,radius) {
  if(x>408+radius&&z<260-radius||x<54-radius&&z> -75+radius&&z<76-radius)return false;
  if(x>60+radius&&x<87-radius&&z>48+radius&&z<75-radius)return false;
  return x<=660+radius||z<=403+radius;
}
function dryLand(x,z,y) {
  if(x>500&&z>280&&z<450&&y<3.227||y<.084)return false;
  if(Math.abs(Math.hypot(x-600,z-336)-32.4)<1.16||Math.hypot(x-538,z-274)<1.36)return false;
  return true;
}

export function understory(world) {
  const {scenery,actor,tuning,scene,lights}=world;
  const grids=[],overlays=[],blocks=[];
  const local=new THREE.Matrix4();
  let tufts,candidates;
  function initialise() {
    // Rebuilt village entrances extend beyond the bank shell. The same
    // door dimensions that define the steps reserve room for the landing.
    for(const site of world.village?.sites??[])for(const door of site.doors) {
      const edge=door.back?site.d:0;
      const front=door.back?edge:edge-door.distance;
      const rear=door.back?edge+door.distance:edge;
      blocks.push(new THREE.Box3(
        new THREE.Vector3(door.u-door.width*.5,door.height,front),
        new THREE.Vector3(door.u+door.width*.5,door.height,rear)
      ).applyMatrix4(site.basis).expandByScalar(.29));
    }
    // Each cell has at most one root. All touched cells lie inside the view
    // circle plus one cell diagonal. Tier 0 never needs these buffers.
    const radius=RADII[world.small?2:RADII.length-1]+GRID.guard;
    const capacity=Math.ceil(Math.PI*(radius/GRID.spacing+Math.SQRT2)**2);
    candidates=new Float32Array(capacity*8);
    tufts=new THREE.InstancedMesh(tuftGeometry(scenery.slots.indexOf('Rush')),lights.opaque,capacity);
    tufts.name='Highwater · short grass';
    tufts.matrixAutoUpdate=false;tufts.frustumCulled=false;
    tufts.receiveShadow=true;tufts.castShadow=false;
    tufts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    tufts.visible=false;tufts.count=0;
    scene.add(tufts);
  }
  let known=0,loadedTier=-1;
  const centre=new THREE.Vector3(Infinity,0,0),last=centre.clone();
  const soil={y:0,dx:0,dz:0,growth:0};
  let count=0;
  function discover() {
    for(;known<scenery.rows.length;known++) {
      const row=scenery.rows[known];
      const geometry=row.models[0].geometry;
      if(obstacles.test(row.key)) {
        for(let i=0;i<row.n;i++)blocks.push(geometry.boundingBox.clone()
          .applyMatrix4(local.fromArray(row.initial,i*16)).expandByScalar(.09));
        continue;
      }
      if(row.n!==1||row.active)continue;
      if(overlaysInField.has(row.key))overlays.push({geometry,box:geometry.boundingBox});
      if(!row.key.startsWith('Basin_')&&row.key!=='WeirHeadland')continue;
      const material=scenery.slots[geometry.attributes.materialId.array[0]];
      if(material!=='Soil'&&material!=='CutGround')continue;
      const grid=terrainGrid(geometry);
      if(grid)grids.push(grid);
    }
  }

  function scatter(position,level) {
    discover();
    const extent=RADII[level]+GRID.guard;
    centre.copy(position);loadedTier=level;count=0;
    if(!meadow(position.x,position.z,extent))return;
    const tiles=grids.filter(grid=>grid.box.distanceToPoint(position)<extent+2);
    if(!tiles.length)return;
    const paths=overlays.filter(path=>path.box.distanceToPoint(position)<extent+2);
    const obstaclesNear=blocks.filter(box=>box.distanceToPoint(position)<extent+2);
    for(const path of paths)path.mask??=paved(path.geometry);
    const cells=Math.ceil(extent/GRID.spacing);
    const ix=Math.floor(position.x/GRID.spacing),iz=Math.floor(position.z/GRID.spacing);
    for(let i=ix-cells;i<=ix+cells;i++) {
      const random=mulberry32(GRID.seed+Math.imul(i,287117));
      // A cell's seed must also depend on Z. Changing the window must never
      // move a seed in the part of the world still visible in the new window.
      const line=Math.floor(random()*4294967296);
      cell: for(let j=iz-cells;j<=iz+cells;j++) {
        const draw=mulberry32(line+Math.imul(j,104729));
        const keep=draw();
        if(level===1&&keep>.49)continue;
        const x=(i+.05+.9*draw())*GRID.spacing,z=(j+.05+.9*draw())*GRID.spacing;
        if((x-position.x)**2+(z-position.z)**2>extent**2||!meadow(x,z,0))continue;
        for(const path of paths)if(path.mask(i,j))continue cell;
        for(const {min,max} of obstaclesNear)if(x>=min.x&&x<=max.x&&z>=min.z&&z<=max.z)continue cell;
        let top=-Infinity,growth=0,dx=0,dz=0;
        for(const tile of tiles) {
          const {min,max}=tile.box;
          if(x<min.x||x>=max.x||z<min.z||z>=max.z)continue;
          ground(tile,x,z,soil);
          if(soil.y<=top)continue;
          top=soil.y;growth=soil.growth;dx=soil.dx;dz=soil.dz;
        }
        if(growth<.081||Math.abs(top-position.y)>5.16||dx*dx+dz*dz>.846||!dryLand(x,z,top))continue;
        const thicket=.556+.187*Math.sin(1.327*x+.838*z)+.194*Math.sin(2.821*z-.745*x)+.11*Math.cos(4.74*x-2.13*z);
        if(draw()>thicket*growth)continue;
        const size=.596+.651*draw(),angle=TAU*draw(),index=count++*8;
        const mown=(x-600)**2+(z-336)**2<42**2?.534:1;
        candidates[index]=x;candidates[index+1]=top-.004;candidates[index+2]=z;
        candidates[index+3]=size*Math.cos(angle);candidates[index+4]=size*Math.sin(angle);
        candidates[index+5]=dx;candidates[index+6]=dz;
        candidates[index+7]=growth*mown*size*(.461+.887*thicket);
      }
    }
  }
  // Wind and foot contact are resolved in the shader using the game clock.
  // Only camera-relative streaming needs CPU work on each step.
  function step() {
    const {pos}=actor;
    const tier=world.small?Math.min(tuning.level,2):tuning.level;
    if(tier===0||world.events?.vehicle||actor.swimming||world.lights.state.uShelter.value>.36) {
      if(tufts)tufts.visible=false;
      last.x=Infinity;return;
    }
    if(!tufts)initialise();
    const changed=known!==scenery.rows.length||loadedTier!==tier;
    if(!changed&&last.distanceToSquared(pos)<GRID.update**2)return;
    if(changed||centre.distanceToSquared(pos)>GRID.guard**2)scatter(pos,tier);
    last.copy(pos);tufts.count=0;
    const limit=RADII[tier],buffer=tufts.instanceMatrix.array;
    for(let i=0;i<count*8;i+=8) {
      const x=candidates[i],y=candidates[i+1],z=candidates[i+2];
      const gap=(x-pos.x)**2+(z-pos.z)**2;
      const amount=1-smooth(gap,(limit*.53)**2,limit**2);
      if(amount<.039)continue;
      const cos=candidates[i+3],sin=candidates[i+4],sx=candidates[i+5],sz=candidates[i+6];
      const start=(tufts.count++)*16;
      // Match the slope at the roots while the tips continue to grow upwards.
      buffer[start]=cos;buffer[start+1]=cos*sx+sin*sz;buffer[start+2]=sin;
      buffer[start+4]=0;buffer[start+5]=candidates[i+7]*amount;buffer[start+6]=0;
      buffer[start+8]=-sin;buffer[start+9]=cos*sz-sin*sx;buffer[start+10]=cos;
      buffer[start+12]=x;buffer[start+13]=y;buffer[start+14]=z;
    }
    tufts.visible=tufts.count>0;
    if(tufts.visible) {
      tufts.instanceMatrix.clearUpdateRanges();
      tufts.instanceMatrix.addUpdateRange(0,16*tufts.count);
      tufts.instanceMatrix.needsUpdate=true;
    }
  }
  return {step};
}
