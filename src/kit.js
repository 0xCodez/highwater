import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {color,TAU} from './field.js';
import {reflectMetal} from './combat-metal.js';
import {gripPose} from './combat-grip.js';

const up=new THREE.Vector3(0,1,0);
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const Q=()=>new THREE.Quaternion();
const material=(key,metalness=.14,roughness=.477)=>new THREE.MeshStandardMaterial({color:color(key),metalness,roughness});
const metal=(key,rough=.32)=>material(key,.778,rough);

export function armoury() {
  const steel=metal('silver',.306),light=metal('glint',.212),blue=metal('smoked',.292);
  const brass=metal('inlay',.255),patina=metal('bronze',.448),strap=material('hide'),cord=material('seam');
  const enamel=material('ocean',.47,.242),fabric=material('flag',.036,.724);
  const coat=material('slate',.61,.321);
  const black=metal('pupil',.37);
  const core=material('pollen',.18,.25);core.emissive=color('worklight');core.emissiveIntensity=1.23;
  const alloys={steel,light,blue,brass,patina,strap,cord,enamel,fabric,coat,black,core};
  return alloys;
}

// Bake static detailing into a handful of material groups per prop, including
// grip windings, ferrules, guards and the facets of the blade.
export class Forge {
  constructor() {this.pieces=new Map()}
  add(geometry,surface,x=0,y=0,z=0,rot=null) {
    if(rot)geometry.applyQuaternion(rot);
    geometry.translate(x,y,z);
    if(!this.pieces.has(surface))this.pieces.set(surface,[]);
    const part=geometry.index?geometry.toNonIndexed():geometry;
    if(!part.attributes.normal)part.computeVertexNormals();
    if(part.attributes.uv)part.deleteAttribute('uv');
    this.pieces.get(surface).push(part);
  }
  pipe(mat,a,b,radius,end=radius,edges=12) {
    const direction=b.clone().sub(a),centre=a.clone().lerp(b,.5);
    const tube=new THREE.CylinderGeometry(end,radius,direction.length(),edges);
    this.add(tube,mat,centre.x,centre.y,centre.z,Q().setFromUnitVectors(up,direction.normalize()));
  }
  rod(mat,y0,y1,radius,end=radius,sides=12){this.pipe(mat,V(0,y0),V(0,y1),radius,end,sides)}
  bead(mat,x,y,z,rx,ry=rx,rz=rx,n=12) {
    this.add(new THREE.SphereGeometry(1,n,Math.ceil(n*.631)).scale(rx,ry,rz),mat,x,y,z);
  }
  box(mat,x,y,z,w,h,d,rot=null) {
    this.add(new THREE.BoxGeometry(w,h,d),mat,x,y,z,rot);
  }
  ring(mat,x,y,z,radius,gauge,rot=null,sections=24) {
    this.add(new THREE.TorusGeometry(radius,gauge,6,sections),mat,x,y,z,rot);
  }
  sheet(mat,points) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(points.flatMap(v=>v.toArray()),3));
    this.add(g,mat);
  }
  collect(name,shadows=true) {
    const model=new THREE.Group();model.name=name;
    for(const [mat,pieces] of this.pieces) {
      const node=new THREE.Mesh(mergeGeometries(pieces,false),mat);
      node.castShadow=shadows;node.receiveShadow=true;
      model.add(node);
    }
    return model;
  }
}

