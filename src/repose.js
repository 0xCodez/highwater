import {Vector3,Quaternion} from 'three';
import {DEG,angleGap,clamp,mix,smooth} from './field.js';
import {command} from './event-motion.js';
import {notice} from './ui.js';
import {SEATS,FLOOR,seating} from './repose-seat.js';
import {sitting} from './repose-pose.js';

const MOVE={settle:1.235,recover:3,depth:.718,aisle:1.674,reach:1.261,span:.764,
  minGap:.605,speaker:1.22,start:.482,step:1.43,turn:.335,exit:1.084,depart:.352};
const VIEW={tilt:-.173,eye:1.248,pan:1.379};
const test=new Vector3(),floor=new Vector3(),axis=new Vector3(),up=new Vector3(0,1,0);
const eye=new Vector3(),target=new Vector3(),approach=new Vector3(),original=new Vector3();
const rotation=new Quaternion();
const stance=[0,-.238,.238,-.463,.463,-.719,.719];

// Rest uses the same single-occupant lifecycle as the other passenger
// actions. A seat only offers a place from the open aisle, never through
// the back, the armrest, a passing cart or the shop wall.
export function repose(world,api) {
  const {actor,cast,scenery}=world;
  const contact=scenery.contact,update=seating(world);
  const seats=SEATS.map(([x,z],i)=>({
    x,z,index:i,front:-Math.sign(z),yaw:-Math.sign(z)*Math.PI*.5,
    name:i<2?'Forum bench':'Transit Hall bench'
  }));
  const at=new Vector3(),arrival=new Vector3(),stand=new Vector3(),exit=new Vector3();
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let active=null,pose=null,phase='',clock=0,progress=0,walkTime=0,credit=0;
  let first=false,changedView=false,originYaw=0,walkYaw=0;
  let framing=0,offset=0,viewYaw=0,lookWeight=0,elapsed=0;
  const vehicle={
    kind:'bench',
    get name(){return active?.name??'Bench'},
    get resting(){return phase==='rest'},
    camera,commands:controls
  };
  function near() {
    if(active||actor.swimming||!actor.grounded||actor.wet||world.watch?.active||world.combat?.active
      ||Math.abs(actor.pos.y-FLOOR)>.141||actor.pos.x<596||actor.pos.x>645)return;
    for(const row of seats) {
      const distance=(actor.pos.z-row.z)*row.front;
      if(distance<.528||distance>MOVE.aisle||Math.abs(actor.pos.x-row.x)>MOVE.reach)continue;
      // Facing someone in the aisle still offers their dialogue even when
      // they step aside to let the traveller through.
      // Turn back towards the wood and the same E prompt offers the seat.
      const guest=world.nearest;
      if(guest&&Math.sin(actor.heading)*row.front>-.184&&distance>MOVE.depth) {
        const delta=approach.subVectors(guest.at,actor.pos);
        if(delta.lengthSq()<Math.max(distance,MOVE.speaker)**2
          &&delta.x*Math.cos(actor.heading)+delta.z*Math.sin(actor.heading)>.119
          &&world.town?.commands().some(item=>item.key==='E'))continue;
      }
      return row;
    }
  }
  function commands() {
    const row=near();
    return row?[command('Sit',()=>board(row))]:[];
  }
  function clearOfPeople(where,gap=MOVE.minGap) {
    for(const guest of cast.people) {
      if(!guest.rig)continue;
      const span=gap+(guest.parcel?.visible?.094:0);
      if(guest.at.distanceToSquared(where)<span*span)return false;
    }
    return true;
  }
  function clearFloor(where) {
    contact.focus(where.x,where.z);
    const found=contact.down(where.x,where.z,FLOOR,.123,.177);
    if(!found||Math.abs(found.position.y-FLOOR)>.083)return false;
    where.y=found.position.y;
    if(contact.overlap(where))return false;
    floor.copy(where);floor.y+=.133;
    return !contact.cast(floor,up,1.658);
  }
  function vacancy(row,out,entering) {
    const offset=clamp((entering?actor.pos.x:stand.x)-row.x,-MOVE.span,MOVE.span);
    const distances=entering?[MOVE.depth]:[1.083,.943,.817,MOVE.depth];
    const source=entering?actor.pos:stand;
    for(const distance of distances)for(const shift of stance) {
      const x=row.x+clamp(offset+shift,-MOVE.span,MOVE.span);
      test.set(x,FLOOR,row.z+row.front*distance);
      if(!clearOfPeople(test)||!clearFloor(test))continue;
      if(!contact.clear(source,test.x-source.x,test.z-source.z))continue;
      if(entering) {
        // Ensure the midpoint of the approach stays clear of a parcel as
        // well. A person beside the seat can still use another free place.
        approach.copy(source).lerp(test,.51);
        if(!clearOfPeople(approach,.46))continue;
      }
      out.copy(test);
      return true;
    }
    return false;
  }
  function board(row) {
    if(row!==near())return;
    if(!vacancy(row,stand,true)) {
      world.say(row.name,'Give the people in front a moment to pass.',2.25);
      return;
    }
    pose??=sitting(cast.lead);
    first=actor.first;
    originYaw=actor.yaw;
    arrival.copy(actor.pos);
    if(!api.board(vehicle,first))return;
    // api.board resets the traveller's view. Begin an arc at the current
    // camera even when the player had been looking over their shoulder.
    actor.direction=actor.heading;
    actor.pitch=actor.tilt;
    active=row;
    phase='walk';
    changedView=false;
    clock=progress=elapsed=framing=credit=lookWeight=0;
    const gap=stand.distanceTo(arrival);
    walkYaw=gap>.154?Math.atan2(stand.z-arrival.z,stand.x-arrival.x):originYaw;
    walkTime=MOVE.start+gap/MOVE.step+MOVE.turn*Math.abs(angleGap(walkYaw,row.yaw))/Math.PI;
    at.set(stand.x,FLOOR,row.z);
    // The front three-quarter view keeps the clock and upper arcade in
    // view. Approach from the west on the north side near Dalia's book.
    const toward=row.index===1?1:-1;
    viewYaw=Math.atan2(-row.front,toward*.866);
    offset=angleGap(actor.heading,viewYaw);
    if(reduced?.matches)offset=0;
    if(gap>.283)api.cue('Stone1',.196);
  }
  function controls() {
    if(phase==='rise'||phase==='return'||phase==='depart')return [];
    const label=phase==='rest'?'Stand up':'Cancel';
    return [command(label,()=>{
      if(phase==='walk') {
        phase='return';exit.copy(arrival);
      } else {
        if(!vacancy(active,exit,false)){
          world.say(active.name,'Wait for the aisle to clear.',1.73);
          return;
        }
        phase='rise';
        api.cue('Wood1',.127);
      }
    })];
  }
  function leave(place) {
    const row=active;
    pose?.release();
    const pitch=actor.tilt/DEG,heading=actor.heading;
    const view=actor.first;
    const angle=phase==='return'?originYaw:row.yaw;
    // Finish with a fresh terrain anchor and the current orbit. A held
    // movement key cannot carry momentum across the passenger transition.
    world.keys.clear();
    api.leave([place.x,place.z,heading/DEG,place.y],pitch,view);
    actor.yaw=angle;
    active=null;phase='';credit=0;
    api.cue('Stone0',.193);
  }
  function settleView(delta,turn) {
    if(first!==actor.first) {
      first=actor.first;
      changedView=true;
      actor.direction=actor.heading=first?actor.yaw:viewYaw;
      turn=0;
      actor.pitch=actor.tilt=first?-.137:VIEW.tilt;
    }
    if(first) {
      actor.heading+=turn;
      actor.direction=actor.yaw+clamp(angleGap(actor.yaw,actor.direction+turn),-VIEW.pan,VIEW.pan);
    } else if(!changedView&&delta) {
      actor.direction+=delta*offset;
      actor.heading+=delta*offset;
    }
    actor.gaze=0;
  }
  function follow(from,to,weight,dt) {
    const delta=actor.pos.distanceTo(test.lerpVectors(from,to,weight));
    actor.pos.copy(test);
    actor.pace=dt>0?clamp(delta/dt*1.48,0,1.91):0;
    actor.stride+=delta;
  }
  function step(dt) {
    update(stand.x,at.z,smooth(progress,.571,.968));
    if(!active)return;
    pose.release();
    if(api.vehicle!==vehicle) {reset();return}
    elapsed+=dt;
    const old=framing,facing=actor.yaw;
    const returning=phase==='return',rising=phase==='rise';
    if(phase==='walk'||returning) {
      clock=clamp(clock+(returning?-dt:dt),0,walkTime);
      const u=clock/walkTime;
      const amount=smooth(u,.041,.81);
      follow(arrival,stand,amount,dt);
      const strideYaw=originYaw+angleGap(originYaw,walkYaw)*smooth(u,0,.23);
      actor.yaw=strideYaw+angleGap(strideYaw,active.yaw)*smooth(u,.317,.978);
      framing=smooth(u,.08,.986);
      if(returning&&clock<=0) {
        settleView(framing-old,angleGap(facing,actor.yaw));
        leave(exit);return;
      }
      if(!returning&&clock>=walkTime) {
        phase='settle';actor.pace=0;actor.yaw=active.yaw;
      }
    } else if(phase==='settle'||rising) {
      const previous=progress;
      progress=clamp(progress+(rising?-dt/MOVE.exit:dt/MOVE.settle));
      actor.pace=actor.air=0;
      actor.pos.copy(stand);
      if(rising) {
        framing=smooth(progress,0,.763);
        if(progress<=0) {
          // A pedestrian may have turned into our intended exit during
          // the rise. Already standing in a safe spot, so recheck now.
          if(!vacancy(active,exit,false)||stand.distanceToSquared(exit)<.003){
            leave(stand);return;
          }
          phase='depart';
          clock=0;
          walkTime=Math.max(MOVE.depart,stand.distanceTo(exit)/MOVE.step);
        }
      } else if(progress>=1) {
        phase='rest';
        credit=0;
        if(!world.clean&&world.life?.hp<world.life?.max)notice('Resting  ·  +1 health every 3 seconds',2320);
      } else if(previous<.758&&progress>=.758)api.cue('Wood0',.182);
    } else if(phase==='depart') {
      clock+=dt;
      const stride=clamp(clock/walkTime);
      follow(stand,exit,smooth(stride),dt);
      const heading=Math.atan2(exit.z-stand.z,exit.x-stand.x);
      if(!actor.first)actor.yaw=active.yaw+angleGap(active.yaw,heading)*Math.sin(Math.PI*stride);
      if(clock>=walkTime){leave(exit);return}
    } else if(phase==='rest'&&!world.frozen) {
      if(world.life?.hp>0&&world.life.hp<world.life.max) {
        credit+=dt;
        while(credit>=MOVE.recover-1e-8) {
          world.life.heal(1);credit-=MOVE.recover;
        }
      } else credit=0;
    }
    actor.vel.set(0,0,0);
    actor.yLook=actor.pos.y;
    actor.grounded=true;
    settleView(framing-old,angleGap(facing,actor.yaw));
  }
  function camera(view,person,direction,side,visible) {
    if(!active||framing<.0001)return visible;
    const low=smooth(progress,.13,.926);
    const retreat=smooth(progress,.023,.91);
    const narrow=clamp((1.07-view.aspect)/.56);
    const pitch=clamp(person.tilt,-1.057,.567);
    const yaw=person.heading;
    axis.set(Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),Math.sin(yaw)*Math.cos(pitch));
    if(person.first) {
      eye.copy(person.pos);
      eye.y+=mix(1.632,VIEW.eye,low);
      // Lean over the knees on the way down and up. Keep the lens
      // ahead of the collar even at the lowest portrait pitch.
      const forehead=.176*(1-smooth(progress,.412,.807));
      const forward=.429+.038*narrow*smooth(-pitch,.473,1.021);
      eye.z+=active.front*((forward-MOVE.depth)*retreat+.213*Math.sin(Math.PI*progress)+forehead);
      view.position.lerp(eye,framing);
      view.lookAt(target.copy(view.position).add(axis));
      lookWeight=angleGap(yaw,active.yaw);
      // A seated first-person look still sees shoes and hands.
      return progress>.021;
    }
    lookWeight=0;
    target.copy(person.pos);
    target.y+=mix(1.176,.681,low);
    target.z+=(.217-MOVE.depth)*active.front*retreat;
    const boom=clamp(person.radius*.99,2.6,4.95)*(1+.438*narrow);
    eye.copy(target).addScaledVector(axis,-boom);
    eye.y+=.279;
    contact.arm(target,eye);
    original.copy(view.position);
    rotation.copy(view.quaternion);
    view.position.copy(eye);
    view.lookAt(target);
    view.position.lerp(original,1-framing);
    view.quaternion.slerp(rotation,1-framing);
    const room=eye.distanceTo(target);
    view.fov=mix(view.fov,mix(40.6+14*narrow,30+7*narrow,person.zoom),framing);
    return room>.705;
  }
  function after() {
    if(!active||progress<=0)return;
    const depth=(actor.pos.z-at.z)*active.front;
    pose.mount(depth,progress,elapsed,lookWeight,actor.first);
  }
  function reset() {
    pose?.release();
    active=null;phase='';
    clock=progress=credit=framing=elapsed=0;
  }
  return {commands,step,after,reset};
}
