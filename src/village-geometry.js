// Indexed joinery in local metres. All colour names are in Highwater's palette.
// A parcel is transformed once before it is merged into a street batch.
import {
  BufferAttribute, BufferGeometry, CylinderGeometry, Euler, Matrix4, Quaternion,
  SphereGeometry, TorusGeometry, Vector3
} from 'three';
import {palette,TAU} from './field.js';

export const SURFACE={runner:80,cover:81,leaf:82,ember:83,char:84,parquet:85,wallpaper:86,
  bricks:87,stone:88,pendant:89,iron:90,drape:91,print:100};
const UP=new Vector3(0,1,0),pivot=new Vector3(),normal=new Vector3();
const direction=new Vector3(),turn=new Quaternion(),angles=new Euler(0,0,0,'YXZ');
const shapeCache=new Map(),pigments=new Map();
const AXIS=[[1,0,0],[0,1,0],[0,0,1]];
const CUBE=[];
for(let face=0;face<3;face++)for(const sign of [-1,1]) {
  const a=(face+1)%3,b=(face+2)%3;
  const n=AXIS[face].map(v=>v*sign);
  const points=[];
  for(const [u,v] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]) {
    const p=[0,0,0];
    p[face]=sign*.5;p[a]=u*sign;p[b]=v;
    points.push(p);
  }
  CUBE.push({points,n});
}
const origin=[0,0,0,0,1,1,1,0,0];
const triangles=[];
for(const {points} of CUBE) {
  const [a,b,c,d]=points.map(([x,y,z])=>(x>0?1:0)+(y>0?2:0)+(z>0?4:0));
  triangles.push(a,b,c,a,c,d);
}
function shape(key,make) {
  if(!shapeCache.has(key))shapeCache.set(key,make());
  return shapeCache.get(key);
}
function pigment(ink) {
  if(Array.isArray(ink))return ink;
  if(!pigments.has(ink)) {
    if(!palette[ink])throw Error('Unknown village colour '+ink);
    const word=Number.parseInt(palette[ink].slice(1),16);
    pigments.set(ink,[word>>16,word>>8&255,word&255]);
  }
  return pigments.get(ink);
}
export const tinted=(ink,power)=>pigment(ink).map(v=>Math.max(0,Math.min(255,Math.round(v*power))));
export const glaze=(a,b,t)=>pigment(a).map((v,i)=>Math.round(v*(1-t)+pigment(b)[i]*t));
const scaleOf={Fired:.355,Cured:.357,Flaking:.33,Slate:.31,Oak:.564,DarkWood:.55,
  Concrete:.432,Granite:.45,Pale:.319,Cloth:1.66,Linen:1.72,Tin:.385,BlueIron:.69};
function nextTriangle(indices,i0,i1,i2,i3) {
  indices.push(i0,i1,i2,i0,i2,i3);
}

