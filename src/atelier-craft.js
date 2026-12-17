// Joinery uses metres, Y up. A fitting is modelled once in its local frame,
// then either stamped into the architecture or repeated on an instance grid.
import {DynamicDrawUsage,Euler,Group,InstancedMesh,Matrix4,Mesh} from 'three';
import {Stamp,V,part,line,sides,roundedPath} from './motor-shapes.js';
import {mix} from './field.js';
export {V,part,line,sides,roundedPath};

export const CENTRE=556.63,BASE=13.825,WARD=78.44,HALL=87.21;
export const WOOD=1,PILE=2,SATIN=3,OPAL=4,PAPER=5,PROJECTION=6,
  OPTICS=7,STONE=8,TALLY=9,SCREEN=10,MARQUETRY=11,FIGURED=12;
export const silk=(token,power=1)=>part(token,.37,.055,SATIN,power);
export const fabric=(token,power=1)=>part(token,.83,0,PILE,power);
export const grain=(token,power=1)=>part(token,.43,.04,WOOD,power);
export const finish={
  ebony:grain('hair',.53),walnut:grain('seam',.87),oak:grain('cedar'),cherry:grain('mill'),
  rail:grain('honey'),frame:grain('brow'),gold:part('inlay',.24,.84),
  gilt:part('flax',.24,.69),bronze:part('bronze',.43,.65),brass:part('brass',.29,.78),
  copper:part('wax',.27,.64),silver:part('silver',.25,.84),steel:part('slate',.37,.51),
  iron:part('soot',.39,.48),black:part('pupil',.44,.17),rubber:part('coal',.79,.03,PILE,.51),
  shade:part('pupil',.8,0,0,.28),enamel:part('quartz',.28,.08),
  ivory:part('facade',.49,.07),velour:fabric('lake',.58),twill:fabric('inlet',.73),
  teal:part('lake',.28,.13),blue:part('smoked',.35,.07,0,.52),cord:silk('inlay'),
  inlay:part('twine',.53,.08,MARQUETRY),marble:part('facade',.42,.06,STONE),
  cream:part('quartz',.32,.04,STONE),floor:part('smoked',.48,.1,STONE,.84),
  lamp:part('noon',.55,0,OPAL),tube:part('worklight',.47,0,OPAL),
  ice:part('summer',.56,0,OPAL),glass:part('lake',.18,.48,OPTICS),
  red:part('poppy',.39,.06,TALLY),paper:part('tag',.93,0,PAPER),
  map:part('glint',.8,0,PROJECTION),backlit:part('glint',.7,0,SCREEN)
};
const rotate=new Euler(0,0,0,'YXZ'),point=V();
const corners=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
export class Bench extends Stamp {
  block(surface,x,y,z,w,h,d,yaw=0,tilt=0,roll=0) {
    const first=this.pos.length/3;
    rotate.set(tilt,yaw,roll);
    for(const face of corners)for(const i of face) {
      point.set(i&1?w*.5:-w*.5,i&2?h*.5:-h*.5,i&4?d*.5:-d*.5);
      if(yaw||tilt||roll)point.applyEuler(rotate);
      point.x+=x;point.y+=y;point.z+=z;
      this.put(surface,point);
    }
    for(let i=first;i<first+24;i+=4)this.index.push(i,i+2,i+1,i,i+3,i+2);
  }
  // Rolled edge on a panel, with planar faces kept independent of the rim.
  rim(surface,x,y,z,w,h,r,wire,axis='z',segments=5) {
    const path=roundedPath(w,h,r,segments).map(([u,v])=>
      axis==='y'?V(x+u,y,z+v):axis==='x'?V(x,y+v,z-u):V(x+u,y+v,z));
    this.tube(surface,path,wire,5,true);
  }
  // Transfer coordinates are pixels in a single canvas. All panel artwork
  // uses physical UVs so the same film follows folded paper and curved glass.
  transfer(surface,[x,y,width,height],sample,cols=1,rows=1) {
    this.sheet(surface,cols,rows,sample,null,(u,v)=>[
      (x+1.5+u*(width-3))/2048,1-(y+1.5+(1-v)*(height-3))/1024
    ]);
  }
  // Lathe the silhouette along an arc. Cross section is [radius, height, AO].
  arc(surface,centre,profile,start,end,count=20) {
    const first=this.pos.length/3;
    for(const [r,h,shade=1] of profile)for(let i=0;i<=count;i++) {
      const angle=mix(start,end,i/count);
      point.set(centre.x+r*Math.sin(angle),centre.y+h,centre.z+r*Math.cos(angle));
      this.put(surface,point,i/count,h,shade);
    }
    this.stitch(first,count+1,profile.length);
  }
  // Append a subassembly after rotating it about its own origin. Positions
  // are transformed before normals are calculated on the finished batch.
  place(other,x,y,z,yaw=0,tilt=0,roll=0,size=1) {
    const first=this.pos.length/3;
    rotate.set(tilt,yaw,roll);
    for(let i=0;i<other.pos.length;i+=3) {
      point.fromArray(other.pos,i).multiplyScalar(size).applyEuler(rotate);
      this.pos.push(x+point.x,y+point.y,z+point.z);
    }
    for(const value of other.dye)this.dye.push(value);
    for(const value of other.coat)this.coat.push(value);
    for(const value of other.uv)this.uv.push(value);
    for(const index of other.index)this.index.push(first+index);
  }
}

