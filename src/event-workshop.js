import {BufferAttribute,BufferGeometry,CanvasTexture,DoubleSide,DynamicDrawUsage,
  InstancedMesh,Matrix4,Mesh,MeshBasicMaterial,SRGBColorSpace} from 'three';
import {mix,palette,TAU} from './field.js';

// The rolling stock and aircraft use the same atlas, physical metres, and
// east/south/up coordinates as the underlying collision meshes. Each batch
// has one solid draw and, only when needed, one additional pass for glass.
const FINISH={
  ink:['Metal','pupil'],steel:['Metal','iron'],cool:['Metal','riverEye'],
  blued:['BlueIron','smoked'],dark:['Metal','coal'],silver:['Polish','silver'],
  gold:['Brass','inlay'],brass:['Brass','brass'],aged:['Brass','tarnish'],
  enamel:['Enamel','patina'],jade:['Enamel','smoked'],ocean:['Enamel','lake'],
  ivory:['Enamel','facade'],red:['Enamel','flag'],signal:['Enamel','poppy'],
  tan:['Leather','cork'],leather:['Leather','hide'],suede:['Cloth','seam'],
  plum:['Leather','signal'],padding:['Leather','smoked'],strap:['Leather','undershirt'],
  fabric:['Cloth','enamel'],carpet:['Jacquard','signal'],oak:['Oak','cedar'],
  walnut:['DarkWood','hide'],cream:['FineStone','quartz'],linen:['Cloth','tag'],
  sun:['Lamp','noon'],lamp:['Lamp','worklight'],ice:['Cold','foam'],
  stop:['Glow','poppy'],live:['Glow','inlet'],glint:['Glow','glint'],
  pane:['Glass','summer'],rain:['RainGlass','smoked'],tint:['Glass','conduit']
};
export const BOTH=[-1,1];
export const EX=[1,0,0],EY=[0,1,0],EZ=[0,0,1];
const axes=[EX,EY,EZ];
const length=([x,y,z])=>Math.hypot(x,y,z);
const unit=v=>scale(v,1/(length(v)||1));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const scale=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const add=(point,dir,distance)=>[point[0]+dir[0]*distance,point[1]+dir[1]*distance,point[2]+dir[2]*distance];
const perpendicular=dir=>unit(cross(dir,Math.abs(dir[2])>.9?EY:EZ));
export const path=(n,sample)=>Array.from({length:n+1},(_,i)=>sample(i/n));
export const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));

function profile(center,dimensions,face,radius,divisions) {
  const u=(face+1)%3,v=(face+2)%3;
  const h=dimensions[u]*.5,k=dimensions[v]*.5;
  const size=Math.min(radius,h,k);
  const arc=[];
  for(let corner=0;corner<4;corner++) {
    const start=corner*TAU*.25;
    for(let j=0;j<=divisions;j++) {
      const phi=start+j*TAU/(4*divisions);
      const n=[0,0,0],p=center.slice();
      n[u]=Math.cos(phi);n[v]=Math.sin(phi);
      p[u]+=(corner===0||corner===3?h-size:size-h)+n[u]*size;
      p[v]+=(corner<2?k-size:size-k)+n[v]*size;
      arc.push([p,n]);
    }
  }
  return arc;
}

