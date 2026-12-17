// The civic procession runs inside the Golden circuit. All distances are metres
// along the mean radius. Each pair walks a slightly different arc per circuit.
import {BoxGeometry,BufferGeometry,BufferAttribute,Frustum,Matrix4,Sphere,Vector3} from 'three';
import {clamp,smooth,TAU,vec} from './field.js';
import {frame} from './event-motion.js';
import {team} from './event-parade.js';
import {pageant} from './cavalcade-rigs.js';
import {coachmen} from './cavalcade-drivers.js';

// Start the middle and trailing teams opposite the reviewing stand as the
// first two firework phrases open. The walking lane never crosses a launch pad.
const COURSE={radius:38.31,stagger:.38,count:12,offset:-34.2,pace:4.68,rise:1.97,brake:4.23,
  lead:5.12,tail:1.24,side:1.5,stop:1.46,gap:2.23,entry:143,contact:14,sight:4.28};
const LENGTH=COURSE.radius*TAU;
const SPACING=LENGTH/COURSE.count;
const STAGGER=[0,-6.45,-12.07];
const AXLE=COURSE.lead+COURSE.tail;
const behind=(spot,current)=>spot-current-LENGTH*Math.floor((spot-current+LENGTH*.5)/LENGTH);
const frustum=new Frustum(),view=new Matrix4(),sight=new Sphere(new Vector3(),COURSE.sight);

// Wheels, body, pole and both traces belong to a single non-walkable hull.
// The narrow waist leaves breathing room beside the drawbar. Use the same
// collision query as gates, so a blocked team can still be walked around.
function guards(contact,count,origin) {
  const position=[],index=[];
  function pad(x,y,z,width,height,depth) {
    const box=new BoxGeometry(width,height,depth).translate(x,y,z);
    const offset=position.length/3;
    for(const n of box.index.array)index.push(n+offset);
    position.push(...box.attributes.position.array);
    box.dispose();
  }
  pad(-.086,.56,0,1.32,1.09,2.93);
  pad(.11,.919,0,2.57,1.65,2.21);
  pad(1.86,1.21,0,1.19,.949,1.53);
  for(const side of [-1,1])pad(3.31,.861,side*.642,2.16,1.671,.865);
  // The yoke and inside reins span both horses. A pedestrian approaching
  // head on must stop before the bridles, not squeeze into the harness.
  pad(4.48,1.558,0,1.182,1.43,1.874);
  const shape=new BufferGeometry().setIndex(index);
  shape.setAttribute('position',new BufferAttribute(new Float32Array(position),3));
  shape.computeBoundingBox();
  const row={key:'CeremonialTeam',motion:'HWCavalcade',n:count,placements:[],floor:true};
  for(let i=0;i<count;i++)row.placements.push(origin.x,origin.z,origin.y,0,1,1,1,0,0);
  contact.register(row,shape);
  for(const ref of row.contacts){ref.enabled=false;ref.body.trim=true}
  return row.contacts;
}

