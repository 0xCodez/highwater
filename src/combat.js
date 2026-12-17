import {Vector3} from 'three';
import {angleGap,bearing,clamp,range,smooth} from './field.js';
import {memory,save} from './save.js';
import {notice} from './ui.js';
import {equipment} from './kit.js';
import {ARMS,HOLSTER,ranged} from './arms.js';
import {trials} from './combat-profile.js';
import {pilot} from './combat-flight.js';
import {effects,TINT} from './combat-fx.js';
import {trialHud} from './combat-hud.js';
export {trials};

const TIMING={warmup:.76,between:1.31,result:.91,escape:2.75,grace:.63,queued:.192,combo:1.54};
const STEP={distance:2.13,duration:.335,safe:.447,delay:1.04,KayaSafe:.603,KayaDelay:.704,substep:.196};
const AIM={offer:2.54,elevation:.93,assist:.238,reachBonus:.24,
  pipeRange:45,knifeRange:34};
const HELP={MiraAt:41,MiraHealth:33,Ren:1.3,between:12};
const POWER={stunned:.672,shatter:.816,broken:1.37,chainBonus:.147};
const MAX_PILOTS=Math.max(...trials.flatMap(place=>place.rounds.map(round=>round.length)));
const EMPTY=[];
const origin=new Vector3(),landing=new Vector3(),end=new Vector3();

function records() {
  const wins=Array.isArray(memory.victories)?memory.victories:[];
  memory.victories=trials.filter(site=>wins.includes(site.id)).map(site=>site.id);
  const scores=memory.trialRecords;
  if(!scores||typeof scores!=='object'||Array.isArray(scores))memory.trialRecords={};
  return memory.victories;
}
function complete(site,victories,duration) {
  if(!victories.includes(site.id))victories.push(site.id);
  const prior=memory.trialRecords[site.id];
  const best=Number.isFinite(prior?.seconds)&&prior.seconds>0?prior.seconds:Infinity;
  const count=Number.isSafeInteger(prior?.wins)&&prior.wins>0?prior.wins:0;
  const score=Math.round(duration*10)/10;
  memory.trialRecords[site.id]={wins:count+1,seconds:Math.min(score,best)};
  save();
  return (count===0?site.seal+' seal earned':score<best?'New personal best':'Trial cleared')+
    '   ·   '+score.toFixed(1)+' s   ·   '+victories.length+' / '+trials.length+' seals';
}

