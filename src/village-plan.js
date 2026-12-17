// East and south come from the packed world. Positive local Z points from
// the front sill into a building. The exported bearings use the traveller's
// convention, with zero looking east and 90 degrees looking south.
import {Matrix4,Vector3} from 'three';
import {fromField} from './field.js';

export const STOOP={landing:.365,tread:.305,rise:.205};
export const LOFT={rise:3.15,slab:.185,flight:16,width:1.18,landing:1.58};
export const SIDES=[-1,1];
const WIDTHS=[8.27,6.9,9.05,7.62,7.27,8.61,7.42,9.52];
const DEPTHS=[8.708,6.838,8.656,7.44,6.982,6.792,7.214,7.696];
const STOREYS=[2,1,2,2,1,2,2,1];
const HAND=[-1,1,-1,-1,1,1,-1,-1];
const WALLS=/^(?:Rowhouse_[0-7](?:_Joinery)?|Mill_[0-2](?:_Glazing)?|WorksAssembly|BallotArch|AfterworksArch|CuttingHoist)$/;
export const replacesVillage=key=>WALLS.test(key);

// Four foundations were embedded in the weaving sheds. Extend the two
// adjoining lanes so all 46 addresses can be visited independently. Narrow
// party walls by the loading gate. Face the uphill street on steep ground.
const plots={
  H00:{door:-1.36}, H01:{yaw:179.17}, H04:{x:46.65,z:-49,yaw:-1.6,door:-1.45},
  H05:{x:37.17,z:9.58,w:6.58,door:-1.46}, H06:{x:-39.48,z:26.43}, H07:{yaw:.29},
  H14:{yaw:-2.02}, H17:{x:27.32,z:44.4,yaw:.84}, H18:{yaw:-2.01},
  H23:{yaw:-2.6}, H24:{x:38.43,z:44.58}, H25:{yaw:181.55},
  H30:{door:.25}, H31:{yaw:-2.23}, H32:{x:27.53,z:64.4,yaw:179.8},
  H40:{door:2.23}, H41:{door:-1.88}, H42:{yaw:-.9}, H43:{door:-1.68},
  H53:{door:-1.59}, H56:{yaw:180.92},
  H61:{x:14.36,z:-45.63,yaw:180.3}, H63:{door:1.72}, H64:{yaw:1.66},
  H70:{x:37.85,z:-8.99,w:8.15,door:2.23}, H73:{yaw:181.94},
  M2:{x:-52.35},Hoist:{z:-46.574,yaw:90}
};
// Survey of the unmodified valley triangles, in bank family / placement order.
// [finished floor, risers below the landing, depth of the masonry plinth].
// Baking the cut list here avoids thousands of ray queries on the first frame.
const GRADES=[
  [[27.49,4,1.5],[26.93,2,2.3],[26.41,0,1.6],[28.24,3,1.3],[32.77,4,3.9],[27.93,4,1.4],[27.25,5,1.7],[27.29,1,2.2]],
  [[26.42,4,1.3],[27.27,3,1.2],[26.31,1,2.5],[26.49,4,1.5],[27.07,0,1.4],[27.26,0,1.9],[27.45,0,1.9],[25.4,1,1.8],[23.87,2,2.7]],
  [[26.27,3,1.3],[27.93,1,1.8],[27.3,3,1.3],[24.87,0,2.6],[25.91,0,2.2],[27.14,2,4.7]],
  [[27.62,4,1.4],[29.77,4,3.4],[32.27,3,4.4]],
  [[26.4,3,1.3],[27.08,3,1.2],[24.17,1,2.3],[31.11,2,7.9]],
  [[27.92,4,1.2],[23.83,1,3.4],[26.47,6,2.1],[26.99,4,1.4],[24.41,3,1.9],[24.84,6,3.5],[31.94,2,3.4]],
  [[26.86,3,1.4],[25.94,3,1.2],[24.37,0,2.3],[27.8,4,1.6],[24.78,0,1.9]],
  [[28.04,4,1.6],[27.14,2,2.4],[27.83,9,2.3],[30.5,0,5.5]]
];
// Inventory family, shop sign and original street elevation 732 mm out
// from the last tread. No startup ray cast through the valley is needed.
const TRADES={
  H00:['loom','Thistle & Loom',26.475],H05:['boots','Eastgate Boots',27.060],H06:['bottles','Alder Tonics',25.950],
  H10:['flowers','Sweet Clover',25.568],H11:['books','The Red Ledger',26.510],H13:['pots','Willow Clay',25.513],
  H16:['paint','Mill Pigments',27.293],H20:['bottles','Copper & Rye',25.469],H21:['boots','The Last',27.704],
  H22:['loom','Blue Spindle',26.543],H30:['clock','Gatehouse Time',26.766],H40:['books','Westbank Press',25.684],
  H41:['bread','Golden Sheaf',26.393],H50:['pots','Stoneware',26.685],H53:['paint','Rose Studios',26.075],
  H60:['clock','Brass Finch',26.203],H63:['flowers','Ridge Florist',26.888],H70:['bread','The Oven',27.046]
};
const LANES=['Larch','Mallow','Bell','Briar','Quarry','Ember','Willow','Spindle'];
const MILLS=[
  {y:29.44,w:33.6,d:17.86,name:'Steam Weaving',roof:10.85,
    terraces:[[0,0],[5.85,1.09],[12.4,2.59]],
    doors:[{u:-6.3,steps:10},{u:6.3,steps:7},{u:0,back:true,height:2.59,steps:1}]},
  {y:29.11,w:25.2,d:17.86,name:'Brass Foundry',roof:10.47,
    terraces:[[0,0],[5.64,.92],[12.43,2.04]],doors:[{u:-6.3,steps:4},{u:6.3,steps:5}]},
  // Set the front wall inside the old porch, behind the living alder and fir.
  {y:29.37,w:25.2,d:14.96,name:'Alder Dye Works',roof:12.3,
    terraces:[[0,0]],doors:[{u:.19,steps:2},{u:6.3,steps:4},{u:-2.1,back:true,steps:13}]}
];

