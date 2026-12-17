// Use the same collision triangles, moving contacts and terrain as on foot.
// Height is surveyed independently under each tyre. A steep lip, missing
// support or deep water stops the chassis before a wheel goes over the edge.
import {BufferAttribute,BufferGeometry,Matrix4,Vector3} from 'three';
import {clamp,DEG} from './field.js';
import {roadUsers} from './motor-impact.js';
import {crossings} from './motor-impact-walk.js';
import {frame} from './event-motion.js';
import {CHASSIS} from './motor-body.js';
import {FLEET} from './motor-garage.js';

const {axle,track,wheel}=CHASSIS;
const ROAD={rise:.232,drop:.307,maxPitch:.407,maxBank:.336,step:.114,tolerance:.0015,depth:.23,
  door:.76,out:1.715,walkOff:.59,body:.587,margin:.257,front:2.61,side:1.316};
const stations=[-1.666,-1,-.333,.333,1,1.666];
const NOSE=[-1.666,1.666];
const rails=[-.498,.498];
// Start just behind the open leaf. The marker at the middle of the door
// stays convenient for approaching a closed van.
const exitSpots=[[.107,ROAD.out],[-.179,1.734],[.12,1.96],[.231,1.555],[-.396,1.579],[-.596,1.73]];
const axisUp=new Vector3(0,1,0),test=new Vector3(),old=new Vector3(),eye=new Vector3();
const fieldPoint=(x,z,y)=>new Vector3(x,y,z);
const local=(out,at,c,s,x,z,y=0)=>out.set(at.x+c*x-s*z,at.y+y,at.z+s*x+c*z);
function relative(out,point,at,c,s) {
  const dx=point.x-at.x,dz=point.z-at.z;
  return out.set(c*dx+s*dz,point.y-at.y,c*dz-s*dx);
}

