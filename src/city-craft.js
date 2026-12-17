// Indexed architectural joinery for ground floor interiors. Vertices and
// collision volumes share the local origin of the entrance. Only a handful
// of large pieces use the three-segment fillet, fine hardware stays cheap.
import {
  BoxGeometry,BufferGeometry,BufferAttribute,CylinderGeometry,SphereGeometry,
  TorusGeometry,PlaneGeometry,Vector3,Quaternion,Euler,Mesh,Matrix4
} from 'three';
import {color} from './field.js';

export const SURFACE={
  paint:0,oak:1,fabric:2,metal:3,stone:4,hide:5,plaster:6,
  lamp:7,ceramic:8,ink:9,checker:10,plank:11,wallpaper:12,marble:13,tapestry:14,
  pendulum:15,armillary:16,second:17,sign:20,art:80
};
const boxShape=new BoxGeometry(),rounded=new BoxGeometry(1,1,1,3,3,3);
const rodShape=new CylinderGeometry(.5,.5,1,10);
const cylinder=new CylinderGeometry(.5,.5,1,21);
const tapered=new CylinderGeometry(.5,.359,1,16);
const bell=new CylinderGeometry(.165,.5,1,20);
const sphere=new SphereGeometry(.5,12,8);
const pea=new SphereGeometry(.5,7,5);
const hoop=new TorusGeometry(.452,.048,6,22);
const plate=new PlaneGeometry();
// Fixed local positions have a resolution of 0.488 mm over a 32 m span.
// A uniform object scale restores metres for culling, rendering and ray casts.
const PER_METRE=2048;
const CELL=new Vector3(1,1,1).multiplyScalar(1/PER_METRE);
const vec=new Vector3(),normal=new Vector3(),euler=new Euler(),turn=new Quaternion();
const axle=new Vector3(),up=new Vector3(0,1,0),rgbCache=new Map();
const tones=key=>{
  if(!rgbCache.has(key))rgbCache.set(key,color(key));
  return rgbCache.get(key);
};
const fillet=(v,half,bend)=>Math.sign(v)*(half-bend+(Math.abs(v)>.42?bend*.65:0));
const axis=v=>Math.abs(v)>.42?Math.sign(v):0;

export class Craft {
  constructor() {
    this.vertices=[];this.normals=[];this.finish=[];this.uv=[];this.indices=[];
  }
  form(shape,ink,x,y,z,w,h,d,kind=0,yaw=0,tilt=0,roll=0) {
    const {position:p,normal:n,uv}=shape.attributes;
    const base=this.vertices.length/3;
    const tint=tones(ink);
    if(yaw!==null)turn.setFromEuler(euler.set(tilt,yaw,roll,'YXZ'));
    const bend=Math.min(w*.233,h*.233,d*.233,.023);
    for(let i=0;i<p.count;i++) {
      vec.fromBufferAttribute(p,i);
      if(shape===rounded) {
        normal.set(axis(vec.x),axis(vec.y),axis(vec.z)).normalize();
        vec.set(fillet(vec.x,w*.5,bend),fillet(vec.y,h*.5,bend),fillet(vec.z,d*.5,bend));
      } else {
        vec.set(vec.x*w,vec.y*h,vec.z*d);
        normal.set(n.getX(i)/w,n.getY(i)/h,n.getZ(i)/d).normalize();
      }
      vec.applyQuaternion(turn);
      normal.applyQuaternion(turn);
      this.vertices.push(vec.x+x,vec.y+y,vec.z+z);
      this.normals.push(Math.round(normal.x*127),Math.round(normal.y*127),Math.round(normal.z*127));
      this.finish.push(Math.round(tint.r*255),Math.round(tint.g*255),Math.round(tint.b*255),kind);
      this.uv.push(Math.round(255*uv.getX(i)),Math.round(255*uv.getY(i)));
    }
    for(const index of shape.index.array)this.indices.push(base+index);
  }
  box(...args){this.form(boxShape,...args)}
  round(...args){this.form(rounded,...args)}
  globe(...args){this.form(sphere,...args)}
  bud(...args){this.form(pea,...args)}
  drum(ink,x,y,z,r,h,kind=0){this.form(cylinder,ink,x,y,z,r*2,h,r*2,kind)}
  taper(ink,x,y,z,r,h,kind=0){this.form(tapered,ink,x,y,z,r*2,h,r*2,kind)}
  shade(ink,x,y,z,r,h,kind=0){this.form(bell,ink,x,y,z,r*2,h,r*2,kind)}
  ring(ink,x,y,z,w,h,d,kind=0,tilt=0,yaw=0){this.form(hoop,ink,x,y,z,w,h,d,kind,yaw,tilt)}
  picture(ink,x,y,z,w,h,kind=0,yaw=0,tilt=0){this.form(plate,ink,x,y,z,w,h,1,kind,yaw,tilt)}
  pipe(ink,from,to,r,kind=SURFACE.metal) {
    const [x,y,z]=from,[u,v,q]=to;
    axle.set(u-x,v-y,q-z);
    const h=axle.length();
    if(h<.00001)return;
    turn.setFromUnitVectors(up,axle.normalize());
    this.form(rodShape,ink,(x+u)*.5,(y+v)*.5,(z+q)*.5,r*2,h,r*2,kind,null);
  }
  put(source,x,y,z,yaw=0,scale=1) {
    const base=this.vertices.length/3;
    const cos=Math.cos(yaw),sin=Math.sin(yaw);
    const positions=source.vertices,n=source.normals;
    for(let i=0,j=0,k=0;i<positions.length;i+=3,j+=2,k+=4) {
      const a=positions[i],b=positions[i+2];
      this.vertices.push(x+scale*(a*cos+b*sin),y+positions[i+1]*scale,z+scale*(b*cos-a*sin));
      this.normals.push(Math.round(n[i]*cos+n[i+2]*sin),n[i+1],Math.round(n[i+2]*cos-n[i]*sin));
      this.finish.push(source.finish[k],source.finish[k+1],source.finish[k+2],source.finish[k+3]);
      this.uv.push(source.uv[j],source.uv[j+1]);
    }
    for(const index of source.indices)this.indices.push(base+index);
  }
  model(material,basis,name,fixed=false) {
    const geo=new BufferGeometry();
    let position;
    if(fixed){
      position=new Int16Array(this.vertices.length);
      for(let i=0;i<position.length;i++) {
        const q=Math.round(this.vertices[i]*PER_METRE);
        if(q<-32768||q>32767){fixed=false;break}
        position[i]=q;
      }
    }
    if(!fixed)position=new Float32Array(this.vertices);
    geo.setAttribute('position',new BufferAttribute(position,3));
    geo.setAttribute('normal',new BufferAttribute(new Int8Array(this.normals),3,true));
    geo.setAttribute('finish',new BufferAttribute(new Uint8Array(this.finish),4));
    geo.setAttribute('uv',new BufferAttribute(new Uint8Array(this.uv),2,true));
    geo.setIndex(this.indices);geo.computeBoundingBox();geo.computeBoundingSphere();
    const mesh=new Mesh(geo,material);
    mesh.matrix.copy(basis??new Matrix4());
    if(fixed)mesh.matrix.scale(CELL);
    mesh.matrixAutoUpdate=false;
    mesh.name=name;
    return mesh;
  }
}
