import {Vector3} from 'three';
import {clamp,mix,smooth,ease,angleGap} from './field.js';
import {equestrian} from './horse-rider.js';
import {button,keycap,notice} from './ui.js';
import {mountModel} from './horse-model.js';
import {trail,offset,rideIntervals} from './horse-ground.js';
import {GAITS} from './horse-gaits.js';
export {prepareMallow} from './horse-prep.js';

const V=(...args)=>new Vector3(...args);
const MOTION={rise:1.447,hopOff:1.047,walk:GAITS[0].speed,trot:GAITS[1].speed,
  canter:5.473,gallop:GAITS[3].speed,reach:2.86,approach:3.73,turn:2.03,turnAtPace:1.232};
const VIEW={min:2.71,base:1.48,eye:2.427,speed:.967,tilt:-.146,shoulder:.142,orbit:.91};
const STABLE={at:[5.68,26.58,1.283],yaw:-3.034};
const SILHOUETTE=[
  [-.686,1.169,.468],[-.113,1.199,.467],[.447,1.217,.458],[.756,1.728,.362],
  [1.094,1.945,.301],[1.412,1.621,.208],[-.795,.526,.242],[.529,.532,.248]
];
const sine=Math.sin,cosine=Math.cos;
const bearing=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x);
const blendAngle=(from,to,t)=>from+angleGap(from,to)*t;
const along=(path,target,distance)=>{
  for(let j=1;j<path.length;j++) {
    const a=path[j-1],b=path[j];
    const gap=a.distanceTo(b);
    if(distance<=gap||j===path.length-1) {
      target.lerpVectors(a,b,clamp(distance/Math.max(gap,.00001)));
      return bearing(a,b);
    }
    distance-=gap;
  }
  return 0;
};
function gait(input) {
  const forward=clamp(input.forward,-1,1);
  if(forward<0)return MOTION.walk*forward;
  const fast=input.fast;
  if(input.focus)return forward*MOTION.walk;
  if(fast)return forward*MOTION.gallop;
  if(input.auto)return MOTION.trot;
  return forward*MOTION.canter;
}

