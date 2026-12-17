// The existing theatre steps and fitting platform supply all foot heights.
// Furniture uses this same layout for its silhouettes and its collision shell.
import {Box3} from 'three';
import {BASE,CENTRE,HALL,WARD,Bench,finish as coat,V,sides,ringAt} from './atelier-craft.js';
import {DEG,TAU} from './field.js';

export const TIER={centre:2.718,first:3.24,run:1.284,rise:.316,counts:[4,6,6,6,6]};
export const RISER={z:3.214,radius:2.442,top:.423};
export const VANITY={first:-5.775,step:1.743,wall:-7.536,seat:-5.912,
  counter:1.057,mirror:2.049,halfWidth:3.28,halfHeight:1.018};
export const TRIPOD={feet:.488,hinge:.074,low:.049,high:1.161,legs:3};
export const CAMERAS=[[-5.597,0,2.315,85.81*DEG],[5.597,0,2.315,-85.81*DEG],
  [0,1.58,13.466,Math.PI]];
export const FORMS=[[-1.444,RISER.top,2.89,Math.PI-.46],[1.444,RISER.top,2.89,Math.PI+.46],
  [-6.17,.005,-3.267,1.46]];
export const RAILS=sides.flatMap(side=>[1.438,5.451].map(z=>[side*5.287,.012,z,-side*Math.PI*.5]));
export const banks=TIER.counts.flatMap((count,row)=>{
  const radius=TIER.first+TIER.run*row;
  const eye=radius+TIER.run*.547;
  const start=Math.asin(1.017/eye);
  const end=Math.min(1.446,Math.asin(Math.min(.999,6.27/(radius+TIER.run))));
  const height=TIER.rise*(row+1);
  const span=(end-start)/count;
  return sides.map(side=>{
    const seats=Array.from({length:count},(_,index)=>{
      const angle=side*(start+span*(index+.5));
      const place=ringAt(eye,angle,height,TIER.centre);
      return [place.x,height,place.z,angle-Math.PI];
    });
    return {row,side,radius,eye,height,start:side*start,end:side*end,span:side*span,seats};
  });
});
function addHull(scenery,key,source,z,poses=[[0,0,0,0]]) {
  // The contact engine only reads positions, triangle indices and footfall
  // slots. Do not build normals, texture coordinates or GPU buffers at boot.
  const material={Chair:'Cloth',Desk:'DarkWood',Camera:'Metal',Garments:'Cloth',
    Mannequin:'Cloth',Shelving:'DarkWood'}[key];
  const slot=scenery.slots.indexOf(material);
  const points=new Float32Array(source.pos);
  const hull={boundingBox:new Box3().setFromArray(points),index:{array:new Uint16Array(source.index)},
    attributes:{position:{array:points},materialId:{array:new Uint8Array(points.length/3).fill(slot)}}};
  const placements=poses.flatMap(([x,y,depth,angle=0])=>[CENTRE+x,z+depth,BASE+y,-angle/DEG,1,1,1,0,0]);
  scenery.contact.register({key:'Atelier'+key,placements,n:poses.length,floor:true,motion:''},hull);
}

export function contacts(scenery) {
  const chair=new Bench();
  chair.block(coat.black,0,.42,0,.654,.31,.571);
  chair.block(coat.black,0,.828,-.253,.62,.701,.145,0,-.16);
  for(const side of sides)chair.block(coat.black,side*.346,.575,-.012,.072,.224,.424);
  addHull(scenery,'Chair',chair,HALL,banks.flatMap(row=>row.seats));
  const wood=new Bench();
  for(const {seats,eye,height,start,span} of banks) {
    // Four chords per writing station keep the physical edge within 3 mm
    // of the curved worktop. End cheeks close the gap at the aisle.
    for(let i=0;i<seats.length*4;i++) {
      const angle=start+span*(i+.5)/4;
      const place=ringAt(eye-.462,angle,height+.697,TIER.centre);
      wood.block(coat.black,place.x,place.y,place.z,(eye-.22)*Math.abs(span)/4+.003,.155,.432,angle);
    }
    for(let i=0;i<=seats.length;i++) {
      const angle=start+span*i;
      const place=ringAt(eye-.46,angle,height+.33,TIER.centre);
      wood.block(coat.black,place.x,place.y,place.z,.089,.66,.352,angle);
    }
  }
  addHull(scenery,'Desk',wood,HALL);
  const rig=new Bench();
  // Each angled leg is a separate chord. Players can pass the empty corners
  // between the feet while the camera boom still collides with the struts.
  const {feet,hinge,low,high,legs}=TRIPOD;
  const tilt=Math.atan2(hinge-feet,high-low);
  for(let i=0;i<legs;i++) {
    const a=(i+.5)*TAU/legs;
    const p=ringAt((feet+hinge)*.5,a,(low+high)*.5);
    rig.block(coat.black,p.x,p.y,p.z,.087,Math.hypot(high-low,feet-hinge),.079,a,tilt);
  }
  rig.block(coat.black,0,.855,0,.323,.98,.336);
  rig.block(coat.black,0,1.596,-.04,.51,.554,.76);
  rig.block(coat.black,0,1.588,.513,.437,.377,.493);
  rig.block(coat.black,0,1.136,-.479,.584,.183,.353);
  addHull(scenery,'Camera',rig,HALL,CAMERAS);
  const coatRail=new Bench();
  coatRail.block(coat.black,0,1.186,0,2.64,1.38,.65);
  addHull(scenery,'Garments',coatRail,WARD,RAILS);
  const stand=new Bench();
  stand.turn(coat.black,V(),'y',[[.536,.09],[.47,.41],[.277,.9],[.248,1.53],[.085,1.7],[0,1.707]],14);
  addHull(scenery,'Mannequin',stand,WARD,FORMS);
  const cupboards=new Bench();
  for(const side of sides)cupboards.block(coat.black,side*4.434,2.343,8.423,4.952,4.697,.648);
  addHull(scenery,'Shelving',cupboards,WARD);
}
