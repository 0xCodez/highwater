// Local metres, Y up. The room axes agree with the camera, contact solver
// and the silvered washroom. A heading of 90 degrees looks along positive Z.
import {Vector3,Euler,Quaternion,BufferAttribute,BufferGeometry} from 'three';
import {Draft,Foundations,glaze,tinted} from './village-geometry.js';
import {TAU} from './field.js';

export {glaze};
export const BOTH=[-1,1],HALF=Math.PI/2;
export const M=Object.freeze({
  paint:0,wood:1,linen:2,metal:3,stone:4,china:5,velvet:6,light:7,
  food:8,cream:9,tile:10,plank:11,quilt:12,runner:13,wall:14,shade:15,
  etch:16,bread:17,peg:18,tea:19,glass:20,globe:21,shadeCloth:22,
  second:23,winder:24,stitch:25,pattern:26,pane:27,rug:28,broth:29,print:40
});
export const points=(count,fn)=>Array.from({length:count+1},(_,i)=>fn(i/count,i));
export const local=(x,z,yaw,dx,dz)=>[x+dx*Math.cos(yaw)+dz*Math.sin(yaw),z+dz*Math.cos(yaw)-dx*Math.sin(yaw)];
const spin=new Quaternion(),angles=new Euler(0,0,0,'YXZ'),offset=new Vector3(),direction=new Vector3();
const left=new Vector3(),right=new Vector3(),axis=new Vector3();
const signPower=(v,p)=>Math.sign(v)*Math.pow(Math.abs(v),p);
const inkCache=new Map();
export function shade(ink,k) {
  const tone=Math.round(64*k);
  if(Array.isArray(ink))return tinted(ink,tone/64);
  const id=ink+'/'+tone;
  if(!inkCache.has(id))inkCache.set(id,tinted(ink,tone/64));
  return inkCache.get(id);
}

