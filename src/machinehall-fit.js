// All drawings in this room use the survey axes (east, south, up). Each
// placement carries its frame to the colliders, faceplates and turning parts.
import {Box3,BoxGeometry,BufferAttribute,BufferGeometry,DynamicDrawUsage,Frustum,
  Group,Mesh,Matrix4,Sphere,Vector3} from 'three';
import {BOTH,workshop,path} from './event-workshop.js';
import {frame} from './event-motion.js';
import {DEG,mix,TAU} from './field.js';

export const PASSAGE=-135*DEG, BAY=4.686, FIRST=41.036;
export const HATCH=Math.hypot(62,62), ROOM_RADIUS=39.446, RAIL=11.52;
export const center=i=>FIRST+BAY*i;
export const turn=side=>side>0?0:Math.PI;
export const radial=(angle,radius,z=0)=>[radius*Math.cos(angle),radius*Math.sin(angle),z];
export const pose=(x=0,y=0,z=0,yaw=0)=>frame(new Matrix4(),x,y,z,yaw);
export const offset=(base,...args)=>base.clone().multiply(pose(...args));
export const curve=(start,guide,end,n=7)=>path(n,t=>start.map((v,i)=>
  mix(mix(v,guide[i],t),mix(guide[i],end[i],t),t)));
export const bezier=(start,a,b,end,n=10)=>path(n,t=>start.map((v,i)=>{
  const s=1-t;
  return v*s*s*s+3*a[i]*s*s*t+3*b[i]*s*t*t+end[i]*t*t*t;
}));

// Continue the shared surface's boot contact through the reflected light
// on the deck. The traveller can be on a moving deck above the same XZ.
export const FOOT_CONTACT=/*glsl*/`
uniform vec3 uTraveller; // sole position in world space
uniform vec4 uStep;      // pace, heading, grounded, wet
float footContact(vec3 point){
  float contact=1.-smoothstep(.06,.61,length(point.xz-uTraveller.xz));
  return contact*(1.-smoothstep(.04,.63,abs(point.y-uTraveller.y)))*uStep.z;
}`;

// Horizontal turnings, specified as a sequence of (radius,height) sections.
// Sharp shoulders have their own normals. Long faces unwrap in metres.
export function turnings(parts,style,center,profile,count=64,start=0,sweep=TAU) {
  for(let i=1;i<profile.length;i++) {
    const [r0,z0]=profile[i-1],[r1,z1]=profile[i];
    const len=Math.hypot(r1-r0,z1-z0);
    parts.surface(style,count,1,(u,v)=>{
      const a=start+u*sweep,cos=Math.cos(a),sin=Math.sin(a),r=mix(r0,r1,v);
      return [[center[0]+cos*r,center[1]+sin*r,center[2]+mix(z0,z1,v)],
        [cos*(z1-z0)/len,sin*(z1-z0)/len,(r0-r1)/len],u*sweep*r0,v*len];
    });
  }
}

function printBatch(tiles) {
  const point=[],uv=[],map=[];
  // Width and height describe a front facing the operator on the -Y side.
  // Pass vectors to fit legends to backs, returns, worktops or angled fascias.
  function print(key,center,right,up,phase=0) {
    const [x,y,w,h,mode]=tiles[key];
    if(typeof right==='number')right=[-right,0,0];
    if(typeof up==='number')up=[0,0,up];
    for(const v of BOTH)for(const u of BOTH) {
      for(const axis of [0,2,1])point.push(center[axis]+.5*(u*right[axis]+v*up[axis]));
      uv.push(x+w*(u+1)*.5,y+h*(v+1)*.5);
      map.push(u,v,mode,phase);
    }
  }
  return {print,point,uv,map};
}

// All printed faces, from one tag to a bank of monitors, fit a single draw.
// Bake each rigid face once. Only the small index list changes when a row
// enters or leaves view. Moving blades carry no paint from the atlas.
function printing(material,root) {
  const positions=[],uv=[],legend=[],p=new Vector3();
  let mesh;
  function place(plate,matrix) {
    const start=positions.length/3;
    const stamp=matrix.elements[12]*.142+matrix.elements[14]*.337;
    const phase=stamp-Math.floor(stamp);
    for(let i=0;i<plate.point.length;i+=3) {
      p.fromArray(plate.point,i).applyMatrix4(matrix);
      positions.push(p.x,p.y,p.z);
    }
    for(const coord of plate.uv)uv.push(coord);
    for(let i=0;i<plate.map.length;i+=4) {
      const id=plate.map[i+3];
      legend.push(plate.map[i],plate.map[i+1],plate.map[i+2],id>199?id:id+phase);
    }
    return {start,end:positions.length/3};
  }
  function finish() {
    const geometry=new BufferGeometry();
    for(const [name,list,width] of [['position',positions,3],['uv',uv,2],['legend',legend,4]]){
      geometry.setAttribute(name,new BufferAttribute(new Float32Array(list),width));
      list.length=0;
    }
    const count=geometry.attributes.position.count;
    const Type=count>65535?Uint32Array:Uint16Array;
    geometry.setIndex(new BufferAttribute(new Type(count/4*6),1).setUsage(DynamicDrawUsage));
    geometry.setDrawRange(0,0);
    mesh=new Mesh(geometry,material);
    mesh.frustumCulled=false;
    mesh.name='Machine hall · instrument faces';
    root.add(mesh);
  }
  function refresh(items) {
    const {index}=mesh.geometry;
    let count=0;
    for(const {visible,number,printed} of items)if(printed)for(let i=0;i<number;i++) {
      const {start,end}=visible[i].print;
      for(let k=start;k<end;k+=4){
        index.array[count++]=k;index.array[count++]=k+1;index.array[count++]=k+3;
        index.array[count++]=k;index.array[count++]=k+3;index.array[count++]=k+2;
      }
    }
    mesh.geometry.setDrawRange(0,count);
    mesh.visible=count>0;
    if(count){
      index.clearUpdateRanges();
      index.addUpdateRange(0,count);
      index.needsUpdate=true;
    }
  }
  return {place,finish,refresh};
}

