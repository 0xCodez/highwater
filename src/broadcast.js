// The Relay, landmarks 14, 15 and 67. All geometry is made locally. No
// changes to the adjacent court, wardrobe, cast or journal are required.
import {Group,Mesh,InstancedMesh,Box3,Vector3} from 'three';
import {Shop,origin,ink,part,pose,deck,rig,desk,salon,audienceSeats,sides,line,V} from './broadcast-kit.js';
import {studioLight,contactLight} from './broadcast-light.js';
import {hall} from './broadcast-hall.js';
import {furnishings} from './broadcast-furniture.js';
import {overhead,controlDesk} from './broadcast-rig.js';
import {cameras} from './broadcast-camera.js';
import {exposeSet} from './broadcast-viewfinder.js';
import {listeningRoom} from './broadcast-listening.js';
import {audioGear} from './broadcast-audio.js';

const replaced=new Set([
  'RelayVelours','RelayPrism','RelayCutGlass','RelayBulbPassage',
  'RelayTurntableEdge','RelayShellSeat','RelayCoffeeTable','RelayTableProps',
  'RelayAudienceChair','RelayTelevisionCamera','RelayStudioCable',
  'RelayPetals','RelayLightingBridge','RelayKeyLight',
  'RelayBanquette','RelayHiFi'
]);

// The turntable, upper landing, steps, terraces and the listening-room
// cabinetry are structural. The old posters, loose cushions, carpet edging
// and table dressing share one trim row with the wainscot and ceiling lamps.
export function broadcastRow(row) {
  if(replaced.has(row.key))return false;
  if(row.key!=='RelayListeningRoomTrim')return true;
  for(const level of row.levels){
    const {position,indices,solid}=level;
    function replacedVertex(i) {
      const x=position[i*3]-salon.x,y=position[i*3+1],z=position[i*3+2];
      return y<1.51&&x*x+(z-salon.z)**2<4.02**2||
        Math.abs(x)<3.35&&y>2.05&&y<4.81&&z>11.94&&z<12.39;
    }
    let count=0,opaque=0;
    for(let start=0;start<indices.length;start+=3){
      if(replacedVertex(indices[start])&&replacedVertex(indices[start+1])&&replacedVertex(indices[start+2]))continue;
      for(let j=0;j<3;j++)indices[count++]=indices[start+j];
      if(start<solid)opaque=count;
    }
    level.indices=indices.subarray(0,count);level.solid=opaque;
  }
  return true;
}

