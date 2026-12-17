import {Group,Vector3} from 'three';
import {angleGap,bearing,clamp,ease,range,smooth} from './field.js';
import {memory,save} from './save.js';
import {notice} from './ui.js';
import {boxing} from './combat-box.js';
import {ringCamera} from './combat-view.js';
import {grounding} from './combat-ground.js';
import {equipment} from './kit.js';
import {ARMS,HOLSTER,ranged} from './arms.js';
import {trials,bouts} from './combat-profile.js';
import {prepareFlight} from './combat-cast.js';
import {pilot} from './combat-flight.js';
import {outfitter} from './combat-fighter.js';
import {rival,roadLimits} from './combat-rival.js';
import {effects,TINT} from './combat-fx.js';
import {trialHud} from './combat-hud.js';
import {sightline,stopAtCover,targetPerson} from './combat-sight.js';
import {insignia} from './combat-seals.js';
export {trials,bouts};

const TIMING={warmup:.76,between:1.31,result:.91,escape:2.75,grace:.63,queued:.192,combo:1.54,counter:1.39};
const STEP={distance:2.13,duration:.335,safe:.447,delay:1.04,KayaSafe:.603,KayaDelay:.704,substep:.196};
const AIM={offer:2.54,elevation:.93,assist:.238,reachBonus:.24,
  pipeRange:42,knifeRange:34,kick:.232,angle:.0113,dartTravel:.069};
const HELP={MiraAt:41,MiraHealth:33,Ren:1.3,between:12};
const GUARD={timed:.197,window:1.132,angle:1.294,chip:.266,bolt:.65,stagger:.309,recover:.938,flinch:.317};
const HAND={reach:.971,step:.337,ready:1.671,power:[22,24,32]};
const IMPACT={small:.033,heavy:.077,break:.083,finish:.107};
const POWER={counter:1.57,critical:2.32,precise:1.37,stunned:.672,shatter:.816,broken:1.37,chainBonus:.147};
const rosterSize=sites=>Math.max(...sites.flatMap(place=>place.rounds.map(round=>round.length)));
const MAX_PILOTS=rosterSize(trials),MAX_RIVALS=rosterSize(bouts);
const REPLAY_RATE=.4;
const EMPTY=[];
const origin=new Vector3(),landing=new Vector3(),end=new Vector3(),axis=new Vector3();

function records(sites,won,key) {
  const wins=Array.isArray(memory[won])?memory[won]:[];
  memory[won]=sites.filter(site=>wins.includes(site.id)).map(site=>site.id);
  const scores=memory[key];
  if(!scores||typeof scores!=='object'||Array.isArray(scores))memory[key]={};
  return memory[won];
}
function prize(site,won) {
  return won.includes(site.id)?Math.round(site.reward*REPLAY_RATE):site.reward;
}
function complete(world,site,victories,duration) {
  const coins=prize(site,victories);
  if(!victories.includes(site.id))victories.push(site.id);
  const scores=site.human?memory.boutRecords:memory.trialRecords;
  const prior=scores[site.id];
  const best=Number.isFinite(prior?.seconds)&&prior.seconds>0?prior.seconds:Infinity;
  const count=Number.isSafeInteger(prior?.wins)&&prior.wins>0?prior.wins:0;
  const score=Math.round(duration*10)/10;
  scores[site.id]={wins:count+1,seconds:Math.min(score,best)};
  const label=count===0&&!site.human?site.seal+' seal pinned':
    score<best&&count>0?'New personal best':site.human?'Bout won':'Trial cleared';
  const result=label+'   ·   '+score.toFixed(1)+' s';
  const paid=world.life?.earn(coins,result)??coins;
  if(!world.life)save();
  if(!paid){save();notice(result+'   ·   Wallet full')}
  return result+'   ·   +'+paid+' coins';
}

