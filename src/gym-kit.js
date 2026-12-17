// Movement hall dimensions in metres, relative to the old oval's centre.
// East, height, south in the browser. The public threshold is on the north.
import {LatheGeometry,Vector2,Vector3,Quaternion,Matrix4,
  BufferGeometry,Float32BufferAttribute} from 'three';
import {Craft} from './city-craft.js';
import {TAU} from './field.js';

export const HALL={x:580.681,y:12.697,z:62.731,west:-9.37,east:9.48,back:7.18,front:-7.16,
  height:6.384,track:.021,mat:.095,run:2.345,radius:3.546,clock:4.148,pin:5.356};
export const SIDES=[-1,1],HALF=Math.PI*.5;
export const M={paint:0,oak:1,cloth:2,metal:3,tile:4,leather:5,slats:6,light:7,
  window:8,plaster:9,lacquer:10,rope:11,mat:12,ball:13,grip:14,signal:15,
  title:16,dial:18,board:19,poster:20,label:21,drill:22,flag:23,kg:24,
  water:28,studio:29,wings:30,programme:31};
export const DRIVE={bag:1,rings:4,hour:5,minute:6,second:7};
export const BAGS=[
  {x:8.197,z:2.88,top:3.235,base:.493,head:1.98,r:.237,ink:'flag'},
  {x:8.215,z:-2.87,top:3.235,base:.553,head:1.963,r:.228,ink:'hide'},
  {x:8.55,z:.029,top:1.9,base:1.263,head:1.789,r:.139,ink:'poppy',speed:true}
];
export const RIG={z:.406,anchor:3.144,spacing:.342,height:2.886};
export const STALLS=[[-6.173,3],[5.673,2]];
export const SIGN={y:2.413,width:5.71,height:1.305};
export const BAR={half:1.1,radius:.225,sleeve:.692,plate:.066,bracket:.562,height:1.339};
export const TREAD={
  deck:[0,-.003,-.079,18.851,.012,14.326],
  bench:[-8.173,.27,3.773,.48,.513,3.052],
  lockers:[-8.977,1.103,3.878,.661,2.21,4.275],
  water:[-8.459,.616,-5.674,.783,1.233,1.693],
  mats:[7.295,.678,-6.065,2.337,1.351,.624],
  weights:[5.948,.547,6.481,3.78,1.092,.755],
  balls:[0,.663,6.526,5.246,1.341,.7],
  saddle:[-6.183,.547,6.128,1.573,1.1,.691],
};

export function datum() {
  return new Matrix4().makeTranslation(HALL.x,HALL.y,HALL.z);
}

// Most pins have tiny flat ends. Each end is one indexed fan with its
// own normal, but no duplicated centre or seam vertices. The numbers of
// slots in the packed geometry then fit a 16-bit index even at full detail.
function dowel(sides,open){
  const positions=[],normals=[],uv=[],indices=[];
  for(let i=0;i<sides;i++){
    const a=i*TAU/sides,x=Math.sin(a),z=Math.cos(a);
    const here=i*2,next=(i+1)%sides*2;
    positions.push(x,-.5,z,x,.5,z);normals.push(x,0,z,x,0,z);
    uv.push(i/sides,0,i/sides,1);
    indices.push(here,next,next+1,here,next+1,here+1);
  }
  if(!open)for(const side of SIDES){
    const start=positions.length/3;
    for(let i=0;i<sides;i++) {
      const x=side*positions[6*i],z=positions[6*i+2];
      positions.push(x,side*.5,z);normals.push(0,side,0);
      uv.push(.5+.5*x,.5+.5*z);
      if(i>1)indices.push(start,start+i-1,start+i);
    }
  }
  const shape=new BufferGeometry();
  shape.setAttribute('position',new Float32BufferAttribute(positions,3));
  shape.setAttribute('normal',new Float32BufferAttribute(normals,3));
  shape.setAttribute('uv',new Float32BufferAttribute(uv,2));
  shape.setIndex(indices);
  return shape;
}

