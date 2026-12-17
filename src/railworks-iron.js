// Swept sections in Three's east/up/south coordinate system. Use the same
// indexed vertex format and physical surface swatches as the rest of the town.
import {Draft,tinted} from './village-geometry.js';
import {mix,TAU} from './field.js';

export const SIDES=[-1,1];
export const run=(n,sample)=>Array.from({length:n+1},(_,i)=>sample(i/n,i));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const unit=vector=>{
  const scale=1/(Math.hypot(...vector)||1);
  return vector.map(v=>v*scale);
};
const face=(ids,a,b,c,d)=>ids.push(a,b,c,a,c,d);

// A continuous transported cross section avoids the pinched mitres produced
// by overlapping cylinders. Tubes terminate in sockets, collars or saddles.
export class Ironwork extends Draft {
  tube(coat,ink,path,r,sides=6) {
    this.use(coat,ink);
    let across,travel=0;
    for(let i=0;i<path.length;i++){
      const p=path[i],last=path[i-1]??p;
      const axis=unit(sub(path[i+1]??p,last));
      across??=Math.abs(axis[1])>.92?[0,0,1]:[0,1,0];
      const radial=unit(cross(axis,across));
      across=cross(radial,axis);
      const base=this.ids.length;
      travel+=Math.hypot(...sub(p,last));
      for(let j=0;j<sides;j++) {
        const theta=j*TAU/sides,c=Math.cos(theta),s=Math.sin(theta);
        const nx=c*across[0]+s*radial[0],ny=c*across[1]+s*radial[1],nz=c*across[2]+s*radial[2];
        this.vertex(p[0]+nx*r,p[1]+ny*r,p[2]+nz*r,nx,ny,nz,travel*this.pitch,theta*r);
        const a=base+j,b=base+(j+1)%sides;
        if(i)face(this.indices,a-sides,b-sides,b,a);
      }
    }
  }

  // A lathed profile of [height, radius] stations with crisp annular steps.
  turned(coat,ink,x,y,z,profile,sides=12) {
    for(let i=1;i<profile.length;i++) {
      const [a,r]=profile[i-1],[b,s]=profile[i];
      const length=Math.hypot(r-s,b-a)||1;
      this.sheet(coat,ink,sides,1,(u,v)=>{
        const theta=TAU*u,c=Math.cos(theta),sin=Math.sin(theta);
        const radius=mix(r,s,v);
        return [x+c*radius,y+mix(a,b,v),z+sin*radius,
          c*(b-a)/length,(r-s)/length,sin*(b-a)/length,u*TAU*radius,mix(a,b,v)];
      });
    }
  }

  // Radiused edges in the XY plane. Change 'axis' to 1 for a horizontal
  // footprint or 0 for the return facing along the track. Chamfered perimeter
  // rings catch the sky while the centre keeps a flat, uninterrupted normal.
  mould(coat,ink,x,y,z,w,h,d,r,bevel=.012,axis=2,steps=3) {
    const center=[x,y,z],half=[w*.5,h*.5,d*.5];
    const u=(axis+1)%3,v=(axis+2)%3;
    const radius=Math.min(r,half[u]-.0001,half[v]-.0001);
    const inset=Math.min(bevel,half[axis]*.94,radius*.94);
    const corners=[];
    for(let k=0;k<4;k++)for(let i=0;i<=steps;i++){
      const angle=(k+i/steps)*TAU*.25;
      const nx=Math.cos(angle),ny=Math.sin(angle);
      corners.push([(k===0||k===3?1:-1)*(half[u]-radius),
        (k<2?1:-1)*(half[v]-radius),nx,ny]);
    }
    const base=this.ids.length,count=corners.length;
    this.use(coat,ink);
    for(const sign of SIDES) {
      for(const ring of [0,1]){
        for(const [px,py,nx,ny] of corners) {
          const p=center.slice(),normal=[0,0,0];
          p[axis]+=sign*(half[axis]-inset*ring);
          p[u]+=px+(ring?radius:radius-inset)*nx;
          p[v]+=py+(ring?radius:radius-inset)*ny;
          normal[axis]=ring?0:sign;
          normal[u]=ring*nx;normal[v]=ring*ny;
          this.vertex(...p,...normal,p[u]*this.pitch,p[v]*this.pitch);
        }
      }
      const edge=base+(sign===1?2:0)*count;
      for(let i=0;i<count;i++){
        const a=edge+i,b=edge+(i+1)%count;
        if(i>0&&i<count-1)this.indices.push(edge,sign>0?a:b,sign>0?b:a);
        if(sign>0)face(this.indices,a,a+count,b+count,b);
        else face(this.indices,a,b,b+count,a+count);
      }
    }
    for(let i=0;i<count;i++) {
      const a=base+count+i,b=base+count+(i+1)%count;
      face(this.indices,a,b,b+2*count,a+2*count);
    }
  }
  // Tangential channel centred on a curve in the XY plane. The web and
  // two flanges can use separate widths and finishes.
  arc(coat,ink,z,path,h,d) {
    const offsets=path.map((p,i)=>{
      const [x,y]=unit(sub(path[i+1]??p,path[i-1]??p));
      return [-y,x];
    });
    for(const sign of SIDES) {
      this.sheet(coat,ink,path.length-1,1,(u,v,i)=>{
        const [x,y]=path[i],[nx,ny]=offsets[i];
        return [x+nx*h*sign*.5,y+ny*h*sign*.5,z+(v-.5)*d,
          nx*sign,ny*sign,0,i*.63,v*d];
      });
      this.sheet(coat,ink,path.length-1,1,(u,v,i)=>{
        const [x,y]=path[i],[nx,ny]=offsets[i];
        return [x+nx*h*(v-.5),y+ny*h*(v-.5),z+sign*d*.5,
          0,0,sign,i*.63,v*h];
      });
    }
  }
}

export function collision(scenery,key,body,placements=[0,0,0,0,1,1,1,0,0]) {
  const geometry=body.geometry();
  if(geometry)scenery.contact.register({
    key:'Railworks'+key,n:placements.length/9,placements,motion:'',floor:true
  },geometry);
}

// Extrude one worn, bevelled board. It uses a fresh strip of oak per sleeper
// and bakes a little shade under each chair rather than a thick painted line.
export function sleeper(mesh,x,y,z,width,length,shade,offset) {
  const edge=width*.5,half=length*.5;
  const section=[[-edge,-.105],[-edge,-.014],[-edge+.016,0],[edge-.016,0],[edge,-.014],[edge,-.105]];
  const stops=[-half,-1.456,-1.351,-1.106,-.978,.978,1.106,1.351,1.456,half];
  const stain=[.83,1,.76,.76,1,1,.76,.76,1,.83];
  for(let i=1;i<section.length;i++) {
    const [a,low]=section[i-1],[b,high]=section[i];
    const [nx,ny]=unit([low-high,b-a,0]);
    const top=i===3;
    mesh.sheet('Oak',shade,1,top?stops.length-1:1,(u,v,k,j)=>{
      const along=top?stops[j]:mix(-half,half,v);
      const side=mix(a,b,u),lift=mix(low,high,u);
      return [x+side,y+lift,z+along,nx,ny,0,
        (side+offset)*.82,along*.537+offset,top?tinted(shade,stain[j]):tinted(shade,.78)];
    });
  }
  for(const sign of SIDES)mesh.panel('DarkWood',shade,x,y-.059,z+sign*half,width,.091,sign<0?Math.PI:0);
}
