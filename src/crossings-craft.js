// The survey is baked into Y-up geometry. Keep every section in world metres
// so the deck, wear marks and cast shadows meet the existing contact bodies.
import {Draft,glaze,tinted} from './village-geometry.js';
import {mix,mulberry32,TAU} from './field.js';

export {glaze,tinted};
export const SIDES=[-1,1],EAST=[1,0,0],UP=[0,1,0],SOUTH=[0,0,1];
export const add=(p,axis,d=1)=>[p[0]+axis[0]*d,p[1]+axis[1]*d,p[2]+axis[2]*d];
const minus=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]];
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const magnitude=p=>Math.hypot(p[0],p[1],p[2]);
const unit=p=>{const d=magnitude(p)||1;return [p[0]/d,p[1]/d,p[2]/d]};
export const path=(count,at)=>Array.from({length:count+1},(_,i)=>at(i/count,i));
export function stream(seed) {
  const next=mulberry32(seed);
  return (lo=0,hi=1)=>mix(lo,hi,next());
}
export const bevel=(w,h,b)=>[
  [-w/2+b,-h/2],[w/2-b,-h/2],[w/2,-h/2+b],[w/2,h/2-b],
  [w/2-b,h/2],[-w/2+b,h/2],[-w/2,h/2-b],[-w/2,-h/2+b]
];
export const section=(w,h)=>[[-w*.5,-h*.5],[w*.5,-h*.5],[w*.5,h*.5],[-w*.5,h*.5]];

const axes=[EAST,UP,SOUTH];
const circleCache=new Map();
function circle(n) {
  if(!circleCache.has(n))circleCache.set(n,path(n,t=>[Math.cos(TAU*t),Math.sin(TAU*t)]));
  return circleCache.get(n);
}
function panel(mesh,a,b,c,d) {
  mesh.indices.push(a,b,c,a,c,d);
}

export class Works extends Draft {
  // A convex face with a continuous projection on the dominant plane.
  face(material,ink,points) {
    const first=this.ids.length;
    const normal=unit(cross(minus(points[1],points[0]),minus(points.at(-1),points[0])));
    const vertical=Math.abs(normal[1])>.72;
    this.use(material,ink);
    for(const [x,y,z] of points) {
      const u=Math.abs(normal[0])>.72?z:x;
      this.vertex(x,y,z,...normal,u*this.pitch,(vertical?z:y)*this.pitch);
    }
    for(let i=1;i<points.length-1;i++)this.indices.push(first,first+i,first+i+1);
  }

  // Mill a polygonal front on a deep bed. The chamfer follows the outline,
  // even for tapered voussoirs. Only the exposed face needs a second arris.
  facing(material,ink,outline,back,front,bite,axis=2) {
    const point=axis===2?([u,v],z)=>[u,v,z]:axis===1?([u,v],y)=>[u,y,v]:([u,v],x)=>[x,v,u];
    const steps=outline.length;
    const edges=outline.map(([u,v],i)=>{
      const [a,b]=outline[(i+1)%steps],d=Math.hypot(a-u,b-v)||1;
      return [(v-b)/d,(a-u)/d];
    });
    const inset=outline.map(([u,v],i)=>{
      const [a,b]=edges[(i+steps-1)%steps],[c,d]=edges[i];
      const depth=bite/Math.max(.45,1+a*c+b*d);
      return [u+(a+c)*depth,v+(b+d)*depth];
    });
    const shoulder=front-Math.sign(front-back)*bite;
    const foot=outline.map(p=>point(p,back)),rim=outline.map(p=>point(p,shoulder));
    const top=inset.map(p=>point(p,front));
    this.face(material,ink,top);
    const dark=tinted(ink,.71),shine=tinted(ink,1.09);
    for(let i=0;i<steps;i++){
      const j=(i+1)%steps;
      this.face(material,dark,[foot[i],foot[j],rim[j],rim[i]]);
      this.face(material,shine,[rim[i],rim[j],top[j],top[i]]);
    }
  }