export function riding(world) {
  const {actor,app,scenery}=world;
  const contact=scenery.contact;
  const path=trail(contact);
  const horse=mountModel(world);
  const rider=equestrian(world,horse);
  const home=V(...STABLE.at),location=home.clone();
  const cameraFocus=V(),cameraGoal=V(),cameraAim=V(),look=V();
  const lastGood=home.clone(),spawn=V(),finish=V(),stand=V();
  const rest=contact.ground(home.x,home.z,home.y,.49,1.22);
  if(rest!=null)location.y=home.y=rest;
  let yaw=STABLE.yaw,pace=0,state='still',elapsed=0,phase=0,turn=0,slope=0;
  let fromYaw=0,fromLook=0,savedDistance=actor.distance,side=1,route=null,arrival=null,walkIn=0;
  let travel=0,actual=0,headingChange=0,pulse=0;
  const leadIcon=button('Call Mallow','horse',()=>world.act('horse'),'tool whistle');
  if(world.hud.quick) {
    leadIcon.className='quickItem whistle';
    leadIcon.append(document.createTextNode('Call Mallow'));
    world.hud.quick.list.prepend(leadIcon);
  } else {
    if(!world.small)leadIcon.append(keycap('Z'));
    app.hud.append(leadIcon);
  }
  const active=()=>state==='saddle'||state==='on'||state==='off';
  const near=()=>state==='still'&&!actor.swimming&&actor.grounded
    &&location.distanceToSquared(actor.pos)<MOTION.reach*MOTION.reach&&Math.abs(location.y-actor.pos.y)<1.1;
  const sound=(leg,speed)=>app.audio?.hoof(leg,speed);

  function call() {
    if(state==='saddle')return dismount();
    if(state!=='still'||world.events.vehicle||world.events.locked||!actor.grounded||actor.swimming)return;
    if(near())return mount();
    if(!path.outdoors(actor.pos))return notice('Find open ground to call Mallow.');
    arrival=path.recall(actor,spawn,finish,location,yaw);
    if(!arrival)return notice('There isn’t room here. Try an open road.');
    location.copy(spawn);
    yaw=arrival.initial;
    const start=Math.abs(angleGap(yaw,arrival.arrival));
    const end=Math.abs(angleGap(arrival.arrival,arrival.heading));
    arrival.face=.038+start*.116;
    arrival.ride=Math.min(1.296,.451+spawn.distanceTo(arrival.gate??finish)*.167);
    arrival.stop=arrival.gate?1.021:.069+end*.231;
    state='called';elapsed=pace=turn=0;
    horse.reset();
    app.audio?.effect('Whistle',.25);
  }
  function sidePath(leaving) {
    const relative=(actor.pos.z-location.z)*cosine(yaw)-(actor.pos.x-location.x)*sine(yaw);
    const first=leaving?side:relative>0?1:-1;
    for(const bank of [first,-first]) {
      const answer=path.approach(actor.pos,location,yaw,bank,leaving);
      if(!answer)continue;
      route=answer;side=bank;
      stand.copy(answer.stand);
      return true;
    }
    return false;
  }
  function mount() {
    if(!near()||world.events.locked||world.events.vehicle)return;
    if(!sidePath(false))return notice('Move around to Mallow’s open side.');
    world.combat?.release();
    fromLook=actor.direction;fromYaw=actor.yaw;
    actor.view(false);
    actor.direction=fromLook;actor.inspect=false;
    savedDistance=actor.distance;
    actor.vel.set(0,0,0);actor.pace=actor.air=actor.gaze=0;
    actor.pitch=VIEW.tilt;
    walkIn=route.distance<.114?0:.038+route.distance/MOTION.approach;
    state='on';elapsed=phase=0;world.keys.clear();
    app.audio?.effect('Leather',.29);
  }
  function dismount() {
    if(state!=='saddle'||!actor.grounded)return;
    if(!sidePath(true))return notice('Ride into the open to dismount.');
    fromLook=actor.direction;fromYaw=yaw;
    state='off';elapsed=0;phase=1;
    world.keys.clear();actor.vel.set(0,0,0);actor.view(false);
    actor.direction=fromLook;
    app.audio?.effect('Leather',.28);
  }
  function reset(atStable=false) {
    rider.release();
    if(atStable) {
      location.copy(home);yaw=STABLE.yaw;
      lastGood.copy(home);slope=0;
    }
    if(active())actor.distance=savedDistance;
    phase=pace=turn=elapsed=actual=travel=pulse=0;state='still';
    horse.reset();
  }
  function arrive(dt) {
    const {initial,arrival:approach,heading,face,ride,stop,gate,centre,turnStart}=arrival;
    const when=face+ride,total=when+stop;
    const time=Math.min(elapsed,when),prior=elapsed-dt;
    let stopped=false;
    if(prior<when||!gate) {
      const reach=blendAngle(initial,approach,smooth(time,0,face));
      const request=gate?reach:blendAngle(reach,heading,smooth(elapsed,when,total));
      const fraction=Math.max(0,smooth(time,face,when)-smooth(prior,face,when));
      const step=path.steer(location,yaw,request,fraction*spawn.distanceTo(gate??finish));
      yaw=step.yaw;travel=step.distance;
      path.surface(location);stopped=step.blocked;
    }
    if(gate&&elapsed>=when&&!stopped) {
      const progress=smooth(elapsed,when,total);
      const roll=mix(turnStart,heading,progress);
      const lastX=location.x,lastZ=location.z;
      if(!path.rollback(location,yaw,centre,roll))stopped=true;
      else {
        yaw+=angleGap(yaw,roll);
        travel+=Math.hypot(location.x-lastX,location.z-lastZ);
      }
    }
    pace=travel/Math.max(dt,.00001);
    if(elapsed>=total||stopped) {
      state='still';pace=0;lastGood.copy(location);
    }
  }
  function climb() {
    const entering=state==='on';
    const edge=entering?walkIn:0;
    const unit=clamp((elapsed-edge)/(entering?MOTION.rise:MOTION.hopOff));
    const oriented=yaw-side*1.158;
    const begin=entering?fromYaw:yaw;
    const startLook=yaw-side*VIEW.orbit;
    const before=phase;
    phase=entering?unit:1-unit;
    pace=turn=0;
    actor.grounded=true;
    actor.air=actor.gaze=actor.pace=0;
    if(elapsed<edge) {
      const k=elapsed/edge;
      const angle=along(route.path,actor.pos,route.distance*smooth(k));
      const facing=blendAngle(fromYaw,angle,smooth(k,0,.36));
      actor.pace=route.distance/edge*(6*k*(1-k));
      actor.yaw=blendAngle(facing,oriented,smooth(k,.458,1));
    } else {
      const weight=smooth(phase,.264,.743);
      actor.pos.lerpVectors(stand,location,weight);
      const start=entering&&!walkIn?blendAngle(begin,oriented,smooth(phase,0,.177)):oriented;
      actor.yaw=blendAngle(start,yaw,smooth(phase,.183,.691));
    }
    actor.anchor.copy(actor.pos);
    const broad=blendAngle(fromLook,startLook,smooth(elapsed,0,edge+.361));
    actor.direction=blendAngle(broad,yaw,entering?smooth(unit,.631,1):smooth(unit,.771,1));
    if((phase-.291)*(before-.291)<0)app.audio?.effect('Leather',.243);
    if(unit<1)return;
    if(entering) {
      state='saddle';elapsed=0;lastGood.copy(actor.pos);
      world.record('horse');
      notice(world.small?'Use the stick to ride and turn. Push further to gallop.':'WASD  Ride     Shift  Gallop     Hold right mouse  Walk');
    } else {
      state='still';actor.distance=savedDistance;phase=0;
      actor.pos.copy(stand);actor.anchor.copy(stand);
      actor.direction=yaw;
      world.store();
    }
  }

  function ride(dt,input) {
    const wish=gait(input);
    pace=ease(pace,wish,Math.abs(wish)<Math.abs(pace)?6.17:3.061,dt);
    if(!wish&&Math.abs(pace)<.044)pace=0;
    turn=ease(turn,clamp(input.right,-1,1),8.11,dt);
    if(Math.abs(turn)<.003)turn=0;
    const manual=!!input.drag||Math.abs(input.horizontal)>.001;
    const speed=clamp(Math.abs(pace)/MOTION.gallop);
    const rate=mix(MOTION.turn,MOTION.turnAtPace,speed);
    const delta=turn*dt*rate;
    let request=yaw+delta;
    if(!manual&&!actor.first) {
      if(Math.abs(pace)>.7&&Math.abs(turn)<.03)
        request=blendAngle(request,actor.direction,Math.min(1,dt*2.72));
    } else if(actor.first&&Math.abs(turn)<.03)
      request=blendAngle(request,actor.direction,Math.min(1,dt*4.1));
    request=yaw+clamp(angleGap(yaw,request),-rate*dt,rate*dt);
    actor.pace=actor.gaze=actor.vel.x=actor.vel.z=0;
    const count=rideIntervals(dt,pace);
    const interval=dt/count;
    for(let i=0;i<count;i++) {
      const desired=blendAngle(yaw,request,1/(count-i));
      const step=path.steer(actor.pos,yaw,desired,interval*pace,!actor.grounded,lastGood.y);
      travel+=step.distance;yaw=step.yaw;
      if(step.blocked)pace=0;
      else if(step.floor!=null)lastGood.set(actor.pos.x,step.floor,actor.pos.z);
      if(path.ceiling(actor.pos,yaw,actor.vel.y*interval))actor.vel.y=0;
      actor.fall(interval);
      if(actor.grounded&&!actor.swimming)lastGood.copy(actor.pos);
      if(actor.pos.y<lastGood.y-1.31||actor.swimming) {
        actor.pos.copy(lastGood);actor.anchor.copy(lastGood);
        actor.grounded=true;actor.air=actor.vel.y=pace=0;actor.swimming=false;
      }
    }
    // A stationary horse is a vantage point. The rider can orbit and
    // inspect the landscape without a spring snapping the view back.
    if(!manual&&!actor.first&&(Math.abs(pace)>.144||Math.abs(turn)>.03))
      actor.direction=blendAngle(actor.direction,yaw,Math.min(1,dt*(Math.abs(turn)>.03?9:2.1)));
    else if(actor.first&&Math.abs(turn)>.03)actor.direction=yaw;
    actor.yaw=yaw;
    location.copy(actor.pos);
  }
  function update(dt,t,input) {
    rider.release();elapsed+=dt;travel=0;
    leadIcon.hidden=world.frozen||!!world.combat?.active||state!=='still'||!!world.events.vehicle||world.events.locked;
    const before=yaw;
    if(state==='called')arrive(dt);
    else if(state==='on'||state==='off')climb();
    else if(state==='saddle')ride(dt,input);
    horse.root.visible=location.distanceToSquared(actor.pos)<76*76;
    if(!horse.root.visible)return;
    const grounded=state!=='saddle'||actor.grounded;
    if(grounded)slope=ease(slope,path.slope(location,yaw),8.51,dt);
    const turning=angleGap(before,yaw);
    const bend=dt>0?turning/dt:0;
    headingChange=ease(headingChange,clamp(bend/1.41,-1,1),10.52,dt);
    // A pivot has its own footwork. Alternating planted limbs mark out
    // the circle, even when the centre of the saddle is stationary.
    const pivot=.655*Math.abs(turning);
    const stride=Math.max(travel,pivot);
    if(dt>0) {
      const measured=(pace<0?-1:1)*stride/dt;
      // Ease the transition into a halt independently of travel. A fence
      // stops forward movement immediately, but the body can settle.
      actual=ease(actual,measured,Math.abs(measured)<Math.abs(actual)?17:33,dt);
      if(Math.abs(actual)<.003)actual=0;
    }
    pulse=horse.pose(location,yaw,dt,t,actual,slope,grounded?0:actor.air,stride,headingChange,sound);
  }
  function pose() {
    rider.place(phase,side,stand);
  }
  // Keep the head, neck and shoulders clear of the camera-to-hero line.
  // A short hold after the last overlap avoids flicker during a whip pan.
  let obscured=0;
  const nearCamera=V(),sight=V(),spot=V(),delta=V();
  function occlusion(camera,dt) {
    if(!horse.root.visible||active()){obscured=0;return}
    const duel=!!(world.combat?.active||world.watch?.active||world.combat?.aiming);
    if(camera.position.distanceToSquared(location)>144) {obscured=0;return}
    const {barrel,crest,skull}=horse.motion.pose;
    sight.subVectors(actor.pos,camera.position);
    sight.y+=1.324;
    const length=sight.length();
    sight.normalize();
    let blocked=false;
    for(const [x,y,radius] of SILHOUETTE) {
      const layer=x>.98?skull:x>.622?crest:barrel;
      spot.set(x,y,0).applyMatrix4(layer).applyMatrix4(horse.root.matrixWorld);
      const depth=delta.subVectors(spot,camera.position).dot(sight);
      const nearest=clamp(depth,0,actor.first?0:Math.max(0,length-.124));
      nearCamera.copy(camera.position).addScaledVector(sight,nearest);
      const extent=radius+(duel?.317:.034);
      if(nearCamera.distanceToSquared(spot)<extent*extent) {blocked=true;break}
    }
    obscured=blocked?.131:Math.max(0,obscured-dt);
    if(obscured)horse.root.visible=false;
  }
  function camera(view,player,forward,axis,visible) {
    const speed=clamp(Math.abs(actual)/MOTION.gallop);
    const first=player.first&&state==='saddle';
    offset(cameraFocus,location,yaw,.114);
    const bounce=.319*pulse;
    const narrow=clamp((1-view.aspect)/.538);
    const orbit=Math.abs(sine(angleGap(yaw,player.heading)));
    cameraFocus.y=player.yLook+VIEW.base+bounce-.098*narrow;
    if(first) {
      cameraFocus.y=player.yLook+VIEW.eye+.587*pulse+horse.motion.pose.seat;
      view.position.copy(cameraFocus).addScaledVector(forward,.072);
      view.lookAt(look.copy(view.position).add(forward));view.fov=70.61;
      return false;
    }
    const boarding=state==='on'||state==='off';
    const blend=boarding?smooth(phase,0,.479):1;
    if(boarding) {
      cameraAim.copy(player.pos);cameraAim.y+=1.254;
      cameraFocus.lerp(cameraAim,.683*(1-blend));
    }
    const room=1+narrow*(.117+.348*orbit*orbit);
    const boom=Math.max(VIEW.min,player.radius*1.312)*room+VIEW.speed*speed+.433*(1-blend);
    cameraGoal.copy(cameraFocus).addScaledVector(forward,-boom);
    cameraGoal.addScaledVector(axis,VIEW.shoulder+.223*turn);cameraGoal.y+=.128;
    contact.arm(cameraFocus,cameraGoal);
    const gap=cameraGoal.distanceTo(cameraFocus);
    const lake=contact.water(cameraGoal.x,cameraGoal.z);
    if(lake!=null&&cameraGoal.y<lake+.098&&cameraFocus.y>lake)cameraGoal.y=lake+.098;
    const correction=boarding?smooth(phase,0,.157):1;
    view.position.lerp(cameraGoal,correction);
    if(gap<.778&&correction===1) {
      offset(view.position,location,yaw,.181);
      view.position.y+=VIEW.eye;
      view.lookAt(look.copy(view.position).add(forward));
      return false;
    }
    look.copy(view.position).add(forward);
    look.y-=.028*correction;
    view.lookAt(look);
    view.fov=mix(view.fov,51.8+speed*7.794+11.71*clamp(1-view.aspect),correction);
    return correction===1||visible;
  }
  return {horse,location,update,pose,camera,occlusion,call,near,mount,dismount,reset,
    get active(){return active()},get mounted(){return state==='saddle'},get riding(){return state},
    get speed(){return Math.abs(pace)},get progress(){return phase}};
}
