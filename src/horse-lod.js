import {BufferAttribute,BufferGeometry,Vector3} from 'three';

// All three views use the same vertices, textures, bone palette and poses.
// Only an index range changes on the render call. There is no geometry
// rebuild at a distance boundary or during a camera turn.
export function levels(geometry,full,middle,far,close=2.781,distant=6.842) {
  const max=geometry.attributes.position.count;
  const Type=max<65535?Uint16Array:Uint32Array;
  const buffer=new Type(full.length+middle.length+far.length);
  buffer.set(full);buffer.set(middle,full.length);buffer.set(far,full.length+middle.length);
  geometry.setIndex(new BufferAttribute(buffer,1));
  geometry.setDrawRange(0,full.length);
  geometry.userData.ranges={close,distant,full:full.length,middle:middle.length,far:far.length};
}
const centre=new Vector3();
function select(mesh,camera,geometry,shadow) {
  const {ranges,small}=geometry.userData;
  const focal=camera.projectionMatrix.elements[5]*.4142*(small?.782:1);
  const local=mesh.boundingSphere?.center??geometry.boundingSphere?.center;
  if(local)centre.copy(local).applyMatrix4(mesh.matrixWorld);
  else centre.setFromMatrixPosition(mesh.matrixWorld);
  const distance=camera.position.distanceToSquared(centre);
  if(distance>((geometry.userData.vanish??Infinity)*focal)**2)geometry.setDrawRange(0,0);
  else if(!shadow&&distance<(ranges.close*focal)**2)geometry.setDrawRange(0,ranges.full);
  else if(distance<(ranges.distant*focal)**2)geometry.setDrawRange(ranges.full,ranges.middle);
  else geometry.setDrawRange(ranges.full+ranges.middle,ranges.far);
}
function before(renderer,scene,camera,geometry) {
  select(this,camera,geometry,false);
}
function shade(renderer,object,camera,shadowCamera,geometry) {
  select(this,camera,geometry,true);
}

// A spatial cluster reuses the closest original vertex at the centre of
// each occupied cell. Adjacent faces always select the same endpoint.
export function simplify(source,spacing) {
  const positions=source.attributes.position.array,triangles=source.index.array;
  const width=Math.ceil(2.848/spacing),height=Math.ceil(2.45/spacing),depth=Math.ceil(1.12/spacing);
  const cells=new Int32Array(width*height*depth).fill(-1);
  const scores=new Float32Array(cells.length).fill(1);
  const count=positions.length/3;
  const keys=new Int32Array(count);
  for(let i=0;i<count;i++) {
    const x=(positions[i*3]+1.117)/spacing,y=(positions[i*3+1]+.056)/spacing,z=(positions[i*3+2]+.519)/spacing;
    const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z);
    const code=a+width*(b+height*c);
    keys[i]=code;
    const error=(a+.5-x)**2+(b+.5-y)**2+(c+.5-z)**2;
    if(error<scores[code]){scores[code]=error;cells[code]=i}
  }
  const intact=new Map();
  for(let i=0;i<triangles.length;i+=3) {
    const a=cells[keys[triangles[i]]],b=cells[keys[triangles[i+1]]],c=cells[keys[triangles[i+2]]];
    if(a===b||b===c||a===c)continue;
    // Collapsing a hairline crease can put two opposite faces exactly
    // on top of one another. Remove the pair instead of z-fighting.
    const x=Math.min(a,b,c),z=Math.max(a,b,c),y=a+b+c-x-z;
    const key=(x*count+y)*count+z;
    const sign=(a-b)*(b-c)*(c-a)>0?1:-1;
    const winding=(intact.get(key)??0)+sign;
    if(winding)intact.set(key,winding);else intact.delete(key);
  }
  const Index=count<65535?Uint16Array:Uint32Array;
  const reduced=new Index(intact.size*3);
  let end=0;
  for(const [key,winding] of intact) {
    const z=key%count,xy=(key-z)/count,y=xy%count,x=(xy-y)/count;
    reduced[end++]=x;
    reduced[end++]=winding>0?y:z;
    reduced[end++]=winding>0?z:y;
  }
  return reduced;
}
function compact(skin) {
  const source=skin.geometry,geometry=new BufferGeometry();
  for(const [name,attribute] of Object.entries(source.attributes))geometry.setAttribute(name,attribute);
  // 25.6 and 40.2 mm keep this standing profile manifold on both
  // reductions. The detail test checks the edge incidence on each level.
  const middle=simplify(source,.0256),distant=simplify(source,.0402);
  levels(geometry,source.index.array,middle,distant,6.83,16.7);
  skin.geometry=geometry;
}
export function residency(root,skin,small) {
  if(!skin.geometry.userData.ranges)compact(skin);
  root.traverse(node=>{
    if(!node.geometry?.userData.ranges)return;
    node.geometry.userData.small=small;
    node.onBeforeRender=before;
    node.onBeforeShadow=shade;
  });
}