// Rounded rectangle in the horizontal plane, with outward unit vectors. The
// straight portions share the exact same points and normals as the end arcs.
export function outline(w,d,r,n) {
  const rim=[];
  for(let i=0;i<4;i++){
    const cx=(w*.5-r)*(i===0||i===3?1:-1),cz=(d*.5-r)*(i<2?1:-1);
    for(let j=0;j<=n;j++){
      const a=(i+j/n)*HALF,s=Math.sin(a),c=Math.cos(a);
      rim.push([cx+r*c,cz+r*s,c,s]);
    }
  }
  return rim;
}
export class Ware extends Draft {
  constructor(){super([]);this.prints=[];this.cups=[]}
  geometry(){
    // Cloth folds use unnormalised tangent slopes. Put them back on the
    // unit sphere after assembly, before Draft packs signed 8-bit normals.
    const n=this.normals;
    for(let i=0;i<n.length;i+=3){
      const square=n[i]*n[i]+n[i+1]*n[i+1]+n[i+2]*n[i+2];
      if(square>=126*126&&square<128*128)continue;
      const gain=127/Math.sqrt(square||1);
      n[i]=Math.round(n[i]*gain);
      n[i+1]=Math.round(n[i+1]*gain);
      n[i+2]=Math.round(n[i+2]*gain);
    }
    return super.geometry();
  }
  // Slabs have a flat centre, a filleted top and bottom lip, then a straight
  // rail. Rotate by +pi/2 about X to face the player at the entrance.
  slab(slot,ink,x,y,z,w,h,d,r=.04,bend=.008,yaw=0,tilt=0,roll=0,steps=3) {
    const radius=Math.min(r,w*.5,d*.5),edge=Math.min(radius,bend,h*.465);
    const turn=yaw||tilt||roll;
    if(turn)spin.setFromEuler(angles.set(tilt,yaw,roll));
    const rim=outline(w,d,radius,Math.min(steps,radius<.026?1:radius<.061?2:steps));
    const emit=(dx,dy,dz,nx,ny,nz)=>{
      offset.set(dx,dy,dz);direction.set(nx,ny,nz);
      if(turn){offset.applyQuaternion(spin);direction.applyQuaternion(spin)}
      this.vertex(x+offset.x,y+offset.y,z+offset.z,direction.x,direction.y,direction.z,dx,dz);
    };
    this.use(slot,ink);
    const first=this.ids.length,count=rim.length;
    for(const side of BOTH){
      const mid=this.ids.length;
      emit(0,h*.5*side,0,0,side,0);
      for(const [dx,dz,nx,nz] of rim)emit(dx-edge*nx,h*.5*side,dz-edge*nz,0,side,0);
      for(const [dx,dz,nx,nz] of rim)emit(dx,(h*.5-edge)*side,dz,nx,0,nz);
      for(let i=0;i<count;i++){
        const a=mid+1+i,b=mid+1+(i+1)%count;
        this.indices.push(mid,a,b,a,b,b+count,a,b+count,a+count);
      }
    }
    for(let i=0;i<count;i++){
      const a=first+1+count+i,b=first+1+count+(i+1)%count,c=b+2*count+1,d=a+2*count+1;
      this.indices.push(a,b,c,a,c,d);
    }
  }
  front(slot,ink,x,y,z,w,h,d,r=.035,bevel=.007,yaw=0,n=3) {
    this.slab(slot,ink,x,y,z,w,d,h,r,bevel,yaw,HALF,0,n);
  }
  // Hollow turned profiles run from the bottom of the foot, round the outer
  // wall, over the bead, and back down the inside of a vessel.
  lathe(slot,ink,x,y,z,profile,n=20,ratio=1) {
    const rings=profile.map(([r,h,k=1],i)=>{
      const below=profile[Math.max(0,i-1)],above=profile[Math.min(i+1,profile.length-1)];
      const up=below[0]-above[0],out=above[1]-below[1];
      const len=Math.hypot(up,out)||1;
      return [r,h,out/len,up/len,k===1?ink:shade(ink,k)];
    });
    this.sheet(slot,ink,n,rings.length-1,(u,v,i,j)=>{
      const [r,h,out,up,colour]=rings[j],a=TAU*u,c=Math.cos(a),s=Math.sin(a);
      return [x+c*r,y+h,z+s*r*ratio,out*c,up,out*s,u,v,colour];
    });
  }
  // Superellipsoids soften a cushion or a rising bun without rounding the
  // supporting surface below it. Normals are analytic, including at the poles.
  puff(slot,ink,x,y,z,w,h,d,p=.52,yaw=0,tilt=0,roll=0,n=14,rows=8) {
    spin.setFromEuler(angles.set(tilt,yaw,roll));
    this.sheet(slot,ink,n,rows,(u,v)=>{
      const a=u*TAU,b=(v-.5)*Math.PI;
      const dx=Math.cos(a)*Math.cos(b),dy=Math.sin(b),dz=Math.sin(a)*Math.cos(b);
      offset.set(signPower(dx,p)*w*.5,signPower(dy,p)*h*.5,signPower(dz,p)*d*.5).applyQuaternion(spin);
      direction.set(signPower(dx,2-p)/w,signPower(dy,2-p)/h,signPower(dz,2-p)/d).normalize().applyQuaternion(spin);
      return [x+offset.x,y+offset.y,z+offset.z,direction.x,direction.y,direction.z,u*w*3,v*h,shade(ink,.91+.1*dy)];
    });
  }
  // Parallel transport keeps a ribbon, stem or power lead continuous across
  // a bend. A variable radius gives the curved tips of bread, handles and leaves.
  tube(slot,ink,line,radius,n=6){
    this.use(slot,ink);
    let along=0;
    for(let i=0;i<line.length;i++){
      const prev=line[Math.max(0,i-1)],next=line[Math.min(line.length-1,i+1)];
      const [x,y,z]=line[i],base=this.ids.length;
      axis.set(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]).normalize();
      if(i===0)left.set(0,Math.abs(axis.y)>.87?0:1,Math.abs(axis.y)>.87?1:0);
      right.crossVectors(axis,left).normalize();left.crossVectors(right,axis);
      along+=Math.hypot(x-prev[0],y-prev[1],z-prev[2]);
      const r=typeof radius==='function'?radius(i/(line.length-1)):radius;
      for(let j=0;j<n;j++) {
        const a=j*TAU/n;
        direction.copy(left).multiplyScalar(Math.cos(a)).addScaledVector(right,Math.sin(a));
        const {x:nx,y:ny,z:nz}=direction;
        this.vertex(x+nx*r,y+ny*r,z+nz*r,nx,ny,nz,along,r*a);
        const a0=base+j,a1=base+(j+1)%n;
        if(i)this.indices.push(a0-n,a1-n,a1,a0-n,a1,a0);
      }
    }
  }
  loop(slot,ink,x,y,z,rx,rz,wire,n=22,tilt=0,yaw=0,sides=5) {
    spin.setFromEuler(angles.set(tilt,yaw,0));
    this.tube(slot,ink,points(n,u=>{
      offset.set(rx*Math.cos(u*TAU),0,rz*Math.sin(u*TAU)).applyQuaternion(spin);
      return [x+offset.x,y+offset.y,z+offset.z];
    }),wire,sides);
  }
  welt(slot,ink,x,y,z,w,d,r,wire,tilt=0,yaw=0,n=4) {
    spin.setFromEuler(angles.set(tilt,yaw,0));
    const line=outline(w,d,Math.min(w*.5,d*.5,r),n).map(([dx,dz])=>{
      offset.set(dx,0,dz).applyQuaternion(spin);
      return [x+offset.x,y+offset.y,z+offset.z];
    });
    this.tube(slot,ink,[...line,line[0]],wire,5);
  }
  shadow(x,y,z,w,d,weight=.6,yaw=0,round=.6,vertical=false){
    this.prints.push([x,y,z,w,d,weight,yaw,round,vertical]);
  }
  wallShadow(x,y,z,w,h,weight=.48,yaw=0,round=.31){
    this.shadow(x,y,z,w,h,weight,yaw,round,true);
  }
  steam(x,y,z){this.cups.push([x,y,z])}
  place(other,x,y,z,yaw=0,scale=1){
    this.put(other,x,y,z,yaw,scale);
    this.contacts(other,x,y,z,yaw,scale);
  }
  contacts(other,x,y,z,yaw=0,scale=1) {
    for(const [a,b,c,w,d,weight,turn,round,vertical] of other.prints) {
      const [xx,zz]=local(x,z,yaw,a*scale,c*scale);
      this.shadow(xx,y+b*scale,zz,w*scale,d*scale,weight,yaw+turn,round,vertical);
    }
    for(const [a,b,c] of other.cups){
      const [xx,zz]=local(x,z,yaw,a*scale,c*scale);
      this.steam(xx,y+b*scale,zz);
    }
  }
}