export function workshop(world) {
  const points=[],normals=[],uv=[],dye=[],ids=[],solid=[],clear=[];
  let tri=solid,shade,material;
  const finishes=new Map();
  function use(key) {
    if(!finishes.has(key)) {
      const [slot,colour]=FINISH[key];
      const value=Number.parseInt(palette[colour].slice(1),16);
      let id=world.scenery.slots.indexOf(slot);
      if(id<0)throw Error('Missing vehicle material '+slot);
      finishes.set(key,{id,rgb:[value>>16,value>>8&255,value&255],transparent:slot==='Glass'||slot==='RainGlass'});
    }
    const finish=finishes.get(key);
    tri=finish.transparent?clear:solid;
    material=finish.id;shade=finish.rgb;
  }
  function vertex(p,n,u,v,k=1) {
    points.push(p[0],p[2],p[1]);
    normals.push(Math.round(n[0]*127),Math.round(n[2]*127),Math.round(n[1]*127));
    dye.push(Math.min(255,Math.round(shade[0]*k)),Math.min(255,Math.round(shade[1]*k)),Math.min(255,Math.round(shade[2]*k)),255);
    uv.push(u,v);ids.push(material);
  }
  const quad=(a,b,c,d)=>tri.push(a,b,c,a,c,d);
  function surface(style,cols,rows,sample) {
    use(style);
    const base=ids.length,stride=cols+1;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++) {
      const u=i/cols,v=j/rows;
      const [p,n,x=u,y=v,k=1]=sample(u,v,i,j);
      vertex(p,n,x,y,k);
      const start=base+j*stride+i;
      if(i<cols&&j<rows)quad(start,start+stride,start+stride+1,start+1);
    }
  }
  function box(style,p,d) {
    use(style);
    for(let i=0;i<3;i++)for(const side of BOTH) {
      const u=(i+1)%3,v=(i+2)%3,n=scale(axes[i],side);
      const corner=add(p,n,d[i]*.5),base=ids.length;
      for(const x of BOTH)for(const y of BOTH) {
        const q=corner.slice();
        q[u]+=x*d[u]*.5;q[v]+=y*d[v]*.5;
        vertex(q,n,x*d[u]*.37,y*d[v]*.37);
      }
      quad(base,base+1,base+3,base+2);
    }
  }
  // Radiused rectangular extrusion. A sloping shoulder catches metal edge
  // highlights without tessellating the entire flat portion of a panel.
  function panel(style,center,size,face=1,radius=.06,bevel=.012,detail=3) {
    use(style);
    const corners=profile(center,size,face,radius,detail),count=corners.length;
    const thick=size[face]*.5;
    const inset=Math.min(bevel,thick*.92,radius*.89);
    const u=(face+1)%3,v=(face+2)%3;
    const base=ids.length;
    for(const side of BOTH) {
      const outer=add(center,axes[face],thick*side);
      const normal=scale(axes[face],side);
      const mid=ids.length;
      vertex(outer,normal,center[u],center[v]);
      for(let i=0;i<count;i++) {
        const [p,n]=corners[i];
        const seat=add(add(p,normal,thick),n,-inset);
        vertex(seat,normal,seat[u],seat[v]);
      }
      for(let i=0;i<count;i++) {
        const [point,n]=corners[i];
        const p=add(point,normal,thick-inset);
        vertex(p,n,p[u],p[v],.94);
        const start=mid+1+i,next=mid+1+(i+1)%count;
        tri.push(mid,start,next);
        quad(start,next,next+count,start+count);
      }
    }
    for(let i=0;i<count;i++) {
      const lower=base+1+count,upper=lower+2*count+1,next=(i+1)%count;
      quad(lower+i,lower+next,upper+next,upper+i);
    }
  }
  function pipe(style,a,b,radius,segments=9,endRadius=radius,closed=true) {
    use(style);
    const along=sub(b,a),len=length(along);
    if(len<1e-6)return;
    const axis=scale(along,1/len),u=perpendicular(axis),v=cross(axis,u),base=ids.length;
    for(let i=0;i<segments;i++) {
      const angle=i*TAU/segments;
      const normal=add(scale(u,Math.cos(angle)),v,Math.sin(angle));
      const slope=radius===endRadius?normal:unit(add(normal,axis,(radius-endRadius)/len));
      const s=angle*radius;
      vertex(add(a,normal,radius),slope,s,0);
      vertex(add(b,normal,endRadius),slope,s,len);
      const left=base+i*2,right=base+(i+1)%segments*2;
      quad(left,left+1,right+1,right);
    }
    if(!closed)return;
    // Split the cap rim from the barrel so even a flat dial keeps crisp
    // reflections when the sun is skimming across the windscreen.
    const start=ids.length,reverse=scale(axis,-1);
    for(let i=0;i<segments;i++) {
      const angle=i*TAU/segments;
      const x=Math.cos(angle),y=Math.sin(angle);
      const offset=add(scale(u,x),v,y);
      vertex(add(a,offset,radius),reverse,x*radius,y*radius);
      vertex(add(b,offset,endRadius),axis,x*endRadius,y*endRadius);
      const left=start+i*2;
      if(i>0&&i+1<segments)tri.push(start,left,left+2,start+1,left+3,left+1);

    }
  }
  function cord(style,points,radius,segments=6) {
    use(style);
    let tangent=null,travel=0;
    for(let i=0;i<points.length;i++) {
      const point=points[i],last=points[i-1]??point;
      const axis=unit(sub(points[i+1]??point,last));
      travel+=length(sub(point,last));
      if(!tangent)tangent=perpendicular(axis);
      const lateral=unit(cross(axis,tangent));
      tangent=cross(lateral,axis);
      const base=ids.length;
      for(let j=0;j<segments;j++) {
        const angle=TAU*j/segments;
        const n=add(scale(tangent,Math.cos(angle)),lateral,Math.sin(angle));
        vertex(add(point,n,radius),n,travel,radius*angle);
        if(i>0) {
          const left=base+j,right=base+(j+1)%segments;
          quad(left,right,right-segments,left-segments);
        }
      }
    }
  }
  function hoop(style,p,axis,radius,wire,count=24,sides=5) {
    const u=axes[(axis+1)%3],v=axes[(axis+2)%3];
    cord(style,path(count,t=>add(add(p,u,radius*Math.cos(t*TAU)),v,radius*Math.sin(t*TAU))),wire,sides);
  }
  function ball(style,p,size,count=10,levels=6) {
    surface(style,count,levels,(u,v)=>{
      const lat=(v-.5)*Math.PI;
      const n=[Math.cos(TAU*u)*Math.cos(lat),Math.sin(TAU*u)*Math.cos(lat),Math.sin(lat)];
      return [p.map((a,i)=>a+n[i]*size[i]),unit(n.map((a,i)=>a/size[i]))];
    });
  }
  function cap(style,p,axis,radius,depth,count=9) {
    pipe(style,add(p,axes[axis],-depth*.5),add(p,axes[axis],depth*.5),radius,count);
  }
  function build(name,parent,count=1) {
    const geometry=new BufferGeometry();
    const attr=(key,value,dim,norm=false)=>geometry.setAttribute(key,new BufferAttribute(value,dim,norm));
    attr('position',new Float32Array(points),3);
    attr('normal',new Int8Array(normals),3,true);
    attr('uv',new Float32Array(uv),2);
    attr('dye',new Uint8Array(dye),4,true);
    attr('materialId',new Uint8Array(ids),1);
    const sizes=ids.length>65535?Uint32Array:Uint16Array;
    const index=new sizes(solid.length+clear.length);
    index.set(solid);index.set(clear,solid.length);
    geometry.setIndex(new BufferAttribute(index,1));
    const finishes=[];
    if(solid.length){geometry.addGroup(0,solid.length,0);finishes.push(world.lights.opaque)}
    if(clear.length){geometry.addGroup(solid.length,clear.length,finishes.length);finishes.push(world.lights.lucent)}
    const model=new InstancedMesh(geometry,finishes,count);
    model.instanceMatrix.setUsage(DynamicDrawUsage);
    model.name=name;
    model.receiveShadow=true;
    model.frustumCulled=false;
    parent.add(model);
    return model;
  }
  return {box,panel,pipe,cord,hoop,ball,cap,surface,build};
}

