import {Frustum,Matrix4,Sphere,Vector3} from 'three';
import {angleGap,bearing,clamp,DEG,ease,range,smooth,vec} from './field.js';
import {roster} from './town-life.js';
import {arrivals} from './town-props.js';

const LIMIT=[14,20,29,36,42];
const MOTION={face:8.6,sidestep:7.3,relax:3.1,footing:.052,runner:5.32,follow:1.64,
  talk:2.49,stay:2.78,snap:9.72,elbow:.636,stall:.424,look:1.73,pivot:.51};
const RENDEZVOUS=[
  [162.54,53.55,20.39],[164.47,52.36,20.39],[165.0,53.24,20.39]
];
const matrix=new Matrix4(),view=new Frustum(),body=new Sphere(new Vector3(),1.18);
const desired=new Vector3(),safe=new Vector3(),look=new Vector3(),travel=new Vector3();
const square=x=>x*x;
const distanceSq=(a,b)=>square(a.x-b.x)+square(a.z-b.z);
const close=(a,b,d)=>distanceSq(a,b)<d*d;

function resident(person,index) {
  const a=vec(person.a),b=vec(person.b);
  const route=a.distanceTo(b);
  const moving=route>.28&&person.pace>.01;
  const yaw=moving?bearing(a,b):person.bearing*DEG;
  return {person,index,a,b,moving,route,walkYaw:yaw,heading:yaw,yaw,pace:0,step:0,
    at:a.clone(),mark:a.clone(),roadFrom:a.clone(),roadTime:-Infinity,roadStep:false,floorAt:a.clone(),shift:new Vector3(),pressure:new Vector3(),
    floor:a.y,rig:null,follow:false,meeting:false,stepAside:0,phase:person.phase,lag:0,
    first:true,lastMotion:0,rest:0,hold:0,sample:0,speed:0,away:Infinity,range:Infinity};
}

function path(guest,t,dt,speaking) {
  const {person,a,b,route,mark}=guest;
  if(!guest.moving) {
    mark.copy(a);guest.heading=guest.walkYaw;guest.pace=0;
    return;
  }
  if(speaking)guest.lag+=dt;
  const lap=person.phase+(t-guest.lag)*person.pace/(route*2);
  const s=(lap-Math.floor(lap))*2;
  let q=s<1?s:2-s;
  const edge=Math.min(.2,MOTION.pivot/route);
  const onEdge=Math.min(q,1-q);
  if(onEdge<edge) {
    const r=onEdge/edge;
    const curve=r*r*(2-r)*edge;
    q=q<.5?curve:1-curve;
  }
  mark.lerpVectors(a,b,q);
  guest.pace=speaking?0:person.pace*smooth(onEdge,0,edge);
  guest.heading=guest.walkYaw+(s<1?0:Math.PI);
}

// A follower can take a short cut on open ground. In close quarters they
// retrace the traveller's actual footsteps, including ramps and corners.
function trail() {
  const size=36,points=Array.from({length:size},()=>new Vector3());
  let cursor=0,filled=0;
  function add(pos) {
    if(filled&&points[cursor].distanceToSquared(pos)<.088)return;
    cursor=(cursor+1)%size;
    points[cursor].copy(pos);filled=Math.min(size,filled+1);
  }
  function pick(current,target) {
    let nearest=0,best=Infinity;
    for(let k=0;k<filled;k++){
      const index=(cursor-k+size)%size;
      const d=current.distanceToSquared(points[index]);
      if(d<best){nearest=k;best=d}
    }
    target.copy(points[(cursor-Math.max(0,nearest-3)+size)%size]);
  }
  return {pick,add,reset(){filled=0}};
}

function floorNear(base,theta,distance,contact) {
  safe.set(base.x+distance*Math.cos(theta),base.y,base.z+distance*Math.sin(theta));
  const floor=contact.ground(safe.x,safe.z,safe.y,.41,.79);
  if(floor==null)return false;
  safe.y=floor;
  contact.focus(base.x,base.z);
  return contact.clear(base,safe.x-base.x,safe.z-base.z)&&contact.clear(safe,.026,.027);
}