// Keep the full capsule solid against worktops, chairs, beds and central
// tables. A 24-sided drum avoids a phantom square around a round tabletop.
export class Furniture extends Foundations {
  constructor(scenery,name,origin){
    super(null,scenery);
    this.name=name;this.origin=origin;
  }
  drum(material,x,y,z,r,h,n=24){
    const start=this.ids.length,id=this.scenery.slots.indexOf(material);
    for(let i=0;i<n;i++){
      const a=TAU*i/n;
      for(const k of BOTH){
        this.points.push(x+r*Math.cos(a),y+k*h*.5,z+r*Math.sin(a));this.ids.push(id);
      }
      const lo=start+i*2,next=start+(i+1)%n*2;
      this.indices.push(lo,lo+1,next+1,lo,next+1,next);
      if(i>0&&i<n-1)this.indices.push(start,lo,next,start+1,next+1,lo+1);
    }
  }
  attach(){
    if(!this.ids.length)return;
    const geo=new BufferGeometry();
    geo.setAttribute('position',new BufferAttribute(new Float32Array(this.points),3));
    geo.setAttribute('materialId',new BufferAttribute(new Uint8Array(this.ids),1));
    geo.setIndex(this.indices);geo.computeBoundingBox();
    const [x,y,z]=this.origin;
    this.scenery.contact.register({key:'Dining'+this.name,motion:'',n:1,floor:true,
      placements:[x,z,y,0,1,1,1,0,0]},geo);
  }
}

// Thin rolled edges sit above the surface by the height of the piping.
export function runner(b,x,y,z,w,d,ink='tag',accent='lake') {
  b.slab(M.linen,ink,x,y+.003,z,w,.006,d,.012,.002,0,0,0,1);
  for(const s of BOTH)for(const t of [.022,.035])
    b.box(M.linen,accent,x+s*(w*.5-t),y+.0067,z,t<.03?.008:.003,.001,d);
}
export function pull(b,x,y,z,w,ink='brass',yaw=0) {
  const point=(t,d)=>{
    const [dx,dz]=local(x,z,yaw,t,d);
    return [dx,y,dz];
  };
  b.tube(M.metal,ink,[point(-w*.5,0),point(-w*.5,-.036),point(.5*w,-.036),point(.5*w,0)],.009,7);
}
