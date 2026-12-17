import {Group,Frustum,Matrix4,Sphere,Vector3} from 'three';
import {smooth} from './field.js';
import {foundry} from './beacon-craft.js';
import {mantle} from './beacon-mantle.js';
import {coronet,SOLAR} from './beacon-crown.js';
import {streams} from './beacon-flight.js';

// Replace the suspended triangles, preserving the five original petals,
// chimes, walkable stair mesh and every moving plate.
export function beaconRow(row) {
  return row.key!=='CalderPollen';
}

// Seconds after a plate strike or after the first clear view of the court.
const SHOW={
  lift:1.05,crest:1.72,fade:5.30,closed:7.2,repeat:24,
  arrival:81,reach:224,below:3
};
export function beacon(world) {
  const {x,y:z,floor}=world.app.data.arena;
  const root=new Group();
  root.name='Calder · solar crown';
  root.position.set(x,floor,z);
  root.visible=false;
  world.scene.add(root);
  const frame=new Frustum(),projection=new Matrix4();
  const court=new Sphere(new Vector3(x,floor+10,z),15.8);
  const sweep=new Sphere(new Vector3(x,floor+9,z),34.43);
  const apex=new Sphere(new Vector3(x,floor+14,z),7);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let start=-Infinity,hold=0,shop,move,light,built=false;
  let azimuth=0,aim=0,lastAim=0,gate=0,arc=0,lastArc=0;
  function age(t=world.t){return t-start}
  function ignite(t=world.t) {
    if(!Number.isFinite(t))return;
    // Ringing a second time must wind down the existing pose smoothly.
    hold=t===world.t&&shop&&age(t)<SHOW.closed?shop.signal.y:0;
    // Turn the two-sided rosette toward the triggering disc, never the
    // viewer. The player can circle the mechanism without it following.
    const dx=world.actor.pos.x-x,dz=world.actor.pos.z-z;
    const plate=dx*dx+dz*dz;
    const bearing=Math.atan2(dx,dz);
    const face=Math.atan2(Math.sin(2*bearing),Math.cos(2*bearing))*.5;
    lastAim=hold>0?aim:0;
    const rang=plate>19**2&&plate<46**2;
    azimuth=rang?face*smooth(Math.abs(face),.17,.52):0;
    // Set the nearest gap between stamens over the active approach.
    // The first launch plate already frames the iris and stays on detent.
    const phase=5*Math.atan2(dx,-dz);
    const offset=Math.atan2(Math.sin(phase),Math.cos(phase))/5;
    lastArc=hold>0?arc:0;
    gate=rang?offset*smooth(Math.abs(offset),.104,.323):0;
    start=t;
  }
  function reset(){start=-Infinity;hold=aim=azimuth=lastAim=gate=arc=lastArc=0;root.visible=false}
  function step(dt,t) {
    const {camera}=world;
    const p=camera.position;
    const distance=(p.x-x)**2+(p.z-z)**2+(p.y-floor)**2;
    if(distance>SHOW.reach**2||p.y<floor-SHOW.below) {root.visible=false;return}
    frame.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const near=distance<SHOW.arrival**2;
    const visible=frame.intersectsSphere(age(t)<5.66?sweep:near?court:apex);
    if(!visible){root.visible=false;return}
    if(near&&age(t)>=SHOW.repeat&&frame.intersectsSphere(apex))ignite(t);
    if(!shop) {
      shop=foundry(world,root);
      move=coronet(shop);
      light=streams(world,root,shop);
    }
    if(!built)built=mantle(world,shop);
    const elapsed=age(t);
    const rise=smooth(elapsed,SHOW.lift,SHOW.crest)*(1-smooth(elapsed,SHOW.fade,SHOW.closed));
    const opened=Math.max(rise,hold*(1-smooth(elapsed,0,.938)));
    const spark=smooth(elapsed,1.446,SHOW.crest)*(1-smooth(elapsed,1.784,2.681));
    const lift=SOLAR.height+SOLAR.rise*opened;
    const full=world.tuning.level>=2;
    shop.signal.set(Math.min(12,elapsed),opened,spark,lift);
    shop.select(Math.sqrt(distance),full);
    const turn=smooth(elapsed,.22,1.608)*(1-smooth(elapsed,SHOW.fade,SHOW.closed));
    aim=azimuth*turn+lastAim*(1-smooth(elapsed,0,.938));
    arc=gate*turn+lastArc*(1-smooth(elapsed,0,.938));
    move(t,opened*.447,opened,lift,reduced?.matches,aim,arc);
    light(elapsed,full,reduced?.matches,arc);
    root.visible=true;
  }
  return {step,ignite,age,reset};
}
