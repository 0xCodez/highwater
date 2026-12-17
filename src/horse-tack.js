import {BufferAttribute,BufferGeometry,DynamicDrawUsage,Mesh,MeshStandardMaterial,Sphere,Vector3} from 'three';
import {clamp,color,mix,smooth,TAU} from './field.js';
import {path} from './event-workshop.js';
import {prepared} from './horse-cache.js';
import {upholstery} from './horse-upholstery.js';
import {BIT} from './horse-bridle.js';
import {SIDES} from './horse-skin.js';

const sin=Math.sin,cos=Math.cos;
export const SADDLE={centre:-.107,top:1.609,ankle:[-.074,1.061,.443],iron:[.064,.994,.455]};

// Fit the saddle tree and blanket to radial cross sections of the *actual*
// coat. This is done once at build time. The whole tack then follows the
// transform of the barrel, including its roll on the outside of a bend.
function pattern(geometry) {
  const centre=1.127,first=-.659,spacing=.033,step=Math.PI/44;
  const columns=29,rows=45;
  const samples=new Float32Array(columns*rows);
  const source=geometry.attributes.position.array;
  for(let i=0;i<source.length;i+=3) {
    const a=Math.round((source[i]-first)/spacing);
    const b=source[i+1]-centre,z=Math.abs(source[i+2]);
    if(a<0||a>=columns||b<-.412)continue;
    const k=a+columns*Math.round(Math.atan2(z,b)/step);
    samples[k]=Math.max(samples[k],Math.hypot(b,z));
  }
  const sample=(x,y)=>samples[clamp(y,0,rows-1)*columns+clamp(x,0,columns-1)];
  const curved=samples.map((rad,i)=>{
    const y=Math.floor(i/columns),x=i%columns;
    let sum=0,weight=0;
    for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++) {
      const r=sample(x+a,y+b);
      if(!r)continue;
      const k=1/(1+3*(a*a+b*b));
      sum+=r*k;weight+=k;
    }
    return weight?sum/weight:.349;
  });
  return (x,angle,padding)=>{
    const u=clamp((x-first)/spacing,0,columns-1.001),v=Math.abs(angle)/step;
    const a=Math.floor(u),b=Math.min(rows-2,Math.floor(v)),i=a+b*columns;
    const radius=padding+mix(mix(curved[i],curved[i+1],u-a),mix(curved[i+columns],curved[i+columns+1],u-a),v-b);
    return [x,radius*sin(angle),centre+radius*cos(angle)];
  };
}

// Two continuous reins from the bit to the rider's fingers and over
// the pommel. The small buffer is shared by all four spans.
function reins(parent) {
  const links=4,count=17,sides=6;
  const geometry=new BufferGeometry();
  const position=new BufferAttribute(new Float32Array(links*(count+1)*sides*3),3).setUsage(DynamicDrawUsage);
  const normal=new BufferAttribute(new Float32Array(position.array.length),3).setUsage(DynamicDrawUsage);
  const leather=color('hide').lerp(color('hair'),.534),welt=color('seam').lerp(color('honey'),.329);
  const index=[],pigment=[];
  for(let i=0;i<links;i++)for(let j=0;j<=count;j++)for(let k=0;k<sides;k++) {
    const base=(i*(count+1)+j)*sides;
    const a=base+k,b=base+(k+1)%sides;
    if(j!==0)index.push(a-sides,b-sides,b,a-sides,b,a);
    pigment.push(...(k===2||k===5?welt:leather).toArray());
  }
  geometry.setAttribute('position',position);geometry.setAttribute('normal',normal);
  geometry.setAttribute('color',new BufferAttribute(new Float32Array(pigment),3));
  geometry.setIndex(index);
  const pair=new Mesh(geometry,new MeshStandardMaterial({vertexColors:true,roughness:.733}));
  geometry.boundingSphere=new Sphere(new Vector3(.741,1.711,0),1.44);
  pair.name='Mallow · divided reins';
  parent.add(pair);
  const vec=()=>new Vector3();
  const bit=vec(),rest=vec(),hand=vec(),guide=vec(),bridge=vec(),pommel=vec(),up=vec();
  const through=vec(),across=vec(),vertical=vec(),n=vec();
  const pts=path(count,vec);
  function line(span,start,end,guide,radius) {
    across.set(0,0,1);
    for(let i=0;i<=count;i++) {
      const t=i/count;
      const arc=4*t*(1-t);
      pts[i].lerpVectors(start,end,t).addScaledVector(guide,arc);
    }
    for(let i=0;i<=count;i++) {
      through.subVectors(pts[Math.min(count,i+1)],pts[Math.max(0,i-1)]).normalize();
      vertical.crossVectors(through,across).normalize();
      across.crossVectors(vertical,through).normalize();
      if(!across.lengthSq())across.set(0,1,0);
      for(let j=0;j<sides;j++) {
        const angle=TAU*j/sides;
        const v=sides*((count+1)*span+i)+j;
        n.copy(across).multiplyScalar(cos(angle)*2.74).addScaledVector(vertical,sin(angle)).normalize();
        normal.setXYZ(v,n.x,n.y,n.z);
        n.copy(across).multiplyScalar(radius*.456*cos(angle)).addScaledVector(vertical,radius*1.264*sin(angle)).add(pts[i]);
        position.setXYZ(v,n.x,n.y,n.z);
      }
    }
  }
  return (pose,hands=null,weight=0)=>{
    const {barrel,skull,crest,active,angle}=pose;
    pommel.set(.131,1.692,0).applyMatrix4(barrel);
    for(let i=0;i<2;i++) {
      const side=SIDES[i];
      bit.set(BIT[0]-.035,BIT[1],side*(BIT[2]-.009)).applyMatrix4(skull);
      rest.set(.025,1.546,side*.237).applyMatrix4(barrel);
      hand.copy(rest);
      if(hands)hand.lerp(hands[i],weight);
      bridge.set(.752,1.677,side*.245).applyMatrix4(crest);
      up.lerpVectors(bit,hand,.5);
      guide.subVectors(bridge,up);
      guide.x=0;guide.y=-.115+.072*weight+.023*sin(angle*2+.37)*active;
      guide.z+=side*(.137-.098*weight);
      line(i,bit,hand,guide,.0097);
      guide.set(-.046,-.04*weight,side*.066);
      line(i+2,hand,pommel,guide,.0083);
    }
    position.needsUpdate=normal.needsUpdate=true;
  };
}

export function saddlery(world,parent,skin,bones) {
  upholstery(world,bones[0],prepared()?null:pattern(skin.geometry),SADDLE);
  return reins(parent);
}