// Keep small dowels and joint pins inexpensive. Cache the profiles only while
// assembling the room, never create or retain Three objects at module load.
export class Joinery extends Craft {
  constructor(cache=new Map()){
    super();
    this.cache=cache;
  }
  // Numbered drive groups are stored in the high three bits of the surface
  // byte. Clock, suspension straps and pads stay in the same indexed mesh.
  moving(drive,make){
    const first=this.finish.length;
    make();
    for(let i=first+3;i<this.finish.length;i+=4)this.finish[i]+=drive*32;
  }
  // One tile shares the punch diagram and all eight numbered locker plates.
  // Bounds are top-down fractions of the tile in the lettering canvas.
  transfer(x,y,z,width,height,yaw,left,top,right,bottom){
    const first=this.uv.length;
    this.picture('tag',x,y,z,width,height,M.programme,yaw);
    for(let i=first;i<this.uv.length;i+=2){
      this.uv[i]=Math.round(255*left+this.uv[i]*(right-left));
      this.uv[i+1]=Math.round(255*(1-bottom)+this.uv[i+1]*(bottom-top));
    }
  }
  profile(ink,x,y,z,points,kind,sides=16,yaw=0,tilt=0,roll=0){
    const key=points;
    let shape=this.cache.get(key);
    if(!shape){
      shape=new LatheGeometry(points.map(([radius,h])=>new Vector2(radius,h)),sides);
      this.cache.set(key,shape);
    }
    this.form(shape,ink,x,y,z,1,1,1,kind,yaw,tilt,roll);
  }
  link(ink,from,to,radius,kind=M.metal,sides=7,open=false) {
    const key=open?-sides:sides;
    if(!this.cache.has(key))this.cache.set(key,dowel(sides,open));
    const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2];
    const length=Math.hypot(dx,dy,dz);
    if(length<.00001)return;
    const yaw=Math.atan2(dx,dz),tilt=Math.atan2(Math.hypot(dx,dz),dy);
    this.form(this.cache.get(key),ink,from[0]+dx*.5,from[1]+dy*.5,from[2]+dz*.5,
      radius,length,radius,kind,yaw,tilt);
  }
  beam(ink,from,to,width,depth=width,kind=M.metal) {
    const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2];
    const yaw=Math.atan2(dx,dz),tilt=-Math.atan2(dy,Math.hypot(dx,dz));
    this.box(ink,from[0]+dx*.5,from[1]+dy*.5,from[2]+dz*.5,width,depth,Math.hypot(dx,dy,dz),
      kind,yaw,tilt);
  }
  // Shared-vertex parametric skins for upholstery, hems and the turned mat.
  skin(ink,kind,steps,rows,sample,reverse=false){
    const pos=[],uv=[],idx=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=steps;i++) {
      const u=i/steps,v=j/rows;
      pos.push(...sample(u,v,i,j));uv.push(u,v);
      if(!i||!j)continue;
      const hi=j*(steps+1)+i,lo=hi-steps-2;
      if(reverse)idx.push(lo,hi,lo+1,lo,hi-1,hi);
      else idx.push(lo,lo+1,hi,lo,hi,hi-1);
    }
    const shape=new BufferGeometry();
    shape.setAttribute('position',new Float32BufferAttribute(pos,3));
    shape.setAttribute('uv',new Float32BufferAttribute(uv,2));
    shape.setIndex(idx);shape.computeVertexNormals();
    this.form(shape,ink,0,0,0,1,1,1,kind);
  }
  // Continuous tubing with a transported frame. The end caps disappear
  // inside the hardware. A single vertex ring is shared at every bend.
  curve(ink,points,radius,kind=M.metal,sides=6){
    const path=points.map(p=>new Vector3(...p));
    const axis=new Vector3(),cross=new Vector3(),normal=new Vector3(),last=new Vector3();
    const q=new Quaternion(),offset=new Vector3();
    const segment=path.length-1;
    this.skin(ink,kind,sides,segment,(u,v,i,j)=>{
      if(!i) {
        axis.subVectors(path[Math.min(j+1,segment)],path[Math.max(0,j-1)]).normalize();
        if(!j) {
          normal.set(0,Math.abs(axis.y)>.84?0:1,Math.abs(axis.y)>.84?1:0).projectOnPlane(axis).normalize();
        } else normal.applyQuaternion(q.setFromUnitVectors(last,axis));
        last.copy(axis);cross.crossVectors(axis,normal);
      }
      offset.copy(path[j]).addScaledVector(normal,radius*Math.cos(TAU*u)).addScaledVector(cross,radius*Math.sin(TAU*u));
      return offset.toArray();
    });
  }
}
