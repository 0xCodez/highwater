// Metres in the chassis frame. +X is forward, +Y up and +Z starboard.
// An indexed sheet can carry several finishes without a draw per fitting.
// Physical edge returns use actual cross-sections, including on the tyres.
import {BufferAttribute,BufferGeometry,Vector3} from 'three';
import {color,TAU} from './field.js';

export const V=(x=0,y=0,z=0)=>new Vector3(x,y,z);
export const sides=[-1,1];
export const part=(key,rough=.59,metal=.035,kind=0,shade=1)=>({
  rgb:color(key).multiplyScalar(shade),rough,metal,kind
});
const enamel=kind=>part('glint',.31,.13,kind);
export const finish={
  lower:enamel(1),upper:enamel(2),band:enamel(3),letter:enamel(4),crest:enamel(5),plate:enamel(6),
  head:part('noon',.17,.39,7),red:part('flag',.19,.28,8),amber:part('pollen',.26,.2,9),
  reverse:part('cloud',.19,.23,10),dial:part('quartz',.46,.02,11),beacon:part('wax',.22,.21,12),
  glass:part('inlet',.21,.35),chrome:part('silver',.19,.87),brushed:part('mist',.34,.68),
  brass:part('inlay',.27,.78),tin:part('slate',.48,.68),iron:part('iron',.47,.37),
  black:part('pupil',.58,.05),seal:part('coal',.68,.1,0,.58),dark:part('pupil',.84,.08,0,.27),
  tyre:part('soot',.79,.035,13,.52),rim:part('chalk',.42,.45),
  lining:part('soot',.68,.11),felt:part('tarnish',.86,.07),rubber:part('raised',.83,.04),
  hide:part('hide',.57,.025),seat:part('seam',.63,.03),piping:part('cord',.62,.04),
  wood:part('cedar',.49,.05),cloth:part('weave',.91,.05),strap:part('cork',.84,.04),
  ivory:part('facade',.4,.14),badge:part('signal',.29,.3),needle:part('poppy',.31,.2),
  fuel:part('quartz',.46,.02,15),temperature:part('quartz',.46,.02,16),
  gauge:part('cloud',.54,.03),lamp:part('worklight',.4,.05,14),vent:part('hair',.61,.17),
  green:part('patina',.48,.11),mirror:part('glint',.13,.92)
};

const worldUp=V(0,1,0),across=V(0,0,1);
const step=new Vector3(),normal=new Vector3(),binormal=new Vector3();
const axes={
  z:(u,v,w)=>V(u,v,w),
  x:(u,v,w)=>V(w,v,-u),
  y:(u,v,w)=>V(u,w,-v)
};
export function roundedPath(w,h,radius,count=4) {
  const points=[];
  const r=Math.min(radius,w*.499,h*.499);
  for(let side=0;side<4;side++){
    const x=(side===0||side===3?1:-1)*(w*.5-r);
    const y=(side<2?1:-1)*(h*.5-r);
    for(let j=0;j<=(r>0?count:0);j++) {
      const angle=(side+j/count)*TAU*.25;
      points.push([x+r*Math.cos(angle),y+r*Math.sin(angle)]);
    }
  }
  return points;
}
export const line=(count,sample)=>Array.from({length:count+1},(_,i)=>sample(i/count,i));

