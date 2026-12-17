// The Relay's east wing. Keep GalleryLodging (all structural boundaries,
// thresholds and floors), HotelGlass, the basin, tap, spray and mirror camera.
import {Group,InstancedMesh,Matrix4,Mesh} from 'three';
import {cupVapour} from './city-studio.js';
import {aperture,compact,sightlines} from './dining-view.js';
import {Furniture,Ware,M} from './dining-craft.js';
import {contactShade,finish} from './dining-light.js';
import {sheet} from './dining-print.js';
import {suite,suiteContacts} from './dining-suite.js';
import {bath,bathContacts,HALF_BATH} from './dining-bath.js';
import {salon,salonContacts} from './dining-salon.js';
import {hall,hallContacts} from './dining-canteen.js';
import {kitchen,kitchenContacts} from './dining-kitchen.js';
import {workshop,workshopContacts} from './dining-workshop.js';

const replaced=new Set([
  'GalleryCanteen','GalleryCanteenTrim','GalleryBench','GalleryTeaTray','GalleryDispenser',
  'GalleryServiceCounter','GalleryWindingTools',
  'GallerySleepingRoom','GalleryNightLights','GalleryMattress','GalleryPatchwork0','GalleryPatchwork1','GalleryPatchwork2',
  'GalleryBreakfast','GalleryOrangeRoom','GalleryBreakfastChina','GalleryConversationPit','GalleryLoopPrint'
]);
export function diningRow(row){return !replaced.has(row.key)}

const FLOOR=12.711,CENTRE=65.784;
const ROOMS=[
  {name:'Suite',origin:[645.982,FLOOR,CENTRE],bounds:[5.379,5.177,6.015],rear:true,
    contacts:[suiteContacts],dress:[suite],
    lights:[[0,2.709,-3.923,2.673],[0,2.709,3.932,2.78],[-4.214,1.441,-2.832,1.837],[4.214,1.441,-2.832,1.837],
      [-4.214,1.441,-.33,1.976],[4.214,1.441,-.33,1.976],[-4.214,1.441,2.204,1.962],[4.214,1.441,2.204,1.962]]},
  {name:'Washroom',origin:[645.982,FLOOR,72.01+HALF_BATH],bounds:[4.072,3.51,HALF_BATH],bath:true,door:1.15,
    contacts:[bathContacts],dress:[bath],
    lights:[[-1.488,1.853,2.691,1.372],[1.488,1.853,2.691,1.372],[-2.49,2.472,.376,1.621],[2.49,2.472,.376,1.621],
      [-1.841,2.67,-2.016,1.732],[1.841,2.67,-2.016,1.732],[0,3.067,-.25,2.671],[0,2.87,1.23,1.326]]},
  {name:'Salon',street:616,origin:[617.693,FLOOR,CENTRE],bounds:[7.051,5.177,6.015],
    contacts:[salonContacts],dress:[salon],
    lights:[[0,2.273,0,4.806],[0,3.103,4.259,2.049],[-4.196,2.349,-3.215,2.738],[4.196,2.349,-3.215,2.738],
      [-4.196,2.349,0,3.042],[4.196,2.349,0,3.042],[-4.196,2.349,3.215,2.478],[4.196,2.349,3.215,2.478]]},
  {name:'Canteen',street:633.186,origin:[632.436,FLOOR,CENTRE],bounds:[7.114,5.177,6.015],
    contacts:[hallContacts,kitchenContacts,workshopContacts],dress:[hall,kitchen,workshop],
    lights:[[-3.043,2.288,-1.963,3.68],[3.043,2.288,-1.963,3.68],[-3.043,2.288,1.038,3.04],[3.043,2.288,1.038,3.04],
      [0,2.125,3.301,2.94],[-3.137,2.029,3.647,1.694],[3.137,2.029,3.647,1.694],[6.107,1.933,-.914,1.963]]}
];

function decorate(world,plan,art) {
  const group=new Group();
  group.name='Dining · '+plan.name;
  group.position.set(...plan.origin);
  const mat=finish(world,plan.origin,plan,art);
  const b=new Ware(),glass=new Ware(),chunks=[];
  glass.slots=world.scenery.slots;
  const attach=(model,name)=>{
    model.name=group.name+' · '+name;
    group.add(model);
    if(!model.isInstancedMesh&&model.geometry.boundingBox){
      const bounds=model.geometry.boundingBox.clone().translate(group.position);
      chunks.push((view,slit)=>{model.visible=view.visible(bounds,slit)});
    }
  };
  const transform=new Matrix4(),basis=new Matrix4();
  // A single repeated object contributes only one geometry, regardless of
  // the number of settings. Baking their contacts into the room keeps
  // shadows, transparent glass and steam at one additional draw each.
  function batch(name,piece,placements) {
    if(!placements.length)return;
    const model=new InstancedMesh(piece.geometry(),mat,placements.length);
    const boxes=[];
    if(piece.ids.includes(M.second)||piece.ids.includes(M.winder)){
      const reach=model.geometry.boundingSphere.radius+model.geometry.boundingSphere.center.length();
      model.geometry.boundingBox.expandByScalar(reach);
      model.geometry.boundingSphere.center.set(0,0,0);
      model.geometry.boundingSphere.radius=reach;
    }
    for(let i=0;i<placements.length;i++){
      const [x,y,z,yaw=0,scale=1]=placements[i];
      transform.makeRotationY(yaw);
      if(scale!==1)transform.multiply(basis.makeScale(scale,scale,scale));
      model.setMatrixAt(i,transform.setPosition(x,y,z));
      boxes.push(model.geometry.boundingBox.clone().applyMatrix4(transform).translate(group.position));
      b.contacts(piece,x,y,z,yaw,scale);
    }
    attach(model,name);
    chunks.push(compact(model,boxes));
  }
  for(const [index,build] of plan.dress.entries()){
    const piece=new Ware();
    build({b:piece,glass,batch});
    if(piece.indices.length)attach(new Mesh(piece.geometry(),mat),['Fittings','Kitchen','Workshop'][index]);
    b.contacts(piece,0,0,0);
  }
  if(glass.indices.length)attach(new Mesh(glass.geometry(),world.lights.lucent),'Glass');
  if(b.prints.length)attach(contactShade(b.prints),'Footprints');
  if(b.cups.length)attach(cupVapour(world,{b,basis:new Matrix4(),a:plan}),'Steam');
  world.scene.add(group);
  return {group,cull(view,slit){for(const update of chunks)update(view,slit)}};
}

export function dining(world) {
  // Register physical surfaces before the first warp (including restores).
  // No drawings or dense furniture are built for remote starting districts.
  const rooms=ROOMS.map(plan=>{
    const hull=new Furniture(world.scenery,plan.name,plan.origin);
    for(const layout of plan.contacts)layout(hull);
    hull.attach();
    return {plan,slit:aperture(plan),dressing:null};
  });
  const view=sightlines(world);
  let artwork=null,active=false;
  return {step(dt,t){
    const near=view.focus();
    if(!near&&!active)return;
    active=near;
    for(const entry of rooms) {
      const {plan,slit}=entry;
      const visible=near&&view.room(plan,slit);
      if(visible&&!entry.dressing)entry.dressing=decorate(world,plan,artwork??=sheet());
      if(!entry.dressing)continue;
      entry.dressing.group.visible=visible;
      if(visible)entry.dressing.cull(view,slit);
    }
  }};
}