function coordinates(site) {
  const {x,y,z,yaw,d}=site;
  const basis=fromField([x,z,y,yaw,1,1,1,0,0]);
  basis.multiply(new Matrix4().makeTranslation(0,0,-d*.5));
  const {elements:m}=basis;
  function local(px,pz) {
    const dx=px-m[12],dz=pz-m[14];
    return [m[0]*dx+m[2]*dz,m[8]*dx+m[10]*dz];
  }
  function at(u,distance,bearing=0,height=0) {
    const p=new Vector3(u,height,distance).applyMatrix4(basis);
    return [p.x,p.z,yaw+90+bearing,p.y];
  }
  site.doors=site.doors.map(({u,steps=0,back=false,height=0,landing=STOOP.landing,width=1.55,aisle=0})=>{
    const distance=steps*STOOP.tread+landing;
    const place=(depth,across=0,turn=0)=>at(u+across,back?d-depth:depth,(back?180:0)+turn,height);
    return {u,steps,back,height,landing,width,distance,aisle,place,door:place(0)};
  });
  return Object.assign(site,{basis,local,at,door:site.doors[0].door});
}
function plan(key,index,raw) {
  const [bx,bz,by,angle]=raw;
  let id,details;
  const style=Number(key.at(-1))||0;
  if(key.startsWith('Rowhouse_')) {
    id='H'+style+index;
    const [y,steps,plinth]=GRADES[style][index];
    const [trade,name,street]=TRADES[id]??[null,(1+style+8*index)+' '+LANES[style]+' Row'];
    const levels=STOREYS[style];
    details={kind:'house',trade,name,street,w:WIDTHS[style],d:DEPTHS[style],levels,y,plinth,
      roof:levels*LOFT.rise+.13,doors:[{u:plots[id]?.door??HAND[style]*2.096,steps}]};
  } else if(key.startsWith('Mill_')) {
    id='M'+style;
    details={kind:'mill',...MILLS[style],doors:MILLS[style].doors.map(door=>({...door,width:2.82}))};
  } else if(key==='WorksAssembly') {
    id='Hall';
    details={kind:'hall',name:'Assembly Hall',w:19.56,d:6,y:by+.824,roof:11.57,
      // The centre line belongs to the working microphones. Either aisle
      // between them and the ballot bowls leads to the same double opening.
      doors:[{u:0,width:2.96,landing:5.27,aisle:.785},{u:0,back:true,width:2.96,landing:5.27}]};
  } else if(key==='CuttingHoist') {
    id='Hoist';
    details={kind:'hoist',name:'Winding House',w:4.089,d:4.617,y:by+.029,roof:4.07,
      doors:[{u:0,landing:2.27,steps:22}]};
  } else return;
  const plot=plots[id];
  return coordinates({key,index,id,style,levels:1,x:plot?.x??bx,z:plot?.z??bz,yaw:plot?.yaw??angle,
    ...details,w:plot?.w??details.w});
}

// Already open premises keep their bank shells, fixtures, stairs and contacts.
// For the two shop fronts and the public decks the threshold is an open bay.
const KEPT=[
  ['Lamplighter','Lamp','Lamplighter Cottage',9.66,7.18,3.47,[{u:0,landing:5.06}]],
  ['WestbankTradingRooms','Trade','Trading Rooms',12.3,6.6,3.82,[{u:-3.04,landing:1.57},{u:3.04,landing:2.18}]],
  ['RedRidgeHouse','Ridge','Homecoming',15.6,12.54,6.17,[{u:4,landing:4.26}]],
  ['Timekeeper','Clock','Timekeeper',11.92,5.48,5.22,[{u:0,landing:4.22}]],
  ['CopperHearth','Still','Timber Still',6.344,5.856,3.46,[{u:1.177,landing:1.76}]],
  ['SummerDeck','Summer','Summer House',14.293,13.846,4.37,[{u:0,back:true,landing:1.15}]]
];
export function publicSites(rows) {
  const result=[];
  for(const [key,id,name,w,d,roof,doors] of KEPT) {
    const row=rows.find(row=>row.key===key);
    if(!row)continue;
    const [x,z,y,yaw]=row.placements;
    result.push(coordinates({key,id,name,w,d,roof,x,y,z,yaw,doors,kind:'kept',levels:id==='Ridge'?2:1}));
  }
  // The station and the parcel annex share a continuous platform. Their
  // bank geometry is world-space. The moving lift and train remain untouched.
  for(const [key,id,name,x,w,d,yaw,landing] of [
    ['MillStop','Platform','Mill Platform',16.5,30.836,4.62,0,.47],
    ['MillAnnex','Parcel','Parcel Office',-6.0725,4.613,14.419,90,.49]
  ])if(rows.some(row=>row.key===key)) {
    result.push(coordinates({key,id,name,x,z:-67.81,y:48.465,w,d,yaw,roof:5.3,
      doors:[{u:0,landing}],kind:'kept',levels:1}));
  }
  return result;
}
export function setUpSites(rows) {
  const result=[];
  for(const row of rows) {
    if(!replacesVillage(row.key)||row.key.endsWith('_Joinery')||row.key.endsWith('_Glazing'))continue;
    for(let i=0;i<row.n;i++) {
      const site=plan(row.key,i,row.placements.subarray(i*9,i*9+9));
      if(site)result.push(site);
    }
  }
  return result.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
}