// Register compact, stationary physical returns at load time. This must
// precede the first warp (including bookmarks reached before a bank streams).
// There are no per-frame changes to the global contact search.
function footprints({scenery}){
  function register(key,material,work) {
    const shell=new Shop(false);
    work(shell);
    const points=new Float32Array(shell.pos);
    const slots=new Uint8Array(points.length/3).fill(scenery.slots.indexOf(material));
    const shape={boundingBox:new Box3().setFromArray(points),
      attributes:{position:{array:points},materialId:{array:slots}},index:{array:new Uint16Array(shell.index)}};
    scenery.contact.register({key,floor:true,n:1,placements:[origin.x,origin.z,origin.y,0,1,1,1,0,0]},shape);
  }
  register('RelayShellSeat','Cloth',shape=>{
    for(const side of sides)shape.place(pose(side*deck.seat,deck.height,deck.back,side*.587),()=>{
      shape.disc(ink.black,V(0,.267,0),'y',.507,.565,12);
      shape.press(ink.black,V(0,.841,.321),'y',.862,.249,.869,.112);
      for(const hand of sides)shape.press(ink.black,V(.441*hand,.581,.027),'y',.144,.647,.496,.06);
    });
  });
  register('RelayCoffeeTable','Oak',shape=>{
    shape.disc(ink.black,V(0,deck.height+.389,9.674),'y',.562,.084,20);
    shape.disc(ink.black,V(0,deck.height+.183,9.674),'y',.097,.366,8);
  });
  register('RelayRibbonStand','Metal',shape=>{
    for(const side of sides){
      shape.disc(ink.black,V(side*2.508,deck.height+.56,9.861),'y',.043,1.114,7);
      shape.pipe(ink.black,V(side*2.734,deck.height+1.08,9.942),V(side*1.596,deck.height+1.013,9.542),.033,5);
      shape.disc(ink.black,V(side*1.596,deck.height+1.185,9.542),'y',.089,.273,8);
    }
  });
  register('RelayTelevisionCamera','Metal',shape=>{
    for(const side of sides)shape.place(pose(side*rig.x,0,rig.z,-side*rig.yaw),()=>{
      shape.disc(ink.black,V(0,.643,0),'y',.163,1.245,10);
      shape.disc(ink.black,V(0,1.096,0),'y',.355,.05,12);
      shape.press(ink.black,V(0,rig.height,-.062),'y',.468,.735,.456,.064);
      shape.press(ink.black,V(0,rig.height,.467),'y',.403,.543,.421,.047);
      shape.press(ink.black,V(0,rig.height+.26,-.189),'y',.367,.424,.239,.041);
      // Include the handles' full pan arc. Their inner gap is narrower
      // than a traveller, so no gap opens or closes during a shot.
      shape.press(ink.black,V(0,rig.height-.216,-.522),'y',.789,.838,.176,.077);
    });
  });
  register('RelayAudienceChair','Cloth',shape=>{
    audienceSeats((x,y,z,yaw)=>shape.place(pose(x,y,z,yaw),()=>{
      shape.press(ink.black,V(0,.263,.024),'y',.686,.614,.519);
      shape.press(ink.black,V(0,.682,-.213),'y',.624,.213,.688);
      for(const hand of sides)shape.press(ink.black,V(hand*.326,.558,0),'y',.094,.459,.181);
    }));
  });
  register('RelayControlDesk','Oak',shape=>{
    shape.place(pose(desk.x,desk.foot,desk.z),()=>{
      shape.press(ink.black,V(0,.454,0),'y',desk.width,.823,.915,.078);
      shape.press(ink.black,V(0,1.156,.198),'y',2.205,.323,.616,.056);
      shape.disc(ink.black,V(0,.466,-1.067),'y',.309,.50,10);
      shape.press(ink.black,V(0,.882,-1.259),'z',.61,.489,.147,.075);
    });
  });
  register('RelayArchShoe','Brass',shape=>{
    for(const side of sides){
      shape.press(ink.black,V(side*2.826,.381,12.985),'y',.938,.882,.443,.16);
      shape.place(pose(side*2.826,.596,12.985,-side*.616),()=>{
        shape.press(ink.black,V(0,1.362,0),'y',1.014,.284,2.724,.123);
      });
    }
  });
  register('RelayVelvetReturn','Cloth',shape=>{
    for(const side of sides)shape.press(ink.black,V(10.294*side,4.62,12.122),'z',.19,9.197,5.725);
  });
  register('RelayHiFi','Metal',shape=>{
    for(const side of sides)shape.press(ink.black,V(salon.x+side*3.35,1.801,11.458),'z',1.21,1.61,.291,.04);
    shape.press(ink.black,V(salon.x-.781,1.513,11.394),'z',1.701,1.032,.317,.026);
    shape.press(ink.black,V(salon.x-2.172,1.32,11.458),'z',.892,.644,.368,.029);
    shape.press(ink.black,V(salon.x+1.235,1.18,11.352),'z',1.482,.356,.20,.024);
    shape.press(ink.black,V(salon.x+2.331,1.379,11.714),'z',.61,.772,.693,.034);
  });
  register('RelaySocketRails','Metal',shape=>{
    shape.press(ink.black,V(1.937,3.365,18.941),'z',.135,4.162,6.307);
    shape.press(ink.black,V(-1.937,3.365,17.422),'z',.135,4.162,3.272);
    shape.press(ink.black,V(0,3.365,22.071),'z',3.97,4.162,.139);
  });
  register('RelayRearBaffles','DarkWood',shape=>{
    for(const side of sides)shape.press(ink.black,V(5.403*side,5.601,1.35),'z',6.485,7.05,.437);
  });
  register('RelayBanquette','Cloth',shape=>{
    for(const side of sides){
      const arc=(r,y)=>line(20,u=>{
        const angle=(2*u-1)*salon.arc;
        return V(salon.x+side*r*Math.cos(angle),salon.rug+y,salon.z+side*r*Math.sin(angle));
      });
      const profile=[arc(1.923,0),arc(1.923,.493),arc(2.56,.493),
        arc(2.622,1.054),arc(2.882,1.054),arc(2.882,0)];
      shape.strip(ink.black,profile,false);
      for(const i of [0,20])shape.cap(ink.black,profile.map(points=>points[i]));
    }
  });
}

