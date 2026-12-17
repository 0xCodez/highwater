import {CylinderGeometry,Frustum,Group,Matrix4,Sphere} from 'three';
import {BOTH,workshop} from './event-workshop.js';
import {smooth} from './field.js';
import {blocks,model} from './hoist-shapes.js';
import {lining} from './hoist-lining.js';
import {registry} from './hoist-type.js';
import {plate,collar,plateFittings,returnCover} from './hoist-disc.js';
import {throat,chamber,fasteners} from './hoist-bays.js';

const RANGE={plate:18,fine:7,collar:9,mouth:24,chamber:15,pressure:6};
const CHIME={speed:12,return:.97,rise:.093,turn:.122};
const PLATE_HEIGHT=.267;
const ORBIT={edge:32,below:15.2};
const near=(x,z,places)=>{
  for(let offset=0;offset<places.length;offset+=9)
    if(Math.abs(x-places[offset])<.01&&Math.abs(z-places[offset+1])<.01)return true;
  return false;
};

// Discover the two open bores from the gate placements, independent of
// numbering. Only the offset of TransferDisc is read back each frame.
function readBays(world,row) {
  const walls=world.scenery.rows.find(item=>item.key==='ChamberGate').placements;
  const {underground,pads}=world.app.data;
  return Array.from({length:row.n},(_,index)=>{
    const pose=new Matrix4().fromArray(row.initial,index*16);
    const {elements:m}=pose;
    const x=m[12],base=m[13],z=m[14],service=index===pads.length;
    const floor=underground.floor;
    const hasWalls=service||near(x,z,walls);
    const hall=pose.clone().setPosition(x,floor,z);
    return {x,z,base,floor,service,index,pose,hall,hasWalls,cos:m[0],sin:m[2],theta:row.placements[index*9+3]};
  });
}

function floorContacts(world,bays) {
  const landing=new CylinderGeometry(.83,.83,.016,24,1,false);
  const placements=[],solids=[];
  for(const {x,z,cos,sin,theta,hasWalls,floor} of bays) {
    placements.push([x,z,floor+.003,0,1,1,1,0,0]);
    const box=(u,v,h,w,d,rise)=>{
      solids.push([x+cos*u-sin*v,z+sin*u+cos*v,h+floor,theta,w,d,rise,0,0]);
    };
    box(-1.015,0,2.91,.239,.847,.582);
    if(!hasWalls)continue;
    box(.945,0,1.586,.115,.532,1.599);
    for(const side of BOTH)box(-.683,.794*side,1.511,.281,.218,3.016);
  }
  blocks(world,'LowerPlateReturn',placements,'',landing);
  blocks(world,'ChamberGateFittings',solids);
}

// Build each LOD only on first approach, then compact the visible bays
// into its instance buffer. Stationary views upload no matrices.
function banks(world,root,capacity) {
  const groups=[];
  function batch(name,build) {
    const variants=[null,null];
    return (bay,transform,animated=false)=>{
      const key=+bay.service;
      let bank=variants[key];
      if(!bank) {
        const parts=workshop(world);
        build(parts,bay.service);
        const mesh=model(parts,(bay.service?'blue ':'')+name,root,bay.service?1:capacity);
        mesh.frustumCulled=false;
        bank=variants[key]={mesh,keys:new Int16Array(capacity).fill(-1),count:0,dirty:false};
        groups.push(bank);
      }
      const slot=bank.count++;
      if(animated||bank.keys[slot]!==bay.index) {
        bank.mesh.setMatrixAt(slot,transform);
        bank.keys[slot]=animated?-1:bay.index;
        bank.dirty=true;
      }
    };
  }
  function finish() {
    for(const bank of groups) {
      bank.mesh.count=bank.count;
      bank.mesh.visible=bank.count>0;
      if(bank.dirty)bank.mesh.instanceMatrix.needsUpdate=true;
      bank.dirty=false;bank.count=0;
    }
  }
  return {batch,finish};
}

