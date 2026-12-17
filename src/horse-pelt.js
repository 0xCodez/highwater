import {BufferAttribute,BufferGeometry,DoubleSide,Matrix4,MeshStandardMaterial,SkinnedMesh,Vector3} from 'three';
import {clamp,mulberry32} from './field.js';
import {bakedPart} from './horse-cache.js';
import {comb,reflectSky} from './horse-coat.js';

// Close-up guard hairs grow directly out of a barycentric sample of the
// welded coat. The three vertices of each strand share the corresponding
// interpolated bone weights, so roots stay attached through every gait.
const MAX=18720;
const vec=()=>new Vector3();
const {sin,cos}=Math;
function brush(geometry,count) {
  const rng=mulberry32(67929149);
  const source=geometry.attributes;
  const raw=source.position.array,tri=geometry.index.array;
  const head=[],body=[];
  for(let i=0;i<tri.length;i+=3) {
    const q=tri[i]*3;
    if(raw[q+1]<.174)continue;
    if(raw[q]>.922&&raw[q+1]>1.367)head.push(i);
    else body.push(i);
  }
  const tint=source.color.array,skin=source.skinIndex.array,weight=source.skinWeight.array;
  const norm=source.normal.array,weights=new Float32Array(count*12),bones=new Uint8Array(count*12);
  const position=new Float32Array(count*9),normal=new Int8Array(count*9),shade=new Float32Array(count*9);
  const root=vec(),out=vec(),direction=vec(),across=vec(),point=vec(),dye=vec();
  const boneWeights=new Float32Array(32),ids=new Uint8Array(12);
  const interpolate=(values,a,b,c,u,v,w,target)=>target.set(
    u*values[a]+v*values[b]+w*values[c],
    u*values[a+1]+v*values[b+1]+w*values[c+1],
    u*values[a+2]+v*values[b+2]+w*values[c+2]);
  let used=0,attempts=0;
  while(used<count) {
    if(++attempts>count*12)throw new Error('Mallow has too few suitable coat samples');
    const face=rng()<.412;
    const samples=face?head:body,index=samples[Math.floor(rng()*samples.length)];
    const a=tri[index],b=tri[index+1],c=tri[index+2];
    let u=rng(),v=rng();
    if(u+v>1){u=1-u;v=1-v}
    const w=1-u-v;
    interpolate(raw,3*a,3*b,3*c,u,v,w,root);
    const {x,y,z}=root;
    if(face&&Math.hypot((x-1.178)/.041,(y-1.975)/.023)<1)continue;
    if(x>1.467&&y>1.518&&y<1.659&&Math.abs(z)>.067)continue;
    if(x>-.615&&x<.175&&y>1.097&&Math.abs(z)<.311)continue;
    interpolate(norm,3*a,3*b,3*c,u,v,w,out).normalize();
    interpolate(tint,3*a,3*b,3*c,u,v,w,dye);
    comb(x,y,z,out,direction);
    across.crossVectors(direction,out);
    const spread=.174*(rng()-.5);
    direction.addScaledVector(across,spread).normalize();
    const scale=.751+rng()*.57;
    const length=scale*(face?.0041:.0077);
    const cheek=face&&y<1.896&&x<1.201;
    const height=(.00034+.00084*rng())*(cheek?2.037:1);
    const width=scale*(face?.000141:.000211);
    const tone=(.648+.687*rng())*(.96+.119*sin(137*x+cos(83*y)));
    let n=0;
    for(let j=0;j<3;j++) {
      const vertex=j===0?a:j===1?b:c,amount=j===0?u:j===1?v:w;
      for(let k=4*vertex;k<4*vertex+4;k++) {
        if(!weight[k]||!amount)continue;
        const id=skin[k];
        if(!boneWeights[id])ids[n++]=id;
        boneWeights[id]+=weight[k]*amount;
      }
    }
    if(n>4) {
      for(let j=0;j<n;j++)boneWeights[ids[j]]=0;
      continue;
    }
    for(let j=0;j<3;j++) {
      const i=3*used+j;
      point.copy(root).addScaledVector(out,j===2?height:.00013);
      if(j===2)point.addScaledVector(direction,length);
      else point.addScaledVector(across,j===0?-width:width);
      point.toArray(position,3*i);
      normal[3*i]=Math.round(out.x*127);normal[3*i+1]=Math.round(out.y*127);normal[3*i+2]=Math.round(out.z*127);
      point.copy(dye).multiplyScalar(tone*(j===2?1.931:.812)).toArray(shade,3*i);
      for(let k=0;k<n;k++) {
        bones[i*4+k]=ids[k];
        weights[i*4+k]=boneWeights[ids[k]];
      }
    }
    for(let j=0;j<n;j++)boneWeights[ids[j]]=0;
    used++;
  }
  const fur=new BufferGeometry();
  fur.setAttribute('position',new BufferAttribute(position,3));
  fur.setAttribute('normal',new BufferAttribute(normal,3,true));
  fur.setAttribute('color',new BufferAttribute(shade,3));
  fur.setAttribute('skinIndex',new BufferAttribute(bones,4));
  fur.setAttribute('skinWeight',new BufferAttribute(weights,4));
  return fur;
}
export function pelt(world,parent,skin) {
  const target=world.small?Math.floor(MAX*.31):MAX;
  const geometry=bakedPart('Mallow · guard hairs')??brush(skin.geometry,target);
  const count=Math.min(target,geometry.attributes.position.count/3);
  const material=new MeshStandardMaterial({side:DoubleSide,vertexColors:true,roughness:.767});
  material.onBeforeCompile=shader=>{
    reflectSky(shader,world.lights.state);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float glancing=1.-abs(dot(normal,normalize(vViewPosition)));
      float upper=.48+.48*dot(normal,viewMatrix[1].xyz);
      float sky=dot(reflect(-normalize(vViewPosition),normal),viewMatrix[1].xyz);
      vec3 fuzz=coatCloud*(.013+.234*glancing*glancing+.09*max(sky,0.))*(.387+.589*upper);
      outgoingLight+=coatFill*(fuzz+.261*diffuseColor.rgb)*(1.-.71*coatRoof);
      #include <opaque_fragment>`);
  };
  const hairs=new SkinnedMesh(geometry,material);
  hairs.boundingSphere=skin.boundingSphere.clone();
  hairs.name='Mallow · guard hairs';
  hairs.bind(skin.skeleton,new Matrix4());
  hairs.receiveShadow=true;
  const eye=vec();
  hairs.onBeforeRender=(_,scene,camera)=>{
    eye.setFromMatrixPosition(camera.matrixWorld);
    eye.y-=1.427;
    const d=eye.distanceToSquared(parent.position);
    const amount=clamp((17-d)*.143);
    geometry.setDrawRange(0,3*Math.floor(count*amount));
  };
  parent.add(hairs);
}