// Straight sight lines are limited by the pavilion and the adjacent blocks.
// The public arcade, the gym cross aisle and the wardrobe have distinct exits.
function inRange({x,y,z}){
  if(y< -1.7||y>11.2||x< -46||x>27||z>23.76||z< -37)return false;
  if(z>16.05)return x> -12.17&&x<2.46;
  if(z>1.52&&x>11.01)return z>3.63&&z<10.15;
  if(z>1.52&&x< -30.5)return z>3.61&&z<9.31;
  return true;
}
// A walker crosses this outer band several seconds before the building
// comes into view. Build one local batch per step there. Direct spawns and
// teleports finish synchronously so a partially furnished room is never seen.
function approaching({x,y,z}){
  return y> -4&&y<13&&x> -51&&x<34&&z> -45&&z<29;
}
function* construct(world) {
  const house=new Group(),stage=new Group(),lounge=new Group();
  house.name='The Relay';house.position.copy(origin);house.add(stage,lounge);
  stage.name='The Relay · stage';lounge.name='The Relay · listening room';
  const surface=studioLight(world),patches=new Shop(false);
  const items=[];
  function add(node,name,reach,parent){
    node.name=name;parent.add(node);
    items.push({node,reach});
    return node;
  }
  function mesh(name,batch,reach,parent=house,material=surface){
    return add(new Mesh(batch.isBufferGeometry?batch:batch.build(),material),name,reach,parent);
  }
  function copies(name,batch,matrices,reach,parent=house,distant=null){
    const group=new InstancedMesh(batch.build(),surface,matrices.length);
    matrices.forEach((matrix,i)=>group.setMatrixAt(i,matrix));
    group.computeBoundingSphere();
    add(group,name,reach,parent);
    if(distant)items.at(-1).levels=[group.geometry,distant.build()];
    return group;
  }
  const shadow=(x,y,z,w,d,strength)=>patches.sheet(part('pupil',strength),1,1,(u,v)=>V(x+(u-.5)*2*w,y,z+(v-.5)*2*d));
  const set={mesh,copies,shadow,house,stage,salon:lounge,surface};
  yield;
  yield* hall(set);
  yield;
  furnishings(set);
  yield;
  controlDesk(set);
  yield;
  const beams=overhead(world,set);
  yield;
  const {trackCameras,vFov}=yield* cameras(set);
  yield;
  surface.uniforms.uFeed.value=exposeSet(stage,vFov);
  yield;
  listeningRoom(set);
  yield;
  const transport=audioGear(set);
  mesh('Local contact shadows',patches,33,house,contactLight());
  world.scene.add(house);
  // Draw-distance tests use each batch's own centre (including its outermost
  // instance). Pivoting parts are given enough slack for their bounded swing.
  for(const item of items){
    const {node}=item;
    const sphere=node.isInstancedMesh?node.boundingSphere:node.geometry.boundingSphere;
    item.centre=sphere.center.clone().add(node.position);
    item.radius=sphere.radius;
  }
  const {uBeacon}=world.lights.state;
  function show(eye,t) {
    const scale=Math.min(1,world.tuning.detail+.29);
    for(const {centre,radius,node,reach,levels} of items){
      const d2=centre.distanceToSquared(eye);
      node.visible=d2<(radius+reach*scale)**2;
      if(levels)node.geometry=levels[d2<(12.6*scale)**2?0:1];
    }
    beams.visible=beams.visible&&uBeacon.value.x>.001;
    lounge.visible=eye.z<16&&(eye.x<3||eye.z>3.63&&eye.z<10.15);
    if(lounge.visible)transport(t,uBeacon.value.w);
    if(eye.x> -25)trackCameras(t);
  }
  return {house,show};
}

export function broadcast(world){
  footprints(world);
  const eye=new Vector3();
  let local=null,builder=null;
  return {step(dt,t) {
    eye.subVectors(world.camera.position,origin);
    const visible=inRange(eye);
    if(!local){
      if(!visible&&!approaching(eye))return;
      builder??=construct(world);
      do {
        const batch=builder.next();
        if(batch.done){local=batch.value;builder=null;break}
      } while(visible);
      if(!local)return;
    }
    local.house.visible=visible;
    if(visible)local.show(eye,t);
  }};
}
