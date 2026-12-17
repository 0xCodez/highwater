// The Relay · room 16. Register only lightweight collision proxies on load.
// Geometry, lettering and lighting are created on the first local approach.
import {Box3,Frustum,Group,Matrix4,Vector2,Vector3} from 'three';
import {Hull} from './city-structure.js';
import {HALL,RIG,TREAD,STALLS,SIGN,BAR,Joinery,datum} from './gym-kit.js';
import {dressHall} from './gym-hall.js';
import {outfit} from './gym-equipment.js';
import {apparatus,suspension} from './gym-rig.js';
import {finishes} from './gym-finish.js';
import {treadPrint} from './gym-prints.js';

// Each row is exclusive to athletics() in walk/forum.js. Keep the pavilion,
// portal, baffles and original walkable mat, including their contact bodies.
export function gymRow(row){
  return row.key!=='RelayTrack'&&row.key!=='RelayWallBars'&&row.key!=='RelayExerciseTiles'&&
    row.key!=='RelayMovementEquipment';
}

function fixtures(scenery) {
  const hull=new Hull(scenery,datum(),'MovementFurniture');
  for(const [key,box] of Object.entries(TREAD)) {
    if(key==='deck')continue;
    hull.box(...box,key==='bench'?'Oak':key==='saddle'?'Cloth':'Metal');
  }
  const [x,,z]=TREAD.weights;
  hull.box(x,BAR.height,z-.008,2*BAR.half,.061,.061,'Metal');
  for(const side of [-1,1]){
    const mid=x+side*(BAR.sleeve+1.5*BAR.plate);
    hull.box(mid,BAR.height,z-.008,3*BAR.plate,2*BAR.radius,2*BAR.radius,'Metal');
    hull.box(x+side*BAR.bracket,1.219,z+.081,.115,.341,.212,'Metal');
  }
  for(const [mid,count] of STALLS)hull.box(mid,1.613,6.838,1.023*count+.112,3.166,.268);
  hull.box(8.55,1.989,0,.872,.115,.861);
  for(const pz of [-6.86,4.038,6.91])hull.box(-9.258,1.785,pz,.207,3.565,.249,'Metal');
  hull.box(-8.459,1.651,-5.943,.422,.844,.446,'Metal');
  hull.box(9.34,1.716,0,.454,3.435,14.169,'Metal');
  hull.box(8.479,3.522,0,1.919,.248,14.179,'Metal');
  hull.box(7.548,4.151,0,.106,1.112,14.129,'Glass');
  hull.box(0,SIGN.y,6.972,SIGN.width,SIGN.height,.181,'Metal');
  hull.attach();
}

function swing(age){
  return age>=0&&age<6?.069*Math.sin(2.067*age)*Math.exp(-.757*age):0;
}
function assemble(world,pose){
  const group=new Group(),cache=new Map(),basis=datum();
  group.name='Movement hall';
  const print=treadPrint(world.small);
  const room={print,frame:new Joinery(cache),floor:new Joinery(cache),glass:new Joinery(cache),detail:new Joinery(cache)};
  dressHall(room);outfit(room);apparatus(room);
  const finish=finishes(world,pose,print);
  const detail=room.detail.model(finish.opaque,basis,'Movement hall · hardware',true);
  group.add(room.floor.model(finish.floor,basis,'Movement hall · sprung court',true),
    room.frame.model(finish.opaque,basis,'Movement hall · training floor',true),
    detail,room.glass.model(finish.glass,basis,'Movement hall · gallery',true));
  group.matrixAutoUpdate=false;
  world.scene.add(group);
  const {uBrix,uHands,uTraining}=finish.uniforms;
  const rivals=world.scene.getObjectByName('Signal trials');
  const jumps=new Vector2(-20,-20);
  let brix=null;
  function animate(t,x,z){
    // The agent enters lazily and can disappear during the Kestrel trial.
    if(!brix?.visible)brix=rivals?.children.find(o=>o.visible&&o.name==='Challenger · Brix');
    if(brix){
      const p=brix.position;
      uBrix.value.set(p.x-HALL.x,p.y-HALL.y,p.z-HALL.z,1);
    } else uBrix.value.w=0;
    uTraining.value=world.combat.active?1:0;
    if(world.actor.landed>0&&Math.abs(z-RIG.z)<.89&&Math.abs(Math.abs(x)-RIG.anchor)<.867)
      jumps.setComponent(x>0?1:0,t);
    uHands.value.set(swing(t-jumps.x),swing(t-jumps.y));
  }
  return {group,detail,animate};
}

const CULL={radius:32,near:18.75,top:6.92,base:-1.62};
function portal(x1,z1,x2,z2,height){
  return new Box3(new Vector3(HALL.x+x1,HALL.y-.08,HALL.z+z1),
    new Vector3(HALL.x+x2,HALL.y+height,HALL.z+z2));
}
export function gym(world){
  const {scenery,camera,actor}=world;
  fixtures(scenery);
  const pads=suspension(world);
  const aisle=portal(-9.65,-3.975,-9.22,1.081,4.879);
  const entry=portal(-9.48,-7.325,9.48,-6.895,6.307);
  const projection=new Matrix4(),frustum=new Frustum();
  function viewThrough(opening){
    // Traveller.compose already updated both camera matrices this frame.
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    return frustum.setFromProjectionMatrix(projection).intersectsBox(opening);
  }
  let room=null,mat=null,seenRows=0;
  function step(dt,t){
    const eye=camera.position;
    const x=eye.x-HALL.x,y=eye.y-HALL.y,z=eye.z-HALL.z;
    const d2=x*x+z*z;
    // Sight lines are confined to the open colonnade and to the side aisle.
    // In particular the balcony cannot be seen through its solid rear wall.
    const possible=d2<CULL.radius*CULL.radius&&y>CULL.base&&y<CULL.top&&
      x<9.81&&z<7.618&&(z<HALL.front?viewThrough(entry):x>HALL.west||viewThrough(aisle));
    if(!possible){
      if(room?.group.visible){
        room.group.visible=false;
        if(mat)mat.disabled=false;
        pads.reset();
      }
      return;
    }
    room??=assemble(world,pads.pose);
    room.group.visible=true;
    room.detail.visible=d2<CULL.near*CULL.near;
    // Resolve the original body only on approach. A streaming client can
    // begin in the west before the decorative Relay bank has been decoded.
    if(!mat&&scenery.rows.length!==seenRows){
      seenRows=scenery.rows.length;
      mat=scenery.rows.find(row=>row.key==='RelayMovementHall');
    }
    if(mat)mat.disabled=true;
    const ax=actor.pos.x-HALL.x,az=actor.pos.z-HALL.z;
    pads.step(dt,t,ax,az);
    room.animate(t,ax,az);
  }
  return {step};
}
