// Sweep the two moving endpoints in the frame of the van. The steering
// integrator limits the outer corner's arc to 114 mm, so its chord is a
// close approximation even at the lowest supported refresh rate.
import {Vector3} from 'three';
import {clamp,mix,smooth} from './field.js';
import {CHASSIS} from './motor-body.js';

export const BUMPER={end:CHASSIS.halfLength,width:.953,curve:.226,height:.446};
const WALKER={radius:.254,above:.68,below:.94,reach:3.31,minSpeed:.83,minClosing:.57,normal:.124};
const CORE_X=BUMPER.end-BUMPER.curve,CORE_Z=BUMPER.width-BUMPER.curve;
const start=new Vector3(),end=new Vector3(),from=new Vector3(),to=new Vector3(),check=new Vector3();

function relative(out,pose,point) {
  const {at,heading,pitch=0,roll=0}=pose;
  const dx=point.x-at.x,dz=point.z-at.z;
  const c=Math.cos(heading),s=Math.sin(heading);
  const along=dx*c+dz*s,across=dz*c-dx*s;
  const floor=at.y+along*Math.tan(pitch)-across*Math.tan(roll);
  return out.set((along+BUMPER.height*Math.sin(pitch))/Math.cos(pitch),point.y-floor,
    (across-BUMPER.height*Math.sin(roll))/Math.cos(roll));
}

// Slabs on the straight sections and a quadratic on each rounded corner.
// Reject tangency, retreat and an overlap moving parallel to the flank.
function entryTime(x,z,dx,dz,r) {
  const side=clamp(x,-CORE_X,CORE_X),rail=clamp(z,-CORE_Z,CORE_Z);
  const rx=x-side,rz=z-rail;
  if(rx*rx+rz*rz<=r*r)return rx*dx+rz*dz<0?0:Infinity;
  const length=dx*dx+dz*dz;
  if(length<1e-14)return Infinity;
  let first=Infinity;
  if(dx) {
    const t=(-Math.sign(dx)*(CORE_X+r)-x)/dx;
    if(t>=0&&t<=1&&Math.abs(z+dz*t)<=CORE_Z)first=t;
  }
  if(dz) {
    const t=(-Math.sign(dz)*(CORE_Z+r)-z)/dz;
    if(t>=0&&t<=1&&Math.abs(x+dx*t)<=CORE_X)first=Math.min(first,t);
  }
  for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2) {
    const a=x-i*CORE_X,b=z-j*CORE_Z;
    const dot=a*dx+b*dz;
    if(dot>=0)continue;
    const discriminant=dot*dot-length*(a*a+b*b-r*r);
    if(discriminant<=0)continue;
    const t=(-dot-Math.sqrt(discriminant))/length;
    if(t>=0&&t<=1&&t<first&&i*(a+t*dx)>=0&&j*(b+t*dz)>=0)first=t;
  }
  return first;
}

export function sweepBumper(before,after,past,present,seconds,radius=WALKER.radius) {
  if(!(seconds>0))return null;
  relative(start,before,past);relative(end,after,present);
  const dx=end.x-start.x,dz=end.z-start.z;
  const fraction=entryTime(start.x,start.z,dx,dz,radius+BUMPER.curve);
  if(!Number.isFinite(fraction))return null;
  const height=mix(start.y,end.y,fraction);
  if(height>WALKER.above||height< -WALKER.below)return null;
  const along=start.x+dx*fraction,across=start.z+dz*fraction;
  const nx=along-clamp(along,-CORE_X,CORE_X),nz=across-clamp(across,-CORE_Z,CORE_Z);
  const length=Math.hypot(nx,nz);
  if(length<1e-6)return null;
  const angle=mix(before.heading,after.heading,fraction),c=Math.cos(angle),s=Math.sin(angle);
  const normal=new Vector3(c*nx-s*nz,0,s*nx+c*nz).multiplyScalar(1/length);
  const closing=-(dx*nx+dz*nz)/(length*seconds);
  const walk=new Vector3().subVectors(present,past).multiplyScalar(1/seconds);
  const speed=closing+walk.dot(normal);
  // A walker cannot file a case by walking into the side of a parked van.
  if(speed<=1e-5||closing<=1e-5)return null;
  const at=new Vector3().lerpVectors(past,present,fraction);
  const face=Math.abs(nx)<1e-5?'side':Math.abs(nz)<1e-5?along>0?'front':'rear':'corner';
  const center=new Vector3().lerpVectors(before.at,after.at,fraction);
  return {fraction,at,center,normal,walk,speed,closing,face,along,across,height,angle,radius};
}

