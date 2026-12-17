// Retain the original dry deck, wall contacts, bores and moving mechanism.
// Only the two non-solid fit-out rows are replaced in their entirety.
import {PASSAGE,pose,fabrication,solids} from './machinehall-fit.js';
import {machinePrint} from './machinehall-print.js';
import {chamber} from './machinehall-chamber.js';
import {racks} from './machinehall-racks.js';
import {service} from './machinehall-service.js';
import {benches} from './machinehall-benches.js';

export function machinehallRow(row) {
  return row.key!=='ControlModule'&&row.key!=='Ducts';
}

export function machinehall(world) {
  const {arena,underground}=world.app.data;
  const root=pose(arena.x,arena.y,underground.floor);
  const tunnel=pose(0,0,0,PASSAGE);
  const contact=solids(world);
  const deferred=[];
  const plan={
    batch(...args){deferred.push(factory=>factory.batch(...args))},
    extra(init){deferred.push(init)},
    block(key,local,...args){contact.block(key,root.clone().multiply(local),...args)}
  };
  racks(plan,tunnel);
  service(plan,world,tunnel);
  benches(plan,tunnel);
  chamber(plan,world,tunnel);
  contact.register();
  let factory,built=0,ready=false;
  function assemble(limit) {
    factory??=fabrication(world,machinePrint(world),root);
    const end=Math.min(deferred.length,built+limit);
    while(built<end)deferred[built++](factory);
    if(built===deferred.length){
      deferred.length=0;
      factory.finish();
      ready=true;
    }
  }
  function step(dt,t) {
    const {camera}=world;
    const {x,y,z}=camera.position;
    const undergroundView=y<underground.floor+15.48&&x>arena.x-72&&x<arena.x+47&&z>arena.y-72&&z<arena.y+47;
    // Begin assembling behind the opaque lift lining. Direct map arrivals
    // and the skip action still have all geometry on their first frame.
    if(!undergroundView) {
      if(!ready&&world.events?.vehicle?.name==='Plate lift')assemble(1);
      if(factory)factory.root.visible=false;
      return;
    }
    if(!ready)assemble(Infinity);
    factory.root.visible=true;
    factory.step(camera,t);
  }
  return {step};
}
