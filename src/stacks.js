// The original survey is also the game save and navigation grid. Keep the
// solids for the routes, stairs, desk, table, portals and lower case carcasses.
// The moving story objects (phone, lead, Raven and page) are never replaced.
import {Group,BufferAttribute} from 'three';
import {Bench} from './stacks-joinery.js';
import {CLUBS} from './stacks-furniture.js';
import {DRUM,FREESTANDING} from './stacks-bindery.js';
import {plates} from './stacks-print.js';
import {roomLight} from './stacks-light.js';
import {rotunda} from './stacks-rotunda.js';
import {sight,batches,seeLibrary,seeHall,seePassage,seeTable,seeLoft} from './stacks-sight.js';
import {hall,stairContact,connector} from './stacks-hall.js';
import {TABLE,LOFT,westContact,westTable,loft} from './stacks-west.js';

const retired=new Set([
  'GalleryBindings0','GalleryBindings1','GalleryBindings2','GalleryTubChair',
  'GalleryCascade','GalleryCrownLights','GalleryTuftedPanel','GalleryExchange',
  'GalleryFoldedSconce0','GalleryFoldedSconce1','GalleryFoldedSconce2',
  'GalleryCirculationTrim','GalleryRotundaTrim','GalleryInlaidGlass',
  'WindowTableSettings','CanteenSeat','CanteenChrome','Bindery'
]);
export function stacksRow(row) {
  if(retired.has(row.key))return false;
  if(row.key==='GalleryStairTrim') {
    // This row also holds the street facade. Retain only the original
    // exterior bronze and marble jambs, never the old interior light strips.
    for(const level of row.levels) {
      const {indices,position}=level;
      let used=0,solid=0;
      for(let i=0;i<indices.length;i+=3) {
        if(Math.max(position[3*indices[i]+2],position[3*indices[i+1]+2],
          position[3*indices[i+2]+2])>-11.9)continue;
        indices[used++]=indices[i];indices[used++]=indices[i+1];indices[used++]=indices[i+2];
        if(i<level.solid)solid=used;
      }
      level.indices=indices.slice(0,used);level.solid=solid;
    }
  }
  return true;
}

const HALL=[520.64,12.697,39.91];
const ROTUNDA=[520.64,12.697,59.91];
function solid(world,name,origin,form,material='Oak') {
  const [x,y,z]=origin,body=form.geometry(true);
  const slots=new Uint8Array(form.count).fill(world.scenery.slots.indexOf(material));
  body.setAttribute('materialId',new BufferAttribute(slots,1));
  const row={n:1,key:name,floor:true,placements:[x,z,y,0,1,1,1,0,0]};
  world.scenery.contact.register(row,body);
}
function libraryContacts(world) {
  const frames=new Bench(),chairs=new Bench();
  for(const {door,desk,pose} of DRUM)if(!door&&!desk)frames.at(...pose,()=>{
    frames.box('hide',0,1.713,.035,1.425,3.422,.566);
  });
  for(const p of FREESTANDING)frames.at(...p,()=>frames.box('hide',0,1.119,0,1.929,2.237,.795));
  frames.box('seam',0,2.12,6.613,5.17,3.167,.563);
  for(const p of CLUBS)chairs.at(...p,()=>{
    chairs.box('seam',0,.346,.056,1.267,.339,1.052);
    // Open fronts stay open, the backs follow the arc including the arm ends.
    chairs.patch('seam',0,18,1,(u,v)=>{
      const a=(u-.5)*4.41;
      return [.781*Math.sin(a),.247+v*(.718+.315*Math.sin(Math.PI*u)),-.595*Math.cos(a)];
    });
  });
  solid(world,'Meridian presses',ROTUNDA,frames);
  solid(world,'Reading chairs',ROTUNDA,chairs,'Leather');
}

export function stacks(world) {
  const root=new Group();root.name='Highwater · reading rooms';
  root.visible=false;world.scene.add(root);
  const stats={books:0,rooms:0};
  let material;
  libraryContacts(world);
  const rail=new Bench();stairContact(rail);
  solid(world,'Reading hall · guards and piers',HALL,rail);
  const chairs=new Bench(),shelves=new Bench();westContact(chairs,shelves);
  solid(world,'Bentwood chairs',TABLE,chairs,'Leather');
  solid(world,'West library',LOFT,shelves);
  const view=sight(world.camera);
  function room(name,origin,visible,build) {
    const node=new Group();node.name=name;node.position.fromArray(origin);
    node.visible=false;root.add(node);
    let update,cull;
    return (eye,time)=>{
      node.visible=view.enter(visible(eye));
      if(!node.visible)return false;
      if(!update) {
        material??=roomLight(world,plates());
        update=build(node,material,stats,world.scenery);
        cull=batches(node);stats.rooms++;
      }
      node.visible=cull(view,eye);
      if(node.visible)update(time,eye);
      return node.visible;
    };
  }
  const rooms=[room('Library rotunda',ROTUNDA,seeLibrary,rotunda),room('Grand stair',HALL,seeHall,hall),
    room('Map passage',HALL,seePassage,connector),room('Reading table',TABLE,seeTable,westTable),room('Loft bindery',LOFT,seeLoft,loft)];
  return {
    stats,
    step(dt,t) {
      let visible=false;view.reset();
      for(const place of rooms)if(place(world.camera.position,t))visible=true;
      root.visible=visible;
    }
  };
}
