import {BufferAttribute,BufferGeometry} from 'three';

// The baker transfers only immutable buffers. Scene objects, materials,
// lights, skeletons and the two changing meshes (reins and hoofprints)
// belong to the renderer. The stirrup tread uses the live world's atlas.
let packageData;
export const prepared=()=>packageData!==undefined;
export const bakedPart=name=>packageData?.parts.get(name);
export const brushedTile=()=>packageData?.tile;
const RIG_VERSION=1;

export function packHorse(root,tile) {
  const buffers=new Set([tile.buffer]);
  const entries=[];
  const seen=new Set();
  const attribute=source=>{
    const {array,itemSize,normalized}=source;
    buffers.add(array.buffer);
    return {array,itemSize,normalized};
  };
  root.traverse(node=>{
    const g=node.geometry;
    if(!g||seen.has(g)||(!g.userData.ranges&&!node.isSkinnedMesh))return;
    seen.add(g);
    const name=g.name||node.name;
    const raw={attributes:{},morph:{},draw:g.drawRange,settings:g.userData};
    if(g.index)raw.index=attribute(g.index);
    for(const [id,attr] of Object.entries(g.attributes))raw.attributes[id]=attribute(attr);
    for(const [id,list] of Object.entries(g.morphAttributes))raw.morph[id]=list.map(attribute);
    entries.push([name,raw]);
  });
  return {data:{version:RIG_VERSION,entries,tile},transfer:[...buffers]};
}

export function installHorse(data) {
  if(data?.version!==RIG_VERSION||!data.tile||!data.entries?.length)throw new Error('Mallow data version mismatch');
  const parts=new Map();
  const restore=({array,itemSize,normalized})=>new BufferAttribute(array,itemSize,normalized);
  for(const [name,raw] of data.entries) {
    const g=new BufferGeometry();
    g.name=name;
    if(raw.index)g.setIndex(restore(raw.index));
    for(const [id,attr] of Object.entries(raw.attributes))g.setAttribute(id,restore(attr));
    for(const [id,list] of Object.entries(raw.morph))g.morphAttributes[id]=list.map(restore);
    g.userData=raw.settings;
    g.setDrawRange(raw.draw.start,raw.draw.count);
    parts.set(name,g);
  }
  // Do not mix a partial response with live geometry. This can happen
  // when a service worker still serves an older revision of the baker.
  if(parts.size!==16||!parts.has('Mallow · continuous skin')||!parts.get('Mallow · mane and tail')?.userData.locks)
    throw new Error('Mallow geometry incomplete');
  packageData={parts,tile:data.tile};
}