// One unit cube serves every static box contact. Prefixes are deliberate:
// Traveller recognises the dry decks below the lake when restoring a bookmark.
export function solids(world) {
  const geometry=new BoxGeometry();
  geometry.computeBoundingBox();
  const metal=world.scenery.slots.indexOf('Metal');
  geometry.setAttribute('materialId',new BufferAttribute(new Uint8Array(geometry.attributes.position.count).fill(metal),1));
  const rows=new Map();
  function block(key,base,center,size,angle=0) {
    const matrix=offset(base,...center,angle).elements;
    const row=rows.get(key)??[];
    row.push(matrix[12],matrix[14],matrix[13],Math.atan2(matrix[2],matrix[0])/DEG,...size,0,0);
    rows.set(key,row);
  }
  function register() {
    for(const [key,placements] of rows)
      world.scenery.contact.register({key,n:placements.length/9,placements,floor:true},geometry);
    rows.clear();
  }
  return {block,register};
}

// Share a template across a whole bank. Frustum, distance and the tunnel
// portal all clip the visible instance list before a draw reaches WebGL.
export function fabrication(world,atlas,base) {
  const root=new Group(),items=[];
  const clip=new Matrix4(),frustum=new Frustum(),sphere=new Sphere(),eye=new Vector3();
  const viewToPassage=base.clone().multiply(pose(0,0,0,PASSAGE)).invert();
  const work=new Matrix4();
  root.matrixAutoUpdate=false;
  root.matrix.copy(base);
  root.name='Machine hall';
  world.scene.add(root);

  const press=printing(atlas.material,root);
  const toTunnel=pose(0,0,0,-PASSAGE);
  function batch(name,frames,draw,options={}) {
    const shop=workshop(world);
    const plate=printBatch(atlas.tiles);
    draw({...shop,print:plate.print});
    const hardware=options.printOnly?null:shop.build('Machine hall · '+name,root,frames.length);
    const printed=plate.point.length>0;
    const box=new Box3();
    if(printed)box.setFromArray(plate.point);
    if(hardware){
      hardware.geometry.computeBoundingBox();
      box.union(hardware.geometry.boundingBox);
    }
    const bounds=box.getBoundingSphere(new Sphere());
    const placements=frames.map((matrix,index)=>{
      const location=bounds.center.clone().applyMatrix4(matrix).applyMatrix4(base);
      const aperture=box.clone().applyMatrix4(work.multiplyMatrices(toTunnel,matrix));
      return {index,matrix,location,aperture,print:printed?press.place(plate,matrix):null};
    });
    items.push({hardware,placements,printed,r:bounds.radius,range:options.range??Infinity,
      move:options.move,visible:new Array(placements.length),number:0});
  }

  function step(camera,t) {
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(clip);
    eye.copy(camera.position).applyMatrix4(viewToPassage);
    let redraw=false;
    for(const item of items) {
      const {r,placements,range,move,hardware,visible}=item;
      const limit=(range+r)**2;
      let n=0,changed=false;
      for(const station of placements) {
        const {location,aperture,matrix,index}=station;
        if(location.distanceToSquared(camera.position)>limit)continue;
        if(!frustum.intersectsSphere(sphere.set(location,r)))continue;
        if(hiddenByDoor(eye,aperture))continue;
        if(visible[n]!==station){changed=true;visible[n]=station}
        if(hardware&&(changed||move))hardware.setMatrixAt(n,move?move(work.copy(matrix),t,index):matrix);
        n++;
      }
      if(item.number!==n){changed=true;item.number=n}
      if(changed&&item.printed)redraw=true;
      if(!hardware)continue;
      hardware.count=n;
      hardware.visible=n>0;
      if(!n||(!changed&&!move))continue;
      hardware.instanceMatrix.clearUpdateRanges();
      hardware.instanceMatrix.addUpdateRange(0,n*16);
      hardware.instanceMatrix.needsUpdate=true;
    }
    if(redraw)press.refresh(items);
  }
  return {root,batch,step,finish:press.finish};
}

// Project the nearest and furthest edges of the object onto the gate plane.
// An object crossing the threshold itself is never culled by this test.
function hiddenByDoor(eye,{min,max}) {
  const threshold=ROOM_RADIUS-.71;
  if(eye.x>=threshold?max.x>=threshold:min.x<=threshold)return false;
  const a=(threshold-eye.x)/(min.x-eye.x),b=(threshold-eye.x)/(max.x-eye.x);
  return Math.min(mix(eye.y,min.y,a),mix(eye.y,min.y,b))>3.98||
    Math.min(mix(eye.z,min.z,a),mix(eye.z,min.z,b))>2.27||
    Math.max(mix(eye.z,max.z,a),mix(eye.z,max.z,b))< -2.27;
}