export function roadUsers(world) {
  const people=[];
  let frameEnd=0,frameLength=0;
  function plan(vehicle,dt,t) {
    frameEnd=t;frameLength=dt;
    people.length=0;
    vehicle.crossing=vehicle.curb=0;
    world.cast.crowd?.beginDrive?.(vehicle,t,dt);
    // Watch actors replace their originals in the crowd. Drawn shopkeepers
    // and responding officers have the same eligibility as a resident.
    const limit=(WALKER.reach+dt*(Math.abs(vehicle.speed)+7))**2;
    function add(entry) {
      if(!entry.person||!entry.rig?.model.visible||entry.fall||entry.mode==='down'||entry.hp===0)return;
      const distance=entry.at.distanceToSquared(vehicle.at);
      if(distance>100||entry.post==null&&world.watch?.absent(entry.person.id))return;
      if(distance<=limit)people.push(entry);
      // Give the driver a little more view over the roof as the lane
      // narrows. This never changes the car's course or commands.
      if(vehicle.speed<1.7)return;
      relative(check,vehicle,entry.at);
      if(check.x<1.81||Math.abs(check.y)>.67)return;
      const risk=(1-smooth(check.x,3.1,9.7))*(1-smooth(Math.abs(check.z),1.03,1.72));
      if(risk>vehicle.crossing) {
        vehicle.crossing=risk;vehicle.curb=clamp(check.z*1.46,-1,1);
      }
    }
    for(const entry of world.cast.people)add(entry);
    for(const entry of world.life?.staff??[])add(entry);
    if(world.watch?.participants)for(const entry of world.watch.participants)add(entry);
  }
  function clear(hit) {
    // Probe the small space from the sheet metal to the person's centre,
    // with only this chassis disabled. Thin fences matter at corners too.
    const {contact}=world.scenery;
    const span=hit.radius+WALKER.normal;
    check.copy(hit.at).addScaledVector(hit.normal,-span);
    check.y+=clamp(BUMPER.height-hit.height,.187,1.37);
    contact.focus(check.x,check.z);
    return !contact.cast(check,hit.normal,span);
  }
  function first(vehicle,trial,time,seconds) {
    if(!people.length||seconds<=0)return null;
    const left=clamp(1+(time-frameEnd)/frameLength),right=clamp(left+seconds/frameLength);
    let earliest=null;
    for(const entry of people) {
      if(entry.at.distanceToSquared(vehicle.at)>WALKER.reach**2)continue;
      const origin=entry.roadTime===frameEnd?entry.roadFrom:entry.at;
      from.lerpVectors(origin,entry.at,left);to.lerpVectors(origin,entry.at,right);
      const hit=sweepBumper(vehicle,trial,from,to,seconds,WALKER.radius*(entry.person.scale??1));
      if(!hit||earliest&&hit.fraction>=earliest.fraction||!clear(hit))continue;
      hit.entry=entry;hit.time=time+seconds*hit.fraction;
      hit.gentle=hit.speed<WALKER.minSpeed||hit.closing<WALKER.minClosing;
      earliest=hit;
    }
    return earliest;
  }
  // Called only on an accepted stretch of road, never for tentative wall
  // probes. The same person can produce at most one impulse in this sweep.
  function resolve(vehicle,trial,time,seconds) {
    for(;;) {
      const hit=first(vehicle,trial,time,seconds);
      if(!hit)return 1;
      if(hit.gentle)return hit.fraction;
      people.splice(people.indexOf(hit.entry),1);
      if(!world.watch?.motorStrike?.(vehicle,hit))continue;
      // An inelastic kick at the actual point of contact. The mechanical
      // impulse is weaker on a glancing blow and rolls the loaded side.
      vehicle.collisionAt=hit.time;
      vehicle.collisionSide=clamp(hit.across*1.46,-1,1);
      const sign=Math.sign(vehicle.speed);
      const loss=Math.min(Math.abs(vehicle.speed)*.32,.137*hit.closing+.21);
      vehicle.speed-=sign*loss;
      vehicle.spring.heave-=sign*clamp(loss*.238,.09,.58);
      vehicle.spring.sway+=clamp(hit.across*loss*.123,-.29,.29);
    }
  }
  return {plan,resolve};
}
