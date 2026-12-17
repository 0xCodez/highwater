import {angleGap,clamp,DEG,ease,range,smooth} from './field.js';
import {command,face,steer} from './event-motion.js';
import {markPlace} from './save.js';
import {docks,JOB,PIER,pier} from './marine-pier.js';
import {navigation} from './marine-navigation.js';
import {launch} from './marine-launch.js';
import {pilot} from './marine-pilot.js';
import {wake} from './marine-wake.js';
import {motor} from './marine-motor.js';

const TIMELINE={board:.971,stepOff:.817,approach:18,impact:1.19,help:6.1};
const SHORT_WALK={gate:.97,turn:.58,pace:.852,finish:.289};
const near=(pos,dock)=>range(pos,dock.gate,1)<6.56;
const closest=pos=>pos.x<362?docks[0]:docks[1];
const deck=(pos,dock)=>Math.abs(pos.y-PIER.level)<.22&&Math.abs(pos.x-dock.x)<2.62&&pos.z>=12.88&&pos.z<15.84;
const onLaunch=(actor,dock)=>actor.floor==='MailLaunch'&&range(actor.pos,dock.x,dock.z)<3.55;

export function marine(world,api) {
  const {actor}=world;
  const passage=navigation(actor.contact);
  const {boat}=passage;
  const piers=docks.map(dock=>pier(world,dock));
  const craft=launch(world);
  const helm=pilot(world,boat,craft.transform);
  const wash=wake(world),engine=motor(world);
  const touch=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0;
  const service={kind:'marine',name:'Tern',shelter:0,camera:helm.camera,commands:controls,
    get speed(){return boat.speed},get heading(){return boat.yaw},get distance(){return boat.path},
    get destination(){return boat.target.name},get auto(){return boat.auto},get mooring(){return !!boat.mooring}};
  const aboard=()=>api.vehicle===service;
  let approach=null,elapsed=0,departure=0,lastImpact=-Infinity,paid=false;
  let previousGuide=null,marker=null;
  world.marine={docks:docks.map(({name,at})=>({name,at:[...at]}))};

  // Opt-in walk from either map landing. Use the normal keys -> Traveller
  // -> Contact path, including all stair treads, footfalls and recovery
  // anchors. A stick movement, combat or another activity ends the walk.
  function follow(dock,up=false) {
    const stops=[];
    const {pos}=actor;
    if(up)stops.push([dock.gate,PIER.land],[dock.gate,SHORT_WALK.gate],[dock.gate+dock.dir*3,0]);
    else {
      if(pos.z<3.6)stops.push([dock.gate,SHORT_WALK.gate]);
      stops.push([dock.gate,PIER.land],[dock.x,PIER.land],[dock.x,dock.at[1]]);
    }
    approach={stops,age:0,up,finish:up?dock.yaw+Math.PI:Math.PI/2};
    world.keys.input.auto=false;
    actor.inspect=false;
  }
  function walk(dt) {
    const input=world.keys.input;
    if(api.vehicle||world.combat?.active||world.watch?.active||world.ride?.active||
        actor.swimming||Math.hypot(input.right,input.forward)>.1||!actor.grounded||
        (approach.age+=dt)>TIMELINE.approach) {
      approach=null;return;
    }
    const {pos}=actor;
    const {stops}=approach;
    const [x,z]=stops[0];
    const gap=range(pos,x,z);
    const heading=Math.atan2(z-pos.z,x-pos.x);
    const delta=angleGap(actor.heading,heading);
    const speed=SHORT_WALK.pace*clamp(gap/.95);
    input.fast=true;
    input.forward=Math.cos(delta)*speed;input.right=Math.sin(delta)*speed;
    actor.direction+=angleGap(actor.direction,heading)*(1-Math.exp(-dt*7.43));
    actor.pitch=ease(actor.pitch,(approach.up?-6:pos.y>1?-21:-11)*DEG,4,dt);
    if(gap<(stops.length===1?SHORT_WALK.finish:SHORT_WALK.turn)) {
      stops.shift();
      if(stops.length)return;
      actor.direction=approach.finish;
      actor.pitch=(approach.up?-6:-12)*DEG;
      approach=null;
      input.forward=input.right=0;
    }
  }
  function commands() {
    if(!actor.grounded||actor.wet||world.watch?.active)return;
    if(approach)return [command('Stop walking',()=>{approach=null},true)];
    const dock=closest(actor.pos);
    if(deck(actor.pos,dock)||onLaunch(actor,dock)) {
      const options=[command('Board mail launch',()=>board(dock))];
      if(!onLaunch(actor,dock))options.push(command('Walk to bridge',()=>follow(dock,true),true));
      return options;
    }
    const {pos}=actor;
    if(pos.y>7.34&&pos.y<8.75&&near(pos,dock)&&
      (pos.z> -3.18&&pos.z<3.21||Math.abs(pos.x-dock.gate)<1.1&&pos.z<7.93))
      return [command('Walk to ferry',()=>follow(dock),true)];
  }
  function board(dock) {
    if(!(deck(actor.pos,dock)||onLaunch(actor,dock))||!actor.grounded||actor.wet||
      world.watch?.active||!api.board(service,false))return;
    passage.park(dock);
    approach=null;elapsed=departure=0;paid=false;
    helm.begin();
    face(actor,dock.yaw,-15);
    actor.direction=actor.heading=dock.yaw-dock.dir*12*DEG;
    previousGuide=world.guide;
    const {x,z,id,name}=boat.target;
    marker={x,z,id,name};
    world.guide=marker;
    api.cue('Wood1',.52);
    const help=touch?'Use the left stick to steer. Pull back to reverse or tap Sail for automatic steering.':
      'W / S throttle and reverse   ·   A / D steer   ·   V view   ·   X autopilot';
    world.say(JOB.title+'   ·   '+JOB.coins+' coins',help,TIMELINE.help);
  }
  function clearGuide() {
    if(marker&&world.guide===marker)world.guide=previousGuide;
    previousGuide=marker=null;
  }
  function controls() {
    if(boat.mooring||boat.moored)return [];
    const options=[];
    const dock=closest(boat);
    if(passage.reachable(dock)) {
      options.push(command('Moor at '+dock.name,()=>passage.moor(dock)));
      if(dock===boat.target&&!boat.auto)return options;
    }
    const label=boat.auto?'Take helm':'Sail to '+boat.target.name;
    options.push(command(label,()=>{
      world.keys.input.auto=false;
      passage.toggle();
      if(world.speech?.name.startsWith(JOB.title))world.speech=null;
    },true));
    return options;
  }
  function land() {
    const dock=boat.moored;
    if(!aboard()||!dock)return;
    const complete=!world.frozen&&!paid&&passage.delivered();
    paid=true;
    engine.stop();helm.reset();clearGuide();
    world.keys.clear();
    world.keys.input.forward=world.keys.input.right=0;
    api.leave(dock.at,-12);
    world.point=world.app.activePlace=dock.id;
    if(world.speech?.name.startsWith(JOB.title))world.speech=null;
    if(!world.frozen) {
      markPlace(dock.id);
      if(complete)world.life?.earn(JOB.coins,'Lake crossing');
      world.store();
    }
    passage.park(dock);
    api.cue('Wood2',.53);
  }
  function underway(dt,t) {
    elapsed+=dt;
    if((actor.first||Math.abs(boat.speed)>1.87)&&world.speech?.name.startsWith(JOB.title))world.speech=null;
    if(boat.moored)departure+=dt;
    else if(elapsed>TIMELINE.board) {
      const before=boat.speed;
      const result=passage.step(Math.min(dt,elapsed-TIMELINE.board),world.keys.input);
      if(result==='landed')api.cue('Mechanism',.42);
      else if(result==='blocked')world.say(JOB.title,'Steer clear of the bank and try again.',3.13);
      if(boat.obstruction&&Math.abs(before)>1.7&&t-lastImpact>TIMELINE.impact) {
        lastImpact=t;
        api.cue('Wood3',.58);
      }
    }
    craft.update(boat,t,true);
    steer(actor,actor.yaw+angleGap(actor.yaw,boat.yaw));
    helm.step(dt,smooth(elapsed/TIMELINE.board),smooth(departure/TIMELINE.stepOff));
    if(departure>=TIMELINE.stepOff)land();
  }
  function step(dt,t) {
    helm.release();
    if(approach)walk(dt);
    if(aboard())underway(dt,t);
    else {
      // A single local service is available from either shore. Only recall
      // the empty launch when its previous berth is out of sight.
      const dock=closest(actor.pos);
      if(boat.origin!==dock&&range(actor.pos,boat.x,boat.z)>138&&range(actor.pos,dock.x,dock.z)<44)
        passage.park(dock);
      craft.update(boat,t,false);
    }
    for(const update of piers)update(actor.pos);
    engine.update(boat,aboard()&&!boat.moored);
    wash.update(boat,t,aboard()||range(actor.pos,boat.x,boat.z)<48);
  }
  function after() {
    if(aboard())helm.after();
  }
  function reset() {
    helm.reset();wash.reset();engine.stop();clearGuide();
    passage.park(closest(actor.pos));
    approach=null;paid=false;departure=elapsed=0;lastImpact=-Infinity;
    craft.update(boat,world.t,false);
  }
  return {commands,step,after,reset};
}