export class Draft {
  constructor(slots) {
    this.slots=slots;
    this.positions=[];this.normals=[];this.uv=[];this.ids=[];this.dyes=[];this.indices=[];
  }
  use(material,ink) {
    this.id=typeof material==='number'?material:this.slots.indexOf(material);
    if(this.id<0)throw Error('Unknown village surface '+material);
    this.tint=pigment(ink);
    this.pitch=scaleOf[material]??.588;
  }
  vertex(x,y,z,nx,ny,nz,u,v) {
    this.positions.push(x,y,z);
    this.normals.push(Math.round(nx*127),Math.round(ny*127),Math.round(nz*127));
    this.dyes.push(this.tint[0],this.tint[1],this.tint[2],255);
    this.ids.push(this.id);
    if(u===undefined) {
      const flat=Math.abs(ny)>.64;
      this.uv.push((flat||Math.abs(nz)>.64?x:z)*this.pitch,(flat?z:y)*this.pitch);
    } else this.uv.push(u,v);
  }
  // Plane coordinates are continuous across adjacent window reveals, so the
  // brick courses and the seams in a painted board line up around a corner.
  box(surface,ink,x,y,z,w,h,d,yaw=0,tilt=0,roll=0) {
    if(w<=0||h<=0||d<=0)return;
    this.use(surface,ink);
    const rotate=yaw===null||yaw!==0||tilt!==0||roll!==0;
    if(rotate&&yaw!==null)turn.setFromEuler(angles.set(tilt,yaw,roll,'YXZ'));
    for(const {points,n} of CUBE) {
      const first=this.ids.length;
      normal.fromArray(n);
      if(rotate)normal.applyQuaternion(turn);
      for(const p of points) {
        pivot.set(p[0]*w,p[1]*h,p[2]*d);
        if(rotate)pivot.applyQuaternion(turn);
        this.vertex(pivot.x+x,pivot.y+y,pivot.z+z,normal.x,normal.y,normal.z);
      }
      nextTriangle(this.indices,first,first+1,first+2,first+3);
    }
  }
  beam(surface,ink,[x,y,z],[a,b,c],w,d=w) {
    direction.set(a-x,b-y,c-z);
    const h=direction.length();
    if(h<.0001)return;
    turn.setFromUnitVectors(UP,direction.normalize());
    this.box(surface,ink,(a+x)*.5,(b+y)*.5,(c+z)*.5,w,h,d,null);
  }
  form(surface,ink,geometry,x,y,z,w,h,d,yaw=0,tilt=0,roll=0) {
    this.use(surface,ink);
    if(yaw!==null)turn.setFromEuler(angles.set(tilt,yaw,roll,'YXZ'));
    const {position:p,normal:n,uv}=geometry.attributes;
    const first=this.ids.length;
    for(let i=0;i<p.count;i++) {
      pivot.set(p.getX(i)*w,p.getY(i)*h,p.getZ(i)*d).applyQuaternion(turn);
      normal.set(n.getX(i)/w,n.getY(i)/h,n.getZ(i)/d).normalize().applyQuaternion(turn);
      this.vertex(x+pivot.x,y+pivot.y,z+pivot.z,normal.x,normal.y,normal.z,
        uv.getX(i)*w*this.pitch*2,uv.getY(i)*h*this.pitch);
    }
    for(const k of geometry.index.array)this.indices.push(first+k);
  }
  oval(surface,ink,x,y,z,w,h,d,yaw=0,tilt=0,roll=0,sides=9) {
    const sphere=shape('sphere'+sides,()=>new SphereGeometry(.5,sides,Math.max(4,Math.round(sides*.63))));
    this.form(surface,ink,sphere,x,y,z,w,h,d,yaw,tilt,roll);
  }
  pipe(surface,ink,[x,y,z],[a,b,c],radius,end=radius,sides=10) {
    direction.set(a-x,b-y,c-z);
    const h=direction.length();
    if(h<.0001)return;
    const taper=Math.round(end/radius*100);
    const tube=shape('cone'+sides+'/'+taper,()=>new CylinderGeometry(taper*.01,1,1,sides));
    turn.setFromUnitVectors(UP,direction.normalize());
    this.form(surface,ink,tube,(x+a)*.5,(y+b)*.5,(z+c)*.5,radius,h,radius,null);
  }
  drum(surface,ink,x,y,z,r,h,end=r,n=12) {
    this.pipe(surface,ink,[x,y-h*.5,z],[x,y+h*.5,z],r,end,n);
  }
  ring(surface,ink,x,y,z,r,tube,tilt=0,yaw=0,sides=18) {
    const ratio=Math.round(tube/r*100);
    const rim=shape('ring'+sides+'/'+ratio,()=>new TorusGeometry(1,ratio*.01,5,sides));
    this.form(surface,ink,rim,x,y,z,r,r,r,yaw,tilt);
  }
  // Parametric surface with a shared grid and analytic or supplied normals.
  // The callback returns [x,y,z,nx,ny,nz,u?,v?,colour?].
  sheet(surface,ink,cols,rows,sample) {
    this.use(surface,ink);
    const stride=cols+1;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++) {
      const u=i/cols,v=j/rows;
      const [x,y,z,nx,ny,nz,s=u,t=v,dye]=sample(u,v,i,j);
      const first=this.ids.length;
      if(dye)this.tint=pigment(dye);
      this.vertex(x,y,z,nx,ny,nz,s,t);
      if(i<cols&&j<rows)nextTriangle(this.indices,first,first+1,first+1+stride,first+stride);
    }
  }
  // Rectangular face in a vertical plane, front normal (sin yaw,0,cos yaw).
  panel(surface,ink,x,y,z,w,h,yaw=0) {
    const cos=Math.cos(yaw),sin=Math.sin(yaw);
    this.sheet(surface,ink,1,1,(u,v)=>[x+(u-.5)*w*cos,y+(v-.5)*h,z-(u-.5)*w*sin,sin,0,cos]);
  }
  triangle(surface,ink,a,b,c) {
    this.use(surface,ink);
    const first=this.ids.length;
    normal.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    direction.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);
    normal.cross(direction).normalize();
    for(const [x,y,z] of [a,b,c])this.vertex(x,y,z,normal.x,normal.y,normal.z);
    this.indices.push(first,first+1,first+2);
  }
  // Append an independently fitted object in a local frame, including its
  // seam coordinates. Used for repeated chairs, instruments and mill looms.
  put(other,x,y,z,yaw=0,scale=1) {
    const s=Math.sin(yaw),c=Math.cos(yaw);
    const first=this.ids.length;
    for(let i=0;i<other.ids.length;i++) {
      const p=i*3,u=i*2,k=i*4;
      const a=other.positions[p],b=other.positions[p+2],nx=other.normals[p],nz=other.normals[p+2];
      this.positions.push(x+scale*(a*c+b*s),y+scale*other.positions[p+1],z+scale*(b*c-a*s));
      this.normals.push(Math.round(nx*c+nz*s),other.normals[p+1],Math.round(nz*c-nx*s));
      this.dyes.push(other.dyes[k],other.dyes[k+1],other.dyes[k+2],other.dyes[k+3]);
      this.uv.push(other.uv[u],other.uv[u+1]);this.ids.push(other.ids[i]);
    }
    for(const index of other.indices)this.indices.push(first+index);
  }
  geometry() {
    if(!this.indices.length)return null;
    const geo=new BufferGeometry();
    geo.setAttribute('position',new BufferAttribute(new Float32Array(this.positions),3));
    geo.setAttribute('normal',new BufferAttribute(new Int8Array(this.normals),3,true));
    geo.setAttribute('uv',new BufferAttribute(new Float32Array(this.uv),2));
    geo.setAttribute('dye',new BufferAttribute(new Uint8Array(this.dyes),4,true));
    geo.setAttribute('materialId',new BufferAttribute(new Uint8Array(this.ids),1));
    geo.setIndex(this.indices);
    geo.computeBoundingBox();geo.computeBoundingSphere();
    return geo;
  }
}

