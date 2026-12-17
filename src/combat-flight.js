import {Vector3} from 'three';
import {clamp,ease,range,bearing,smooth} from './field.js';
import {automaton} from './combat-cast.js';
import {telegraph,TINT} from './combat-fx.js';
import {species} from './combat-profile.js';

const TIMING={entry:.66,first:.789,stagger:.654,rise:.53,impact:.34,dive:.271,bolt:.435,recall:1.38};
const FORMATION={single:.29,pair:.455,three:.604,front:.194,bob:.082,hover:3.05,room:3.24};
const FLOOR={rise:.765,drop:1.14,gradient:1.4};
const goal=new Vector3(),slopeSample=new Vector3();

function floorHeight(contact,at,reference) {
  return contact.ground(at.x,at.z,reference,FLOOR.rise,FLOOR.drop)??reference;
}

// Actors have their own state machine and independent rotors. Flight paths
// stay in the forward hemisphere, so a newcomer can play without a mouse.
export function pilot(world,fx,cue,hit) {
  const {actor,scene}=world;
  const centre=new Vector3();
  const plane=automaton();
  scene.add(plane.model);
  const warning=telegraph(scene);
  const contact=actor.contact;
  const enemy={alive:false,at:new Vector3(),mark:new Vector3(),origin:new Vector3(),
    type:null,id:'',mode:'off',life:0,guard:0,phase:0,opening:0,flinch:0,stun:0,
    charge:0,impact:0,dive:0,angle:0,kind:'dive',slope:0,radius:0,heading:0};
  let floor=0,clock=0,startAngle=0,alternation=0,rounds=0,order=0,flightId=0;
  let positionLimit=0;
  function constrain() {
    const d=range(enemy.at,centre.x,centre.z);
    if(d>positionLimit) {
      const r=positionLimit/d;
      enemy.at.x=centre.x+(enemy.at.x-centre.x)*r;
      enemy.at.z=centre.z+(enemy.at.z-centre.z)*r;
    }
  }
  function stage(id,index,formation,site,wave) {
    const type=species[id];
    flightId++;
    plane.show(id);
    const side=index-(formation-1)*.5;
    order=side;
    const opening=actor.heading;
    startAngle=opening+(formation===1?FORMATION.single:side*(formation>2?.48:.85));
    centre.set(site.at[0],site.at[3],site.at[1]);
    positionLimit=site.id===16?FORMATION.room:site.radius;
    enemy.at.set(actor.pos.x+Math.cos(startAngle)*site.depth,actor.pos.y,
      actor.pos.z+Math.sin(startAngle)*site.depth);
    constrain();
    floor=contact.ground(enemy.at.x,enemy.at.z,actor.pos.y,1.58,2.28)??actor.pos.y;
    enemy.at.y=floor+type.height+.84;
    Object.assign(enemy,{alive:true,id,type,mode:'entry',life:type.life,guard:type.guard,
      phase:index*2.471+wave*.97,opening:0,flinch:0,charge:0,stun:0,impact:0,dive:0,
      heading:bearing(enemy.at,actor.pos),angle:startAngle,kind:type.shoots?'shot':'dive'});
    alternation=side===0?1:Math.sign(side);
    rounds=0;clock=TIMING.first+index*TIMING.stagger;
    plane.motion(enemy,world.t);
  }
  function hide() {
    enemy.alive=false;
    plane.model.visible=false;
    warning.pivot.visible=false;
    enemy.mode='off';
  }
  function mark() {
    const {at,type}=enemy;
    enemy.kind=(type.shoots||type.boss&&rounds%2===1)?'shot':'dive';
    enemy.origin.copy(at);
    enemy.mark.copy(actor.pos);
    const p=enemy.mark;
    p.y=floorHeight(contact,p,p.y);
    slopeSample.copy(p);slopeSample.z+=FLOOR.gradient;
    const grade=(floorHeight(contact,slopeSample,p.y)-p.y)/FLOOR.gradient;
    enemy.slope=Math.abs(grade)>.19?0:grade;
    enemy.radius=enemy.kind==='shot'?(type.boss?1.19:type.reach):type.reach;
    enemy.mode='charge';clock=0;
    enemy.charge=.001;
    cue('Near',.43);
  }
  function launch() {
    const {type,kind,at,mark}=enemy;
    rounds++;alternation*=-1;
    enemy.charge=0;
    clock=0;
    if(kind==='shot'){
      const startId=flightId;
      const radius=enemy.radius;
      const damage=type.force;
      const target=goal.copy(mark);target.y+=.67;
      fx.shoot(at,target,TIMING.bolt,'shot',end=>{
        if(startId!==flightId)return;
        hit(end,radius,damage,true);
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
      hit(mark,enemy.radius,type.force,false);
      fx.burst(mark,TINT.ember,rounds*775,12,1.12);
    }
    enemy.mode='recover';clock=type.recovery;
    floor=floorHeight(contact,at,actor.pos.y);
  }
  function orbit(dt,t,trial) {
    const {at,type,opening,phase}=enemy;
    const bossShot=type.boss&&rounds%2===1;
    const distance=(type.shoots||bossShot?4.69:1.56*type.size);
    const wings=Math.abs(order)>.79?FORMATION.three:FORMATION.pair;
    const bias=order?Math.sign(order)*wings:alternation*FORMATION.single;
    const theta=actor.heading+bias+.104*Math.sin(t*1.1+phase);
    goal.set(actor.pos.x+Math.cos(theta)*distance,at.y,actor.pos.z+Math.sin(theta)*distance);
    const speed=type.speed*trial.site.tempo*(enemy.mode==='recover'?1.16:1);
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
    if(!enemy.alive)return;
    enemy.opening+=dt;enemy.stun=Math.max(0,enemy.stun-dt);
    enemy.flinch=Math.max(0,enemy.flinch-dt*6);
    enemy.impact=Math.max(0,enemy.impact-dt/TIMING.impact);
    if(enemy.stun>0){
      enemy.at.y=ease(enemy.at.y,floor+1.01,8,dt);
      enemy.dive=ease(enemy.dive,0,9,dt);
    } else if(enemy.mode==='dive'||enemy.mode==='shot')rush(dt);
    else if(enemy.mode==='charge'){
      clock+=dt*trial.site.tempo;
      enemy.charge=clamp(clock/enemy.type.charge);
      enemy.at.y=enemy.origin.y+.235*enemy.charge;
      if(enemy.charge>=1)launch();
    } else orbit(dt,t,trial);
    const track=enemy.mode==='charge'||enemy.mode==='dive'?enemy.mark:actor.pos;
    enemy.heading=bearing(enemy.at,track);
    plane.motion(enemy,t);warning.display(enemy,t);
  }
  function disrupt(duration) {
    if(enemy.mode==='shot')return;
    enemy.stun=duration;enemy.mode='recover';
    enemy.charge=0;enemy.dive=0;
    clock=.46;
  }
  return Object.assign(enemy,{step,stage,hide,disrupt});
}

