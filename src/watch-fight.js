import {Vector3} from 'three';
import {angleGap,bearing,clamp,ease,range,smooth} from './field.js';
import {ARMS,HOLSTER} from './arms.js';
import {healthOf} from './watch-record.js';
import {clearLine} from './watch-targets.js';
import {streetMotion,turn} from './watch-streets.js';

const FISTS=ARMS[HOLSTER];
const TIME={flinch:.271,brace:.63,stun:.329,wind:.521,lead:.143,cycle:.577,recover:.618,gap:1.085};
const FOOT={pursue:3.81,charge:4.16,retaliate:2.62,run:3.87,retreat:2.43,plant:.977,commit:1.316,lunge:2.62};
const HIT={height:1.286,step:.717,lock:.87,guard:1.247,counter:34,chip:.402,weak:.29};
const POWER={local:10,watch:14,hook:4};
const eye=new Vector3(),target=new Vector3(),prior=new Vector3();
const gap=(a,b)=>range(a,b.x,b.z);
function sight(contact,from,to) {
  eye.copy(from);target.copy(to);
  eye.y+=HIT.height;target.y+=HIT.height;
  return clearLine(contact,eye,target);
}

export function participant(person,post,at,yaw,hp) {
  const lane=post===1||person.phase>.5?-1:1;
  return {person,post,hp,at:at.clone(),yaw,pace:0,mode:'fight',elapsed:0,
    offset:(person.phase??.53)*3.91,stun:0,hit:0,guard:0,duck:0,side:1,phase:0,chain:1,
    blows:0,goal:new Vector3(),aim:new Vector3(),locked:0,until:Infinity,protected:false,
    lane,slide:0,escape:0,detour:0,searching:false,seen:false,sweep:lane*1.72,scan:0,
    struck:false,lastHit:-Infinity,slot:null,rig:null};
}
export function change(member,mode) {
  member.elapsed=member.phase=0;
  member.mode=mode;
  member.until=Infinity;
}
export function scatter(member,from) {
  change(member,'flee');
  member.escape=bearing(from,member.at)+member.lane*.124;
  member.slide=0;
}

// A work crew is more likely to stand its ground. Anyone will try to get
// clear of a blade. Named companions flee on the first blow, even at full
// health, and never enter the casualty list.
export function impact(member,info,actor,t) {
  const {person,post}=member;
  const {arm,power,chain}=info;
  const hands=arm.kind==='hands',heavy=!hands||power>=HIT.counter||chain===3;
  const facing=Math.abs(angleGap(member.yaw,bearing(member.at,actor.pos)))<HIT.guard;
  const blocked=hands&&!heavy&&facing&&member.guard>.47;
  const damage=Math.max(1,Math.round(power*(blocked?HIT.chip:1)));
  const brave=person.wardrobe==='Porter'||person.wardrobe==='Operator'||
    person.wardrobe==='Steward'&&person.phase<.41;
  member.hp=Math.max(person.friend?1:0,member.hp-damage);
  member.side=chain===2?-1:1;
  member.hit=blocked?.394:1;
  member.lastHit=t;
  const first=!member.struck;
  member.struck=true;
  if(!member.hp) {
    change(member,'down');
    member.pace=member.stun=member.guard=member.duck=0;
    member.seen=false;
  } else if(post<0&&(!brave||!hands||person.friend||member.hp<=healthOf(person)*HIT.weak)){
    scatter(member,actor.pos);
    member.protected=!!person.friend;
    member.stun=TIME.flinch;
  } else if(first&&post<0||heavy||member.mode==='flee'||member.mode==='leave') {
    change(member,'guard');
    member.stun=heavy?TIME.stun:TIME.flinch*.81;
  }
  return blocked;
}

