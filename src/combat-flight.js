import {Vector3} from 'three';
import {clamp,ease,range,bearing,smooth,angleGap} from './field.js';
import {automaton} from './combat-cast.js';
import {telegraph,TINT} from './combat-fx.js';
import {species} from './combat-profile.js';

const TIMING={entry:.66,first:.789,stagger:.654,rise:.53,impact:.34,dive:.271,bolt:.435,recall:1.38,collapse:.431};
const FORMATION={single:.343,pair:.455,three:.636,bob:.082,hover:3.05,room:3.24};
const FLOOR={rise:.765,drop:1.14,gradient:1.4};
const PULSE={phase:.56,reach:5.82,charge:1.09,duration:1.06,clearance:.239,width:.191};
const goal=new Vector3(),slopeSample=new Vector3();

function floorHeight(contact,at,reference) {
  return contact.ground(at.x,at.z,reference,FLOOR.rise,FLOOR.drop)??reference;
}

// Actors have their own state machine and independent rotors. Flight paths
// stay in the forward hemisphere, so a newcomer can play without a mouse.
export function pilot(world,fx,cue,hit,scene,announce) {
  const {actor}=world;
  const centre=new Vector3();
  const plane=automaton(world);
  scene.add(plane.model);
  const warning=telegraph(scene);
  const contact=actor.contact;
  const enemy={collider:plane.model,alive:false,at:new Vector3(),mark:new Vector3(),origin:new Vector3(),
    type:null,id:'',mode:'off',life:0,guard:0,phase:0,opening:0,flinch:0,stun:0,
    charge:0,impact:0,dive:0,angle:0,kind:'dive',slope:0,radius:0,heading:0,
    until:Infinity,pulse:0,charged:false,crossed:false};
  let floor=0,clock=0,startAngle=0,alternation=0,rounds=0,order=0,flightId=0;
  let positionLimit=0,collapse=0;
  function constrain() {
    const d=range(enemy.at,centre.x,centre.z);
    if(d>positionLimit) {
      const r=positionLimit/d;
      enemy.at.x=centre.x+(enemy.at.x-centre.x)*r;
      enemy.at.z=centre.z+(enemy.at.z-centre.z)*r;
    }
  }
  function spread(type) {
    const narrow=clamp((1-world.camera.aspect)/.54);
    const portrait=1-narrow*(type.shoots||type.boss?.48:.246);
    return portrait*(actor.first?.73:1);
  }
  function stage(id,index,formation,site,wave) {
    const type=species[id];
    collapse=0;
    flightId++;
    plane.show(id);
    const side=index-(formation-1)*.5;
    order=side;
    const opening=actor.heading;
    startAngle=opening+spread(type)*(formation===1?FORMATION.single:side*(formation>2?.48:.85));
    centre.set(site.at[0],site.at[3],site.at[1]);
    positionLimit=site.id===16?FORMATION.room:site.radius;
    enemy.at.set(actor.pos.x+Math.cos(startAngle)*site.depth,actor.pos.y,
      actor.pos.z+Math.sin(startAngle)*site.depth);
    constrain();
    floor=contact.ground(enemy.at.x,enemy.at.z,actor.pos.y,1.58,2.28)??actor.pos.y;
    enemy.at.y=floor+type.height+.84;
    Object.assign(enemy,{alive:true,id,type,mode:'entry',life:type.life,guard:type.guard,
      phase:index*2.471+wave*.97,opening:0,flinch:0,charge:0,stun:0,impact:0,dive:0,
      until:Infinity,pulse:0,charged:false,crossed:false,
      heading:bearing(enemy.at,actor.pos),angle:startAngle,kind:type.shoots?'shot':'dive'});
    alternation=side===0?1:Math.sign(side);
    rounds=0;clock=TIMING.first+index*TIMING.stagger;
    plane.motion(enemy,world.t);
  }
  function breakApart() {
    enemy.alive=false;enemy.mode='down';enemy.until=Infinity;
    enemy.flinch=1;enemy.charge=enemy.dive=0;
    warning.pivot.visible=false;
    collapse=TIMING.collapse;
  }
  function settle(dt,t) {
    if(collapse<=0)return;
    collapse=Math.max(0,collapse-dt);
    if(collapse===0){hide();return}
    enemy.flinch=Math.max(0,enemy.flinch-dt*5.26);
    plane.motion(enemy,t);
    plane.release(1-collapse/TIMING.collapse);
  }
  function hide() {
    collapse=0;enemy.alive=false;
    plane.model.visible=false;
    warning.pivot.visible=false;
    enemy.mode='off';enemy.until=Infinity;
  }
  function mark(pulse=false) {
    const {at,type}=enemy;
    enemy.kind=pulse?'pulse':type.shoots||type.boss&&rounds%2===1?'shot':'dive';
    enemy.origin.copy(at);
    enemy.mark.copy(pulse?at:actor.pos);
    const p=enemy.mark;
    p.y=floorHeight(contact,p,actor.pos.y);
    if(pulse) {
      enemy.pulse=0;enemy.crossed=false;enemy.charged=true;
      announce('Jump the ring or dodge through it',2.21);
    }
    slopeSample.copy(p);slopeSample.z+=FLOOR.gradient;
    const grade=(floorHeight(contact,slopeSample,p.y)-p.y)/FLOOR.gradient;
    enemy.slope=Math.abs(grade)>.19?0:grade;
    enemy.radius=pulse?PULSE.reach:enemy.kind==='shot'?(type.boss?1.19:type.reach):type.reach;
    enemy.mode='charge';clock=0;
    enemy.charge=.001;
    cue('Near',.43);
  }
  function launch() {
    const {type,kind,at,mark}=enemy;
    rounds++;alternation*=-1;
    enemy.charge=0;
    clock=0;
    if(kind==='pulse') {
      enemy.mode='pulse';
      fx.ripple(mark,null,TINT.sun,.92,.476);
      fx.burst(mark,TINT.ember,rounds*93,29,1.13);
      cue('Mechanism',.61);
    } else if(kind==='shot'){
      const startId=flightId;
      const radius=enemy.radius;
      const damage=type.force;
      const target=goal.copy(mark);target.y+=.67;
      fx.shoot(at,target,TIMING.bolt,'shot',end=>{
        if(startId!==flightId)return;
        hit(end,radius,damage,true,enemy);
        fx.burst(end,TINT.ember,rounds*377,14,1.16);
      });
      enemy.mode='shot';
      cue('Off',.51);
    } else {
      enemy.origin.copy(at);
      enemy.mode='dive';
      cue('Iron2',.39);
    }
  }
  // The glowing reticle and the actual impact use the same point. The
  // target is frozen on the first warning beat, including for ranged shots.
  // The Crest sends one expanding pulse after losing half of its shell.
  // Test the swept front once per traveller, even on a slow frame. Leaving
  // the circle, jumping and rolling through the ring are all valid escapes.
  function pulse(dt) {
    const {mark,at,type,radius,origin}=enemy;
    clock+=dt;
    const before=enemy.pulse*radius;
    enemy.pulse=clamp(clock/PULSE.duration);
    enemy.charge=1;
    at.y=origin.y+.48-.44*smooth(enemy.pulse);
    const distance=range(actor.pos,mark.x,mark.z);
    const front=enemy.pulse*radius;
    if(!enemy.crossed&&distance<=front+PULSE.width&&distance>=before-PULSE.width) {
      enemy.crossed=true;
      const floor=floorHeight(contact,actor.pos,mark.y);
      if(actor.grounded||actor.pos.y<floor+PULSE.clearance)hit(mark,radius+PULSE.width,type.force,true,enemy);
    }
    if(enemy.pulse<1)return;
    enemy.mode='recover';clock=type.recovery;
    enemy.charge=0;enemy.impact=1;enemy.until=Infinity;
  }
  function rush(dt) {
    const {type,origin,mark,at}=enemy;
    clock+=dt;
    const duration=enemy.mode==='shot'?TIMING.bolt:TIMING.dive;
    const fraction=clamp(clock/duration);
    enemy.charge=1;
    if(enemy.mode==='dive') {
      enemy.dive=smooth(fraction,0,.82);
      const reach=origin.distanceTo(mark);
      const stop=1-Math.min(.85,type.size*.487/reach);
      goal.set(mark.x,mark.y+1.07,mark.z);
      at.lerpVectors(origin,goal,enemy.dive*stop);
    }
    if(fraction<1)return;
    enemy.impact=1;enemy.charge=0;
    if(enemy.mode==='dive') {
      hit(mark,enemy.radius,type.force,false,enemy);
      fx.burst(mark,TINT.ember,rounds*775,12,1.12);
    }
    enemy.mode='recover';clock=type.recovery;
    floor=floorHeight(contact,at,actor.pos.y);
  }
  function orbit(dt,t,trial) {
    const {at,type,opening,phase}=enemy;
    const bossShot=type.boss&&rounds%2===1;
    // A Needle has to swoop in to recharge its tip, giving a close-range
    // traveller a genuine opening without forcing a gear switch.
    const reloading=type.shoots&&enemy.mode==='recover';
    const distance=reloading?1.732:type.shoots||bossShot?4.69:1.56*type.size;
    const wings=Math.abs(order)>.79?FORMATION.three:FORMATION.pair;
    const bias=order?Math.sign(order)*wings:FORMATION.single;
    // Keep a world-space lane while the player lines up a hit. A large camera
    // turn gradually brings the formation back into the visible hemisphere.
    const spacing=spread(type);
    const deltaYaw=angleGap(enemy.angle,actor.heading+bias*spacing);
    if(Math.abs(deltaYaw)>.46||actor.pace>1.2)enemy.angle+=deltaYaw*(1-Math.exp(-dt*1.75));
    const theta=enemy.angle+spacing*(.092*Math.sin(t*1.1+phase)+alternation*.038);
    goal.set(actor.pos.x+Math.cos(theta)*distance,at.y,actor.pos.z+Math.sin(theta)*distance);
    const speed=type.speed*trial.site.tempo*(reloading?1.716:enemy.mode==='recover'?1.16:1);
    const step=Math.min(dt*speed,at.distanceTo(goal));
    if(step>.0001)at.addScaledVector(goal.sub(at).normalize(),step);
    constrain();
    const delta=range(actor.pos,at.x,at.z);
    const target=floorHeight(contact,at,floor);
    floor=ease(floor,target,10,dt);
    const hover=type.height+FORMATION.bob*Math.sin(t*FORMATION.hover+phase);
    const ascent=.84*(1-smooth(opening,0,TIMING.rise));
    at.y=ease(at.y,floor+hover+ascent,9,dt);
    enemy.dive=ease(enemy.dive,0,11,dt);
    if(opening<TIMING.entry)return;
    clock-=dt*trial.site.tempo;
    if(clock>0)return;
    enemy.mode='orbit';
    const reach=bossShot?7.65:type.range;
    if(t>=trial.nextAlert&&delta<reach) {
      mark();
      trial.nextAlert=t+TIMING.recall;
    }
  }
  function step(dt,t,trial) {
    if(!enemy.alive||dt<=0)return;
    enemy.opening+=dt;enemy.stun=Math.max(0,enemy.stun-dt);
    enemy.flinch=Math.max(0,enemy.flinch-dt*6);
    enemy.impact=Math.max(0,enemy.impact-dt/TIMING.impact);
    const {type}=enemy;
    if(type.boss&&!enemy.charged&&enemy.life<type.life*PULSE.phase&&enemy.stun<=0&&
      enemy.mode!=='dive'&&enemy.mode!=='shot') {
      mark(true);
      trial.nextAlert=t+PULSE.charge+PULSE.duration;
    }
    const surge=enemy.kind==='pulse';
    const chargeTime=surge?PULSE.charge:type.charge;
    if(enemy.stun>0){
      enemy.at.y=ease(enemy.at.y,floor+1.01,8,dt);
      enemy.dive=ease(enemy.dive,0,9,dt);
    } else if(enemy.mode==='dive'||enemy.mode==='shot')rush(dt);
    else if(enemy.mode==='pulse')pulse(dt);
    else if(enemy.mode==='charge'){
      clock+=dt*trial.site.tempo;
      enemy.charge=clamp(clock/chargeTime);
      enemy.at.y=enemy.origin.y+(surge?.48:.235)*enemy.charge;
      if(enemy.charge>=1)launch();
    } else orbit(dt,t,trial);
    const track=!surge&&(enemy.mode==='charge'||enemy.mode==='dive')?enemy.mark:actor.pos;
    enemy.until=Infinity;
    if(enemy.mode==='charge'||enemy.mode==='dive'||enemy.mode==='shot'||enemy.mode==='pulse') {
      const rangeLeft=range(actor.pos,enemy.mark.x,enemy.mark.z);
      const impact=surge?Math.max(0,rangeLeft-PULSE.width)/PULSE.reach*PULSE.duration:
        enemy.kind==='shot'?TIMING.bolt:TIMING.dive;
      if(rangeLeft<=enemy.radius&&!(surge&&enemy.crossed))enemy.until=enemy.mode==='charge'?
        (chargeTime-clock)/trial.site.tempo+impact:Math.max(0,impact-clock);
    }
    enemy.heading=bearing(enemy.at,track);
    plane.motion(enemy,t);warning.display(enemy,t);
  }
  function disrupt(duration) {
    if(enemy.mode==='shot'||enemy.mode==='pulse'||enemy.kind==='pulse'&&enemy.mode==='charge')return;
    enemy.stun=duration;enemy.mode='recover';
    enemy.charge=0;enemy.dive=0;enemy.until=Infinity;
    clock=.46;
  }
  return Object.assign(enemy,{step,stage,hide,disrupt,settle,breakApart});
}
