import {BufferGeometry,DoubleSide,Float32BufferAttribute,Mesh,MeshStandardMaterial,Vector3} from 'three';
import {mix,TAU} from './field.js';
import {reflectSky,velvet} from './horse-coat.js';
import {bakedPart} from './horse-cache.js';
import {levels} from './horse-lod.js';

export const vec=(...p)=>new Vector3(...p);
export const point=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];

// Project onto the *actual* skin triangles. Used during construction for
// all facial transitions, stitching and the ends of the crownpiece.
export function temple(geometry) {
  const grid=new Map(),step=.019;
  const column=u=>Math.floor(u/step);
  const p=geometry.attributes.position.array;
  const ids=geometry.index.array;
  for(let i=0;i<ids.length;i+=3) {
    const a=ids[i]*3,b=ids[i+1]*3,c=ids[i+2]*3;
    const x=p[a],y=p[a+1],z=p[a+2];
    if(y<1.281||x<.793||z<-.021)continue;
    const u=p[b]-x,v=p[b+1]-y,w=p[c]-x,h=p[c+1]-y,div=u*h-v*w;
    if(Math.abs(div)<1e-11)continue;
    const entry=[x,y,z,h/div,-w/div,-v/div,u/div,p[b+2]-z,p[c+2]-z];
    const bottom=column(Math.min(y,p[b+1],p[c+1])),top=column(Math.max(y,p[b+1],p[c+1]));
    const left=column(Math.min(x,p[b],p[c])),right=column(Math.max(x,p[b],p[c]));
    for(let j=bottom;j<=top;j++)for(let k=left;k<=right;k++) {
      const id=j*256+k;
      if(!grid.has(id))grid.set(id,[]);
      grid.get(id).push(entry);
    }
  }
  return (x,y)=>{
    const cell=grid.get(256*column(y)+column(x));
    let value=0;
    if(cell)for(const tri of cell) {
      const dx=x-tri[0],dy=y-tri[1];
      const b=dx*tri[3]+dy*tri[4],c=dx*tri[5]+dy*tri[6];
      if(b>=-1e-6&&c>=-1e-6&&b+c<=1.000001)value=Math.max(value,tri[2]+b*tri[7]+c*tri[8]);
    }
    return value;
  };
}

