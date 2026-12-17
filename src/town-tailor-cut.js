import {BufferAttribute} from 'three';
import {mulberry32,smooth,TAU} from './field.js';
import {hairstyles} from './town-tailor-hair.js';

// Slot numbers match the packed workwear atlas in town-wardrobe. No new
// draw calls, skin influences or assets are needed for the close details.
const SKIN=0,CROP=2,COAT=3,KNIT=4,BRASS=7,OIL=9,HAIR=14,APRON=15;
const templated=['Baker','Porter'];
const sideSigns=[-1,1];
const atFront=(outfit,mesh,bones)=>{
  const head=bones.findIndex(joint=>joint.name==='head');
  const shoulders=bones.map(joint=>joint.name.startsWith('clavicle_'));
  const {position,skinIndex,fabric,uv}=mesh.attributes;
  const baker=outfit==='Baker',steward=outfit==='Steward';
  for(let i=0;i<position.count;i++) {
    const material=fabric.getY(i),joint=skinIndex.getX(i);
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const width=Math.abs(x);
    if(y<.89)continue;
    if(joint===head) {
      // The bridge and both rims of the old frames share the brass slot
      // with the buttons. Reserve a separate tag for glasses wearers.
      if(steward&&material===BRASS) {
        fabric.setX(i,-2);
        position.setZ(i,z+.0047*smooth(z,.076,.145));
      }
      if(material===HAIR&&y>1.69&&y<1.701&&z>.13) {
        position.setZ(i,z-.0012);
      }
      continue;
    }
    if(material===COAT && shoulders[joint] && width>.129 && y>1.43) {
      // Tuck the unhemmed edge of each sleeve underneath the yoke. The
      // final ring stays weighted to the clavicle when either arm rises.
      const seam=smooth(uv.getY(i),.79,.999)*smooth(y,1.432,1.487);
      position.setXY(i,x-Math.sign(x)*.021*seam,y-.014*seam);
    }
    if(material===OIL&&width<.109&&y>1.518) {
      const pull=smooth(y,1.517,1.562);
      position.setXYZ(i,x*(1-.161*pull),y-.006*pull,z-(z-.036)*.154*pull);
    }
    if(baker&&z>.048&&width<.217) {
      const tape=material===APRON;
      const rivet=material===BRASS&&Math.abs(y-1.368)<.019;
      const facing=material===KNIT&&y<1.386&&width>.09&&z>.153;
      if(tape||rivet||facing) {
        const bib=smooth(z,.075,.147)*smooth(y,.923,1.146)*(1-smooth(y,1.382,1.478));
        const strap=smooth(z,.053,.128)*smooth(y,1.351,1.397)*(1-smooth(y,1.464,1.514));
        position.setZ(i,z+.016*bib+.016*strap);
      }
    }
  }
  return head;
};

// Project the front skin into a sparse grid in the head's rest frame. A hair
// strand is rooted in its wearer's actual cheek, regardless of jaw width.
function surfaceOf(mesh) {
  const {position,fabric}=mesh.attributes;
  const triangles=mesh.index.array;
  const grid=new Map();
  const cell=x=>Math.floor(x*99);
  for(let i=0;i<triangles.length;i+=3) {
    const a=triangles[i],b=triangles[i+1],c=triangles[i+2];
    if(fabric.getY(a)!==SKIN||position.getY(a)<1.513||position.getZ(a)<.022)continue;
    const ax=position.getX(a),ay=position.getY(a),az=position.getZ(a);
    const bx=position.getX(b),by=position.getY(b),bz=position.getZ(b);
    const cx=position.getX(c),cy=position.getY(c),cz=position.getZ(c);
    const den=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
    if(Math.abs(den)<1e-11)continue;
    const test={ax,ay,az,dx:bx-ax,dy:by-ay,dz:bz-az,ex:cx-ax,ey:cy-ay,ez:cz-az,den};
    const right=cell(Math.max(ax,bx,cx)),top=cell(Math.max(ay,by,cy));
    for(let x=cell(Math.min(ax,bx,cx));x<=right;x++)for(let y=cell(Math.min(ay,by,cy));y<=top;y++) {
      const key=x*256+y;
      if(!grid.has(key))grid.set(key,[]);
      grid.get(key).push(test);
    }
  }
  return (x,y)=>{
    const candidates=grid.get(cell(x)*256+cell(y));
    let depth=0;
    if(candidates)for(const t of candidates) {
      const u=((x-t.ax)*t.ey-(y-t.ay)*t.ex)/t.den;
      const v=((y-t.ay)*t.dx-(x-t.ax)*t.dy)/t.den;
      if(u>=0&&v>=0&&u+v<=1)depth=Math.max(depth,t.az+u*t.dz+v*t.ez);
    }
    return depth;
  };
}

