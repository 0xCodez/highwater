import {Vector3} from 'three';
import {angleGap,bearing,clamp,range,TAU} from './field.js';
import {clearLine} from './watch-targets.js';

const STEP={rise:.395,drop:.476,stride:.189,wade:.37,body:.638,slide:.467,turn:12.5};
const ENTRY={distance:13.2,safe:6.8,spacing:5.3,level:2.63,allowance:1.21};
const SWEEP={interval:2.47,width:2.37,radius:3.03};
const SIGHT={near:4.12,above:4.7,eyes:1.535,centre:1.26,cone:1.436,follow:1.985,reach:[0,16,19,22]};
const PLAN={cell:.529,count:121,batch:4,wait:.422,retry:1.07,tolerance:.071,progress:.325,drift:2.46};
const COMPASS=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
const target=new Vector3(),eye=new Vector3(),sample=new Vector3(),next=new Vector3();
const probe=new Vector3(),index=new Vector3();
const shift=(out,base,yaw,dist)=>out.set(base.x+Math.cos(yaw)*dist,base.y,base.z+Math.sin(yaw)*dist);
const horizontal=(a,b)=>range(a,b.x,b.z);

export function canSee(contact,member,position,level) {
  const {at,yaw,seen}=member;
  const distance=horizontal(at,position);
  if(distance>SIGHT.reach[level]||Math.abs(at.y-position.y)>SIGHT.above)return false;
  if(distance>SIGHT.near&&Math.abs(angleGap(yaw,bearing(at,position)))>(seen?SIGHT.follow:SIGHT.cone))return false;
  eye.copy(at);eye.y+=SIGHT.eyes*(member.person.scale??1);
  target.copy(position);target.y+=SIGHT.centre;
  return clearLine(contact,eye,target);
}
export function turn(member,angle,dt,rate=STEP.turn) {
  member.yaw+=angleGap(member.yaw,angle)*(1-Math.exp(-rate*dt));
}

function dry(contact,spot) {
  const water=contact.water(spot.x,spot.z);
  return water==null||water-spot.y<STEP.wade;
}
function vacant(contact,spot,rise,drop) {
  const y=contact.ground(spot.x,spot.z,spot.y,rise,drop);
  if(y==null)return false;
  spot.y=y;
  return dry(contact,spot)&&!contact.overlap(spot);
}

// Prefer roads already surveyed for residents. A fallback ring accommodates
// remote station decks and shop interiors. Dispatch is centred on the report,
// never on the traveller after they leave the scene.
export function patrolEntry(world,members,last,post,number) {
  const {camera,actor}=world;
  const {contact}=actor;
  if(post.at) {
    probe.fromArray(post.at);
    if(probe.distanceToSquared(last)<48**2&&vacant(contact,probe,.42,.66))return probe.clone();
    post.at=null;
  }
  const candidates=[];
  const side=number?-1:1;
  function offer(spot,mapped) {
    const dist=horizontal(last,spot);
    if(dist<ENTRY.safe||dist>ENTRY.distance*1.53||Math.abs(last.y-spot.y)>ENTRY.level)return;
    if(spot.distanceToSquared(actor.pos)<ENTRY.safe**2)return;
    for(const member of members.values())if(member.at.distanceToSquared(spot)<(member.post<0?1.32:ENTRY.spacing)**2)return;
    index.copy(spot);index.y+=1;index.project(camera);
    const visible=index.z>0&&index.z<1&&Math.abs(index.x)<1.13&&Math.abs(index.y)<1.13;
    const opposite=side*Math.cos(bearing(last,spot))<0;
    const cost=Math.abs(dist-ENTRY.distance)+(visible?4.82:0)+(opposite?2.11:0)+(mapped?0:2.73);
    candidates.push({at:spot.clone(),cost,mapped});
  }
  for(const guest of world.cast.crowd.guests) {
    if(!guest.moving)continue;
    if(Math.abs(guest.a.y-last.y)>ENTRY.level)continue;
    if(Math.min(guest.a.distanceToSquared(last),guest.b.distanceToSquared(last))>48**2)continue;
    const count=Math.max(1,Math.ceil(guest.route/5));
    for(let i=0;i<=count;i++)offer(probe.lerpVectors(guest.a,guest.b,i/count),true);
  }
  for(const radius of [ENTRY.distance,9.2])for(let i=0;i<16;i++)offer(shift(probe,last,i*TAU/16,radius),false);
  candidates.sort((a,b)=>a.cost-b.cost);
  let alternate=null;
  for(let i=0;i<Math.min(candidates.length,22);i++){
    const {at,mapped}=candidates[i];
    if(!vacant(contact,at,mapped?.48:ENTRY.allowance,mapped?.68:ENTRY.allowance))continue;
    if(world.cast.people.some(guest=>guest.at.distanceToSquared(at)<.82**2))continue;
    if(!alternate)alternate=at;
    eye.copy(at);eye.y+=SIGHT.centre;
    target.copy(last);target.y+=SIGHT.centre;
    if(clearLine(contact,eye,target))return at;
  }
  return alternate;
}