// Batched parametric patches in X forward, Y up, Z lateral. A second
// position/normal set lets the GPU close lids or expand the alar fold
// without uploading any new vertices once the character starts moving.
export function patches(dynamic=false) {
  const positions=[],target=[],colours=[],textures=[],triangles=[],mid=[],far=[];
  function cloth(columns,rows,site,dye,uv) {
    const width=columns+1,base=positions.length/3;
    function coarse(list,scale) {
      if(rows===1&&columns<=4)return;
      if(scale>2&&columns<8&&rows<5)return;
      const dx=Math.min(scale,Math.max(1,Math.floor(columns/4)));
      const dy=Math.min(scale,Math.max(1,Math.floor(rows/3)));
      for(let row=0;row<rows;row+=dy)for(let col=0;col<columns;col+=dx) {
        const start=base+row*width+col;
        const end=base+Math.min(row+dy,rows)*width+col;
        const advance=Math.min(dx,columns-col);
        list.push(start,start+advance,end+advance,start,end+advance,end);
      }
    }
    coarse(mid,2);coarse(far,4);
    for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++) {
      const u=i/columns,v=j/rows,index=positions.length/3;
      const p=site(u,v,0);
      positions.push(p[0],p[1],p[2]);
      if(dynamic) {
        const q=site(u,v,1);
        target.push(q[0],q[1],q[2]);
      }
      const tint=typeof dye==='function'?dye(u,v,p):dye;
      colours.push(tint.r,tint.g,tint.b);
      const map=uv?.(u,v,p);
      if(map)textures.push(map[0],map[1]);
      else textures.push(4*(p[0]-.526*p[1]+p[2]*.241),5*(p[1]+.518*p[0]+p[2]*.437));
      if(i&&j)triangles.push(index-width-1,index-width,index,index-width-1,index,index-1);
    }
  }
  function hair(segments,start,trace,width,dye) {
    const tangent=vec(...start);
    cloth(segments,1,(t,b,open)=>{
      const p=trace(t,open);
      const r=(typeof width==='function'?width(t):width*(1-.991*t*t))*(b-.5);
      return [p[0]+r*tangent.x,p[1]+r*tangent.y,p[2]+r*tangent.z];
    },dye);
  }
  function cord(segments,facets,trace,radius,dye,lead=[0,0,1]) {
    // Parallel transport an orthogonal frame around the conductor so
    // curved piping and fine standing hairs do not flip at a tangent.
    const paths=[];
    for(let open=0;open<=(dynamic?1:0);open++) {
      const points=Array.from({length:segments+1},(_,i)=>vec(...trace(i/segments,open)));
      const axis=vec(...lead),other=vec();
      const first=points.map((p,i)=>{
        const d=vec().subVectors(points[Math.min(segments,i+1)],points[Math.max(0,i-1)]).normalize();
        if(Math.abs(d.dot(axis))>.992)axis.set(0,1,0);
        if(Math.abs(d.dot(axis))>.992)axis.set(1,0,0);
        other.crossVectors(d,axis).normalize();
        axis.crossVectors(other,d).normalize();
        const scale=typeof radius==='function'?radius(i/segments):radius;
        return [p,axis.clone().multiplyScalar(scale),other.clone().multiplyScalar(scale)];
      });
      paths.push(first);
    }
    cloth(segments,facets,(u,v,q)=>{
      const [p,a,b]=paths[q][Math.round(segments*u)];
      return p.clone().addScaledVector(a,Math.cos(TAU*v)).addScaledVector(b,Math.sin(TAU*v)).toArray();
    },dye);
  }
  function ball(centre,radii,dye,columns=10,rows=6) {
    cloth(columns,rows,(u,v)=>{
      const side=Math.sin(Math.PI*v);
      return [centre[0]+radii[0]*side*Math.cos(u*TAU),centre[1]+radii[1]*Math.cos(Math.PI*v),
        centre[2]+radii[2]*side*Math.sin(u*TAU)];
    },dye);
  }
  function compile(name,vanish) {
    const geometry=new BufferGeometry();
    geometry.name=name;
    const bind=source=>{
      if(!geometry.index)geometry.setIndex(triangles);
      geometry.setAttribute('position',new Float32BufferAttribute(source,3));
      geometry.deleteAttribute('normal');geometry.computeVertexNormals();
    };
    if(dynamic) {
      bind(target);
      geometry.morphAttributes.position=[geometry.attributes.position];
      geometry.morphAttributes.normal=[geometry.attributes.normal];
    }
    bind(positions);
    geometry.setAttribute('color',new Float32BufferAttribute(colours,3));
    geometry.setAttribute('uv',new Float32BufferAttribute(textures,2));
    levels(geometry,triangles,mid,far);
    geometry.userData.vanish=vanish;
    return geometry;
  }
  function build(name,material,parent,vanish=Infinity) {
    const geometry=bakedPart(name)??compile(name,vanish);
    const node=new Mesh(geometry,material);
    node.name=name;
    node.receiveShadow=true;
    parent.add(node);
    return node;
  }
  return {cloth,cord,hair,ball,build};
}
export function trim(world,roughness=.55,metalness=0,grain=.00034) {
  const material=new MeshStandardMaterial({side:DoubleSide,vertexColors:true,roughness,metalness});
  if(grain) {
    material.bumpMap=velvet();
    material.bumpScale=grain;
  }
  material.onBeforeCompile=shader=>{
    reflectSky(shader,world.lights.state);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 toEye=normalize(vViewPosition);
      float glancing=1.-clamp(dot(normal,toEye),0.,1.);
      float sky=clamp(dot(viewMatrix[1].xyz,normal)*.5+.5,0.,1.);
      float ray=dot(reflect(-toEye,normal),viewMatrix[1].xyz);
      float gloss=smoothstep(-.072,.422,ray);
      float sheen=.006+.067*pow(glancing,2.83)+.033*gloss;
      float fill=coatFill*(1.-.7*coatRoof);
      vec3 matte=diffuseColor.rgb*(.224+.269*sky)+coatCloud*sheen*(1.-.789*roughnessFactor);
      vec3 brass=mix(coatSky,coatCloud,gloss)*diffuseColor.rgb*(.49+.57*gloss+1.69*pow(max(ray,0.),6.));
      outgoingLight+=mix(matte,brass,metalnessFactor)*fill;
      #include <opaque_fragment>`);
  };
  return material;
}