// Tucked wool collar with a slanted front fold. The three index buffers
// share a single spine-weighted grid. Its last band lies inside the coat.
function neckwear(vertex) {
  const columns=40,rows=12,stride=columns+1;
  let start=0;
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++) {
    const u=i/columns,v=j/rows,theta=u*TAU;
    const front=Math.cos(theta),side=Math.sin(theta);
    const near=Math.max(0,front),wave=Math.sin(2*theta+v*5);
    const fold=TAU*(2.839*v+.204*side+.049*Math.cos(theta*4));
    const wrap=Math.sin(Math.PI*v);
    const dip=.021*near*near*(1-v);
    // Tuck both terminal rings beneath the shirt and keep all the folds
    // between the neck and the inner wall of the standing collar.
    const border=(1-smooth(v,0,.095))+smooth(v,.872,1);
    const radius=.092+.004*wrap+.00287*Math.sin(fold)-.027*border;
    const x=side*radius;
    const y=1.578-.114*v-.014*near-dip+.0041*wave+.0037*side;
    const z=.024+front*(radius+.004+.007*near+.014*v*near);
    const shade=.864+.115*Math.sin(fold)+.016*wrap;
    const index=vertex(x,y,z,shade,side,-.447*Math.cos(fold),front,u,v);
    if(!i&&!j)start=index;
  }
  return [1,2,4].map(step=>{
    const indices=[];
    for(let j=0;j<rows;j+=step)for(let i=0;i<columns;i+=step) {
      const a=start+j*stride+i,b=a+step,c=a+step*stride;
      indices.push(a,c,b,c,c+step,b);
    }
    return indices;
  });
}

function grooming(mesh,outfit,head,chest) {
  const heightAt=surfaceOf(mesh);
  const rng=mulberry32(4927+head+outfit.charCodeAt(0));
  const index=mesh.attributes.position.count,extra=[],points=[];
  const porter=outfit==='Porter';
  function vertex(x,y,z,tone,nx,ny,nz) {
    const start=index+points.length;
    points.push([x,y,z,tone,nx,ny,nz]);
    return start;
  }
  function hair(x,y,dx,dy,width,lift,tone) {
    const from=heightAt(x,y);
    if(from<.067)return;
    const tip=heightAt(x+dx,y+dy);
    // Keep whiskers on the jaw proper, never on the neck below the chin.
    if(y<1.591&&(from<.105||tip<.095))return;
    const z=tip>.067?tip:from-.003;
    const length=Math.hypot(dx,dy);
    const across=-dy*width/length,up=dx*width/length;
    const nx=x*8,nz=Math.sqrt(Math.max(0,1-nx*nx));
    const a=vertex(x-across,y-up,from+lift,tone,nx,0,nz);
    const b=vertex(x+across,y+up,from+lift,tone,nx,0,nz);
    const c=vertex(x+dx,y+dy,z+lift+.00074,Math.min(1,tone+.214),nx,0,nz);
    extra.push(a,c,b);
  }
  for(const side of sideSigns) {
    // An arched, tapering underlayer prevents stippled brows on a small
    // display. Individual tips sit just above it, rooted on the same skin.
    let previous;
    const brow=t=>1.6927+.0047*Math.sin(Math.PI*t)-.00196*t;
    for(let i=0;i<=16;i++) {
      const t=i/16,x=side*(.0114+.0408*t),y=brow(t);
      const width=.00245*(1-t*.677)*(.617+.42*smooth(t,0,.156));
      const z=heightAt(x,y)+.00216;
      const hue=.52+.16*rng()+.12*t;
      const upper=vertex(x,y+width,z,hue,side*.32,.08,.944);
      const lower=vertex(x,y-width,z,hue-.127,side*.32,.06,.945);
      if(previous) {
        const [a,b]=previous;
        if(side>0)extra.push(a,b,upper,upper,b,lower);
        else extra.push(a,upper,b,b,upper,lower);
      }
      previous=[upper,lower];
    }
    for(let i=0;i<53;i++) {
      const t=(i+rng())/54;
      const x=side*(.0113+.0387*t);
      const y=brow(t)+(.0028*rng()-.0016)*(1-t*.274);
      hair(x,y,side*(.0012+.0021*rng()),.00263-.0042*t,.00054,.00247,.41+.43*rng());
    }
    if(porter) {
      for(let i=0;i<124;i++) {
        const t=(i+rng())/124;
        const x=side*(.0005+.027*t);
        const y=1.623-.0087*t*t+.00158*rng();
        hair(x,y,side*(.002+.003*rng()),-.0041-.0038*rng(),.00076,.00126,.53+.44*rng());
      }
      for(let i=0;i<356;i++) {
        const x=.071*rng(),line=1.582+x*.695;
        const y=line-(line-1.558)*rng()-.0021;
        if(y>1.596&&x<.0258)continue;
        hair(x*side,y,-side*(.0006+.0031*rng()),-.0029-.0058*rng(),.00084,.00089,.43+.55*rng());
      }
    }
    // A few swept side locks. The short quads sit under the hat brim and
    // turn with the head, instead of sharing the neckline's animation.
    const long=outfit==='Baker'||outfit==='Steward';
    for(let strand=0;strand<(long?29:14);strand++) {
      const depth=rng(),curl=rng(),angle=TAU*rng();
      const startZ=.093+.012*depth;
      const startX=.063+.007*(1-depth);
      const length=(long?.044:.032)*(.658+.46*curl);
      const rootZ=Math.max(startZ,heightAt(side*startX,1.718))+.0021;
      const radius=.0012+.0021*rng(),tone=.482+.45*rng();
      let pair=null;
      for(let s=0;s<=4;s++){
        const v=s/4;
        const x=side*(startX+.0012*Math.sin(v*4+angle)+.0038*v);
        const y=1.718-length*v;
        const z=rootZ-.018*v+.0027*Math.sin(v*5+angle);
        const width=radius*(1-v*.96);
        const a=vertex(x-width,y,z+width*side,tone,side*.59,.12,.797);
        const b=vertex(x+width,y,z-width*side,tone,side*.686,.061,.722);
        if(pair)extra.push(pair[0],a,pair[1],pair[1],a,b);
        pair=[a,b];
      }
    }
  }
  const styles=hairstyles(vertex,rng,outfit);
  const collarStart=points.length;
  const wrap=neckwear((x,y,z,tone,nx,ny,nz,u,v)=>{
    const length=Math.hypot(nx,ny,nz);
    const i=vertex(x,y,z,tone,nx/length,ny/length,nz/length);
    points[i-index].push(u,v);
    return i;
  });
  // All hairstyles and collars use the same skinned streams.
  for(const [key,source] of Object.entries(mesh.attributes)) {
    const data=new source.array.constructor(source.itemSize*(index+points.length));
    data.set(source.array);
    const attr=new BufferAttribute(data,source.itemSize,source.normalized);
    for(let i=0;i<points.length;i++) {
      const [x,y,z,tone,nx,ny,nz,u,v]=points[i];
      const collar=i>=collarStart;
      if(key==='position')attr.setXYZ(index+i,x,y,z);
      if(key==='normal')attr.setXYZ(index+i,nx,ny,nz);
      if(key==='color') {
        attr.setXYZ(index+i,tone,tone,tone);
        if(source.itemSize===4)attr.setW(index+i,1);
      }
      if(key==='skinIndex')attr.setX(index+i,collar?chest:head);
      if(key==='skinWeight')attr.setX(index+i,1);
      if(key==='fabric')attr.setXY(index+i,collar?-3:-1,collar?KNIT:HAIR);
      if(key==='uv'&&collar)attr.setXY(index+i,u,v);
    }
    mesh.setAttribute(key,attr);
  }
  return {extra,styles,wrap};
}

