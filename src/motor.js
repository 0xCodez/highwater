import {Matrix4,Vector3} from 'three';
import {angleGap,clamp,DEG,ease,mix,smooth} from './field.js';
import {command,face,steer} from './event-motion.js';
import {memory} from './save.js';
import {$,notice} from './ui.js';
import {CAB} from './motor-cab.js';
import {garage} from './motor-garage.js';
import {fleet,road} from './motor-road.js';
import {driver} from './motor-driver.js';
import {engineSound} from './motor-engine.js';
import {headlamps} from './motor-lamps.js';

const TIMELINE={board:1.09,leave:.846,open:.376,close:.742,shift:.31,
  impact:.56,resetView:1.28,help:4.9,step:.031};
const DRIVE={cruise:9.57,fast:14.27,tuned:16.64,reverse:4.19,
  gas:4.134,tuningGain:1.18,brake:8.83,drag:2.106,reverseGas:2.716,slowTurn:.661,fastTurn:.226,
  steeringRate:6.9,dead:.055,stop:.066,handRatio:1.682,doorAngle:1.001};
const VIEW={pitch:-13.6,cab:-9.3,distance:6.58,insideLimit:106*DEG,returnRate:2.18,
  minBoom:3.25,thirdHeight:1.583,headway:.388,restore:7.1,clearRoof:2.025,shoulder:1.439};
const point=new Vector3(),forward=new Vector3(),aim=new Vector3(),focus=new Vector3();
const target=new Vector3(),lowView=new Vector3(),localUp=new Vector3(0,1,0),eye=new Vector3();
const tilt=new Matrix4(),platform=new Matrix4();
function spring(ride,key,velocity,target,stiffness,friction,dt) {
  ride[velocity]+=((target-ride[key])*stiffness-ride[velocity]*friction)*dt;
  ride[key]+=ride[velocity]*dt;
}