function follow(guest,world,history,dt,speaking) {
  const {actor,scenery,ride,combat,events}=world;
  if(events.vehicle||ride.active)return false;
  const {at,mark}=guest;
  const base=actor.pos,heading=actor.yaw,contact=scenery.contact;
  const distance=at.distanceTo(base);
  const side=guest.person.id==='Kaya'?1:-1;
  if(guest.first||distance>MOTION.snap||guest.hold>1.9) {
    if(!actor.grounded)return false;
    let found=false;
    // Prefer arriving outside the camera axis. Avoid snapping to a ledge
    // that lies above the travel plane or behind a solid obstacle.
    for(const angle of [1.82,-1.84,2.46,-2.36,.97,-1.07,2.96]) {
      if(floorNear(base,heading+angle*side,1.64,contact)){found=true;break}
    }
    if(!found)return false;
    at.copy(safe);mark.copy(at);guest.hold=0;
    guest.yaw=bearing(at,base);
  }
  const battle=!!combat?.active;
  const radius=battle?3.86:MOTION.follow;
  const theta=heading+(battle?2.39:2.05)*side;
  desired.set(base.x+Math.cos(theta)*radius,base.y,base.z+Math.sin(theta)*radius);
  if(speaking||(!battle&&actor.still>.36&&distance<2.16&&distance>.94&&guest.speed<.38))desired.copy(at);
  if(distance>2.85||guest.hold>.28)history.pick(at,desired);
  travel.subVectors(desired,at);travel.y=0;
  const wanted=travel.length();
  const capped=wanted>.24?Math.min(MOTION.runner,Math.max(0,wanted-.11)*3+actor.pace*.64):0;
  guest.speed=ease(guest.speed,capped,10.3,dt);
  safe.copy(at);
  const factor=Math.min(1,guest.speed*dt/Math.max(.001,wanted));
  if(factor>.0001) {
    contact.move(at,travel.x*factor,travel.z*factor);
    const foot=contact.ground(at.x,at.z,at.y,.45,.64);
    if(foot==null)at.copy(safe);
    else at.y=foot;
  }
  const actual=Math.sqrt(distanceSq(at,safe))/Math.max(.001,dt);
  guest.hold=actual<.031&&wanted>.95?guest.hold+dt:0;
  guest.pace=actual;
  guest.heading=actual>.113?bearing(safe,at):battle?heading:bearing(at,base);
  mark.copy(at);
  return true;
}

function avoidBody(guest,x,z,width,factor) {
  const dx=guest.mark.x-x,dz=guest.mark.z-z;
  const d2=dx*dx+dz*dz;
  if(d2>=width*width)return;
  const distance=Math.sqrt(d2);
  const scale=factor*(width-distance)/Math.max(.02,distance);
  guest.pressure.x+=dx*scale;guest.pressure.z+=dz*scale;
}

function giveWay(guest,world) {
  const {actor,ride}=world;
  const pos=actor.pos,mark=guest.mark;
  const horse=ride.active,walking=actor.pace>.41;
  const heading=horse?actor.yaw:Math.atan2(actor.vel.z,actor.vel.x);
  const dx=mark.x-pos.x,dz=mark.z-pos.z;
  const distance=horse?1.46:.795;
  const advance=horse?3.17+Math.abs(ride.speed)*.55:walking?1.45:.022;
  guest.stepAside=0;
  if(!horse&&ride.location)avoidBody(guest,ride.location.x,ride.location.z,1.31,1.03);
  if(guest.away>advance+distance)return;
  const cx=Math.cos(heading),cz=Math.sin(heading);
  const ahead=dx*cx+dz*cz,side=dz*cx-dx*cz;
  if((horse||walking)&&ahead>=-distance&&ahead<advance&&Math.abs(side)<distance+.49) {
    const weight=smooth(ahead,-distance,-.07)*(1-smooth(ahead,advance*.48,advance));
    const spacing=Math.max(0,distance+.26-Math.abs(side))*weight;
    const slide=spacing*(side<0?-1:1);
    guest.pressure.x-=cz*slide;guest.pressure.z+=cx*slide;
    if(horse)guest.stepAside=weight;
  }
  avoidBody(guest,pos.x,pos.z,distance,1.05);
}

function stand(guest,contact,dt,t) {
  const {pressure,shift,mark,at,floorAt}=guest;
  if(pressure.lengthSq()>2.42)pressure.setLength(1.556);
  const rate=pressure.lengthSq()>shift.lengthSq()?MOTION.sidestep:MOTION.relax;
  shift.lerp(pressure,guest.first?1:1-Math.exp(-dt*rate));
  desired.copy(mark).add(shift);
  if(shift.lengthSq()>.003&&guest.away<6.8){
    safe.set(mark.x,guest.first?mark.y:guest.floor,mark.z);
    contact.focus(safe.x,safe.z);
    if(!contact.clear(safe,shift.x,shift.z))desired.copy(mark);
  }
  if(guest.first||!close(desired,floorAt,guest.away<7?MOTION.footing:.42)) {
    const y=contact.ground(desired.x,desired.z,mark.y,.43,.63);
    if(y===null)desired.copy(mark);
    guest.floor=y??contact.ground(mark.x,mark.z,mark.y,.45,.8)??mark.y;
    floorAt.copy(desired);
  }
  const speed=Math.sqrt(distanceSq(at,desired))/Math.max(dt,.001);
  at.x=desired.x;at.z=desired.z;
  at.y=guest.first?guest.floor:ease(at.y,guest.floor,38,dt);
  if(!guest.first&&shift.lengthSq()>.001&&speed>guest.pace+.08)guest.pace=Math.min(1.86,speed);
}