export function finishFit(mesh,levels,body,outfit) {
  const head=atFront(outfit,mesh,body.skeleton.bones);
  const chest=body.skeleton.bones.findIndex(joint=>joint.name==='spine_03');
  const {extra,styles,wrap}=grooming(mesh,outfit,head,chest);
  const {position,fabric,skinIndex}=mesh.attributes;
  const porter=outfit==='Porter',steward=outfit==='Steward';
  const counters=templated.includes(outfit);
  const variants=[[],[],[],[]];
  // Keep the same low-resolution bodies authored for the street. Index sets
  // differ at the head and collar, while all variants share vertex buffers.
  for(const [lod,original] of [mesh.index.array,...levels].entries()) {
    const retained=variants.map(()=>[]);
    function push(a,b,c,hat,rim) {
      retained[0].push(a,b,c);
      if(!hat||fabric.getY(a)===CROP)retained[3].push(a,b,c);
      if(!hat) {
        retained[1].push(a,b,c);
        if(!rim)retained[2].push(a,b,c);
      }
    }
    for(let i=0;i<original.length;i+=3) {
      const a=original[i],b=original[i+1],c=original[i+2];
      const material=fabric.getY(a),y=position.getY(a);
      // The original beard used open tubes with a visible seam at the chin.
      if(porter&&material===HAIR&&y<1.666)continue;
      const cap=skinIndex.getX(a)===head;
      const rim=steward&&cap&&material===BRASS;
      const hat=cap&&!rim&&(material===CROP || material===COAT || material===KNIT
        || material===BRASS || material===OIL
        || material===HAIR&&(y>1.702||steward&&position.getZ(a)<.136));
      push(a,b,c,hat,rim);
      // At eye height the reverse sides of a brim and a standing collar
      // are visible. Give these panels a lining without making all the
      // opaque garments double-sided.
      const brim=counters&&material===COAT&&y>1.674&&y<1.739;
      const neck=(material===COAT||material===KNIT||material===OIL)
        &&y>1.41&&y<1.582&&Math.abs(position.getX(a))<.157&&position.getZ(a)<.072;
      if(brim||neck)push(c,b,a,hat,rim);
    }
    for(const [style,triangles] of retained.entries()) {
      if(lod===0)triangles.push(...extra);
      if(style===1||style===2)triangles.push(...styles[style-1][lod]);
      if(style)triangles.push(...wrap[lod]);
      variants[style].push(new Uint16Array(triangles));
    }
  }
  mesh.setIndex(new BufferAttribute(variants[0][0],1));
  return {variants,wrap};
}