export function encounters(world) {
  const {app,actor}=world;
  const gear=equipment(world,world.inventory);
  const fx=effects(world,gear);
  const hud=trialHud(world,MAX_PILOTS);
  const victories=records();
  const cue=(name,level)=>{if(!world.frozen)app.audio?.effect(name,level)};
  const armed=()=>ARMS[world.wheel.equipped]??ARMS[HOLSTER];
  const blocked=()=>world.frozen||world.ride.active||world.events.vehicle||world.events.locked;
  const enemies=Array.from({length:MAX_PILOTS},()=>pilot(world,fx,cue,receive));
  const player={life:100,immune:0,recharge:0,cooldown:STEP.delay,slip:0,side:1,
    shot:null,buffer:0,usedAid:false,combo:0,lastImpact:-Infinity};
  let trial=null,focus=null,seed=0,evadeAngle=0;
  function release(){player.buffer=0}
  function equip(){
    release();player.shot=null;fx.stop();
    gear.restore();gear.tool.visible=false;
  }
  function reset() {
    equip();fx.clear();hud.hide();
    enemies.forEach(enemy=>enemy.hide());
    trial=null;focus=null;seed=0;
    player.slip=player.recharge=player.immune=player.combo=0;
    player.life=100;player.lastImpact=-Infinity;
  }
  function offer() {
    if(blocked()||trial||!actor.grounded)return null;
    return trials.find(({at})=>Math.abs(actor.pos.y-at[3])<AIM.elevation&&
      range(actor.pos,at[0],at[1])<AIM.offer);
  }
  function commands() {
    const site=offer();
    if(!site)return EMPTY;
    const prefix=victories.includes(site.id)?'Replay':'Trial';
    return [{key:site.key==='extra'?'X':'E',action:site.key,name:prefix+' · '+site.name}];
  }
  function wave(index) {
    const {site,friend}=trial;
    trial.index=index;trial.nextAlert=world.t+TIMING.warmup;
    trial.nextRound=0;
    player.usedAid=false;
    const squad=site.rounds[index];
    enemies.forEach((enemy,i)=>{
      if(i<squad.length)enemy.stage(squad[i],i,squad.length,site,index);
      else enemy.hide();
    });
    hud.wave(site,index,friend);
    const touch=app.hud.classList.contains('touch');
    const hint=touch?'Tap to strike. Dodge the red circle.':'Click to strike   ·   Q to dodge';
    const instructions=squad.includes('crown')?'Crownwing   ·   Dodge the dive, then strike':
      squad.includes('warden')?'Axe blows crack the shield':
      squad.includes('needle')?'Try the blowpipe for distant targets':
      'Wave '+(index+1)+'   ·   Stay clear of the red circle';
    hud.tip(index===0?hint:instructions,world.t);
    cue('UpCall',.46);
  }
  function begin(site) {
    reset();
    if(actor.inspect)actor.view(false);
    if(!ARMS[memory.weapon])world.wheel.commit(0);
    world.keys.input.auto=false;
    world.speech=null;
    const friend=world.town?.companion;
    trial={site,index:0,started:world.t,friend,nextRound:0,nextAlert:0,outside:0,result:null,close:0};
    player.cooldown=friend==='Kaya'?STEP.KayaDelay:STEP.delay;
    player.side=1;
    wave(0);
  }
  function leave(text,returnToMark=false) {
    const {site}=trial;
    if(returnToMark) {
      actor.arrive(site.at,{firstPerson:actor.first});
      world.keys.clear();world.snap();
    }
    reset();
    world.store();
    if(text)notice(text,3850);
  }
  function trigger(action) {
    if(trial) {
      if(action==='extra')leave(trial.result??'Trial ended',player.life<=0);
      return true;
    }
    const site=offer();
    if(!site||site.key!==action||world.wheel.active)return false;
    begin(site);return true;
  }
  function finish(winner) {
    if(!trial||trial.result)return;
    const t=world.t;
    trial.result=winner?complete(trial.site,victories,t-trial.started):'Defeated   ·   Try again at the mark';
    trial.close=t+TIMING.result;
    enemies.forEach(enemy=>enemy.hide());
    hud.tip(winner?'Trial cleared':'Defeated',t,TIMING.result);
    player.shot=null;fx.stop();
    cue(winner?'UpCall':'DownCall',.82);
  }
  function receive(point,radius,amount,bolt) {
    if(!trial||trial.result||player.immune>0)return;
    const distance=range(actor.pos,point.x,point.z);
    if(distance>radius)return;
    player.life=Math.max(0,player.life-amount);
    player.combo=0;player.immune=TIMING.grace;
    hud.hurt(world.t);
    cue(bolt?'Iron3':'Stone2',.79);
    if(player.life<=0){finish(false);return}
    if(trial.friend==='Mira'&&!player.usedAid&&player.life<HELP.MiraAt) {
      player.usedAid=true;
      player.life=Math.min(100,player.life+HELP.MiraHealth);
      hud.tip('Mira   ·   Health restored',world.t,1.57);
      fx.burst(actor.pos,TINT.coolant,++seed,18,1);
      cue('Near',.52);
    }
  }
  function strike(enemy,arm,chain) {
    if(!enemy.alive||!trial||trial.result)return;
    const {type}=enemy;
    const combo=chain===3?1+POWER.chainBonus:1;
    const ally=trial.friend==='Ren'?HELP.Ren:1;
    let force=arm.power*combo*ally;
    const guard=enemy.guard>0;
    if(guard) {
      const splitter=arm.id==='axe'||enemy.mode==='recover';
      const weight=splitter?1.58:.61;
      const breach=enemy.guard-force*weight;
      enemy.guard=Math.max(0,breach);
      force=Math.max(0,-breach)/weight;
      if(!enemy.guard) {
        enemy.disrupt(POWER.shatter);
        hud.tip('Guard broken',world.t,1.1);
      }
    }
    if(enemy.stun>0&&type.armour)force*=POWER.broken;
    enemy.life=Math.max(0,enemy.life-force);
    enemy.flinch=1;
    if(arm.kind==='dart'&&!guard&&enemy.stun===0&&enemy.mode!=='recover')enemy.disrupt(POWER.stunned);
    fx.burst(enemy.at,guard?TINT.ice:TINT.ember,++seed,enemy.life?13:31,enemy.life?.96:1.66);
    cue(guard?'Iron1':enemy.life?'Iron0':'Mechanism',enemy.life?.47:.64);
    player.lastImpact=world.t;player.combo=chain;
    if(enemy.life<=0)enemy.hide();
  }
  // Filter by range and azimuth before ordering. A narrow thrust prioritises
  // targets in line while a wide cut favours the nearest pair.
  function targetList(arm,heading,preview=false) {
    if(!trial||trial.result)return EMPTY;
    const shooting=ranged(arm);
    const list=[];
    for(const enemy of enemies) {
      if(!enemy.alive||enemy.opening<.16)continue;
      const distance=range(actor.pos,enemy.at.x,enemy.at.z);
      const delta=Math.abs(angleGap(heading,bearing(actor.pos,enemy.at)));
      const allowance=AIM.reachBonus*enemy.type.size;
      const inReach=distance<arm.reach+allowance;
      const close=distance<1.38&&!shooting;
      const arc=arm.arc+(preview?AIM.assist:0);
      if((!inReach&&!preview)||delta>arc&&!close)continue;
      const score=(shooting?delta*8+distance*.26:distance+delta*1.06)+(inReach?0:7);
      list.push({enemy,score});
    }
    return list.sort((a,b)=>a.score-b.score);
  }
  function attack() {
    if(blocked()||world.wheel.active||trial?.result||player.slip>0)return false;
    const arm=armed();
    if(player.shot) {
      const remaining=player.shot.arm.cycle-player.shot.clock;
      if(remaining<=TIMING.queued)player.buffer=TIMING.queued;
      return false;
    }
    if(actor.inspect)actor.view(false);
    const lock=targetList(arm,actor.heading,true)[0]?.enemy;
    const heading=lock?bearing(actor.pos,lock.at):actor.heading;
    const chain=world.t-player.lastImpact<TIMING.combo?player.combo%3+1:1;
    player.shot={arm,clock:0,hit:false,heading,chain};
    player.buffer=0;
    cue(ranged(arm)?'Near':'Wood1',.194);
    return true;
  }
  function fire(shot) {
    const {arm,heading,chain}=shot;
    const list=targetList(arm,heading);
    if(!ranged(arm)){
      for(let i=0;i<Math.min(arm.target,list.length);i++)strike(list[i].enemy,arm,chain);
      cue(arm.id==='axe'?'Iron3':'Wood3',.32);
      return;
    }
    const target=list[0]?.enemy;
    const pipe=arm.kind==='dart';
    origin.copy(actor.pos);origin.y+=pipe?1.57:1.43;
    origin.x+=Math.cos(heading)*.46;origin.z+=Math.sin(heading)*.46;
    if(target)end.copy(target.at);
    else end.set(origin.x+Math.cos(heading)*arm.reach,
      origin.y+Math.sin(actor.tilt)*arm.reach,origin.z+Math.sin(heading)*arm.reach);
    const speed=pipe?AIM.pipeRange:AIM.knifeRange;
    const duration=clamp(origin.distanceTo(end)/speed,.072,.685);
    const waveIndex=trial?.index;
    fx.shoot(origin,end,duration,arm.id,point=>{
      if(trial?.index!==waveIndex||!target?.alive)return;
      const margin=.77*target.type.size+duration*1.36;
      if(target.at.distanceTo(point)<margin)strike(target,arm,chain);
    });
    cue('Off',.27);
  }
  function dodge() {
    if(!trial||blocked()||trial.result||player.recharge>0||!actor.grounded||world.wheel.active)return false;
    const {forward,right}=world.keys.input;
    player.slip=STEP.duration;player.recharge=player.cooldown;
    player.immune=Math.max(player.immune,trial.friend==='Kaya'?STEP.KayaSafe:STEP.safe);
    player.shot=null;release();fx.stop();
    evadeAngle=actor.heading+(Math.hypot(forward,right)>.14?Math.atan2(right,forward):player.side*Math.PI/2);
    player.side*=-1;
    cue('Dirt2',.41);
    return true;
  }
  function glide(dt) {
    const fraction=1-player.slip/STEP.duration;
    player.slip=Math.max(0,player.slip-dt);
    const progress=1-player.slip/STEP.duration;
    const length=STEP.distance*(smooth(progress)-smooth(fraction));
    const steps=Math.ceil(length/STEP.substep);
    if(!steps)return;
    const dx=Math.cos(evadeAngle)*length/steps,dz=Math.sin(evadeAngle)*length/steps;
    // Follow the same ledges and solids as walking. A dodge cannot cross
    // a wall, step onto a roof or jump a gap over the edge of a court.
    for(let i=0;i<steps;i++) {
      landing.copy(actor.pos);actor.contact.move(landing,dx,dz);
      const ground=actor.contact.ground(landing.x,landing.z,landing.y,.405,.39);
      if(ground===null)break;
      landing.y=ground;actor.pos.copy(landing);
    }
  }
  function formation(dt,t) {
    if(trial.result) {
      if(t>=trial.close)leave(trial.result,player.life<=0);
      return;
    }
    const {site}=trial;
    if(range(actor.pos,site.at[0],site.at[1])>site.radius) {
      if(!trial.outside)hud.tip('Return to the trial area',t,TIMING.escape);
      trial.outside+=dt;
      if(trial.outside>TIMING.escape){leave('You left the trial area');return}
    } else trial.outside=0;
    if(trial.nextRound) {
      if(t>=trial.nextRound) {
        player.life=Math.min(100,player.life+HELP.between);
        wave(trial.index+1);
      }
      return;
    }
    for(const enemy of enemies)enemy.step(dt,t,trial);
    if(!enemies.some(enemy=>enemy.alive)&&!trial.result) {
      if(trial.index+1<site.rounds.length) {
        trial.nextRound=t+TIMING.between;
        hud.tip('Wave cleared',t,TIMING.between);
      } else finish(true);
    }
  }
  function step(dt,t,input) {
    gear.restore();
    if(blocked()) {
      if(trial||player.shot||gear.tool.visible)reset();
      return;
    }
    if(player.slip>0)glide(dt);
    player.recharge=Math.max(0,player.recharge-dt);
    player.immune=Math.max(0,player.immune-dt);
    if(trial)formation(dt,t);
    const shot=player.shot;
    if(shot) {
      shot.clock+=dt;
      if(!shot.hit&&shot.clock>=shot.arm.cycle*shot.arm.hit){
        shot.hit=true;fire(shot);
      }
      if(shot.clock>=shot.arm.cycle) {
        player.shot=null;fx.stop();
        if(player.buffer>0)attack();
      }
    }
    fx.advance(dt);
    if(trial)focus=targetList(armed(),actor.heading,true)[0]?.enemy??null;
  }
  function pose(dt,t) {
    if(blocked())return;
    const shot=player.shot;
    const arm=shot?.arm??armed();
    const phase=shot?clamp(shot.clock/arm.cycle):0;
    if(shot) {
      const rate=1-Math.exp(-dt*27);
      actor.yaw+=angleGap(actor.yaw,shot.heading)*rate;
      fx.swing(actor,arm,phase,shot.heading);
    }
    const lean=player.slip>0?Math.sin(Math.PI*player.slip/STEP.duration):0;
    const model=world.cast.lead.model;
    model.rotation.set(0,Math.PI/2-actor.yaw,0);
    if(lean>0) {
      model.position.y-=.14*lean;
      model.rotateX(.183*lean);
      model.rotateZ(.213*lean*Math.sin(evadeAngle-actor.heading));
    }
    gear.update(arm,phase,!!shot,!!trial,t);
    if(trial)hud.paint(t,player,enemies,focus);
  }
  return {reset,attack,release,equip,dodge,trigger,commands,step,pose,victories,gear,
    get active(){return !!trial},
    get health(){return player.life},
    get round(){return trial?trial.index+1:0},
    get remaining(){return enemies.filter(enemy=>enemy.alive).length}
  };
}