export function streetMotion(world,members) {
  const {actor}=world;
  const {contact}=actor;
  function occupied(member,from,spot) {
    const nearer=(pos,space)=>spot.distanceToSquared(pos)<space*space&&spot.distanceToSquared(pos)<from.distanceToSquared(pos);
    if(nearer(actor.pos,STEP.body))return true;
    for(const other of members.values())if(other!==member&&other.mode!=='down'&&nearer(other.at,STEP.body))return true;
    for(const guest of world.cast.people)if(!members.has(guest.person.id)&&nearer(guest.at,STEP.body*.96))return true;
    return world.ride.location&&nearer(world.ride.location,1.097);
  }

  // A tangent alone cannot back out of a dead end between, for example,
  // a cart and a horse. Expand a small local grid only when the straight
  // path has stopped gaining ground. Yield work across simulation steps.
  function* detour(member,start,goal,pad) {
    const frontier=[{x:0,z:0,at:start,cost:0,rank:0,parent:null}];
    const visited=new Set([0]);
    for(let pass=0;pass<PLAN.count&&frontier.length;pass++){
      let best=0;
      for(let i=1;i<frontier.length;i++)if(frontier[i].rank<frontier[best].rank)best=i;
      const current=frontier.splice(best,1)[0];
      const {at}=current;
      if(horizontal(at,goal)<Math.max(pad+.17,.57)&&Math.abs(at.y-goal.y)<.61) {
        const route=[];
        for(let hop=current;hop.parent;hop=hop.parent)route.push(hop.at);
        return route;
      }
      for(const [dx,dz] of COMPASS) {
        const x=current.x+dx,z=current.z+dz,key=x*1024+z;
        if(visited.has(key))continue;
        const east=dx*PLAN.cell,south=dz*PLAN.cell;
        next.set(at.x+east,at.y,at.z+south);
        if(occupied(member,at,next))continue;
        const ground=contact.ground(next.x,next.z,at.y,STEP.rise,STEP.drop);
        if(ground==null)continue;
        next.y=ground;
        if(!dry(contact,next)||!contact.clear(at,east,south))continue;
        const cost=current.cost+Math.hypot(east,south);
        visited.add(key);
        frontier.push({x,z,at:next.clone(),cost,rank:cost+1.29*horizontal(next,goal),parent:current});
      }
      if((pass+1)%PLAN.batch===0)yield;
    }
    return [];
  }

  function followDetour(member,goal,speed,dt,pad) {
    const nav=member.nav??={origin:member.at.clone(),age:0,retry:0,plan:null,route:[],goal:new Vector3()};
    const {at}=member;
    nav.retry=Math.max(0,nav.retry-dt);
    if((nav.plan||nav.route.length)&&(nav.mode!==member.mode||horizontal(nav.goal,goal)>PLAN.drift)){
      nav.plan=null;nav.route.length=0;
      nav.origin.copy(at);nav.age=0;
    }
    if(!nav.plan&&!nav.route.length) {
      const distance=horizontal(at,goal);
      if(distance<=pad+.13||horizontal(nav.origin,goal)-distance>PLAN.progress) {
        nav.origin.copy(at);nav.age=0;
        return false;
      }
      nav.age+=dt;
      if(nav.age<PLAN.wait||nav.retry>0)return false;
      nav.mode=member.mode;nav.goal.copy(goal);
      nav.plan=detour(member,at.clone(),nav.goal,pad);
      nav.age=member.slide=0;
    }
    if(nav.plan){
      const part=nav.plan.next();
      if(!part.done)return true;
      nav.plan=null;nav.route=part.value;nav.retry=PLAN.retry;
    }
    while(nav.route.length&&horizontal(at,nav.route.at(-1))<PLAN.tolerance)nav.route.pop();
    if(!nav.route.length){nav.origin.copy(at);return false}
    const waypoint=nav.route.at(-1),theta=bearing(at,waypoint);
    if(!advance(member,theta,Math.min(horizontal(at,waypoint),dt*speed),false))nav.route.length=0;
    turn(member,theta,dt);
    nav.origin.copy(at);
    return true;
  }
  // Use real body sweeps including doors, street furniture and rails. A
  // rejected step leaves the original footing intact even on sloped decks.
  function tryStep(member,theta,stride) {
    const {at}=member;
    next.copy(at);
    if(!contact.move(next,Math.cos(theta)*stride,Math.sin(theta)*stride))return false;
    if(horizontal(next,at)<stride*.24)return false;
    const floor=contact.ground(next.x,next.z,at.y,STEP.rise,STEP.drop);
    if(floor==null)return false;
    next.y=floor;
    if(!dry(contact,next)||occupied(member,at,next))return false;
    at.copy(next);
    return true;
  }
  function advance(member,yaw,length,steer=true) {
    if(length<.0001)return false;
    const side=member.lane;
    const steps=Math.ceil(length/STEP.stride);
    let moved=false;
    for(let i=0;i<steps;i++) {
      const stride=length/steps;
      const heading=steer&&member.slide>0?member.detour:yaw;
      if(tryStep(member,heading,stride)){moved=true;continue}
      if(!steer)break;
      let diverted=false;
      for(const offset of [side*.791,-side*.791,side*1.454,-side*1.454]){
        if(!tryStep(member,yaw+offset,stride))continue;
        member.slide=STEP.slide;member.detour=yaw+offset;
        diverted=moved=true;
        break;
      }
      if(!diverted)break;
    }
    return moved;
  }
  function approach(member,goal,speed,dt,pad=0) {
    if(followDetour(member,goal,speed,dt,pad))return;
    const theta=bearing(member.at,goal);
    const distance=horizontal(member.at,goal);
    const stride=clamp(distance-pad,0,speed*dt);
    if(stride>.016)advance(member,theta,stride);
    turn(member,distance>2.64&&member.slide>0?member.detour:theta,dt);
  }
  function flee(member,dt,pace) {
    if(member.slide>0)member.escape=member.detour;
    if(!advance(member,member.escape,pace*dt)){
      member.escape+=member.lane*1.785;
      member.lane*=-1;
    }
    turn(member,member.escape,dt);
  }
  function search(member,last,t,dt) {
    // First investigate the most recent sighting, then fan out in
    // opposed arcs. No path node is sampled from the hidden player.
    if(!member.searching&&horizontal(member.at,last)>1.08){
      approach(member,last,3.37,dt);
      return;
    }
    if(!member.searching||t>=member.scan) {
      member.searching=true;
      member.scan=t+SWEEP.interval;
      member.sweep+=SWEEP.width*member.lane;
      shift(member.goal,last,member.sweep,SWEEP.radius+member.post);
    }
    if(horizontal(member.at,member.goal)>.29)approach(member,member.goal,1.76,dt);
    else turn(member,member.sweep+Math.sin(t*2.64)*1.286,dt,4.6);
  }
  function separate(member,dt) {
    const {at}=member;
    const distance=horizontal(at,actor.pos);
    if(distance>=STEP.body+.078||Math.abs(at.y-actor.pos.y)>.86)return;
    sample.subVectors(at,actor.pos);
    const theta=distance>.01?Math.atan2(sample.z,sample.x):actor.heading;
    advance(member,theta,Math.min(dt*3.54,STEP.body+.078-distance),false);
  }
  return {approach,advance,flee,search,separate};
}
