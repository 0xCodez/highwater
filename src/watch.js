import {Vector3} from 'three';
import {angleGap,bearing} from './field.js';
import {memory,save} from './save.js';
import {$,notice} from './ui.js';
import {ARMS,HOLSTER,ranged} from './arms.js';
import {ringCamera} from './combat-view.js';
import {watchRecord,healthOf,OFFICERS,FINES,LOSS} from './watch-record.js';
import {watchTargets,clearLine} from './watch-targets.js';
import {watchCast,MAX_RESIDENTS} from './watch-cast.js';
import {canSee,patrolEntry} from './watch-streets.js';
import {participant,streetFight,impact,scatter,change} from './watch-fight.js';
import {watchHud} from './watch-hud.js';
import {advanceFall,knockDown} from './motor-impact-fall.js';

const TIME={sense:.071,save:1.17,restSave:5.21,retry:.82,fallen:5.47,flight:7.48,departure:4.54};
const RADIUS={report:5.91,render:36,withdraw:19,threat:5.16,frame:2.69};
const ROAD={severe:11.36,report:5.3,clear:23,impact:2.43};
const HANDS={site:{human:true}};
const NO_COMMANDS=[];
const last=new Vector3(),eye=new Vector3(),witness=new Vector3();

// A short rising two-note call and a quieter falling reply belong to
// the patrol. Keep them distinct from Mallow's whistle on the same bus.
function signal(bus,pan,reply=false) {
  const engine=bus?.context;
  if(!memory.sound||engine?.state!=='running')return;
  const voice=engine.createStereoPanner?.();
  if(voice){voice.pan.value=pan;voice.connect(bus)}
  const notes=reply?[1174.66,880]:[880,1318.51];
  for(const [i,pitch] of notes.entries()) {
    const start=engine.currentTime+.157*i,span=i?.213:.106;
    const note=engine.createOscillator(),envelope=engine.createGain();
    const level=reply?.035:.052;
    note.frequency.setValueAtTime(pitch*.912,start);
    note.frequency.exponentialRampToValueAtTime(pitch,start+.024);
    note.frequency.exponentialRampToValueAtTime(pitch*.958,start+span);
    envelope.gain.setValueAtTime(0,start);
    envelope.gain.linearRampToValueAtTime(level,start+.013);
    envelope.gain.exponentialRampToValueAtTime(level*.72,start+span*.72);
    envelope.gain.exponentialRampToValueAtTime(.0001,start+span);
    note.connect(envelope);envelope.connect(voice??bus);
    note.onended=()=>{note.disconnect();envelope.disconnect();if(i)voice?.disconnect()};
    note.start(start);note.stop(start+span+.004);
  }
}