// Contact uses only the vertices needed to close each volume. Continuous walls
// are split around door holes. Stair treads and solid furniture use the same
// dimensions as the visible boards. Delicate screws and curtains stay cosmetic.
export class Foundations {
  constructor(site,scenery) {
    this.site=site;this.scenery=scenery;
    this.points=[];this.indices=[];this.ids=[];
  }
  box(material,x,y,z,w,h,d,yaw=0,tilt=0,roll=0) {
    if(w<=0||h<=0||d<=0)return;
    const first=this.ids.length;
    const slot=this.scenery.slots.indexOf(material);
    if(slot<0)throw Error('Village contact '+material);
    turn.setFromEuler(angles.set(tilt,yaw,roll,'YXZ'));
    for(let i=0;i<8;i++) {
      pivot.set(i&1?w*.5:-w*.5,i&2?h*.5:-h*.5,i&4?d*.5:-d*.5).applyQuaternion(turn);
      this.points.push(pivot.x+x,pivot.y+y,pivot.z+z);this.ids.push(slot);
    }
    for(const i of triangles)this.indices.push(first+i);
  }
  // A stair rail slopes between vertical posts. Rotating a rectangular
  // volume pushes a corner beyond the post into the lower turning space.
  // Shear just its upper and lower faces so the end faces stay vertical.
  rail(material,x,z0,y0,z1,y1,width,height) {
    const start=this.points.length;
    const centre=(z0+z1)*.5;
    this.box(material,x,(y0+y1)*.5,centre,width,height,Math.abs(z1-z0));
    const gradient=(y1-y0)/(z1-z0);
    for(let i=start;i<this.points.length;i+=3)this.points[i+1]+=(this.points[i+2]-centre)*gradient;
  }
  attach() {
    if(!this.ids.length)return 0;
    const shape=new BufferGeometry();
    shape.setAttribute('position',new BufferAttribute(new Float32Array(this.points),3));
    shape.setAttribute('materialId',new BufferAttribute(new Uint8Array(this.ids),1));
    shape.setIndex(this.indices);shape.applyMatrix4(this.site.basis);shape.computeBoundingBox();
    register(this.scenery,this.site.id,shape);
    return this.indices.length/3;
  }
}
export function register(scenery,id,shape) {
  scenery.contact.register({key:'Village'+id,floor:true,motion:'',placements:origin,n:1},shape);
}
// Keep authored trusses, hooped stacks, clipped aprons and trolley contacts.
// Only the sealed portion of a singleton is removed. Render groups retain the
// original opaque / glass ordering. A fresh index avoids editing bank arrays.
export function retain(scenery,key,keep,collide=true) {
  const row=scenery.rows.find(row=>row.key===key);
  if(!row||row.n!==1)return 0;
  let count=0;
  for(const [level,model] of row.models.entries()) {
    const geo=model.geometry;
    const {position,materialId}=geo.attributes;
    const indices=geo.index.array;
    const kept=[];
    const groups=geo.groups.length?geo.groups.slice():[{start:0,count:indices.length,materialIndex:0}];
    geo.clearGroups();
    for(const group of groups) {
      const start=kept.length;
      for(let i=group.start;i<group.start+group.count;i+=3) {
        const a=indices[i],b=indices[i+1],c=indices[i+2];
        const x=(position.getX(a)+position.getX(b)+position.getX(c))/3;
        const y=(position.getY(a)+position.getY(b)+position.getY(c))/3;
        const z=(position.getZ(a)+position.getZ(b)+position.getZ(c))/3;
        const slot=scenery.slots[materialId.getX(a)];
        if(keep(slot,x,y,z))kept.push(a,b,c);
      }
      if(kept.length>start)geo.addGroup(start,kept.length-start,group.materialIndex);
    }
    geo.setIndex(kept);
    if(level===0&&collide) {
      const p=position.clone();
      p.applyMatrix4(new Matrix4().fromArray(row.initial,0));
      const shape=new BufferGeometry().setAttribute('position',p).setAttribute('materialId',materialId);
      shape.setIndex(geo.index);shape.computeBoundingBox();
      register(scenery,key,shape);count=kept.length/3;
    }
  }
  return count;
}