// Small engraved graphics use one local atlas per instrument panel. Only
// the needle meshes move, so these canvases never upload during play.
export function printShop(width,height) {
  const sheet=document.createElement('canvas');
  sheet.width=width;sheet.height=height;
  const pen=sheet.getContext('2d');
  const points=[],indices=[],uv=[];
  function mark(center,right,up,[x,y,w,h]) {
    const base=points.length/3;
    for(const u of [0,1])for(const v of [0,1]) {
      const p=add(add(center,right,u-.5),up,v-.5);
      points.push(p[0],p[2],p[1]);
      uv.push((x+w*u)/width,1-(y+h*(1-v))/height);
    }
    indices.push(base,base+1,base+2,base+1,base+3,base+2);
  }
  function mount(name,parent,alpha=true) {
    const map=new CanvasTexture(sheet);
    map.colorSpace=SRGBColorSpace;map.anisotropy=4;
    const material=new MeshBasicMaterial({map,side:DoubleSide,transparent:alpha,
      alphaTest:alpha?.12:0,depthWrite:!alpha,forceSinglePass:true,toneMapped:false});
    const geometry=new BufferGeometry();
    geometry.setAttribute('position',new BufferAttribute(new Float32Array(points),3));
    geometry.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));
    geometry.setIndex(indices);
    const signs=new Mesh(geometry,material);
    signs.name=name;parent.add(signs);
    return signs;
  }
  return {pen,mark,mount};
}