// Keep the formation recoverable after a crossing. A waiting pair raises its
// head, the followers compress into a safe queue, then resume in order.
function column(world,origin) {
  const entries=[];
  const arc=pos=>Math.atan2(pos.x-origin.x,pos.z-origin.z)*COURSE.radius;
  const radius=pos=>Math.hypot(pos.x-origin.x,pos.z-origin.z);
  for(let i=0;i<COURSE.count;i++) {
    const bank=i%STAGGER.length-1;
    const lane=COURSE.radius+COURSE.stagger*bank;
    const base=COURSE.offset+SPACING*i+STAGGER[bank+1];
    const basis=new Matrix4();
    const rig=team(world,basis,{...world.app.data.procession,radius:lane});
    const bones=rig.parts.flatMap(pair=>pair[1]);
    entries.push({i,base,lane,basis,rig,bones,spot:base,next:base,path:0,heading:0,speed:COURSE.pace,
      power:1,limit:Infinity,visible:false,detail:2});
  }
  function reset(){
    let shift=0;
    const hero=world.actor.pos;
    // A bookmark can be restored directly onto a lane. Seed an empty interval
    // around it before enabling the first body. Never rephase a live column.
    if(Math.abs(radius(hero)-COURSE.radius)<3.42){
      const near=arc(hero);
      for(const pair of entries){
        const along=behind(near,pair.base);
        if(along> -COURSE.tail-1.25&&along<COURSE.lead+1.25)shift=along+COURSE.tail+1.38;
      }
    }
    for(const pair of entries) {
      pair.spot=pair.next=pair.base+shift;
      pair.path=.483*pair.i;
      pair.speed=COURSE.pace;
    }
  }
  function yieldTo(pos,size) {
    if(!pos||Math.abs(pos.y-origin.y)>2.58)return;
    const distance=radius(pos);
    if(Math.abs(distance-COURSE.radius)>COURSE.stagger+COURSE.side+size)return;
    const spot=arc(pos);
    for(const pair of entries) {
      if(Math.abs(distance-pair.lane)>COURSE.side+size)continue;
      const ahead=behind(spot,pair.spot);
      if(ahead> -COURSE.tail-size)pair.limit=Math.min(pair.limit,Math.max(0,ahead-COURSE.lead-size));
    }
  }
  function advance(dt) {
    const {actor,ride,cast}=world;
    for(const pair of entries)pair.limit=Infinity;
    yieldTo(actor.pos,ride.active?1.92:.586);
    if(!ride.active)yieldTo(ride.location,1.92);
    for(const person of cast.people)if(person.rig?.model.visible)yieldTo(person.at,.756);
    for(let i=0;i<entries.length;i++) {
      const pair=entries[i],lead=entries[(i+1)%entries.length];
      const interval=lead.spot-pair.spot+(lead.i===0?LENGTH:0);
      const spacing=lead.base-pair.base+(lead.i===0?LENGTH:0);
      const target=COURSE.pace+clamp((interval-spacing)*.255,-.29,.85);
      const buffer=Math.max(0,interval-AXLE-COURSE.gap);
      const clear=Math.max(0,pair.limit-COURSE.stop);
      const allowed=Math.min(target,Math.sqrt(lead.speed**2+2*COURSE.brake*buffer),Math.sqrt(2*COURSE.brake*clear));
      const next=pair.speed+clamp(allowed-pair.speed,-COURSE.brake*dt,COURSE.rise*dt);
      // The direct bound catches a sudden cut-in, including during a long frame.
      const travel=Math.min(clear,buffer,(pair.speed+next)*.5*dt);
      pair.next=pair.spot+travel;
      pair.path+=travel*pair.lane/COURSE.radius;
      pair.speed=travel>=Math.min(clear,buffer)?0:next;
    }
    for(const pair of entries)pair.spot=pair.next;
  }
  return {entries,advance,reset};
}

export function cavalcade(world) {
  const {actor,scenery,scene,camera,tuning}=world;
  const origin=vec(world.app.data.procession.center);
  const parade=column(world,origin);
  const {entries}=parade;
  let rails,paint,drivers,active=false;
  function hide() {
    if(!active)return;
    for(const ref of rails)ref.enabled=false;
    paint.hide();drivers.hide();active=false;
  }
  function reset(){
    hide();
    parade.reset();
  }
  function step(dt,t) {
    if(actor.pos.distanceToSquared(origin)>COURSE.entry**2||!scenery.moving.has('HWTeamCab')){hide();return}
    if(!paint) {
      paint=pageant(scenery,scene,entries);
      drivers=coachmen(world,entries);
      rails=guards(scenery.contact,entries.length,origin);
    }
    if(!active){parade.reset();active=true}
    if(world.frozen&&dt===0) {
      parade.reset();
      for(const pair of entries) {
        pair.spot+=t*COURSE.pace;
        pair.path+=t*COURSE.pace*pair.lane/COURSE.radius;
      }
    } else if(dt>0)parade.advance(dt);
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    paint.begin();drivers.begin();
    for(const pair of entries) {
      const heading=-pair.spot/COURSE.radius;
      pair.heading=heading;
      const cab=pair.rig.cab;
      cab.set(origin.x-Math.sin(heading)*pair.lane,origin.y,origin.z+Math.cos(heading)*pair.lane);
      const guard=rails[pair.i];
      guard.enabled=actor.pos.distanceToSquared(cab)<COURSE.contact**2;
      const center=sight.center.set(1.94,1.14,0);
      frame(pair.basis,cab.x,cab.z,cab.y,heading);
      center.applyMatrix4(pair.basis);
      if(guard.enabled)scenery.contact.update(guard,pair.basis);
      const distance=camera.position.distanceTo(center);
      pair.visible=distance<86+54*tuning.detail&&frustum.intersectsSphere(sight);
      if(!pair.visible)continue;
      pair.detail=distance<10.54*tuning.detail?0:distance<31.6*tuning.detail?1:2;
      pair.power=smooth(pair.speed,0,COURSE.pace);
      pair.rig.pose(heading,pair.path,pair.power,t+pair.i*.51);
      paint.record(pair);
      drivers.record(pair,t,dt);
    }
    paint.end(tuning.shadows);drivers.end();
  }
  const result={step,reset};
  if(import.meta.env.MODE==='studio-qa')result.entries=entries;
  return result;
}
