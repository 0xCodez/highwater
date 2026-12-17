// Meridian uses the same saved placement format as the field guide:
// [east, south, heading in degrees, elevation]. The local frame is metres
// across the shopfront and metres into the room from its stone threshold.
const STREET=12.617;
const SELLER={offset:.685,depth:1.006,turn:197.5};
const SHOP_SPECS=[
  // id, business, trade, front, south, scale, room width, room length, counter depth
  ['ember','Ember','cafe','south',-38,.94,11.68,9.48,6.15],
  ['tide','Tide Books','bookshop','east',-38,.94,7.25,7.89,5.07],
  ['loom','Crest & Loom','outfitter','north',38,.86,10.69,9.44,6.21],
  ['north','North Quay','gear','east',38,.86,6.63,7.38,4.75],
];
const HEADINGS={south:-90,east:180,north:90};
const NORMAL={south:[0,1],east:[1,0],north:[0,-1]};
function address([id,name,kind,front,z,scale,width,depth,counterDepth]) {
  const [nx,nz]=NORMAL[front];
  const heading=HEADINGS[front];
  const east=575+nx*15.62*scale,south=z+nz*10.12*scale;
  const elevation=12.42+.39*scale+.022;
  function place(across,inside,turn=0) {
    return [east+nz*across-nx*inside,south-nx*across-nz*inside,heading+turn,elevation];
  }
  function local(x,otherZ) {
    const deltaX=x-east,deltaZ=otherZ-south;
    return [deltaX*nz-deltaZ*nx,-deltaX*nx-deltaZ*nz];
  }
  const outside=place(0,-3.31);
  outside[3]=STREET;
  return Object.freeze({id,name,kind,front,z,scale,nx,nz,width,depth,counterDepth,
    door:place(0,0),outside,counter:place(0,counterDepth-1.17),keeper:place(SELLER.offset,counterDepth+SELLER.depth,SELLER.turn),
    place,local});
}
export const addresses=SHOP_SPECS.map(address);