// Soft foot contacts are baked onto the relevant top face, in metres. The
// tint is part of the base coat so there is no second coplanar shadow pass.
export function falloff(x,z,rx,rz) {
  return Math.exp(-((x/rx)**2+(z/rz)**2));
}
export function ringAt(radius,angle,height,z=0) {
  return V(radius*Math.sin(angle),height,z+radius*Math.cos(angle));
}
export function room(world,z,material,name) {
  const root=new Group();
  root.name='Atelier · '+name;root.position.set(CENTRE,BASE,z);
  // Establish the opaque indoor depth before the much larger outdoor banks.
  root.renderOrder=-1;root.visible=false;
  world.scene.add(root);
  const batches=[];
  function add(title,batch,poses,range=Infinity) {
    const geometry=batch.isBufferGeometry?batch:batch.build();
    const mesh=poses?new InstancedMesh(geometry,material,poses.length):new Mesh(geometry,material);
    if(poses) {
      const matrix=new Matrix4();
      poses.forEach(([x,y,z,yaw=0,tilt=0,roll=0],i)=>{
        rotate.set(tilt,yaw,roll);
        mesh.setMatrixAt(i,matrix.makeRotationFromEuler(rotate).setPosition(x,y,z));
      });
      mesh.computeBoundingSphere();
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    }
    mesh.name='Atelier · '+title;
    root.add(mesh);
    const source=poses?mesh.instanceMatrix.array.slice():null;
    batches.push({mesh,source,range,boxes:null,mask:null});
    return mesh;
  }

  // Whole-bank bounds are far too broad for the adjoining doorway. Cull the
  // actual seats and garments, rewriting only changed runs of instance data.
  const frame=new Matrix4();
  function select(eye,frustum,opening) {
    for(const record of batches) {
      const {mesh,source,range}=record;
      if(!record.boxes) {
        mesh.updateMatrix();
        const count=source?source.length/16:1;
        record.mask=new Uint8Array(count).fill(1);
        record.boxes=Array.from({length:count},(_,i)=>{
          if(source)frame.fromArray(source,i*16);
          else frame.copy(mesh.matrix);
          return mesh.geometry.boundingBox.clone().applyMatrix4(frame).translate(root.position);
        });
      }
      if(!source) {
        mesh.updateMatrix();
        record.boxes[0].copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrix).translate(root.position);
      }
      let changed=false,count=0;
      const {boxes,mask}=record;
      for(let i=0;i<boxes.length;i++){
        const box=boxes[i];
        const visible=frustum.intersectsBox(box)&&(!opening||opening.every(plane=>
          plane.normal.x*(plane.normal.x>=0?box.max.x:box.min.x)+
          plane.normal.y*(plane.normal.y>=0?box.max.y:box.min.y)+
          plane.normal.z*(plane.normal.z>=0?box.max.z:box.min.z)+plane.constant>=0))&&
          (range===Infinity||box.distanceToPoint(eye)<range);
        if(mask[i]!==+visible){mask[i]=+visible;changed=true}
        if(!visible)continue;
        if(source&&changed) {
          const dest=mesh.instanceMatrix.array;
          for(let j=0;j<16;j++)dest[count*16+j]=source[i*16+j];
        }
        count++;
      }
      mesh.visible=count>0;
      if(source&&changed) {
        mesh.count=count;
        if(count) {
          mesh.instanceMatrix.clearUpdateRanges();
          mesh.instanceMatrix.addUpdateRange(0,count*16);
          mesh.instanceMatrix.needsUpdate=true;
        }
      }
    }
  }
  return {root,add,select};
}