function circuit(world,root) {
  const row=world.scenery.moving.get('HWAperture')[0];
  const bays=readBays(world,row);
  floorContacts(world,bays);
  const print=registry(root,bays);
  const inside=lining(world,print.atlas);
  const {batch,finish}=banks(world,root,bays.length);
  const disc=batch('resonator tongues',plate);
  const detail=batch('spring contacts',plateFittings);
  const seal=batch('latch ring',collar);
  const cover=batch('landing cover',returnCover);
  const entrance=batch('bore headers',throat);
  const gate=batch('pressure door liners',chamber);
  const handles=batch('rails and hinges',fasteners);
  const wave=world.lights.state.uWave.value;
  const {camera}=world,projection=new Matrix4(),frustum=new Frustum(),sphere=new Sphere();
  const deck=new Matrix4(),twist=new Matrix4();
  function visible(x,y,z,radius) {
    sphere.center.set(x,y,z);sphere.radius=radius;
    return frustum.intersectsSphere(sphere);
  }
  return eye=>{
    const enclosed=inside(eye);
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const bay of bays) {
      const {x,z,base,floor,index,pose,hall,service,hasWalls}=bay;
      const dx=x-eye.x,dz=z-eye.z,plan=dx*dx+dz*dz;
      if(plan>RANGE.mouth**2||(enclosed&&plan>1.8))continue;
      const height=row.source[index*16+13];
      const moving=Math.abs(base-height)>.0001;
      if(eye.y>floor+1&&eye.y>base-.76&&plan+(eye.y-base)**2<RANGE.collar**2&&visible(x,base+.21,z,1.23))
        seal(bay,pose);
      const d2=plan+(height+PLATE_HEIGHT-eye.y)**2;
      if(eye.y>height+.136&&d2<RANGE.plate**2&&visible(x,height+PLATE_HEIGHT,z,.913)) {
        // A struck plate twists against its return springs. The bell wave
        // is the single clock for both chimes and the mechanical response.
        const age=wave.w&&!service?wave.z-Math.hypot(wave.x-x,wave.y-z)/CHIME.speed:-1;
        const amplitude=smooth(age,0,CHIME.rise)*(1-smooth(age,CHIME.rise,CHIME.return));
        const angle=amplitude*CHIME.turn*Math.cos(13*age);
        deck.fromArray(row.source,index*16);
        if(amplitude)deck.multiply(twist.makeRotationY(angle));
        disc(bay,deck,moving||amplitude>0);
        if(d2<RANGE.fine**2)detail(bay,deck,moving||amplitude>0);
        print.show(bay.medallion,height);
      }
      if(enclosed||eye.y>floor+ORBIT.below)continue;
      if(visible(x,floor+3.149,z,service?1.76:1.276)) {
        entrance(bay,hall);
        print.show(bay.header);
      }
      if(hasWalls&&plan<RANGE.chamber**2&&visible(x,floor+1.468,z,1.928)) {
        gate(bay,hall);
        print.show(bay.consoleType);
        if(plan<RANGE.pressure**2)handles(bay,hall);
      }
      if(height>floor+.106&&plan<RANGE.chamber**2&&visible(x,floor,z,.89)) {
        cover(bay,hall);
        print.show(bay.floorType);
      }
    }
    finish();print.finish();
  };
}

export function launchRing(world) {
  const {arena,underground}=world.app.data;
  const [hx,hz,sky]=underground.hatch;
  const root=new Group();
  root.name='Hoist · launch network';
  root.visible=false;world.scene.add(root);
  const span=arena.launch+ORBIT.edge;
  let update;
  return eye=>{
    root.visible=eye.x>hx-ORBIT.edge&&eye.x<arena.x+span&&eye.z>hz-ORBIT.edge&&
      eye.z<arena.y+span&&eye.y<sky+ORBIT.edge&&eye.y>underground.floor-4;
    if(!root.visible)return;
    update??=circuit(world,root);
    update(eye);
  };
}
