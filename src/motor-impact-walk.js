import {Vector3} from 'three';
import {clamp,smooth} from './field.js';
import {BUMPER} from './motor-impact.js';

const STEP={reach:11.1,notice:1.07,shoulder:1.62,end:2.826,alarm:1.86,grace:.54,
  sidestep:2.12,walk:1.63,acceleration:6.95,turn:.255,blind:.37,foot:.386,drop:.565};
const path=new Vector3(),eye=new Vector3(),line=new Vector3(),next=new Vector3(),goal=new Vector3();
const local=(target,car,c,s,x,z,y)=>target.set(car.at.x+c*x-s*z,y,car.at.z+s*x+c*z);
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// A walker can change course only after noticing the vehicle and planting
// a foot. Motion is bounded in metres per second and tested against the
// same walls, parked cars, ground and kerbs as a person on foot.
export function crossings(world,vehicles) {
  const {contact}=world.scenery;
  let choices=new WeakMap(),hornAt=-Infinity;
  function reset(){choices=new WeakMap();hornAt=-Infinity}
  function horn(){hornAt=world.t}
  function sees(car,at) {
    eye.copy(car.at);eye.y+=1.02;
    line.subVectors(at,car.at);line.y+=.18;
    const length=line.length();
    if(length<.01)return true;
    const enabled=car.contact.enabled;
    car.contact.enabled=false;
    const clear=contact.sight(eye,line.multiplyScalar(1/length),length)==null;
    car.contact.enabled=enabled;
    return clear;
  }
  function step(guest,dt,choice,target,speed) {
    const {at,mark}=guest;
    const distance=gap(at,target);
    const pace=Math.min(speed,choice.pace+dt*STEP.acceleration);
    const fraction=Math.min(1,pace*dt/Math.max(distance,.001));
    next.copy(at);
    if(fraction>0&&contact.move(next,(target.x-at.x)*fraction,(target.z-at.z)*fraction)) {
      const y=contact.ground(next.x,next.z,at.y,STEP.foot,STEP.drop);
      if(y==null)next.copy(at);
      else next.y=y;
    }
    // contact.move covers the painted environment. A person using a door
    // and another walker have no triangle shell in that contact table.
    const into=(spot,radius)=>Math.abs(spot.y-at.y)<1.07&&gap(next,spot)<radius&&gap(next,spot)<gap(at,spot);
    if(!world.events.vehicle&&into(world.actor.pos,.786)||
      world.ride?.location&&into(world.ride.location,1.11)||
      world.cast.people.some(other=>other!==guest&&into(other.at,.544)))next.copy(at);
    choice.pace=dt>0?gap(at,next)/dt:0;
    mark.copy(next);
    guest.pace=choice.pace;
    if(guest.pace>.07)guest.heading=Math.atan2(next.z-at.z,next.x-at.x);
    // The safe step already includes crowd separation. Applying a second
    // smoothed offset here makes even a stationary character slide.
    guest.pressure.set(0,0,0);guest.shift.set(0,0,0);
    return true;
  }
  function giveWay(guest,dt) {
    const {at,mark}=guest;
    const prior=guest.first?null:choices.get(guest);
    path.copy(mark);
    for(const car of vehicles) {
      const speed=Math.abs(car.speed),direction=car.speed<0?-1:1;
      const moving=speed>.32,alert=moving&&world.t-hornAt<STEP.alarm;
      const reach=alert?16.4:3.21+Math.min(STEP.reach,speed*STEP.notice);
      const pos=guest.first?mark:at;
      if(car.at.distanceToSquared(pos)>(reach+1.9)**2)continue;
      const c=Math.cos(car.heading),s=Math.sin(car.heading);
      const dx=pos.x-car.at.x,dz=pos.z-car.at.z;
      const x=c*dx+s*dz,z=c*dz-s*dx;
      if(Math.abs(pos.y-car.at.y-x*Math.tan(car.pitch)+z*Math.tan(car.roll))>1.08)continue;
      const ahead=direction*x;
      const predicted=z+Math.sin(guest.heading-car.heading)*guest.pace*clamp((ahead-2.5)/Math.max(.1,speed),0,.75);
      const danger=moving&&ahead>1.53&&ahead<reach&&Math.min(Math.abs(z),Math.abs(predicted))<1.63;
      const close=Math.abs(x)<2.89&&Math.abs(z)<1.55;
      const priorHere=prior?.car===car&&world.t-prior.last<STEP.grace;
      if(!danger&&!close&&!priorHere)continue;
      if(guest.first) {
        // A newly drawn route may be crossing a parked van. Choose a free
        // initial footfall, but never relocate an existing pedestrian.
        if(Math.abs(x)<BUMPER.end+.29&&Math.abs(z)<BUMPER.width+.29) {
          const side=z<0?-1:1;
          for(const lane of [side,-side]) {
            local(next,car,c,s,x,lane*STEP.shoulder,mark.y);
            const floor=contact.ground(next.x,next.z,next.y,STEP.foot,STEP.drop);
            if(floor==null||contact.overlap(next))continue;
            next.y=floor;mark.copy(next);break;
          }
        }
        continue;
      }
      if(!priorHere&&!sees(car,pos))continue;
      let choice=prior;
      if(!priorHere) {
        let side=(danger?predicted:z)<0?-1:1;
        const open=lane=>!contact.overlap(local(next,car,c,s,x,lane*STEP.shoulder,at.y));
        if(!open(side)&&open(-side))side*=-1;
        const away=(dx*Math.cos(guest.yaw)+dz*Math.sin(guest.yaw))/Math.max(.01,Math.hypot(dx,dz));
        const delay=danger&&!alert?STEP.turn+STEP.blind*smooth(away,-.46,.54):0;
        choice={car,side,last:world.t,ready:world.t+delay,pace:guest.pace,end:x<0?-1:1};
        choices.set(guest,choice);
      }
      if(danger||close)choice.last=world.t;
      if(alert)choice.ready=Math.min(choice.ready,world.t+.066);
      if(world.t<choice.ready) {
        // On a second approach the original route may now be metres
        // away. Never snap back to it during the reaction interval.
        return step(guest,dt,choice,path,Math.max(guest.pace,STEP.walk));
      }
      const side=choice.side;
      const px=c*(path.x-car.at.x)+s*(path.z-car.at.z);
      const pz=c*(path.z-car.at.z)-s*(path.x-car.at.x);
      const leaving=!danger&&!close;
      const lane=side*Math.max(STEP.shoulder,side*z);
      let u=x,w=lane;
      if(leaving) {
        u=px;w=pz;
        if(Math.abs(x)<2.64)w=side*Math.max(1.45,side*w);
      } else if(!danger) {
        // Keep walking round a parked flank or round the nearer end.
        const crossing=side*pz<.52;
        const along=Math.abs(x)>2.45&&Math.abs(z)<1.23;
        if(along){u=Math.sign(x)*STEP.end;w=lane}
        else {
          u=crossing?choice.end*STEP.end:px;
          if(Math.abs(x)>2.66&&crossing)w=pz;
        }
      }
      local(goal,car,c,s,u,w,at.y);
      guest.stepAside=leaving?0:danger?1:.24;
      return step(guest,dt,choice,goal,danger?STEP.sidestep:STEP.walk);
    }
    if(prior) {
      if(gap(at,path)>.071)return step(guest,dt,prior,path,Math.max(guest.pace,STEP.walk));
      choices.delete(guest);
    }
    return false;
  }
  return {giveWay,reset,horn};
}