// Closed, chamfered cross-sections with a pitched screen and a lower bonnet.
// The same low-poly shell blocks travellers, cameras, weapons and other vans.
function bumperShape(slot) {
  const points=[],indices=[];
  const rings=[
    [.174,-1.905,1.879,.845],[.316,-2.115,2.062,.932],[.451,-2.224,2.22,.95],
    [.562,-2.115,2.086,.953],[.913,-2.115,2.056,.947],[1.184,-2.11,1.558,.927],
    [1.924,-2.057,1.179,.844],[2.117,-1.928,1.049,.722]
  ];
  const sides=8;
  for(const [y,x0,x1,z] of rings){
    const begin=points.length/3,low=begin-sides;
    for(const [x,w] of [[x0,-z+.218],[x0+.207,-z],[x1-.236,-z],[x1,-z+.218],
      [x1,z-.218],[x1-.236,z],[x0+.207,z],[x0,z-.218]])points.push(x,y,w);
    if(begin)for(let i=0;i<sides;i++){
      const j=(i+1)%sides;
      indices.push(low+i,begin+i,begin+j,low+i,begin+j,low+j);
    }
  }
  const last=points.length/3-sides;
  for(let i=1;i<sides-1;i++)indices.push(0,i,i+1,last,last+i+1,last+i);
  const shape=new BufferGeometry();
  shape.setAttribute('position',new BufferAttribute(new Float32Array(points),3));
  shape.setAttribute('materialId',new BufferAttribute(new Uint8Array(points.length/3).fill(slot),1));
  shape.setIndex(indices);shape.computeBoundingBox();
  return shape;
}
export function fleet(world) {
  const shape=bumperShape(Math.max(0,world.scenery.slots.indexOf('Metal')));
  const row={key:'AlderVan',motion:'HWMotor',floor:true,n:FLEET.length,
    placements:FLEET.flatMap(({x,z,y,angle})=>[x,z,y,angle,1,1,1,0,0])};
  world.scenery.contact.register(row,shape);
  return FLEET.map((spec,index)=>({
    index,spec,name:spec.name,kind:'motor',at:fieldPoint(spec.x,spec.z,spec.y),home:fieldPoint(spec.x,spec.z,spec.y),
    heading:spec.angle*DEG,entry:new Vector3(),contact:row.contacts[index],
    spin:[0,0,0,0],stroke:[0,0,0,0],spring:{},matrix:new Matrix4(),revision:0
  }));
}
function bodyShape() {
  return {radius:ROAD.body,foot:ROAD.margin,head:2.12};
}
function floorTilt(out,v,point,c,s,x,z) {
  return local(out,point,c,s,x,z,x*Math.tan(v.pitch)-z*Math.tan(v.roll));
}
export function road(world,vehicles) {
  const {contact}=world.scenery;
  const elevations=[0,0,0,0];
  const walkers=roadUsers(world),crossing=crossings(world,vehicles);
  const trial={at:new Vector3(),pitch:0,roll:0};
  const shape=bodyShape();
  function place(v) {
    v.revision++;
    frame(v.matrix,v.at.x,v.at.z,v.at.y,v.heading,v.pitch,v.roll);
    contact.update(v.contact,v.matrix);
    floorTilt(v.entry,v,v.at,Math.cos(v.heading),Math.sin(v.heading),ROAD.door,-ROAD.out);
    v.contact.enabled=true;
  }
  function sample(v,initial=false) {
    const {at,heading}=trial,c=Math.cos(heading),s=Math.sin(heading);
    contact.focus(at.x,at.z);
    for(let i=0;i<4;i++){
      const along=i<2?axle:-axle,across=i%2?track:-track;
      const predicted=initial?at.y:v.at.y+v.stroke[i]+along*Math.sin(v.pitch)-across*Math.sin(v.roll);
      local(test,at,c,s,along,across);
      const found=contact.down(test.x,test.z,predicted,initial?.59:ROAD.rise,initial?.71:ROAD.drop);
      if(!found||found.normal.y<.708)return 'Edge';
      elevations[i]=found.position.y;
      if(!initial){
        const water=contact.water(test.x,test.z);
        if(water!=null&&water-elevations[i]>ROAD.depth)return 'Water';
      }
    }
    const [fl,fr,rl,rr]=elevations;
    trial.pitch=Math.atan2(fl+fr-rl-rr,4*axle);
    trial.roll=Math.atan2(fl+rl-fr-rr,4*track);
    at.y=(fl+fr+rl+rr)*.25;
    if(Math.abs(trial.pitch)>ROAD.maxPitch||Math.abs(trial.roll)>ROAD.maxBank||
      Math.abs(fl-fr-rl+rr)>.67)return 'Grade';
    return null;
  }
  function accept(v) {
    const previous=v.at.y;
    v.at.copy(trial.at);v.heading=trial.heading;
    v.spring.lift+=clamp(previous-v.at.y,-.028,.028)*.23;
    v.pitch=trial.pitch;v.roll=trial.roll;
    for(let i=0;i<4;i++) {
      const along=i<2?axle:-axle,across=i%2?track:-track;
      const offset=elevations[i]-v.at.y-along*Math.tan(v.pitch)+across*Math.tan(v.roll);
      v.stroke[i]=clamp(offset,-.127,.127);
    }
  }
  function reset(v) {
    const {spec,spring}=v;
    v.at.copy(v.home);
    v.heading=spec.angle*DEG;
    v.pitch=v.roll=0;v.spin.fill(0);
    v.stroke.fill(0);
    v.steering=v.turn=v.door=v.distance=v.speed=v.wait=v.throttle=0;
    v.braking=false;v.side=-1;v.blocked=null;
    Object.assign(spring,{bounce:0,lift:0,lean:0,sway:0,dive:0,heave:0});
    trial.at.copy(v.home);trial.heading=v.heading;
    v.contact.enabled=false;
    if(!sample(v,true))accept(v);
    spring.lift=0;
    place(v);
    v.entry.y=contact.ground(v.entry.x,v.entry.z,v.entry.y,.37,.61)??v.entry.y;
  }
  // Sweep a double line of overlapping discs at the actual body elevation,
  // including the outer front corner during a steering arc. The distance cap
  // applies to that corner, even with a very low display refresh rate.
  function wall(v,x,z,c,s) {
    floorTilt(test,trial,trial.at,c,s,x,z);
    shape.head=(x>1.5?1.705:v.spec.type==='saloon'?2.115:2.34);
    const impact=contact.overlap(test,shape);
    if(!impact)return null;
    const {nx,nz,name}=impact;
    floorTilt(old,v,v.at,Math.cos(v.heading),Math.sin(v.heading),x,z);
    // A moving tram or a newly loaded detail can already touch a parked
    // vehicle. It must still be possible to reverse out of that contact.
    if((test.x-old.x)*nx+(test.z-old.z)*nz>0&&contact.overlap(old,shape))return null;
    return name;
  }
  function person(v,point,radius,c,s,direction) {
    if(!point||trial.at.distanceToSquared(point)>19)return false;
    relative(test,point,trial.at,c,s);
    if(test.y< -1.48||test.y>2.12||Math.abs(test.x)>ROAD.front+radius||Math.abs(test.z)>ROAD.side+radius)return false;
    relative(old,point,v.at,Math.cos(v.heading),Math.sin(v.heading));
    if(direction*test.x<0&&Math.abs(test.x)>Math.abs(old.x)&&Math.abs(test.z)>=Math.abs(old.z)-.001)return false;
    return Math.abs(test.x)<Math.abs(old.x)||Math.abs(test.z)<Math.abs(old.z)-.001;
  }
  function blocked(v,direction) {
    const c=Math.cos(trial.heading),s=Math.sin(trial.heading);
    if(person(v,world.ride?.location,.525,c,s,direction))return 'Mallow';
    for(const x of NOSE){
      const hit=wall(v,x,0,c,s);
      if(hit)return hit;
    }
    for(const x of stations)for(const z of rails){
      const hit=wall(v,x,z,c,s);
      if(hit)return hit;
    }
    return null;
  }
  function probe(v,stride,bend) {
    // Bicycle model around the rear axle. Reverse traces the same arc.
    const angle=stride*bend;
    const next=v.heading+angle,mid=v.heading+angle*.5;
    const distance=stride*Math.cos(v.pitch);
    trial.heading=next;
    trial.at.copy(v.at);
    trial.at.x+=distance*Math.cos(mid)+axle*(Math.cos(next)-Math.cos(v.heading));
    trial.at.z+=distance*Math.sin(mid)+axle*(Math.sin(next)-Math.sin(v.heading));
    return sample(v)||blocked(v,Math.sign(stride));
  }
  function advance(v,travel,dt=0,time=0) {
    if(Math.abs(travel)<.000001)return 0;
    const bend=Math.tan(v.steering)/(2*axle);
    const reach=1+Math.abs(bend)*3.85;
    const steps=Math.max(1,Math.ceil(Math.abs(travel)*reach/ROAD.step));
    const stride=travel/steps;
    let path=0;
    v.contact.enabled=false;
    for(let i=0;i<steps;i++){
      let clear=stride;
      v.blocked=probe(v,stride,bend);
      if(v.blocked){
        // Resolve the impact within the last stride. Holding the pedal
        // against a wall must not walk the vehicle up to it frame by frame.
        let stop=stride;
        clear=0;
        while(Math.abs(stop-clear)>ROAD.tolerance){
          const mid=(stop+clear)*.5;
          if(probe(v,mid,bend))stop=mid;
          else clear=mid;
        }
        if(!clear||probe(v,clear,bend))break;
      }
      if(dt>0) {
        const entry=walkers.resolve(v,trial,time+dt*i/steps,dt*clear/stride/steps);
        if(entry<1) {
          v.blocked='Pedestrian';
          clear*=entry;
          if(Math.abs(clear)<ROAD.tolerance||probe(v,clear,bend))break;
        }
      }
      accept(v);path+=clear;
      for(let i=0;i<4;i++){
        const lane=1-(i%2?track:-track)*bend;
        const length=i<2?Math.hypot(lane,2*axle*bend):lane;
        v.spin[i]+=clear*length/wheel;
      }
      if(v.blocked)break;
    }
    if(path)place(v);
    else v.contact.enabled=true;
    v.distance+=Math.abs(path);
    return path;
  }
  function nearby(position) {
    let best=null,score=Infinity;
    for(const v of vehicles) {
      const d2=position.distanceToSquared(v.at);
      if(d2>15.5||d2>=score)continue;
      const c=Math.cos(v.heading),s=Math.sin(v.heading);
      relative(test,position,v.at,c,s);
      if(test.x< -1.85||test.x>3.29||Math.abs(test.z)>2.62||
        test.y< -1.064||test.y>1.68)continue;
      // Reach must be through the same aisle, never through a shop wall.
      old.set(clamp(test.x,-1.84,2.11),.88,clamp(test.z,-.96,.96)).applyMatrix4(v.matrix);
      eye.copy(position);eye.y+=.93;
      test.subVectors(old,eye);
      const length=test.length();
      if(length>.04) {
        contact.focus(eye.x,eye.z);
        v.contact.enabled=false;
        const blocked=contact.cast(eye,test.normalize(),length-.034);
        v.contact.enabled=true;
        if(blocked)continue;
      }
      best=v;score=d2;
    }
    return best;
  }
  function landing(v,prefer,out,enter=false) {
    const c=Math.cos(v.heading),s=Math.sin(v.heading);
    for(const side of enter?[prefer]:[prefer,-prefer])for(const [x,offset] of exitSpots) {
      floorTilt(out,v,v.at,c,s,x,offset*side);
      const ground=contact.ground(out.x,out.z,out.y,.43,ROAD.walkOff);
      if(ground==null)continue;
      out.y=ground;
      const water=contact.water(out.x,out.z);
      if(water!=null&&water>ground+.09||contact.overlap(out))continue;
      if(world.cast.people.some(p=>p.at.distanceToSquared(out)<.486)||world.ride?.location?.distanceToSquared(out)<1.39||
        world.life?.staff?.some(p=>p.rig?.model.visible&&p.at.distanceToSquared(out)<.486)||world.watch?.occupied?.(out))continue;
      eye.copy(out);eye.y+=.112;
      if(contact.cast(eye,axisUp,1.73))continue;
      const hinge=local(test,v.at,c,s,.594,1.015*side,.93);
      eye.y=ground+.93;eye.sub(hinge);
      const gap=eye.length();
      v.contact.enabled=false;
      const obstruction=contact.cast(hinge,eye.normalize(),gap);
      v.contact.enabled=true;
      if(obstruction)continue;
      return side;
    }
    return 0;
  }
  return {reset,advance,nearby,landing,plan:walkers.plan,giveWay:crossing.giveWay,horn:crossing.horn,clear:crossing.reset};
}