export function streetFight(world,members,cue,receive) {
  const {actor}=world;
  const {contact}=actor;
  const motion=streetMotion(world,members);
  let nextPunch=0;
  function windUp(member,t) {
    member.aim.copy(actor.pos);
    member.locked=bearing(member.at,actor.pos);
    member.chain=member.blows%3+1;
    member.slide=0;
    change(member,'wind');
    nextPunch=t+TIME.gap;
    cue('Wood1',.284,member.at);
  }
  function punch(member) {
    const {at,aim,locked,chain}=member;
    const {pos}=actor;
    member.blows++;member.lane*=-1;
    if(actor.swimming||gap(pos,aim)>HIT.lock||gap(pos,at)>FISTS.reach||
      Math.abs(at.y-pos.y)>HIT.step||Math.abs(angleGap(locked,bearing(at,pos)))>FISTS.arc||
      !sight(contact,at,pos))return;
    const force=(member.post<0?POWER.local:POWER.watch)+(chain===3?POWER.hook:0);
    if(!receive(force,at)) {
      change(member,'recover');
      member.stun=TIME.stun;
      member.duck=.41;
    }
  }
  function swing(member,dt) {
    const {at,aim,locked}=member;
    turn(member,locked,dt,19.2);
    const previous=member.phase;
    member.phase=clamp(TIME.lead+member.elapsed/TIME.cycle);
    const room=gap(at,aim)-FOOT.plant;
    if(room>0&&previous<FISTS.hit)motion.advance(member,locked,Math.min(room,FOOT.lunge*dt),false);
    if(previous<FISTS.hit&&member.phase>=FISTS.hit)punch(member);
    if(member.phase>=1)change(member,'recover');
  }
  function pursue(member,dt,t,level) {
    const {at,post}=member;
    const distance=gap(at,actor.pos);
    const speed=post<0?FOOT.retaliate:level>1?FOOT.charge:FOOT.pursue;
    motion.approach(member,actor.pos,speed,dt,FOOT.plant);
    if(!world.events?.vehicle&&distance<FOOT.commit&&t>=nextPunch&&Math.abs(at.y-actor.pos.y)<HIT.step&&
      Math.abs(angleGap(member.yaw,bearing(at,actor.pos)))<.71&&sight(contact,at,actor.pos))windUp(member,t);
  }
  function update(member,t,dt,level,last) {
    member.elapsed+=dt;
    if(dt<=0)return;
    if(member.mode==='down'){
      member.hit=Math.max(0,member.hit-dt/TIME.flinch);
      return;
    }
    const {at,post}=member;
    const police=post>=0;
    prior.copy(at);
    member.hit=Math.max(0,member.hit-dt/TIME.flinch);
    member.duck=Math.max(0,member.duck-dt/TIME.stun);
    member.slide=Math.max(0,member.slide-dt);
    member.until=Infinity;
    if(member.stun>0){
      member.stun=Math.max(0,member.stun-dt);
      motion.advance(member,bearing(actor.pos,at),member.hit*dt*.724,false);
      if(member.mode!=='flee')turn(member,bearing(at,actor.pos),dt);
    } else if(member.mode==='home') {
      motion.approach(member,member.goal,1.52,dt);
    } else if(member.mode==='flee'||member.mode==='leave'){
      motion.flee(member,dt,member.mode==='leave'?FOOT.retreat:FOOT.run);
    } else if(member.mode==='wind'){
      const duration=TIME.wind*(police?1:1.16);
      turn(member,member.locked,dt,17);
      member.phase=TIME.lead*smooth(member.elapsed,0,duration);
      member.until=Math.max(0,duration-member.elapsed)+(FISTS.hit-TIME.lead)*TIME.cycle;
      if(member.elapsed>=duration) {
        change(member,'swing');
        member.phase=TIME.lead;
      }
    } else if(member.mode==='swing'){
      swing(member,dt);
      if(member.phase>0&&member.phase<FISTS.hit)member.until=(FISTS.hit-member.phase)*TIME.cycle;
    } else if(police&&!member.seen) {
      if(member.mode!=='seek')change(member,'seek');
      motion.search(member,last,t,dt);
    } else if(!police&&(gap(at,actor.pos)>6.38||actor.swimming||!sight(contact,at,actor.pos))){
      scatter(member,actor.pos);
    } else if(member.mode==='guard'||member.mode==='recover'){
      turn(member,bearing(at,actor.pos),dt);
      const pause=member.mode==='guard'?TIME.brace:TIME.recover;
      if(member.elapsed>pause)change(member,'fight');
    } else {
      if(member.mode!=='fight')change(member,'fight');
      pursue(member,dt,t,level);
    }
    motion.separate(member,dt);
    if(Number.isFinite(member.until)&&gap(member.aim,actor.pos)>HIT.lock)member.until=Infinity;
    const blocking=member.mode==='guard'||member.mode==='recover'&&member.elapsed<TIME.recover*.73;
    member.guard=ease(member.guard,blocking?1:0,18,dt);
    member.pace=ease(member.pace,gap(prior,at)/dt,16,dt);
  }
  return {update,reset(){nextPunch=0}};
}