export function encounters(world) {
  const {app,actor}=world;
  const equipmentGroup=new Group();
  equipmentGroup.name='Signal trials';world.scene.add(equipmentGroup);
  const gear=equipment(world,world.inventory,equipmentGroup);
  const fx=effects(world,gear,equipmentGroup);
  const boxer=boxing(world.cast.lead);
  const framing=ringCamera(world);
  const shadows=grounding(world,equipmentGroup,MAX_RIVALS+1);
  const hud=trialHud(world,Math.max(MAX_PILOTS,MAX_RIVALS));
  const victories=records(trials,'victories','trialRecords');
  const wins=records(bouts,'bouts','boutRecords');
  const seals=insignia(world,victories);
  const cue=(name,level)=>{if(!world.frozen)app.audio?.effect(name,level)};
  const armed=()=>ARMS[world.wheel.equipped]??ARMS[HOLSTER];
  const blocked=()=>world.frozen||actor.swimming||world.ride.active||world.events.vehicle||world.events.locked;
  const pilots=Array.from({length:MAX_PILOTS},()=>pilot(world,fx,cue,receive,equipmentGroup,(line,span)=>hud.tip(line,world.t,span)));
  const wardrobe=outfitter(world,gear,equipmentGroup);
  const people=Array.from({length:MAX_RIVALS},()=>rival(world,wardrobe,fx,cue,receive,equipmentGroup));
  let enemies=pilots,roadside=null;
  const sight=sightline(world,()=>enemies,gear.tool);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const player={life:100,immune:0,recharge:0,cooldown:STEP.delay,safe:STEP.safe,slip:0,side:1,
    shot:null,buffer:0,pause:0,recoil:0,counter:0,usedAid:false,combo:0,lastImpact:-Infinity};
  let trial=null,focus=null,seed=0,evadeAngle=0,recapUntil=0;
  const guard={up:false,age:0,weight:0,load:0,locked:0,parryAt:-Infinity,
    hit:0,side:1,stance:0,window:0};
  function canGuard(){return armed().kind==='hands'&&!blocked()&&!world.wheel.active&&!trial?.result}
  function covering(){return canGuard()&&world.keys.input.focus&&!player.shot&&!player.slip&&guard.locked<=0}
  function advanceGuard(dt) {
    const up=covering();
    guard.age=up&&guard.up?guard.age+dt:0;
    guard.up=up;
    guard.weight=ease(guard.weight,+up,23,dt);
    guard.locked=Math.max(0,guard.locked-dt);
    guard.hit=Math.max(0,guard.hit-dt/GUARD.flinch);
    guard.load=Math.max(0,guard.load-dt*(up?.076:.632));
    guard.stance=Math.max(0,guard.stance-dt);
    guard.window=Math.max(0,guard.window-dt);
  }
  function punchPower(arm,chain) {
    return arm.kind==='hands'?HAND.power[chain-1]:arm.power*(chain===3?1+POWER.chainBonus:1);
  }
  function canAim(){return armed().id==='pipe'&&!blocked()&&!world.wheel.active&&!trial?.result}
  function aiming(){return canAim()&&(world.keys.input.focus||!!(player.shot?.manual&&!player.shot.hit))}
  function release(){player.buffer=0}
  function equip(){
    release();player.shot=null;player.pause=player.recoil=0;
    sight.reset();hud.reticle.paint(0,null);fx.stop();
    boxer.restore();gear.restore();gear.tool.visible=false;
    guard.up=false;guard.age=guard.weight=guard.stance=guard.hit=0;
  }
  function reset() {
    if(player.slip)world.cast.lead.model.rotation.set(0,Math.PI/2-actor.yaw,0);
    equip();fx.clear();hud.hide();framing.reset();shadows.clear();
    if(recapUntil){app.hud.classList.remove('trialSummary');recapUntil=0}
    pilots.forEach(enemy=>enemy.hide());
    people.forEach(enemy=>enemy.hide());
    if(trial?.defeat)world.life?.defeat(trial.site.name);
    trial=null;roadside=null;enemies=pilots;
    guard.load=guard.locked=guard.window=0;guard.parryAt=-Infinity;focus=null;seed=0;
    player.slip=player.recharge=player.immune=player.combo=player.counter=0;
    player.life=world.life?.hp??100;player.lastImpact=-Infinity;
    player.cooldown=STEP.delay;player.safe=STEP.safe;
  }
  function offer(sites) {
    if(blocked()||trial||world.watch?.active||!actor.grounded)return null;
    return sites.find(({at,road})=>Math.abs(actor.pos.y-at[3])<(road?1.66:AIM.elevation)&&
      range(actor.pos,at[0],at[1])<(road?roadLimits.warning:AIM.offer));
  }
  function commands() {
    const flight=offer(trials),bout=offer(bouts);
    if(!flight&&!bout)return EMPTY;
    const options=[];
    if(flight)options.push({key:flight.key==='extra'?'X':'E',action:flight.key,
      name:(victories.includes(flight.id)?'Replay':'Trial')+' · '+flight.name});
    if(bout)options.push({key:bout.key==='extra'?'X':'E',action:bout.key,
      name:(wins.includes(bout.id)?'Rematch':'Fight')+' · '+bout.name});
    return options;
  }
  // An automatic challenge needs a genuine crossing on foot. A map arrival,
  // dismount, swim, guided route or conversation can never trigger one.
  function approach(dt,t) {
    const site=bouts.find(({at})=>Math.abs(actor.pos.y-at[3])<3.12&&
      range(actor.pos,at[0],at[1])<roadLimits.wander);
    if(!site||world.city?.inside||world.watch?.active) {
      if(roadside){people[0].hide();roadside=null}
      return;
    }
    const distance=range(actor.pos,site.at[0],site.at[1]);
    if(roadside?.site!==site) {
      roadside={site,armed:false};
      people[0].stage(site.rounds[0][0],0,1,site,0,true);
    }
    people[0].idle(dt,t);
    if(!site.road||wins.includes(site.id))return;
    const exploring=!world.speech&&!world.guide&&!world.goal&&!world.events.talk&&
      !world.wheel.active&&!actor.inspect&&!world.events.commands().length;
    if(!exploring){roadside.armed=false;return}
    if(distance>roadLimits.warning)roadside.armed=true;
    if(roadside.armed&&distance<roadLimits.challenge&&actor.grounded&&actor.pace>.22&&
      t-world.begin>roadLimits.arrival)begin(site,true);
  }
  function wave(index) {
    const {site,friend}=trial;
    trial.index=index;trial.nextAlert=world.t+(trial.surprise&&index===0?2.062:TIMING.warmup);
    trial.nextRound=0;trial.warnRange=false;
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
    const boxingTip=armed().kind==='hands'?
      (touch?'Tap Guard just before the jab':'Right-click just before the jab, then counter'):
      (touch?'Choose Fists to practice counters':'Press 4 to box and practice counters');
    const advice=trial.surprise&&index===0?(touch?'Road bout   ·   Tap × to leave':'Road bout   ·   X to leave'):
      squad.includes('sable')?'Sable   ·   Watch the second guard':
      squad.includes('cas')?'Dodge the dart, then close in':
      squad.includes('brix')?boxingTip:
      'Aim for the brass chest light';
    hud.tip(site.human?advice:index===0?hint:instructions,world.t);
    cue('UpCall',.46);
  }
  function begin(site,surprise=false) {
    reset();
    if(actor.inspect)actor.view(false);
    if(!ARMS[memory.weapon])world.wheel.commit(site.rounds[0][0]==='brix'?HOLSTER:0);
    enemies=site.human?people:pilots;
    world.keys.input.auto=false;
    world.speech=null;
    const friend=world.town?.companion;
    trial={site,squad:enemies,surprise,index:0,started:world.t,friend,nextRound:0,nextAlert:0,outside:0,result:null,close:0};
    player.cooldown=friend==='Kaya'?STEP.KayaDelay:STEP.delay;
    player.safe=friend==='Kaya'?STEP.KayaSafe:STEP.safe;
    player.side=1;
    wave(0);
  }
  function leave(text,returnToMark=false) {
    const {site,result}=trial;
    if(returnToMark) {
      actor.arrive(site.at,{firstPerson:actor.first});
      world.keys.clear();world.snap();
    }
    reset();
    world.store();
    // The life service already announced the payout or rescue. Keep
    // its one result visible clear of the reappearing action prompts.
    if(text&&!(result&&world.life))notice(text,3850);
    recapUntil=world.t+4.57;
    app.hud.classList.add('trialSummary');
  }
  function trigger(action) {
    if(trial) {
      if(action==='extra')leave(trial.result??(trial.site.human?'Bout ended':'Trial ended'),player.life<=0);
      return true;
    }
    const site=[offer(trials),offer(bouts)].find(item=>item?.key===action);
    if(!site||world.wheel.active)return false;
    begin(site);return true;
  }
  function finish(winner) {
    if(!trial||trial.result)return;
    const t=world.t;
    const human=trial.site.human;
    trial.defeat=!winner;
    trial.result=winner?complete(world,trial.site,human?wins:victories,t-trial.started):'Defeated   ·   Try again at the mark';
    if(winner&&!human)seals.mount(trial.site);
    const delay=human?1.217:TIMING.result;
    trial.close=t+delay;trial.ended=t;
    if(winner) {
      const bloom=actor.pos;
      fx.ripple(bloom,null,TINT.sun,2.33,.797);
      fx.burst(bloom,TINT.sun,++seed,34,1.31);
    }
    if(!winner) {
      world.keys.clear();
      enemies.forEach(enemy=>enemy.human?enemy.standDown():enemy.hide());
    }
    hud.tip(winner?human?'Bout won':'Trial cleared':'Defeated',t,delay);
    player.shot=null;fx.stop();
    cue(winner?'UpCall':'DownCall',.82);
  }
  // Street combat and the league take damage through the same front-facing
  // guard. The caller owns health and revival. A parry only opens on a fresh
  // lift of the fists, and the short recovery prevents repeated free blocks.
  function defend(points,from,bolt=false) {
    if(player.immune>0||blocked()||points<=0)return 0;
    const incoming=from?angleGap(actor.heading,bearing(actor.pos,from)):0;
    guard.side=incoming<0?-1:1;
    guard.stance=HAND.ready;
    const held=covering()&&Math.abs(incoming)<GUARD.angle;
    if(held) {
      const timed=!bolt&&guard.age<GUARD.timed&&guard.window<=0;
      guard.load+=timed?.076:.426;
      guard.hit=.354;
      origin.copy(actor.pos);origin.y+=1.422;
      origin.x+=Math.cos(actor.heading)*.286;origin.z+=Math.sin(actor.heading)*.286;
      fx.ripple(origin,world.camera.position,timed?TINT.sun:TINT.ice,timed?.314:.174,.182,.56);
      cue('Wood3',.348);
      if(timed) {
        guard.window=GUARD.window;guard.parryAt=world.t;
        player.counter=world.t+TIMING.counter;
        player.immune=.193;
        if(trial)hud.tip('Parry   ·   Counter now',world.t,TIMING.counter);
        return 0;
      }
      if(guard.load>=1) {
        guard.locked=GUARD.recover;guard.load=0;
        if(trial)hud.tip('Guard down   ·   Dodge',world.t,GUARD.recover);
      }
      points=Math.ceil(points*(bolt?GUARD.bolt:GUARD.chip));
    } else guard.hit=1;
    player.combo=player.counter=0;
    player.immune=TIMING.grace;
    return points;
  }
  function receive(point,radius,amount,bolt,source) {
    if(!trial||trial.result||player.immune>0)return;
    const distance=range(actor.pos,point.x,point.z);
    if(distance>radius)return;
    amount=defend(amount,source?.at,bolt);
    if(!amount) {
      if(guard.parryAt===world.t&&source?.human)source.disrupt(GUARD.stagger);
      return;
    }
    player.life=world.life?.hurt(amount)??Math.max(0,player.life-amount);
    hud.hurt(world.t);
    cue(bolt?'Iron3':'Stone2',.79);
    if(player.life<=0){finish(false);return}
    if(trial.friend==='Mira'&&!player.usedAid&&player.life<HELP.MiraAt) {
      player.usedAid=true;
      player.life=world.life?.heal(HELP.MiraHealth)??Math.min(100,player.life+HELP.MiraHealth);
      hud.tip('Mira   ·   Health restored',world.t,1.57);
      fx.burst(actor.pos,TINT.coolant,++seed,18,1);
      cue('Near',.52);
    }
  }
  function strike(enemy,arm,chain,manual=false,core=false,point=null) {
    if(!enemy.alive||!trial||trial.result)return;
    const {type}=enemy;
    const ally=trial.friend==='Ren'?HELP.Ren:1;
    const precision=core?POWER.critical:manual?POWER.precise:1;
    const counter=player.counter>world.t;
    let force=punchPower(arm,chain)*ally*precision*(counter?POWER.counter:1);
    if(enemy.human) {
      enemy.reaction=chain===2?-1:1;
      if(enemy.type.weapon==='empty'&&!counter&&arm.kind==='hands') {
        if(enemy.block>.613) {
          force*=.421;
          cue('Wood3',.31);
          if(!trial.warnBlock) {
            hud.tip('He blocked   ·   Counter after his jab',world.t,1.53);
            trial.warnBlock=true;
          }
        }
        // Read a repeated jab, but let a well-timed counter through.
        if(chain===1)enemy.cover=.806;
      }
      if(enemy.mode==='sidestep'&&!counter&&!manual)force*=.573;
      if(counter||chain===3&&arm.kind==='hands')enemy.disrupt(GUARD.stagger);
    }
    player.counter=0;
    if(manual)hud.reticle.connect(world.t,core);
    const guard=enemy.guard>0;
    if(guard) {
      const splitter=arm.id==='axe'||core||counter||enemy.mode==='recover';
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
    origin.copy(point??enemy.at);
    if(!point) {
      // Move the impact to the visible surface of the guard or rotor.
      landing.copy(actor.pos);landing.y+=1.35;
      landing.sub(origin).normalize();
      origin.addScaledVector(landing,(enemy.human?.048:.371)*type.size);
    }
    const broken=guard&&!enemy.guard;
    const final=enemy.life<=0;
    const tint=guard||enemy.human?TINT.ice:core?TINT.sun:TINT.ember;
    const accent=chain===3||broken||final||core||counter;
    const size=type.size;
    fx.burst(origin,tint,++seed,enemy.human?9:final?34:accent?23:13,enemy.human?.47:final?1.66:.96);
    fx.ripple(origin,world.camera.position,tint,size*(enemy.human?.256:final?.821:accent?.486:.282),final?.43:.238);
    if(accent&&!enemy.human)fx.split(origin,actor.pos.y,++seed,final?15:broken?12:5,final?1.17:.79);
    if(core||counter)cue('Spark',.36);
    cue(guard?'Iron1':enemy.human?'Wood2':enemy.life?'Iron0':'Mechanism',enemy.life?.47:.64);
    if(!reduced.matches) {
      const pause=!enemy.life?IMPACT.finish:guard&&!enemy.guard?IMPACT.break:
        (arm.id==='axe'||core||chain===3)?IMPACT.heavy:IMPACT.small;
      player.pause=Math.max(player.pause,pause);
    }
    player.lastImpact=world.t;player.combo=chain;
    if(enemy.life<=0)enemy.breakApart();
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
      const inReach=distance<(arm.kind==='hands'&&enemy.human?arm.reach:arm.reach+allowance);
      const close=distance<1.38&&!shooting;
      const arc=arm.arc+(preview?AIM.assist:0);
      if((!inReach&&!preview)||delta>arc&&!close)continue;
      if(!preview&&!shooting) {
        origin.copy(actor.pos);origin.y+=1.266;
        // Striking through a kiosk or support should be no more effective
        // than firing through it. Use the same solids as manual aim.
        if(stopAtCover(actor.contact,origin,landing.copy(enemy.at)))continue;
      }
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
    const manual=aiming();
    const lock=manual?null:targetList(arm,actor.heading,true)[0]?.enemy;
    const heading=lock?bearing(actor.pos,lock.at):actor.heading;
    const chain=world.t-player.lastImpact<TIMING.combo?player.combo%3+1:1;
    let forward=0;
    if(arm.kind==='hands') {
      guard.stance=HAND.ready;
      if(lock)forward=clamp(range(actor.pos,lock.at.x,lock.at.z)-HAND.reach,0,HAND.step);
    }
    const challenge=lock?.human?lock:null;
    const pad=!trial&&arm.kind==='hands'?world.watch?.meleeTarget?.(heading,arm.reach):null;
    const facing=pad?bearing(actor.pos,pad):heading;
    player.shot={arm,clock:0,hit:false,heading,facing,chain,manual,forward,challenge,pad};
    // The last presented frame is the one the player clicked. If focus and
    // fire landed between frames, wait for the first composed eye frame.
    if(manual&&sight.valid)launchDart(player.shot);
    player.buffer=0;
    cue(ranged(arm)?'Near':'Wood1',.194);
    return true;
  }
  function publicHit(shot,from,direction,solid=false,personId=null) {
    if(trial||!world.watch||app.mode!=='play')return null;
    const {arm,chain,heading,manual}=shot;
    const power=punchPower(arm,chain)*(player.counter>world.t?POWER.counter:1);
    return {arm,chain,heading,power,manual,solid,targeted:!!personId,personId,
      origin:from.clone(),direction:direction.clone(),point:null};
  }
  function report(info,impact=null) {
    if(!info||trial||blocked()||app.mode!=='play'||world.wheel.active)return;
    if(impact)info.point=impact.clone();
    const contacts=world.watch?.strike?.(info);
    if(!contacts||info.solid)return;
    const points=Array.isArray(contacts)?contacts:[contacts];
    if(!points.length)return;
    for(const point of points) {
      fx.burst(point,TINT.ice,++seed,7,.437);
      fx.ripple(point,world.camera.position,TINT.ice,.167,.196,.421);
    }
    player.counter=0;player.combo=info.chain;player.lastImpact=world.t;
    if(info.manual)hud.reticle.connect(world.t,false);
    if(!reduced.matches)player.pause=Math.max(player.pause,info.chain===3?IMPACT.heavy:IMPACT.small);
    cue(info.arm.kind==='hands'?'Wood2':'Iron1',.312);
  }
  function launchDart(shot) {
    shot.hit=true;
    player.recoil=AIM.kick;
    const {enemy,core,muzzle,point,solid,from,axis,personId}=sight.release();
    const info=publicHit(shot,from,axis,solid,personId);
    const duration=clamp(muzzle.distanceTo(point)/AIM.pipeRange,AIM.dartTravel,.69);
    const wave=trial?.index;
    fx.ripple(muzzle,point,TINT.light,.102,.159,.537);
    fx.shoot(muzzle,point,duration,'pipe',impact=>{
      if(solid)fx.burst(impact,TINT.sun,++seed,7,.43);
      report(info,impact);
      if(!enemy?.alive||trial?.index!==wave)return;
      strike(enemy,shot.arm,shot.chain,true,core,impact);
    });
    cue('Off',.46);
  }
  function fire(shot) {
    const {arm,heading,chain}=shot;
    const list=targetList(arm,heading);
    if(!ranged(arm)){
      if(!trial) {
        origin.copy(actor.pos);origin.y+=1.249;
        axis.set(Math.cos(heading),0,Math.sin(heading));
        report(publicHit(shot,origin,axis));
      }
      for(let i=0;i<Math.min(arm.target,list.length);i++)strike(list[i].enemy,arm,chain);
      if(!list.length&&trial&&!trial.warnRange&&enemies.some(n=>n.alive&&n.type.shoots)) {
        trial.warnRange=true;
        const touch=app.hud.classList.contains('touch');
        hud.tip(touch?'Open your gear and choose darts or knives':'Close in or press 5 for darts',world.t,2.24);
      }
      cue(arm.id==='axe'?'Iron3':'Wood3',.32);
      return;
    }
    const target=list[0]?.enemy;
    const pipe=arm.kind==='dart';
    origin.copy(actor.pos);origin.y+=pipe?1.57:1.43;
    origin.x+=Math.cos(heading)*.46;origin.z+=Math.sin(heading)*.46;
    if(target)end.copy(target.at);
    else end.set(origin.x+Math.cos(heading)*Math.cos(actor.tilt)*arm.reach,
      origin.y+Math.sin(actor.tilt)*arm.reach,origin.z+Math.sin(heading)*Math.cos(actor.tilt)*arm.reach);
    axis.subVectors(end,origin).normalize();
    const person=trial?null:targetPerson(world,origin,axis,arm.reach);
    if(person)end.copy(origin).addScaledVector(axis,person.distance);
    landing.copy(actor.pos);landing.y=origin.y;
    const closeWall=stopAtCover(actor.contact,landing,origin);
    if(closeWall){end.copy(origin);origin.copy(landing)}
    const wall=closeWall||stopAtCover(actor.contact,origin,end);
    const info=publicHit(shot,origin,axis,wall,wall?null:person?.id);
    const speed=pipe?AIM.pipeRange:AIM.knifeRange;
    const duration=clamp(origin.distanceTo(end)/speed,.072,.685);
    const waveIndex=trial?.index;
    fx.shoot(origin,end,duration,arm.id,point=>{
      report(info,point);
      if(wall){fx.burst(point,TINT.sun,++seed,7,.43);return}
      if(trial?.index!==waveIndex||!target?.alive)return;
      const margin=.77*target.type.size+duration*1.36;
      if(target.at.distanceTo(point)<margin)strike(target,arm,chain);
    });
    cue('Off',.27);
  }
  function dodge() {
    if(!trial&&!world.watch?.active||blocked()||trial?.result||player.recharge>0||!actor.grounded||world.wheel.active)return false;
    const {forward,right}=world.keys.input;
    player.slip=STEP.duration;player.recharge=player.cooldown;
    const safe=player.safe;
    player.immune=Math.max(player.immune,safe);
    if(enemies.some(enemy=>enemy.alive&&enemy.until>0&&enemy.until<safe)) {
      player.counter=world.t+TIMING.counter;
      hud.tip('Perfect dodge   ·   Counter now',world.t,TIMING.counter);
      fx.ripple(actor.pos,null,TINT.ice,1.183,.381);
      fx.burst(actor.pos,TINT.coolant,++seed,13,.74);
      cue('Spark',.419);
    }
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
    stepForward(length,evadeAngle);
  }
  function stepForward(length,angle) {
    const steps=Math.ceil(length/STEP.substep);
    if(!steps)return;
    const dx=Math.cos(angle)*length/steps,dz=Math.sin(angle)*length/steps;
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
    for(const enemy of enemies)enemy.settle(dt,t);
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
        player.life=world.life?.heal(HELP.between)??Math.min(100,player.life+HELP.between);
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
  let warmed=false,lastSite=0;
  function warm() {
    if(world.frozen||world.t<.34)return;
    // Build the local roster during idle time. Linking against the existing
    // scene lighting lets the first visible attack reuse the same programs.
    if(!warmed) {
      warmed=true;
      const link=()=>{
        if(world.renderer.getContext().isContextLost())return;
        gear.prepare();
        world.renderer.compileAsync(equipmentGroup,world.camera,world.scene).catch(error=>{
          if(!world.renderer.getContext().isContextLost())console.warn('Gear shader warmup',error);
        });
      };
      if(window.requestIdleCallback)window.requestIdleCallback(link,{timeout:970});
      else requestAnimationFrame(link);
    }
    if(lastSite===world.point||!window.requestIdleCallback)return;
    lastSite=world.point;
    const site=trials.find(item=>item.id===lastSite);
    if(!site)return;
    const queue=[...new Set(site.rounds.flat())];
    const makeNext=()=>{
      if(world.point!==site.id||world.renderer.getContext().isContextLost())return;
      prepareFlight(queue.shift());
      if(queue.length)window.requestIdleCallback(makeNext,{timeout:1450});
    };
    window.requestIdleCallback(makeNext,{timeout:1200});
  }
  function step(dt,t) {
    if(recapUntil&&t>recapUntil){app.hud.classList.remove('trialSummary');recapUntil=0}
    warm();
    boxer.restore();gear.restore();
    if(blocked()) {
      if(equipmentGroup.visible)reset();
      equipmentGroup.visible=false;
      return;
    }
    equipmentGroup.visible=true;
    if((aiming()||covering())&&actor.inspect)actor.view(false);
    advanceGuard(dt);
    player.recoil=Math.max(0,player.recoil-dt);
    // Pause the hitting blade and formation for the accent, never the
    // camera, controller, world clock or a requested escape step.
    const held=Math.min(dt,player.pause);
    player.pause-=held;
    const elapsed=dt;
    dt-=held;
    if(player.slip>0)glide(elapsed);
    player.recharge=Math.max(0,player.recharge-dt);
    player.immune=Math.max(0,player.immune-dt);
    if(trial) {
      if(world.life&&!trial.result)player.life=world.life.hp;
      formation(dt,t);
    } else approach(dt,t);
    const shot=player.shot;
    if(shot) {
      if(shot.forward&&!shot.hit&&actor.grounded) {
        const hit=shot.arm.cycle*shot.arm.hit;
        stepForward(shot.forward*(smooth(shot.clock+dt,0,hit)-smooth(shot.clock,0,hit)),shot.heading);
      }
      shot.clock+=dt;
      if(!shot.manual&&!shot.hit&&shot.clock>=shot.arm.cycle*shot.arm.hit){
        shot.hit=true;fire(shot);
      }
      if(shot.clock>=shot.arm.cycle) {
        player.shot=null;fx.stop();
        if(player.buffer>0)attack();
      }
    }
    fx.advance(dt,elapsed);
    if(trial&&!aiming())focus=targetList(armed(),actor.heading,true)[0]?.enemy??null;
  }
  function pose(dt,t) {
    if(blocked())return;
    const shot=player.shot;
    const arm=shot?.arm??armed();
    const phase=shot?clamp(shot.clock/arm.cycle):0;
    const raised=aiming();
    const watching=!shot&&!guard.up&&focus?.human&&focus.alive&&arm.kind==='hands'&&
      !actor.first&&!actor.inspect&&actor.pace<.415&&focus.feet.distanceToSquared(actor.pos)<3.41;
    if(raised||shot||guard.up||watching) {
      const rate=1-Math.exp(-dt*(watching?7.8:27));
      const facing=watching?bearing(actor.pos,focus.feet):raised||guard.up||shot?.manual?actor.heading:shot.facing;
      actor.yaw+=angleGap(actor.yaw,facing)*rate;
    }
    const recovery=1-player.recoil/AIM.kick;
    const kick=reduced.matches?0:smooth(recovery,0,.181)*(1-smooth(recovery,.181,1));
    if(raised&&kick>0) {
      world.camera.rotateX(AIM.angle*kick);
      world.camera.updateMatrixWorld();
    }
    const lean=player.slip>0?Math.sin(Math.PI*player.slip/STEP.duration):0;
    const model=world.cast.lead.model;
    model.rotation.set(0,Math.PI/2-actor.yaw,0);
    const bare=arm.kind==='hands'&&(trial||world.watch?.active||shot||guard.up||guard.stance>0||guard.weight>.018||lean);
    if(lean>0&&!bare) {
      model.position.y-=.14*lean;
      model.rotateX(.183*lean);
      model.rotateZ(.213*lean*Math.sin(evadeAngle-actor.heading));
    }
    if(bare||trial?.defeat) {
      const fall=trial?.defeat?smooth(t-trial.ended,0,.548):0;
      if(fall&&actor.first&&!reduced.matches) {
        world.camera.position.y-=.301*fall;
        world.camera.updateMatrixWorld();
      }
      const ground=trial&&actor.grounded&&model.visible?shadows.planeAt(model,actor.pos,t):null;
      boxer.pose({phase,chain:shot?.chain,guard:guard.weight,hit:guard.hit,ground,
        side:lean?Math.sign(Math.sin(evadeAngle-actor.heading)):guard.side,duck:lean,
        target:shot?.challenge?.at??shot?.pad,slip:lean?evadeAngle-actor.yaw:null,fall});
      gear.fists(world.camera);
    } else gear.update(arm,phase,!!shot,!!trial,t,lean,evadeAngle-actor.heading,raised,kick,shot?.chain,
      raised?0:guard.hit,guard.side);
    if(raised) {
      const ray=sight.sample(arm.reach,!trial);
      focus=ray.enemy;
      if(shot?.manual&&!shot.hit)launchDart(shot);
      hud.reticle.paint(t,ray,phase,kick);
    } else {
      sight.reset();hud.reticle.paint(0,null);
    }
    framing.compose(dt,trial,enemies,bare,ranged(arm),reduced.matches);
    if(trial||roadside) {
      if(trial&&actor.grounded)shadows.actor(model,actor.pos,t);
      for(const enemy of people)if(enemy.model)shadows.actor(enemy.model,enemy.feet,t);
      shadows.paint(t);
    } else shadows.clear();
    if(shot)fx.swing(gear.tool,arm,phase,t,shot.chain);
    if(trial)hud.paint(t,player,enemies,focus,arm.kind==='hands'?guard:null);
  }
  return {reset,attack,release,equip,dodge,defend,trigger,commands,step,pose,victories,gear,
    get canGuard(){return canGuard()},get guarding(){return covering()},
    get canAim(){return canAim()},get aiming(){return aiming()},
    get active(){return !!trial},
    get health(){return world.life?.hp??player.life},get human(){return !!trial?.site.human},get bouts(){return wins},
    get round(){return trial?trial.index+1:0},
    get remaining(){return enemies.filter(enemy=>enemy.alive).length}
  };
}