function bevel(forge,inventory,rings) {
  const {light,steel,blue}=inventory;
  const profile=([y,width,depth,offset=0])=>[
    V(offset-width,y,0),V(offset-width*.68,y,depth*.53),V(offset,y,depth),V(offset+width*.68,y,depth*.53),
    V(offset+width,y,0),V(offset+width*.68,y,-depth*.53),V(offset,y,-depth),V(offset-width*.68,y,-depth*.53)
  ];
  let previous=profile(rings[0]);
  for(const ring of rings.slice(1)) {
    const next=profile(ring);
    for(let j=0;j<8;++j) {
      const k=(j+1)%8;
      forge.sheet([light,steel,blue,light,light,steel,blue,light][j],[previous[j],previous[k],next[k],next[k],next[j],previous[j]]);
    }
    previous=next;
  }
}
function grip(forge,inv,base,limit,radius,turns) {
  forge.rod(inv.strap,base,limit,radius);
  const pitch=(limit-base)/turns;
  const loop=Array.from({length:turns*9+1},(_,i)=>{
    const theta=i*TAU/9;
    return V(Math.cos(theta)*radius,base+i*pitch/9,Math.sin(theta)*radius);
  });
  forge.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop),turns*9,.00162,4),inv.cord);
  for(const y of [base,limit])forge.rod(inv.brass,y-.006,y+.006,radius*1.097);
}
// A blue enamel tube with a split bead sight. Positive X is up along the
// stock and positive Y the bore. Detailing is baked into the material draws.
function blowpipe(forge,inv) {
  const {blue,brass,patina,black,light,enamel,steel}=inv;
  forge.rod(blue,-.184,.591,.0165,.0136,24);
  grip(forge,inv,-.073,.086,.017,11);
  forge.rod(enamel,.092,.336,.0163,.0157,20);
  forge.rod(enamel,.425,.557,.0146,.0147,20);
  forge.rod(patina,.33,.407,.0166,.0158,18);
  const seam=Q().setFromAxisAngle(V(1,0,0),Math.PI/2);
  for(const y of [-.173,-.151,.094,.123,.268,.33,.414,.433,.556,.579,.595]) {
    const radius=y<.36?.018:.0166;
    forge.rod(brass,y-.004,y+.004,radius,radius,20);
    forge.ring(light,0,y-.003,0,radius,.00084,seam,20);
  }
  for(const side of [-1,1]) {
    const crest=V(.0175,.089,0),edge=V(.0169,.112,.0061*side);
    forge.pipe(brass,crest,edge,.00135,.0011,6);
    forge.pipe(brass,edge,V(.0165,.125,0),.0011,.0009,6);
    forge.pipe(brass,V(.0145,.439,.0021*side),V(.0145,.534,.0051*side),.0008,.0016,5);
    forge.pipe(light,V(.015,.534,.0051*side),V(.015,.553,0),.0016,.0008,5);
    forge.pipe(brass,V(.014,.567,.0135*side),V(.027,.567,.0149*side),.0024,.0016,8);
  }
  for(let i=0;i<10;i++) {
    const y=.341+i*.0068;
    forge.box(i%3===0?light:black,.0166,y,0,.0013,.0018,i%3===0?.013:.0062);
  }
  forge.pipe(black,V(.012,.567),V(.024,.567),.0035,.0022,8);
  forge.bead(brass,.025,.567,0,.0035,.0035,.0035,8);
  forge.bead(light,.026,.564,0,.0019,.0014,.0017,8);
  forge.rod(black,.597,.599,.0117,.0117,20);
  forge.rod(steel,-.206,-.184,.019,.014,18);
  forge.rod(black,-.2061,-.206,.014);
}
function polearm(type,inv) {
  const forge=new Forge(),{steel,blue,light,strap,brass,patina,cord,enamel,fabric}=inv;
  if(type==='blade'||type==='knife') {
    const knife=type==='knife';
    const top=knife?.067:.096,bottom=knife?-.072:-.108;
    const length=knife?.279:.812,span=knife?.052:.142;
    grip(forge,inv,bottom,top,.017,12);
    forge.rod(blue,bottom-.03,bottom,.023,.017,8);
    if(knife)forge.ring(brass,0,bottom-.043,0,.021,.0048);
    else forge.bead(brass,0,bottom-.029,0,.023,.019,.022);
    forge.box(steel,0,top,0,span*2,.014,.03);
    for(const sign of [-1,1]) {
      forge.pipe(brass,V(sign*span*.43,top,0),V(sign*span,top+.018*sign,0),.012,.008);
      forge.bead(brass,span*sign,top+.016*sign,0,.014,.011,.013);
    }
    forge.bead(enamel,0,top+.005,0,.026,.02,.023);
    bevel(forge,inv,[[top+.007,.026,.007],[top+.06,.03,.009],[top+length*.79,knife?.021:.023,.006,knife?.011:.0],[top+length,.0002,.001,knife?.023:0]]);
    if(!knife)for(const sign of [-1,1])
      forge.pipe(brass,V(0,top+.035,sign*.009),V(0,top+.126,sign*.009),.0015,.00065,6);
  } else if(type==='axe') {
    forge.rod(strap,-.281,.581,.022,.019,12);
    grip(forge,inv,-.225,.145,.022,21);
    forge.rod(brass,-.29,-.267,.027,.022);
    forge.rod(blue,.382,.582,.025,.028,8);
    for(let i=0;i<4;++i)forge.rod(patina,.413+.017*i,.418+.017*i,.0275);
    const path=new THREE.Shape();
    path.moveTo(-.075,.46);path.lineTo(.037,.46);
    path.bezierCurveTo(.117,.431,.152,.381,.181,.321);
    path.quadraticCurveTo(.255,.466,.182,.649);
    path.quadraticCurveTo(.118,.571,.029,.563);path.lineTo(-.085,.563);path.closePath();
    const head=new THREE.ExtrudeGeometry(path,{depth:.029,bevelThickness:.0056,bevelSize:.0062,bevelSegments:3,curveSegments:12});
    forge.add(head,blue,0,0,-.0145);
    const rim=new THREE.CatmullRomCurve3([V(.182,.318,0),V(.217,.411,0),V(.219,.54,0),V(.183,.65,0)]);
    forge.add(new THREE.TubeGeometry(rim,24,.012,7).scale(1.02,1,.91),light);
    for(const sign of [-1,1]) {
      forge.bead(brass,.014,.514,.019*sign,.024,.024,.004);
      forge.bead(steel,.014,.514,.022*sign,.012,.012,.003);
      forge.pipe(brass,V(.025,.514,.021*sign),V(.16,.49,.021*sign),.003,.0015,6);
    }
  } else if(type==='spike') {
    forge.rod(cord,-.817,1.08,.0171,.014);
    forge.rod(brass,-.834,-.772,.012,.02);
    grip(forge,inv,-.137,.194,.018,16);
    forge.rod(blue,.917,1.093,.017,.012);
    for(let j=0;j<6;++j)forge.rod(brass,1.02+j*.013,1.026+j*.013,.0195);
    bevel(forge,inv,[[1.083,.014,.011],[1.163,.043,.012],[1.398,.0001,.0001]]);
    for(const sign of [-1,1]) {
      const points=Array.from({length:8},(_,j)=>V(sign*.026*Math.sin(.83*j)+.015*j,1.018-.024*j,sign*.009*j));
      forge.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),16,.008,5),fabric);
    }
  } else if(type==='pipe')blowpipe(forge,inv);
  return forge.collect(type);
}

export function equipment(world,inventory,parent=world.scene) {
  const tool=new THREE.Group();
  tool.name='Personal equipment';
  const tools={},polished={...inventory};
  for(const key of ['steel','light','blue','brass','patina','enamel']) {
    polished[key]=reflectMetal(inventory[key].clone(),world);
  }
  for(const id of ['blade','spike','axe','knife','pipe']) {
    const mesh=polearm(id,polished);
    tools[id]=mesh;mesh.visible=false;tool.add(mesh);
  }
  return {tools,tool,...gripPose(world,tool,tools,parent)};
}