export function crowd(journey,claim,recycle) {
  const guests=roster(journey.people).map(resident);
  const active=[],candidates=[],history=trail();
  const friends=guests.filter(g=>g.person.friend);
  let world=null,props=null;
  function attach(context) {
    world=context;props=arrivals(context);
  }
  function release(guest) {
    if(!guest.rig)return;
    props.release(guest);
    recycle(guest);
    guest.first=true;
  }
  function reset() {
    for(const guest of active)release(guest);
    active.length=0;history.reset();
    for(const guest of guests) {
      guest.restAt=null;guest.returnAt=null;guest.roadTime=-Infinity;guest.roadStep=false;
      guest.shift.set(0,0,0);guest.first=true;guest.hold=guest.speed=0;
      guest.follow=guest.meeting=false;guest.rest=0;
    }
  }

  function rejoin(guest,at,yaw) {
    guest.at.copy(at);guest.mark.copy(at);guest.floorAt.copy(at);
    guest.floor=at.y;guest.yaw=yaw;guest.pace=0;
    guest.shift.set(0,0,0);guest.roadTime=-Infinity;
    guest.returnAt=at.clone();guest.returnSpeed=0;
  }
  function returnToPath(guest,dt) {
    const {mark,returnAt}=guest;
    if(!returnAt)return;
    const gap=Math.sqrt(distanceSq(mark,returnAt));
    if(gap<.035){guest.returnAt=null;return}
    const {contact}=world.scenery;
    const direction=bearing(returnAt,mark);
    const turn=Math.abs(angleGap(guest.yaw,direction));
    guest.returnSpeed=Math.min(1.754,guest.returnSpeed+dt*4.84);
    const stride=Math.min(1,dt*guest.returnSpeed*(1-smooth(turn,.34,1.62))/gap);
    safe.copy(returnAt);
    contact.move(safe,(mark.x-safe.x)*stride,(mark.z-safe.z)*stride);
    const y=contact.ground(safe.x,safe.z,safe.y,.41,.58);
    if(y==null)safe.copy(returnAt);
    else safe.y=y;
    guest.pace=Math.sqrt(distanceSq(returnAt,safe))/Math.max(.001,dt);
    guest.heading=guest.pace>.09?bearing(returnAt,safe):direction;
    mark.copy(safe);
  }
  function walk(guest,neighbours,count,dt,t) {
    guest.pressure.set(0,0,0);
    returnToPath(guest,dt);
    giveWay(guest,world);
    for(let n=0;n<count;n++) {
      const neighbour=neighbours[n];
      if(Math.abs(guest.mark.y-neighbour.at.y)>1.02)continue;
      avoidBody(guest,neighbour.at.x,neighbour.at.z,MOTION.elbow,1.15);
    }
    guest.roadStep=!!world.motor?.giveWay(guest);
    stand(guest,world.scenery.contact,dt,t);
    guest.returnAt?.copy(guest.at);
  }
  // Integrate nearby walkers exactly once, before the chassis sweep. Both
  // endpoints are real collision-tested footfalls, including a change of
  // direction or stopping at a wall. No prediction of a future hit.
  function beginDrive(vehicle,t,dt) {
    if(!dt)return;
    const {contact}=world.scenery;
    const {name,slot}=contact.lastGround;
    for(let i=0;i<active.length;i++) {
      const guest=active[i];
      if(guest.first||guest.follow||guest.meeting||guest.at.distanceToSquared(vehicle.at)>64||
        world.watch?.absent(guest.person.id))continue;
      guest.roadTime=t;
      guest.roadFrom.copy(guest.at);
      if(guest.restAt){guest.mark.copy(guest.restAt);guest.pace=0}
      else path(guest,t,dt,false);
      walk(guest,active,i,dt,t);
    }
    contact.lastGround.name=name;contact.lastGround.slot=slot;
    contact.focus(vehicle.at.x,vehicle.at.z);
  }

  function advance(actor,camera,t,dt,talking,contact) {
    if(!world)return null;
    const {tuning,ride,events}=world;
    const {companion,ready}=world.town.progress;
    const party=ready&&range(actor.pos,166,53)<24&&Math.abs(actor.pos.y-20.4)<7;
    const reach=tuning.cast,budget=LIMIT[tuning.level];
    if(actor.grounded&&!ride.active&&!events.vehicle)history.add(actor.pos);
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    view.setFromProjectionMatrix(matrix);
    candidates.length=0;
    const floorName=contact.lastGround.name,floorSlot=contact.lastGround.slot;
    let nearest=null,best=MOTION.talk;
    for(const guest of guests) {
      guest.seen=false;
      if(world.watch?.override(guest,t,dt))continue;
      const {person,at,mark}=guest;
      const speaking=talking===person.id;
      const joined=companion===person.id&&!party;
      const meeting=party&&person.friend;
      if(guest.restAt&&(joined||meeting||!close(guest.restAt,actor.pos,18)))guest.restAt=null;
      if(!joined&&!meeting&&!guest.restAt&&Math.abs(guest.a.y-actor.pos.y)>9)continue;
      if(joined) {
        if(!follow(guest,world,history,dt,speaking))continue;
      } else if(meeting) {
        const [x,z,y]=RENDEZVOUS[person.look];mark.set(x,y,z);
        guest.heading=bearing(mark,actor.pos);guest.pace=0;
      } else if(guest.restAt) {
        mark.copy(guest.restAt);guest.pace=0;
      } else if(guest.roadTime!==t) {
        path(guest,t,dt,speaking);
      }
      if(guest.meeting!==meeting)guest.first=true;
      if(guest.returnAt&&(joined||meeting||guest.first&&guest.returnAt.distanceTo(actor.pos)>reach))guest.returnAt=null;
      guest.meeting=meeting;guest.follow=joined;
      guest.away=actor.pos.distanceTo(guest.returnAt??mark);
      if(guest.away>reach)continue;
      body.center.copy(guest.returnAt??mark);body.center.y+=.927;
      if(guest.away>(world.motor?.current?10.5:7.3)&&!view.intersectsSphere(body))continue;
      guest.priority=guest.away-(person.friend?1.9:0);
      guest.pressure.set(0,0,0);
      candidates.push(guest);
    }
    candidates.sort((a,b)=>a.priority-b.priority);
    if(candidates.length>budget)candidates.length=budget;
    for(const guest of candidates)guest.seen=true;
    for(const guest of active)if(!guest.seen)release(guest);
    active.length=0;
    for(let i=0;i<candidates.length;i++){
      const guest=candidates[i];
      const {mark,at,person}=guest;
      const speaking=talking===person.id;
      if(!guest.follow&&guest.roadTime!==t)walk(guest,candidates,i,dt,t);
      const distance=actor.pos.distanceTo(guest.at);
      const turn=speaking||guest.stepAside>.11||(!guest.follow&&distance<(person.friend?3.12:MOTION.look));
      const face=turn&&(!guest.roadStep||guest.pace<.07)?bearing(guest.at,actor.pos):guest.heading;
      const correction=angleGap(guest.yaw,face)*(1-Math.exp(-dt*MOTION.face));
      guest.yaw=guest.returnAt?guest.yaw+clamp(correction,-5.22*dt,5.22*dt):guest.first?face:guest.yaw+correction;
      const home=person.friend&&!guest.follow&&!guest.restAt;
      const greeting=distance-(speaking?2.64:0)-(home?1.91:0)+(guest.follow?.16:0);
      if(distance<(speaking?MOTION.stay:MOTION.talk)&&greeting<best) {nearest=guest;best=greeting}
      guest.range=camera.position.distanceTo(guest.at);
      if(!guest.rig)claim(guest,t);
      const {rig}=guest;
      const {body:mesh}=rig;
      // Culling acts on the complete person and their parcel together.
      look.copy(at);look.y+=1.32;
      rig.model.visible=look.distanceToSquared(camera.position)>.64;
      const detail=guest.range<(tuning.level<=1?3.68:6.23)?0:guest.range<(tuning.level<=1?9.51:14.4)?1:2;
      mesh.geometry=rig.levels[detail];
      mesh.castShadow=tuning.shadows&&guest.away<13.4;
      const timeSince=t-guest.lastMotion;
      const interval=detail===2?.067:detail===1?.028:0;
      if(guest.first||timeSince>=interval||turn) {
        props.restore(guest);
        const step=guest.first?0:Math.min(.187,timeSince);
        rig.animate(at,guest.yaw,guest.pace,t+person.phase*4,step);
        props.pose(guest,t,speaking,turn);
        guest.lastMotion=t;
      } else {
        rig.model.position.copy(at);
        rig.model.rotation.y=Math.PI/2-guest.yaw;
      }
      active.push(guest);
      guest.first=false;
    }
    contact.lastGround.name=floorName;contact.lastGround.slot=floorSlot;
    contact.focus(actor.pos.x,actor.pos.z);
    return nearest;
  }
  return {attach,advance,beginDrive,rejoin,reset,guests,active,friends};
}