export function neighbourhoodWatch(world) {
  const {actor,cast,app}=world;
  const {contact}=actor;
  const people=cast.crowd.guests.map(guest=>guest.person);
  for(const seller of world.life?.staff??[])people.push(seller.person);
  const book=watchRecord(world.frozen?null:memory.watch,people);
  const {state}=book;
  if(!world.frozen)memory.watch=state;
  const members=new Map();
  const actors=watchCast(world),targets=watchTargets(world,members,absent);
  const hud=watchHud(world),fight=streetFight(world,members,cue,receive);
  const camera=ringCamera(world);
  const focus=[{alive:true,feet:actor.pos}];
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false,threat=false,arriving=false,defeated=false,nextSense=0,checkpoint=0;
  let receipt='',accident=null;
  const wanted=()=>state.level>0;
  const blocked=()=>world.frozen||world.combat.active||!!world.events.vehicle||world.events.locked||world.ride.active;
  const driving=()=>!!world.motor?.current&&world.motor.current===world.events.vehicle;
  const canYield=()=>(!blocked()||driving()&&!world.frozen)&&!world.wheel.active&&app.mode==='play';
  const playable=()=>canYield()&&!blocked()&&!actor.swimming;
  const amount=()=>Math.min(FINES[state.level],world.life?.coins??0);
  const pan=at=>at?Math.sin(angleGap(actor.heading,bearing(actor.pos,at)))*.73:0;

  function cue(name,level,at=null,rate=1) {
    app.audio?.effect(name,level,pan(at),rate);
  }
  function absent(id) {
    return members.has(id)||state.residents[id]?.away>0||state.sheltered.includes(id);
  }
  function remove(member) {
    actors.release(member);
    members.delete(member.person.id);
  }
  function depart(member) {
    if(member.roadWitness&&!member.struck) {
      const guest=cast.crowd.guests.find(item=>item.person===member.person);
      if(guest)cast.crowd.rejoin(guest,member.at,member.yaw);
    }
    remove(member);
  }
  // Warp releases the drawn bodies, never the outstanding case. Dispatch,
  // officer locations, health and the remaining search survive a reload.
  function reset() {
    for(const member of members.values())remove(member);
    visible=threat=defeated=false;arriving=wanted();
    nextSense=0;accident=null;
    hud.hide();camera.reset();fight.reset();targets.reset();
  }
  function receive(force,from) {
    if(blocked()||defeated||!wanted())return false;
    const damage=world.combat.defend(force,from);
    if(!damage)return false;
    defeated=world.life.hurt(damage)<=0;
    cue('Stone2',.63,from,.86);
    return true;
  }
  function finish(outcome) {
    const due=amount();
    book.standDown(outcome);
    visible=threat=arriving=false;
    fight.reset();hud.hide();
    for(const member of members.values()) {
      if(member.mode==='down'||member.mode==='home'||member.fall)continue;
      if(member.person.friend||member.at.distanceTo(actor.pos)>RADIUS.withdraw)depart(member);
      else {
        member.escape=bearing(actor.pos,member.at);
        member.stun=member.slide=member.guard=0;
        member.seen=false;
        change(member,'leave');
      }
    }
    if(outcome==='escape') {
      cue('DownCall',.278,null,.92);
      notice('The watch lost your trail');
    } else if(outcome==='surrender') {
      world.keys.clear();world.combat.reset();
      if(due)world.life.fine(due,'Surrendered');
      else notice('Surrendered · Released without a fine');
      cue('DownCall',.342);
    } else {
      world.life.defeat('Street fight');
      world.warp(world.point,{firstPerson:actor.first,marker:world.guide,goal:world.goal,lighting:world.lighting});
    }
    if(outcome!=='defeat')receipt=$('notice')?.textContent??'';
    save();
  }
  function commands() {
    if(!wanted()||!canYield())return NO_COMMANDS;
    const due=amount();
    return [{key:'X',action:'surrender',name:due?'Surrender · '+due+(due===1?' coin':' coins'):'Surrender'}];
  }
  function trigger(action) {
    if(action!=='surrender'&&action!=='extra'||!commands().length)return false;
    if(driving()&&world.motor.current.speed)return false;
    finish('surrender');
    return true;
  }

  function recruit(source,reserved,motor=false) {
    const person=source.person;
    const already=members.get(person.id);
    if(already)return already;
    const civilians=[];
    for(const member of members.values())if(member.post<0&&!member.fall&&member.mode!=='home')civilians.push(member);
    if(!motor&&civilians.length>=MAX_RESIDENTS){
      if(!reserved)return null;
      // Direct contacts take priority over a fleeing witness, a previous
      // victim out of view, or someone already on the ground.
      const score=member=>(!member.struck?100:member.mode==='down'?60:0)+member.at.distanceTo(actor.pos);
      const spare=civilians.filter(item=>!reserved.has(item.person.id)).sort((a,b)=>score(b)-score(a))[0];
      if(!spare)return null;
      depart(spare);
    }
    const hp=state.residents[person.id]?.hp??healthOf(person);
    const member=participant(person,-1,source.at,source.yaw,hp);
    member.pace=source.pace??0;
    actors.dress(member,source);
    members.set(person.id,member);
    return member;
  }
  function occupied(point) {
    for(const member of members.values()) {
      if(member.at.distanceToSquared(point)<.49)return true;
      if(!member.fall)continue;
      for(const part of member.fall.particles)if(part.at.distanceToSquared(point)<.314)return true;
    }
    return false;
  }
  function clearReceipt() {
    if(!receipt)return;
    const line=$('notice');
    if(line?.textContent===receipt)line.classList.remove('open');
    receipt='';
  }

  // The chassis has already established an unobstructed, moving contact.
  // Hand the same person to the watch until their feet are back on the
  // street. Settling, getting up and paying a fine are independent clocks.
  function motorStrike(vehicle,hit) {
    if(world.frozen||!driving()||vehicle!==world.motor.current||!vehicle.speed)return false;
    const source=hit.entry;
    if(!source.rig?.model.visible||source.fall||source.mode==='down')return false;
    if(source.post==null&&absent(source.person.id))return false;
    const member=recruit(source,null,true);
    if(!member||member.fall||!member.hp)return false;
    const opening=!wanted();
    member.fall=knockDown(vehicle,hit,source.rig);
    const {post,person,fall}=member;
    const strength=fall.speed;
    const injury=strength>=ROAD.severe?member.hp:Math.round(6+strength*2.16+.236*strength*strength);
    member.hp=Math.max(person.friend?1:0,member.hp-injury);
    member.at.copy(hit.at);
    member.mode='down';member.elapsed=member.phase=member.pace=0;
    member.stun=member.duck=member.hit=member.guard=0;
    member.seen=member.searching=false;member.until=Infinity;
    member.struck=member.protected=true;member.lastHit=hit.time;
    const killed=!member.hp;
    book.file(post>=0||strength>=ROAD.report?2:1,killed,hit.at);
    if(post>=0) {
      if(killed)book.relieve(post);
      else state.posts[post].hp=member.hp;
    } else if(!person.friend)book.update(person,member.hp);
    const name=person.name??person.id;
    const volume=Math.min(.93,.32+.051*strength);
    cue('Wood3',volume,hit.at,.69);
    cue('Iron2',volume*.49,hit.at,.82);
    if(opening) {
      clearReceipt();accident=hit.at.clone();arriving=true;
      signal(app.audio?.bus,pan(hit.at));
    }
    if(killed) {
      const cost=Math.min(LOSS,world.life.coins);
      if(cost)world.life.fine(cost,'Restitution');
      hud.report(post>=0?'Officer down':name+' died',3.23);
      cue('DownCall',.427,hit.at,.72);
    } else hud.report(name+' knocked down',ROAD.impact);
    world.keys.input.auto=false;
    world.events.talk=null;world.speech=null;world.nearest=null;
    threat=true;nextSense=0;save();
    return true;
  }
  function land(at,speed) {
    cue('Stone2',Math.min(.67,.23+speed*.036),at,.68);
  }
  function recovered(member) {
    const {person,post,at,yaw}=member;
    member.fall=null;member.protected=false;
    if(post>=0) {
      if(wanted())change(member,'seek');
      else {change(member,'leave');member.escape=bearing(actor.pos,at)}
      nextSense=0;
      return;
    }
    const record=state.residents[person.id];
    if(record)record.away=0;
    const guest=cast.crowd.guests.find(g=>g.person===person);
    if(guest)cast.crowd.rejoin(guest,at,yaw);
    else {
      // The shop is fixed to the address. Keep its attendant on the
      // walking rig until they reach the counter instead of moving the
      // location of the counter to wherever they happened to land.
      const clerk=world.life.staff.find(g=>g.person===person);
      if(clerk) {
        member.goal.copy(clerk.at);
        member.protected=true;member.struck=false;
        change(member,'home');
        return;
      }
    }
    remove(member);
  }
  function alarm(at,roadWitness=false) {
    let closest=null,best=RADIUS.report;
    eye.copy(at);eye.y+=1.33;
    for(const guest of cast.people) {
      if(!guest.rig||guest.person.friend||absent(guest.person.id))continue;
      const distance=guest.at.distanceTo(at);
      if(distance>=best)continue;
      witness.copy(guest.at);witness.y+=1.42;
      if(!clearLine(contact,eye,witness))continue;
      closest=guest;best=distance;
    }
    if(!closest)return;
    const runner=recruit(closest);
    if(runner) {
      runner.roadWitness=roadWitness;
      scatter(runner,actor.pos);
    }
  }
  function strike(info) {
    if(!playable()||!Number.isFinite(info?.power)||info.power<=0)return null;
    const hits=targets.contacts(info);
    if(!hits.length)return null;
    const opening=!wanted();
    const reserved=new Set(hits.map(hit=>hit.entry.person.id));
    const points=[];
    let losses=0,report='';
    for(const {entry,point} of hits) {
      const member=recruit(entry,reserved);
      if(!member)continue;
      const {person,post}=member;
      const covered=impact(member,info,actor,world.t);
      if(covered)cue('Wood3',.357,member.at);
      const killed=member.hp===0;
      const severity=post>=0||info.arm.kind!=='hands'?2:1;
      book.file(severity,killed,actor.pos);
      if(post<0) {
        book.update(person,member.hp);
        if(person.friend)hud.report(person.id+' ran for cover');
      } else if(killed)book.relieve(post);
      else state.posts[post].hp=member.hp;
      if(killed) {
        losses++;
        report=post>=0?'Officer down':(person.name??person.id)+' died';
      }
      points.push(point);
    }
    if(!points.length)return null;
    // A fresh report can arrive before the previous receipt has faded.
    // Leave a newer notice from the story or a shop untouched.
    if(opening)clearReceipt();
    if(losses){
      const due=Math.min(LOSS*losses,world.life.coins);
      if(due)world.life.fine(due,'Restitution');
      hud.report(losses===1?report:losses+' deaths',3.23);
      cue('DownCall',.427,points[0],.72);
    }
    world.keys.input.auto=false;
    world.events.talk=null;world.speech=null;world.nearest=null;
    if(opening){
      for(const member of members.values())if(member.mode==='leave')depart(member);
      alarm(hits[0].entry.at);
      arriving=true;
      signal(app.audio?.bus,0);
      world.store();
    }
    nextSense=0;threat=true;
    save();
    return points.length===1?points[0]:points;
  }

  function dispatch(dt) {
    const limit=Math.min(OFFICERS.length,state.level);
    arriving=false;
    for(let i=0;i<limit;i++){
      const post=state.posts[i],officer=OFFICERS[i];
      post.wait=Math.max(0,post.wait-dt);
      if(members.has(officer.id))continue;
      if(i===0&&!post.at&&post.wait>0)arriving=true;
      if(post.wait>0||last.distanceToSquared(actor.pos)>RADIUS.render**2)continue;
      const at=patrolEntry(world,members,last,post,i);
      if(!at){post.wait=TIME.retry;continue}
      const yaw=post.at?post.yaw:bearing(at,last);
      const member=participant(officer,i,at,yaw,post.hp);
      members.set(officer.id,member);
      actors.dress(member);
      if(!post.at)signal(app.audio?.bus,pan(at),true);
      post.at=at.toArray();
      nextSense=0;
    }
  }
  function observe(t) {
    if(t<nextSense)return;
    nextSense=t+TIME.sense;visible=false;
    for(const member of members.values()){
      if(member.post<0||member.mode==='down'||member.mode==='leave')continue;
      const vehicle=driving()?world.motor.current:null;
      // Look at the occupied van. Its own shell is not cover against a
      // sighting, but a different van, shop wall or fence still is.
      if(vehicle)vehicle.contact.enabled=false;
      member.seen=(!blocked()||!!vehicle)&&canSee(contact,member,vehicle?.at??actor.pos,state.level);
      if(vehicle)vehicle.contact.enabled=true;
      if(member.seen)visible=true;
    }
    if(visible){
      book.sight(driving()?world.motor.current.at:actor.grounded?actor.pos:actor.anchor);
      last.fromArray(state.last);
      for(const member of members.values())member.searching=false;
    }
  }
  function retire(member) {
    const {mode,at,elapsed}=member;
    if(member.fall)return !member.hp&&member.fall.age>TIME.fallen&&at.distanceToSquared(actor.pos)>ROAD.clear**2;
    if(mode==='home')return at.distanceToSquared(member.goal)<.073**2||at.distanceToSquared(actor.pos)>ROAD.clear**2;
    if(mode==='down')return elapsed>TIME.fallen;
    if(mode==='leave')return elapsed>TIME.departure||at.distanceToSquared(actor.pos)>RADIUS.withdraw**2;
    if(mode==='flee')return elapsed>TIME.flight||at.distanceToSquared(actor.pos)>RADIUS.withdraw**2;
    return false;
  }
  function simulate(dt,t) {
    if(accident){if(wanted())alarm(accident,true);accident=null}
    if(wanted()){
      last.fromArray(state.last);
      dispatch(dt);observe(t);
      if(!visible)state.left=Math.max(0,state.left-dt);
      if(!state.left){finish('escape');return}
    }
    threat=visible;
    for(const member of members.values()){
      if(retire(member)) {depart(member);continue}
      if(member.fall) {
        if(advanceFall(member,contact,dt,t,land))recovered(member);
        continue;
      }
      if(!blocked()||!wanted()||driving())fight.update(member,t,dt,state.level,last);
      if(defeated){finish('defeat');return}
      if(member.post>=0&&member.hp&&wanted()){
        const post=state.posts[member.post];
        member.at.toArray(post.at);post.yaw=member.yaw;
      }
      if(member.hp&&member.struck&&member.mode!=='leave'&&member.mode!=='flee'&&
        member.at.distanceToSquared(actor.pos)<RADIUS.threat**2)threat=true;
    }
  }
  function step(dt,t) {
    if(world.frozen)return;
    const recovered=book.recover(dt,members);
    if(wanted()||members.size) {
      const {name,slot}=contact.lastGround;
      simulate(dt,t);
      // Ground probes for six other people must never change the player's
      // material sample, audio surface, or subsequent camera sweep.
      contact.lastGround.name=name;contact.lastGround.slot=slot;
      contact.focus(actor.pos.x,actor.pos.z);
    }
    if(recovered||(wanted()||book.pending)&&t>=checkpoint) {
      save();checkpoint=t+(wanted()?TIME.save:TIME.restSave);
    }
  }
  function after(dt,t) {
    if(world.frozen||!wanted()&&!members.size)return;
    let fighter=null,best=RADIUS.frame;
    for(const member of members.values()){
      actors.pose(member,t,dt);
      if(!member.hp||member.fall||member.mode==='home'||member.mode==='leave'||member.mode==='flee'&&t-member.lastHit>1||member.mode==='seek')continue;
      const distance=member.at.distanceTo(actor.pos);
      if(distance>=best||Math.abs(angleGap(actor.heading,bearing(actor.pos,member.at)))>1.19)continue;
      fighter=member;best=distance;
    }
    if(!blocked()&&!actor.swimming){
      const arm=ARMS[world.wheel.equipped]??ARMS[HOLSTER];
      // Share the arena's camera easing, wall sweep and reduced-motion path
      // for a close exchange only. No target lock or movement is applied.
      if(fighter)focus[0].feet=fighter.at;
      camera.compose(dt,fighter?HANDS:null,focus,arm.kind==='hands',ranged(arm),reduced.matches);
      if(wanted()&&!actor.inspect&&!ranged(arm)&&cast.lead.model.visible)actors.clearView(fighter,members);
    }
    hud.paint(state,members,last,visible,arriving);
  }
  return {step,after,reset,commands,trigger,absent,strike,motorStrike,occupied,
    get participants(){return members.values()},
    override(guest){return absent(guest.person.id)},
    targetRay(origin,unit,limit){return playable()?targets.targetRay(origin,unit,limit):null},
    meleeTarget(heading,reach){return playable()?targets.meleeTarget(heading,reach):null},
    get active(){return wanted()},
    get wanted(){return state.level},
    get danger(){return threat}
  };
}