const transform=new Matrix4();
export function pivot(mesh,index,p,axis,angle) {
  if(axis===0)transform.makeRotationX(angle);
  else if(axis===1)transform.makeRotationZ(angle);
  else transform.makeRotationY(-angle);
  transform.setPosition(p[0],p[2],p[1]);
  mesh.setMatrixAt(index,transform);
  mesh.instanceMatrix.needsUpdate=true;
}
// Replace only display triangles. The collision solver retains the authored
// hull, floor and existing foot-clearance checks via its original index.
export function cutDisplay(world,key,remove) {
  const row=world.scenery.rows.find(row=>row.key===key);
  if(!row)return;
  for(const model of row.models) {
    const geometry=model.geometry;
    const positions=geometry.attributes.position.array;
    const finish=geometry.attributes.materialId.array;
    const index=geometry.index.array,filtered=new index.constructor(index.length);
    let cursor=0;
    for(const group of geometry.groups) {
      const end=group.start+group.count,offset=cursor;
      for(let i=group.start;i<end;i+=3) {
        const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
        const x=(positions[a]+positions[b]+positions[c])/3;
        const y=(positions[a+2]+positions[b+2]+positions[c+2])/3;
        const z=(positions[a+1]+positions[b+1]+positions[c+1])/3;
        if(remove(x,y,z,world.scenery.slots[finish[index[i]]]))continue;
        filtered[cursor++]=index[i];filtered[cursor++]=index[i+1];filtered[cursor++]=index[i+2];
      }
      group.start=offset;group.count=cursor-offset;
    }
    geometry.setIndex(new BufferAttribute(filtered.subarray(0,cursor),1));
  }
}
// Render geometry is double-sided, but only a face whose normal points
// up may support the traveller. Reconcile the winding with the smooth
// surface normals after the east/south/up to east/up/south axis swap.
export function vehicleContact(world,mesh,key,motion,count=1) {
  const shape=mesh.geometry,vertices=shape.attributes.position.array;
  const normal=shape.attributes.normal.array,index=shape.index.array;
  for(let i=0;i<index.length;i+=3) {
    const a=3*index[i],b=3*index[i+1],c=3*index[i+2];
    const ux=vertices[b]-vertices[a],uy=vertices[b+1]-vertices[a+1],uz=vertices[b+2]-vertices[a+2];
    const vx=vertices[c]-vertices[a],vy=vertices[c+1]-vertices[a+1],vz=vertices[c+2]-vertices[a+2];
    const dot=(uy*vz-uz*vy)*normal[a]+(uz*vx-ux*vz)*normal[a+1]+(ux*vy-uy*vx)*normal[a+2];
    if(dot<0) {index[i+1]=c/3;index[i+2]=b/3}
  }
  shape.computeBoundingBox();
  const placements=[];
  for(let i=0;i<count;i++)placements.push(0,0,0,0,1,1,1,0,0);
  const row={key,motion,n:count,placements,floor:true};
  world.scenery.contact.register(row,shape);
  return row.contacts;
}