// 'fine' is the inspection mesh. The second mesh keeps panel gaps and the
// silhouette, dropping bolts and other fittings under a pixel at a distance.
export class Stamp {
  constructor(fine=true) {
    this.fine=fine;
    this.pos=[];this.dye=[];this.coat=[];this.uv=[];this.index=[];
  }
  count(n,min=2){return this.fine?n:Math.max(min,Math.round(n*.47))}
  put(surface,p,u=0,v=0,occlusion=1) {
    const {rgb,rough,metal,kind}=surface;
    this.pos.push(p.x,p.y,p.z);
    this.dye.push(rgb.r*occlusion,rgb.g*occlusion,rgb.b*occlusion);
    this.coat.push(Math.round(rough*255),Math.round(metal*255),kind);
    this.uv.push(u,v);
    return this.pos.length/3-1;
  }
  stitch(first,width,height,closed=false,loop=false) {
    for(let i=0;i<(loop?height:height-1);i++) {
      const a=first+width*i,b=first+width*((i+1)%height);
      for(let j=0;j<(closed?width:width-1);j++) {
        const k=(j+1)%width;
        this.index.push(a+j,a+k,b+k,a+j,b+k,b+j);
      }
    }
  }
  sheet(surface,cols,rows,sample,shade,uv) {
    const start=this.pos.length/3;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows;
      const p=sample(u,v,i,j);
      const map=uv?.(u,v,p);
      this.put(surface,p,map?map[0]:u,map?map[1]:v,shade?shade(u,v,p):1);
    }
    this.stitch(start,cols+1,rows+1);
  }
  strip(surface,rings,closed=true) {
    const start=this.pos.length/3;
    for(const ring of rings)for(const p of ring)this.put(surface,p);
    this.stitch(start,rings[0].length,rings.length,closed);
  }
  cap(surface,points) {
    const center=V();
    for(const p of points)center.add(p);
    const origin=this.put(surface,center.multiplyScalar(1/points.length));
    for(const p of points)this.put(surface,p);
    for(let i=0;i<points.length;i++)
      this.index.push(origin,origin+1+i,origin+1+(i+1)%points.length);
  }
  // Parallel transport of the radial frame avoids twists in window rubbers
  // and trim, including when an endpoint lies exactly on the up axis.
  tube(surface,points,radius,edges=6,closed=false,preferred=null) {
    if(!this.fine)edges=Math.min(edges,4);
    const start=this.pos.length/3,length=points.length;
    for(let i=0;i<length;i++) {
      const a=points[i?i-1:closed?length-1:0],b=points[i+1<length?i+1:closed?0:i];
      step.subVectors(b,a).normalize();
      if(!i)normal.copy(preferred??(Math.abs(step.y)>.88?across:worldUp));
      normal.addScaledVector(step,-normal.dot(step));
      if(normal.lengthSq()<.00001)normal.crossVectors(step,Math.abs(step.y)>.87?across:worldUp);
      normal.normalize();
      binormal.crossVectors(step,normal);
      const r=Array.isArray(radius)?radius[i]:radius;
      for(let j=0;j<edges;j++){
        const t=TAU*j/edges;
        this.put(surface,points[i].clone().addScaledVector(normal,r*Math.cos(t)).addScaledVector(binormal,r*Math.sin(t)));
      }
    }
    this.stitch(start,edges,length,true,closed);
  }
  pipe(surface,a,b,radius,edges=7,end=radius) {
    this.tube(surface,[a,b],[radius,end],edges);
  }
  turn(surface,origin,axis,profile,n=24) {
    const first=this.pos.length/3;
    for(const [r,w,shade=1] of profile)for(let i=0;i<n;i++) {
      const angle=i*TAU/n;
      this.put(surface,axes[axis](Math.cos(angle)*r,Math.sin(angle)*r,w).add(origin),i/n,w,shade);
    }
    this.stitch(first,n,profile.length,true);
  }
  disc(surface,origin,axis,r,d,n=16){
    this.turn(surface,origin,axis,[[0,-d*.5],[r,-d*.5],[r,d*.5],[0,d*.5]],n);
  }
  hoop(surface,origin,axis,r,gauge,n=24,edges=6) {
    const profile=line(edges,u=>[r+gauge*Math.cos(u*TAU),gauge*Math.sin(u*TAU)]);
    this.turn(surface,origin,axis,profile,n);
  }
  // The z ends of a pressed shape share a rolled edge. Rotate the extrusion
  // into the local front, roof or door plane before baking into the body.
  press(surface,origin,axis,w,h,d,radius=0,bevel=0,rotation=null) {
    const bend=Math.min(bevel,.48*d,.48*w,.48*h);
    const count=radius>0?this.count(radius>.038?5:3,1):1;
    const ring=(z,margin)=>roundedPath(w-2*margin,h-2*margin,Math.max(.0001,radius-margin),count).map(([x,y])=>{
      const p=axes[axis](x,y,z);
      if(rotation)p.applyEuler(rotation);
      return p.add(origin);
    });
    if(!radius&&!bend) {
      const points=(z)=>roundedPath(w,h,0).map(([x,y])=>{
        const p=axes[axis](x,y,z);
        if(rotation)p.applyEuler(rotation);
        return p.add(origin);
      });
      const a=points(-d*.5),b=points(d*.5);
      for(const end of [a,b])this.cap(surface,end);
      for(let j=0;j<4;j++){
        const next=(j+1)%4;
        this.strip(surface,[[a[j],a[next]],[b[j],b[next]]],false);
      }
      return;
    }
    const low=ring(-d*.5,bend),high=ring(d*.5,bend);
    this.cap(surface,low);this.cap(surface,high);
    if(bend>0)this.strip(surface,[low,ring(-d*.5+bend,0),ring(d*.5-bend,0),high]);
    else this.strip(surface,[low,high]);
  }
  oval(surface,origin,rx,ry,rz,n=12) {
    const start=this.pos.length/3,rows=Math.max(4,Math.floor(n*.5));
    for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
      const lat=Math.PI*(j/rows-.5),azimuth=i*TAU/n;
      this.put(surface,V(rx*Math.cos(lat)*Math.cos(azimuth),ry*Math.sin(lat),rz*Math.cos(lat)*Math.sin(azimuth)).add(origin));
    }
    this.stitch(start,n,rows+1,true);
  }
  build() {
    const g=new BufferGeometry();
    g.setAttribute('position',new BufferAttribute(new Float32Array(this.pos),3));
    g.setAttribute('color',new BufferAttribute(Uint16Array.from(this.dye,v=>Math.round(Math.min(1,v)*65535)),3,true));
    g.setAttribute('finish',new BufferAttribute(new Uint8Array(this.coat),3));
    g.setAttribute('uv',new BufferAttribute(new Float32Array(this.uv),2));
    g.setIndex(this.index);
    g.computeVertexNormals();
    const unit=g.attributes.normal.array;
    g.setAttribute('normal',new BufferAttribute(Int8Array.from(unit,v=>Math.round(v*127)),3,true));
    g.computeBoundingBox();g.computeBoundingSphere();
    return g;
  }
}