  // A rolled section with independent face normals and longitudinal grain.
  // The lateral axis is fixed, so adjoining sections share the same cut.
  roll(material,ink,spine,across,section,closed=true) {
    let travel=0;
    const ribs=spine.map((point,i)=>{
      const dir=unit(minus(spine[i+1]??point,spine[i-1]??point));
      const height=unit(cross(dir,across));
      const width=cross(height,dir);
      if(i)travel+=magnitude(minus(point,spine[i-1]));
      return {travel,dir,ring:section.map(([s,h])=>add(add(point,width,s),height,h))};
    });
    this.use(material,ink);
    let offset=0;
    const wood=material==='Oak'||material==='DarkWood';
    const vertical=!wood&&ribs.length===2&&Math.abs(ribs[0].dir[1])>.81;
    for(let i=0;i<section.length;i++) {
      const j=(i+1)%section.length;
      const span=Math.hypot(section[j][0]-section[i][0],section[j][1]-section[i][1]);
      for(const {ring,travel,dir} of ribs) {
        const normal=unit(cross(minus(ring[j],ring[i]),dir));
        const base=this.ids.length;
        const scale=wood?1:this.pitch;
        const along=travel*scale,lo=offset*scale,hi=(offset+span)*scale;
        this.vertex(...ring[i],...normal,vertical?lo:along,vertical?along:lo);
        this.vertex(...ring[j],...normal,vertical?hi:along,vertical?along:hi);
        if(base>=2&&travel>0)panel(this,base-2,base-1,base+1,base);
      }
      offset+=span;
    }
    if(closed) {
      this.face(material,tinted(ink,.84),ribs[0].ring);
      this.face(material,tinted(ink,.84),ribs.at(-1).ring);
    }
  }
  member(material,ink,start,end,w,h,b,across=SOUTH) {
    this.roll(material,ink,[start,end],across,bevel(w,h,b));
  }

  // Parallel-transport frames let the strands pass around a saddle, around
  // their posts and back into an eye without flipping the texture seam.
  cable(material,ink,points,radius,sides=8) {
    this.use(material,ink);
    let tangent,travel=0;
    for(let i=0;i<points.length;i++) {
      const point=points[i],prior=points[i-1]??point;
      const axis=unit(minus(points[i+1]??point,prior));
      tangent??=Math.abs(axis[1])>.87?EAST:UP;
      const lateral=unit(cross(axis,tangent));
      tangent=cross(lateral,axis);
      travel+=magnitude(minus(point,prior));
      const base=this.ids.length;
      for(const [j,[x,y]] of circle(sides).entries()) {
        const n=add([tangent[0]*x,tangent[1]*x,tangent[2]*x],lateral,y);
        this.vertex(...add(point,n,radius),...n,j/sides,travel/(radius*12));
        if(i&&j) {
          const k=base+j,previous=k-(sides+1);
          panel(this,previous-1,previous,k,k-1);
        }
      }
    }
  }

  // A lathe profile is a list of [height,radius]. Cornices and collars
  // can step out horizontally. Caps are only needed on exposed fittings.
  turn(material,ink,anchor,profile,n=12,axis=1) {
    this.use(material,ink);
    const wood=material==='Oak'||material==='DarkWood';
    const rise=axes[axis],u=axes[(axis+1)%3],v=axes[(axis+2)%3];
    const rings=circle(n).map(([c,s])=>add([u[0]*c,u[1]*c,u[2]*c],v,s));
    for(let i=1;i<profile.length;i++) {
      const [[h0,r0],[h1,r1]]=[profile[i-1],profile[i]];
      const d=Math.hypot(h1-h0,r1-r0)||1;
      const a=add(anchor,rise,h0),b=add(anchor,rise,h1);
      const base=this.ids.length;
      for(let j=0;j<n;j++) {
        const radial=rings[j];
        const normal=add([radial[0]*(h1-h0)/d,radial[1]*(h1-h0)/d,radial[2]*(h1-h0)/d],rise,(r0-r1)/d);
        const u0=TAU*j/n*r0,u1=TAU*j/n*r1;
        this.vertex(...add(a,radial,r0),...normal,wood?h0:u0,wood?u0:h0);
        this.vertex(...add(b,radial,r1),...normal,wood?h1:u1,wood?u1:h1);
        const left=base+j*2,right=base+((j+1)%n)*2;
        if(r0>0)this.indices.push(left,right,right+1);
        if(r1>0)this.indices.push(left,right+1,left+1);
      }
    }
  }
  // The hexagonal head has a bright chamfer, a flat crown and a dark skirt.
  stud(centre,radius,axis=1,sign=1,ink='silver',material='Metal') {
    const stem=axes[axis],u=axes[(axis+1)%3],v=axes[(axis+2)%3];
    const base=this.ids.length;
    this.use(material,ink);
    const normal=stem.map(x=>x*sign);
    for(let i=0;i<6;i++){
      const [a,b]=circle(6)[i];
      const side=add([u[0]*a,u[1]*a,u[2]*a],v,b);
      const outer=add(centre,side,radius);
      const inner=add(add(centre,side,radius*.78),normal,radius*.51);
      this.vertex(...outer,...side,a,b);
      this.vertex(...inner,...normal,a*.78,b*.78);
      const left=base+i*2,right=base+(i+1)%6*2;
      panel(this,left,right,right+1,left+1);
      if(i>0&&i<5)this.indices.push(base+1,left+1,right+1);
    }
  }
}
