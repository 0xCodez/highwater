// Metres, Y up. The face of a cabinet looks down local +Z. Small mouldings,
// bound volumes and fittings are written directly to indexed batches. Locations
// of repeated sections are separate instance transforms, never scene children.
import {BufferAttribute,BufferGeometry,InstancedMesh,Matrix4,Mesh,Vector3} from 'three';
import {palette,TAU} from './field.js';

export const M=Object.freeze({
  wood:0,gilt:1,hide:2,stone:3,enamel:4,wool:5,paper:6,light:7,
  ink:8,spine:9,glass:10,carpet:11,linen:12,porcelain:13,pool:14,velvet:15
});
export const SIDES=[-1,1];
export const SHEET=2048;
export const polar=(angle,r,y=0)=>[Math.cos(angle)*r,y,Math.sin(angle)*r];
export const inward=angle=>-Math.PI/2-angle;
export const arc=(r,y,start=0,span=TAU)=>t=>polar(start+t*span,r,y);
export const tile=(x,y,w,h)=>[x,y,w,h];
export const ink=Object.fromEntries(Object.entries(palette).map(([name,value])=>[name,
  [1,3,5].map(i=>parseInt(value.slice(i,i+2),16))]));
const up=new Vector3(0,1,0),east=new Vector3(1,0,0);
const tangent=new Vector3(),cross=new Vector3(),normal=new Vector3(),axis=new Vector3();
const sub=(a,b,dst)=>dst.set(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const NO_TILE=[0,0,1,1],UNIT=[0,0,0,1,0,1];
const tone=v=>Math.min(255,Math.max(0,v+.5));
const grow=(src,n)=>{
  const out=new src.constructor(n);out.set(src);return out;
};
const INITIAL=1536;

export class Bench {
  constructor(distance=0) {
    this.count=0;this.written=0;this.frame=UNIT;
    this.distance=distance;
    this.far=distance?[]:null;
    this.positions=new Float32Array(INITIAL*3);
    this.normals=new Int8Array(INITIAL*3);
    this.dye=new Uint8Array(INITIAL*4);
    this.uv=new Uint16Array(INITIAL*2);
    this.index=new Uint32Array(INITIAL*5);
  }
  at(x,y,z,angle,build,size=1) {
    const prior=this.frame;
    const [px,py,pz,c,s,k]=prior,cs=Math.cos(angle),sn=Math.sin(angle);
    this.frame=[px+(x*c+z*s)*k,py+y*k,pz+(z*c-x*s)*k,c*cs-s*sn,c*sn+s*cs,k*size];
    build(this);
    this.frame=prior;
  }
  corner(rgb,finish,point,n,u,v) {
    const i=this.count++;
    if(i*3>=this.positions.length) {
      this.positions=grow(this.positions,i*6);this.normals=grow(this.normals,i*6);
      this.dye=grow(this.dye,i*8);this.uv=grow(this.uv,i*4);
    }
    const frame=this.frame,cs=frame[3],sn=frame[4],k=frame[5];
    const x=point[0],z=point[2],shade=point[3]??1;
    const pos=this.positions,axis=this.normals,tint=this.dye;
    pos[i*3]=frame[0]+(x*cs+z*sn)*k;pos[i*3+1]=frame[1]+point[1]*k;
    pos[i*3+2]=frame[2]+(z*cs-x*sn)*k;
    axis[i*3]=Math.round(127*(n.x*cs+n.z*sn));
    axis[i*3+1]=Math.round(127*n.y);
    axis[i*3+2]=Math.round(127*(n.z*cs-n.x*sn));
    tint[i*4]=tone(rgb[0]*shade);tint[i*4+1]=tone(rgb[1]*shade);
    tint[i*4+2]=tone(rgb[2]*shade);tint[i*4+3]=finish;
    this.uv[i*2]=Math.round(u*(65535/SHEET));this.uv[i*2+1]=Math.round((SHEET-v)*(65535/SHEET));
  }
  join(a,b,c,d,keep=true) {
    const i=this.written;
    if(i+6>this.index.length)this.index=grow(this.index,this.index.length*2);
    const index=this.index;
    index[i]=a;index[i+1]=b;index[i+2]=d;index[i+3]=b;index[i+4]=c;index[i+5]=d;
    this.written+=6;
    if(this.far&&keep)this.far.push(a,b,d,b,c,d);
  }
  // A second index range uses the same vertices and UVs. Keep every seam
  // and every flat face, but step over intermediate samples of curved work.
  // Profiles retain every vertical station, including 1 mm brass fillets.
  reduce(base,cols,rows,wrapped=false,profile=false) {
    if(!this.far)return;
    const stride=wrapped?cols:cols+1;
    const across=cols<6?cols:Math.ceil(cols/2);
    const down=profile||rows<6?rows:Math.ceil(rows/2);
    for(let j=0;j<down;j++) {
      const start=base+Math.round(j*rows/down)*stride;
      const end=base+Math.round((j+1)*rows/down)*stride;
      let left=0;
      for(let i=1;i<=across;i++){
        const right=wrapped&&i===across?0:Math.round(i*cols/across);
        this.far.push(start+left,start+right,end+left,start+right,end+right,end+left);
        left=right;
      }
    }
  }
  face(key,finish,a,b,c,d,stamp=NO_TILE) {
    const rgb=ink[key],base=this.count,[x,y,w,h]=stamp;
    normal.crossVectors(sub(b,a,tangent),sub(d,a,cross)).normalize();
    this.corner(rgb,finish,a,normal,x,y+h);this.corner(rgb,finish,b,normal,x+w,y+h);
    this.corner(rgb,finish,c,normal,x+w,y);this.corner(rgb,finish,d,normal,x,y);
    this.join(base,base+1,base+2,base+3);
  }
  label(stamp,x,y,z,w,h,key='glint',finish=M.ink) {
    this.face(key,finish,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],stamp);
  }
  top(stamp,x,y,z,w,d,key='glint',finish=M.ink) {
    this.face(key,finish,[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],stamp);
  }
  disk(stamp,x,y,z,radius,finish=M.ink,flat=false,steps=64) {
    const [left,top,width,height]=stamp;
    normal.set(0,flat?1:0,flat?0:1);
    const start=this.count;
    for(let i=0;i<=steps;i++){
      const u=Math.cos(i*TAU/steps),v=Math.sin(i*TAU/steps);
      for(const r of [0,1]){
        const w=u*r,d=v*r;
        const p=flat?[x+radius*w,y,z-radius*d]:[x+radius*w,y+radius*d,z];
        this.corner(ink.glint,finish,p,normal,left+width*(.5+.5*w),top+height*(.5-.5*d));
      }
      const k=start+i*2;
      if(i)this.join(k-2,k-1,k+1,k);
    }
  }
  // Shade is the optional fourth component. It describes local occlusion
  // baked into hems, joints and recesses without another screen-space pass.
  patch(key,finish,cols,rows,point,stamp=NO_TILE,form='grid') {
    const rgb=ink[key],base=this.count,step=cols+1,[x,y,w,h]=stamp;
    const points=new Array(step*(rows+1));
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)points[i+j*step]=point(i/cols,j/rows,i,j);
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const q=i+j*step;
      sub(points[q+(i===cols?0:1)],points[q-(i?1:0)],tangent);
      sub(points[q+(j===rows?0:step)],points[q-(j?step:0)],cross);
      normal.crossVectors(tangent,cross).normalize();
      if(normal.lengthSq()<.5)normal.copy(up);
      this.corner(rgb,finish,points[q],normal,x+w*i/cols,y+h*(1-j/rows));
      if(i&&j)this.join(base+q-step-1,base+q-step,base+q,base+q-1,form==='board');
    }
    if(form!=='board')this.reduce(base,cols,rows,false,form==='lathe');
  }
  box(key,x,y,z,w,h,d,finish=M.wood) {
    const left=x-w/2,right=x+w/2,low=y-h/2,high=y+h/2,back=z-d/2,front=z+d/2;
    const a=[left,low,front],b=[right,low,front],c=[right,high,front],f=[left,high,front];
    const A=[left,low,back],B=[right,low,back],C=[right,high,back],F=[left,high,back];
    this.face(key,finish,a,b,c,f);this.face(key,finish,B,A,F,C);
    this.face(key,finish,A,a,f,F);this.face(key,finish,b,B,C,c);
    this.face(key,finish,f,c,C,F);this.face(key,finish,A,B,b,a);
  }
  // Revolve a polychrome lathe profile of [radius,elevation,local tone].
  lathe(key,x,y,z,profile,finish=M.gilt,sides=16,ratio=1) {
    this.patch(key,finish,sides,profile.length-1,(u,v,i,j)=>{
      const [radius,rise,tone]=profile[j],a=u*TAU;
      return [x+radius*Math.cos(a),y+rise,z+ratio*radius*Math.sin(a),tone];
    },NO_TILE,'lathe');
  }
  bead(key,x,y,z,rx,ry=rx,rz=rx,finish=M.gilt,segments=10,rings=6) {
    this.patch(key,finish,segments,rings,(u,v)=>{
      const azimuth=TAU*u,phi=Math.PI*(v-.5),r=Math.max(.0003,Math.cos(phi));
      return [x+rx*r*Math.cos(azimuth),y+ry*Math.sin(phi),z+rz*r*Math.sin(azimuth)];
    });
  }
  // Transport the previous cross-section to avoid twisting narrow pipework.
  tube(key,steps,point,radius,finish=M.gilt,sides=6) {
    const rgb=ink[key],base=this.count;
    const path=Array.from({length:steps+1},(_,i)=>point(i/steps));
    const across=new Vector3();
    for(let i=0;i<=steps;i++) {
      const p=path[i],size=typeof radius==='function'?radius(i/steps):radius;
      sub(path[Math.min(steps,i+1)],path[Math.max(0,i-1)],axis).normalize();
      if(!i)across.copy(Math.abs(axis.y)>.96?east:up);
      cross.crossVectors(axis,across).normalize();
      across.crossVectors(cross,axis).normalize();
      const start=this.count;
      for(let j=0;j<sides;j++) {
        const angle=j*TAU/sides;
        normal.copy(across).multiplyScalar(Math.cos(angle)).addScaledVector(cross,Math.sin(angle));
        this.corner(rgb,finish,[p[0]+normal.x*size,p[1]+normal.y*size,p[2]+normal.z*size,p[3]],normal,0,0);
        if(i) {
          const a=start+j,b=start+(j+1)%sides;
          this.join(a-sides,b-sides,b,a,false);
        }
      }
    }
    this.reduce(base,sides,steps,true);
  }
  rod(key,a,b,r,finish=M.gilt,sides=7) {
    this.tube(key,1,t=>t?b:a,r,finish,sides);
  }
  ring(key,x,y,z,radius,gauge,finish=M.gilt,count=32,ratio=1) {
    this.tube(key,count,t=>[x+radius*Math.cos(TAU*t),y,z+radius*ratio*Math.sin(TAU*t)],gauge,finish);
  }
  hoop(key,x,y,z,rx,ry,gauge,finish=M.gilt,count=28) {
    this.tube(key,count,t=>[x+rx*Math.cos(TAU*t),y+ry*Math.sin(TAU*t),z],gauge,finish);
  }
  // Rounded corner boards. The bevel rolls into an inset top, keeping a
  // highlight even when the camera is almost level with the desk.
  board(key,x,y,z,w,h,d,round,finish=M.wood,n=5) {
    const bevel=Math.min(h*.27,round*.47,.024);
    const contour=[[bevel,-h/2,.67],[0,-h/2+bevel,.9],[0,h/2-bevel,1],[bevel,h/2,1.12]];
    const rim=k=>{
      const edge=Math.floor(k/(n+1))%4,t=(edge+k%(n+1)/n)*Math.PI*.5;
      return [edge===0||edge===3?1:-1,edge<2?1:-1,Math.cos(t),Math.sin(t)];
    };
    const corners=4*(n+1);
    this.patch(key,finish,corners,3,(u,v,i,j)=>{
      const [sx,sz,c,s]=rim(i),[inset,level,tone]=contour[j];
      return [x+sx*(w/2-round)+c*(round-inset),y+level,z+sz*(d/2-round)+s*(round-inset),tone];
    },NO_TILE,'board');
    for(const side of SIDES) {
      const level=y+side*h/2;
      this.patch(key,finish,corners,1,(u,v,i)=>{
        const [sx,sz,c,s]=rim(i);
        return [x+v*(sx*(w/2-round)+c*(round-bevel)),level,z+v*(sz*(d/2-round)+s*(round-bevel))];
      },NO_TILE,'board');
    }
  }
  geometry(collision=false) {
    const g=new BufferGeometry(),count=this.count;
    g.setAttribute('position',new BufferAttribute(this.positions.slice(0,count*3),3));
    if(!collision) {
      g.setAttribute('normal',new BufferAttribute(this.normals.slice(0,count*3),3,true));
      g.setAttribute('coat',new BufferAttribute(this.dye.slice(0,count*4),4));
      g.setAttribute('uv',new BufferAttribute(this.uv.slice(0,count*2),2,true));
    }
    const indices=this.index.subarray(0,this.written);
    const Index=count<65536?Uint16Array:Uint32Array;
    const compact=this.far&&this.far.length<this.written*.88&&!collision;
    const array=new Index(this.written+(compact?this.far.length:0));array.set(indices);
    if(compact) {
      array.set(this.far,this.written);
      g.setDrawRange(0,this.written);
      g.userData.ranges={near:this.written,far:this.far.length,distance:this.distance};
    }
    g.setIndex(new BufferAttribute(array,1));
    g.computeBoundingBox();g.computeBoundingSphere();
    return g;
  }
  build(group,material,name,poses=null) {
    const geometry=this.geometry();
    const mesh=poses?new InstancedMesh(geometry,material,poses.length):new Mesh(geometry,material);
    if(poses) {
      const matrix=new Matrix4();
      poses.forEach(([x,y,z,yaw=0,scale=1],i)=>{
        matrix.makeRotationY(yaw).scale(axis.setScalar(scale)).setPosition(x,y,z);
        mesh.setMatrixAt(i,matrix);
      });
      mesh.computeBoundingSphere();
    }
    mesh.name=name;
    group.add(mesh);return mesh;
  }
}