export function motor(world,api) {
  const {actor,scenery}=world;
  const vehicles=fleet(world);
  const traffic=road(world,vehicles),models=garage(world),pilot=driver(world);
  const engine=engineSound(world,api),illuminate=headlamps(world);
  const landing=new Vector3(),from=new Vector3(),seat=new Vector3();
  const touch=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const instructions=touch?
    'Push up to drive, sideways to steer. Pull back to brake or reverse.':
    'W  Drive    ·    S  Brake / reverse    ·    A D  Steer    ·    Shift  Fast    ·    V  View';
  let height=0,shoulder=0;
  let active=null,phase='',elapsed=0,weight=0,cockpit=false,parking=false,surrendering=false,wasFirst=false;
  let lastImpact=-Infinity,lookAt=-Infinity,boom=VIEW.distance,entryAngle=0,frameStep=0;
  for(const v of vehicles) {
    v.commands=controls;
    v.camera=camera;
    Object.defineProperty(v,'shelter',{get:()=>cockpit?.71:0});
  }
  world.motor={vehicles,giveWay:guest=>traffic.giveWay(guest,frameStep),get current(){return active}};
  function board(v) {
    const c=Math.cos(v.heading),s=Math.sin(v.heading);
    const side=(actor.pos.z-v.at.z)*c-(actor.pos.x-v.at.x)*s<0?-1:1;
    const door=traffic.landing(v,side,landing,true);
    if(!door) {
      world.say(v.name,'The doors are blocked. Try the other side.',2.4);
      return;
    }
    if(!api.board(v,false))return;
    active=v;v.side=door;
    v.speed=v.wait=v.distance=v.throttle=0;
    v.blocked=null;v.braking=false;
    from.copy(actor.pos);
    phase='boarding';parking=surrendering=wasFirst=cockpit=false;
    elapsed=weight=0;boom=VIEW.distance;
    entryAngle=-door*34*DEG;
    face(actor,v.heading,VIEW.pitch);
    actor.direction=actor.heading=v.heading+entryAngle;
    actor.air=actor.pace=actor.gaze=0;
    actor.vel.set(0,0,0);
    lastImpact=lookAt=v.collisionAt=-Infinity;
    v.crossing=v.curb=v.collisionSide=height=shoulder=0;
    engine.latch();
    notice(instructions,TIMELINE.help*1000);
  }
  function controls() {
    if(phase==='leaving')return [];
    if(surrendering)return [command('Cancel surrender',()=>{parking=surrendering=false})];
    const giveUp=world.watch?.active&&world.watch.commands()[0];
    const extra=giveUp?command(giveUp.name,()=>{
      world.keys.input.auto=false;
      parking=surrendering=true;
    },true):command('Horn',()=>{traffic.horn();engine.horn()},true);
    const exit=parking?'Cancel stop':Math.abs(active.speed)>.29?'Stop and exit':'Step out';
    return [command(exit,()=>{
      parking=!parking;
      world.keys.input.auto=false;
    }),extra];
  }
  function commands() {
    if(active||actor.swimming||!actor.grounded||world.city?.inside)return;
    const v=traffic.nearby(actor.pos);
    if(v)return [command('Drive '+v.name,()=>board(v))];
  }
  function dismount(v) {
    const side=traffic.landing(v,-1,landing);
    if(!side) {
      world.say(v.name,'Both doors are blocked. Move into the open to get out.',3.27);
      parking=false;
      return;
    }
    phase='leaving';elapsed=0;v.side=side;
    engine.stop();engine.latch();
    v.braking=true;v.speed=v.throttle=0;
    if(actor.first)actor.view(false);
    face(actor,v.heading,VIEW.pitch);
    if(world.speech?.name===v.name)world.speech=null;
  }
  function leave(v) {
    v.door=0;v.braking=false;
    const side=traffic.landing(v,v.side,landing);
    if(!side){
      phase='driving';parking=false;weight=1;
      world.say(v.name,'The door is blocked. Pull forward and try again.',2.6);
      return;
    }
    active=null;phase='';parking=false;
    pilot.release();engine.latch();
    world.keys.clear();
    api.leave([landing.x,landing.z,v.heading/DEG-side*14,landing.y],-7.1);
    actor.vel.set(0,0,0);
    v.entry.copy(landing);
  }
  function collision(v,t) {
    const speed=Math.abs(v.speed);
    if(speed>1.21&&t-lastImpact>TIMELINE.impact) {
      lastImpact=t;
      if(v.blocked==='Pedestrian'||v.blocked==='Mallow'){
        world.say(v.name,'Waiting for the way to clear.',1.7);
      } else {
        api.cue('Iron3',clamp(speed*.067,.18,.77));
        v.spring.heave-=Math.sign(v.speed)*clamp(speed*.071,.12,.52);
      }
    }
    v.speed=0;v.braking=true;
  }
  function integrate(v,dt,t,gas,right,limit,power) {
    const speed=Math.abs(v.speed);
    const steering=mix(DRIVE.slowTurn,DRIVE.fastTurn,smooth(speed,2,13));
    const wheel=right*steering;
    v.steering=ease(v.steering,wheel,DRIVE.steeringRate,dt);
    v.turn=v.steering*DRIVE.handRatio;
    const braking=parking||gas*v.speed<0;
    if(braking)v.wait=TIMELINE.shift;
    else v.wait=gas===0?0:Math.max(0,v.wait-dt);
    const wish=braking||v.wait>0?0:gas*(gas<0?DRIVE.reverse:limit);
    const accelerating=Math.abs(wish)>speed;
    const force=braking?DRIVE.brake:!accelerating?DRIVE.drag+speed*.103:
      gas<0?DRIVE.reverseGas:power*(1-.36*speed/limit);
    const before=v.speed;
    v.speed+=clamp(wish-v.speed,-force*dt,force*dt);
    if(!wish&&Math.abs(v.speed)<DRIVE.stop)v.speed=0;
    v.braking=braking||v.wait>0;
    v.throttle=ease(v.throttle,v.braking?0:gas,6.7,dt);
    const stride=(before+v.speed)*.5*dt;
    const distance=traffic.advance(v,stride,dt,t-dt);
    if(Math.abs(distance-stride)>.00001)collision(v,t);
    const acceleration=clamp((v.speed-before)/Math.max(.0001,dt),-9,9);
    const lateral=v.speed*v.speed*Math.tan(v.steering)/2.68;
    const shake=.0075*Math.sin(v.distance*3.63)+.0032*Math.sin(v.distance*8.43);
    const hop=shake*smooth(speed,0,7)+.0019*Math.cos(t*46);
    spring(v.spring,'bounce','lift',hop,214,20,dt);
    spring(v.spring,'dive','heave',acceleration*.0038,118,14,dt);
    spring(v.spring,'lean','sway',clamp(lateral*.0045,-.057,.057),123,14.4,dt);
  }
  function drive(v,dt,t) {
    const input=world.keys.input;
    const fast=input.stick?input.fast:input.fast!==memory.run;
    const tuned=world.life?.owns?.('tuning');
    const limit=fast?tuned?DRIVE.tuned:DRIVE.fast:DRIVE.cruise;
    const power=DRIVE.gas*(tuned?DRIVE.tuningGain:1);
    const axis=n=>Math.abs(n)<DRIVE.dead?0:clamp(n,-1,1);
    const gas=parking?0:axis(input.forward),right=axis(input.right);
    traffic.plan(v,dt,t);
    const count=Math.ceil(dt/TIMELINE.step);
    for(let i=0;i<count;i++)integrate(v,dt/count,t-dt*(1-(i+1)/count),gas,right,limit,power);
    engine.tick(v,t);
    if(v.collisionAt>=t-dt) {
      const hint=$('notice');
      if(hint?.textContent===instructions)hint.classList.remove('open');
    }
    if(parking&&!v.speed) {
      if(surrendering) {
        // Settle the warrant at a full stop, even in a narrow alley.
        // Stay in the driver's seat, preserving any ongoing delivery.
        parking=surrendering=false;
        world.watch.trigger('surrender');
      } else dismount(v);
    }
  }
  function settleView(v,dt,t) {
    const input=world.keys.input;
    const manual=input.drag||input.horizontal||input.vertical;
    if(manual)lookAt=t;
    const response=1-smooth(t-v.collisionAt,.41,1.37);
    const attention=phase!=='driving'||actor.first||reduced.matches||t-lookAt<.4?0:
      Math.max(response,v.crossing*smooth(Math.abs(v.speed),1.7,4.2));
    const side=response>v.crossing?v.collisionSide:v.curb;
    height=ease(height,attention,attention>height?7.2:3.2,dt);
    shoulder=ease(shoulder,side*attention,6.3,dt);
    steer(actor,v.heading);
    if(actor.first!==wasFirst) {
      wasFirst=actor.first;actor.pitch=actor.tilt=(actor.first?VIEW.cab:VIEW.pitch)*DEG;
      lookAt=-Infinity;boom=VIEW.distance;
    }
    if(phase==='boarding'&&!manual){
      actor.direction=v.heading+entryAngle*(1-smooth(elapsed,.32,TIMELINE.board));
    } else if(phase==='leaving'){
      actor.direction=v.heading-v.side*35*DEG*(1-weight);
    } else if(t-lookAt>VIEW.resetView&&Math.abs(v.speed)>.67) {
      const blend=1-Math.exp(-dt*VIEW.returnRate);
      actor.direction+=angleGap(actor.direction,v.heading)*blend;
      actor.pitch=mix(actor.pitch,(actor.first?VIEW.cab:VIEW.pitch)*DEG,blend*.65);
    }
    if(actor.first){
      actor.direction=v.heading+clamp(angleGap(v.heading,actor.direction),-VIEW.insideLimit,VIEW.insideLimit);
      actor.pitch=clamp(actor.pitch,-54*DEG,27*DEG);
    }
  }
  function step(dt,t) {
    frameStep=dt;
    pilot.release();
    if(!active)return;
    const v=active;
    elapsed+=dt;
    if(phase==='driving')drive(v,dt,t);
    if(phase==='boarding'||phase==='leaving') {
      const boarding=phase==='boarding';
      const u=clamp(elapsed/(boarding?TIMELINE.board:TIMELINE.leave));
      v.door=DRIVE.doorAngle*smooth(u,.076,TIMELINE.open)*(1-smooth(u,TIMELINE.close,1));
      weight=smooth(boarding?u:1-u,.214,.796);
      if(boarding)point.lerpVectors(from,landing,smooth(u,0,.26));
      else point.copy(landing);
      actor.pos.copy(point);
      actor.pos.y+=.082*Math.sin(weight*Math.PI);
      if(u===1){
        if(!boarding){leave(v);return}
        phase='driving';elapsed=0;engine.latch();
      }
    }
    seat.copy(CAB.hip).applyMatrix4(v.matrix);
    actor.pos.lerp(seat,weight);
    actor.yLook=actor.pos.y;
    actor.pace=actor.air=0;actor.gaze=0;
    settleView(v,dt,t);
  }
  function camera(view,person,direction,side) {
    const v=active;
    const narrow=clamp((1.134-view.aspect)/.653);
    const speed=smooth(Math.abs(v.speed),2.6,14.1);
    const spring=v.spring;
    tilt.makeRotationZ(spring.dive).multiply(platform.makeRotationX(spring.lean));
    tilt.setPosition(0,spring.bounce,0);
    platform.multiplyMatrices(v.matrix,tilt);
    const heading=person.heading;
    const vertical=clamp(person.tilt,-56*DEG,5.1*DEG);
    const cos=Math.cos(vertical);
    forward.set(Math.cos(heading)*cos,Math.sin(vertical),Math.sin(heading)*cos);
    cockpit=person.first&&weight>.94;
    if(!cockpit) {
      // A tall display crops both wings. Ease the framing toward the
      // occupied shoulder without changing the steering or cockpit view.
      focus.set(VIEW.headway+height*.6,VIEW.thirdHeight+height*.116,
        shoulder*(.41+1.03*narrow)).applyMatrix4(v.matrix);
      const far=clamp(person.radius*1.944,4.245,9.91)*(1+.286*narrow)+.59*speed;
      target.copy(focus).addScaledVector(forward,-far).addScaledVector(side,.308*(1-narrow));
      target.addScaledVector(side,shoulder*VIEW.shoulder*(1-.36*narrow));
      target.y+=.447+height*VIEW.clearRoof;
      v.contact.enabled=false;
      scenery.contact.arm(focus,target);
      let reach=target.distanceTo(focus);
      // Keep the camera below a low ceiling if that gives us more room.
      // A wall directly behind the van calls for an overhead view instead.
      if(reach<far*.963&&vertical<-.07){
        lowView.copy(focus).addScaledVector(forward,-far).addScaledVector(side,.275*(1-narrow));
        lowView.y=focus.y+1.076;
        scenery.contact.arm(focus,lowView);
        const room=lowView.distanceTo(focus);
        if(room>reach-.035){target.copy(lowView);reach=room}
      }
      if(reach<VIEW.minBoom){
        target.copy(focus).addScaledVector(forward,-2.67);
        target.y+=3.32;
        scenery.contact.arm(focus,target);
        reach=target.distanceTo(focus);
        cockpit=reach<2.945&&weight>.937;
      }
      v.contact.enabled=true;
      boom=reach<boom?reach:ease(boom,reach,VIEW.restore,frameStep);
      view.position.copy(focus).lerp(target,boom/Math.max(.001,reach));
      view.fov=mix(56+(13+height*4.6)*narrow+speed*5.1+9*(1-smooth(boom,3.35,5.72)),39,person.zoom);
      view.lookAt(focus);
    }
    if(cockpit) {
      const yaw=clamp(angleGap(v.heading,heading),-VIEW.insideLimit,VIEW.insideLimit);
      const pitch=clamp(person.tilt,-54*DEG,27*DEG),horizontal=Math.cos(pitch);
      forward.set(horizontal*Math.cos(yaw),Math.sin(pitch),horizontal*Math.sin(yaw)).transformDirection(platform);
      eye.copy(CAB.eye);eye.y+=.0023*Math.sin(v.distance*3.79);
      view.position.copy(eye).applyMatrix4(platform);
      view.up.set(0,1,0).transformDirection(platform).lerp(localUp,.397).normalize();
      view.lookAt(aim.copy(view.position).add(forward));
      view.fov=mix(72+14*narrow+speed*3.5,46,person.zoom);
    }
    return true;
  }
  function after(dt,t) {
    illuminate(active,t);
    for(const v of vehicles){
      const unit=models.arrange(v,v===active,t);
      if(v===active)pilot.mount(unit,v,weight,cockpit);
    }
  }
  function reset() {
    pilot.release();engine.stop();traffic.clear();
    active=null;parking=surrendering=cockpit=false;
    elapsed=weight=0;phase='';
    for(const v of vehicles)v.contact.enabled=false;
    for(const v of vehicles)traffic.reset(v);
    scenery.contact.focus(actor.pos.x,actor.pos.z);
  }
  return {commands,step,after,reset};
}
