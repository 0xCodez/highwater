import {Vector3} from 'three';
import {clamp,angleGap} from './field.js';
import {BOARD} from './horse-rider.js';

const V=()=>new Vector3();
const cos=Math.cos,sin=Math.sin;
const up=new Vector3(0,1,0);
const axis=V(),head=V(),sample=V(),candidate=V(),point=V(),nose=V(),from=V(),to=V();
const MAX_WADE=.373;
const MAX_GRADE=.502,MAX_HAUNCH_RISE=.453;
const PIVOT_ARM=.714;
// The steepest pasture can gain over 10 cm in one galloping step. Sample
// the new floor at least once per 17.7 cm even on a slow mobile frame.
export const rideIntervals=(dt,speed)=>Math.max(1,Math.ceil(dt/.028),Math.ceil(dt*Math.abs(speed)/.177));
const HULL={radius:.481,foot:.408,head:2.644};
const EXTENTS=[
  {x:-.648,radius:.397,foot:.391,head:1.655},
  {x:.57,radius:.384,foot:.391,head:2.145},
  {x:.956,radius:.266,foot:1.202,head:2.376},
  {x:1.375,radius:.246,foot:1.156,head:2.032}
];
export function offset(out,at,yaw,along,lateral=0) {
  out.set(at.x+along*cos(yaw)-lateral*sin(yaw),at.y,at.z+along*sin(yaw)+lateral*cos(yaw));
  return out;
}
const safe=(contact,x,z,floor)=>{
  if(floor==null)return false;
  const lake=contact.water(x,z);
  return lake==null||lake-floor<=MAX_WADE;
};
function wetFloor(contact,p,rise=.404,drop=.576) {
  const base=contact.supportAt(p.x,p.z,p.y,rise,drop);
  return safe(contact,p.x,p.z,base)?base:null;
}

export function trail(contact) {
  const result={yaw:0,distance:0,blocked:false,floor:null};
  function outdoors(p) {
    if(p.y<.07||p.y>90||!safe(contact,p.x,p.z,p.y))return false;
    contact.focus(p.x,p.z);
    head.copy(p);head.y+=1.94;
    const roof=contact.cast(head,up,3.26);
    if(roof&&roof.normal.y<-.52)return false;
    return !(p.x>483&&p.z>27&&p.z<122&&p.x<671) && !(p.z< -36&&p.z> -82&&p.y>46);
  }
  function spot(p,yaw) {
    const floor=wetFloor(contact,p,.647,1.217);
    if(floor==null)return false;
    p.y=floor;
    if(!outdoors(p)||contact.overlap(p,HULL))return false;
    for(const section of EXTENTS) {
      offset(sample,p,yaw,section.x);
      if(contact.overlap(sample,section))return false;
      if(section.foot<1&&wetFloor(contact,sample)==null)return false;
    }
    return true;
  }
  // The centre of a horse cannot represent its quarters, neck or muzzle.
  // Sweep every section from its old pose to its new pose, including when
  // the animal simply pivots beside a rail. A wall can be backed away from.
  function sweep(at,yaw,target,heading,airborne,checkFloor) {
    for(const section of EXTENTS) {
      offset(from,at,yaw,section.x);
      offset(to,target,heading,section.x);
      const dx=to.x-from.x,dz=to.z-from.z;
      if(!contact.clear(from,dx,dz,section)) {
        // The uphill haunch and shoulder stand higher than the barrel.
        // Check the terrain directly under that quarter before calling it
        // a wall. Keep the first hit if the centreline is actually level.
        if(airborne||section.foot>1||contact.hit.name!==contact.lastGround.name)return false;
        const rise=contact.ground(from.x,from.z,from.y,MAX_HAUNCH_RISE,.04);
        if(rise==null||rise<=from.y+.017)return false;
        from.y=rise;
        if(!contact.clear(from,dx,dz,section))return false;
      }
      if(section.foot<1&&!airborne&&checkFloor) {
        // Include the projecting hoof and sample the area of its sole. A
        // plank seam or cobble gap is not the end of the deck.
        offset(to,target,heading,section.x>0?.748:-.852);
        if(wetFloor(contact,to,.607,.659)==null)return false;
      }
    }
    return true;
  }
  function steer(at,yaw,heading,distance,airborne=false,landingY=at.y) {
    result.distance=0;result.blocked=false;result.yaw=yaw;result.floor=null;
    if(Math.abs(distance)<.000001&&Math.abs(yaw-heading)<.000001)return result;
    candidate.copy(at);
    contact.move(candidate,cos(heading)*distance,sin(heading)*distance,HULL);
    // Follow the projection of the jump on the hillside. Measuring the
    // fall from takeoff would send the rider backwards down long grades.
    sample.copy(candidate);
    if(airborne)sample.y=Math.min(landingY,at.y);
    const floor=wetFloor(contact,sample,.401,.591);
    const advance=Math.hypot(candidate.x-at.x,candidate.z-at.z);
    // Test the next hoof plants at the destination elevation. Keeping the
    // previous height here would change the climbable grade with frame rate.
    if(!airborne&&floor!=null)candidate.y=floor;
    const clear=floor!=null&&sweep(at,yaw,candidate,heading,airborne,advance>0);
    candidate.y=at.y;
    if(!clear||Math.abs(distance)>.000001&&advance<Math.abs(distance)*.081) {
      // Hold the brake if the nose is against a wall. Keep the reins available.
      if(heading!==yaw&&sweep(at,yaw,at,heading,airborne,false))result.yaw=heading;
      result.blocked=true;
      return result;
    }
    result.distance=advance;result.yaw=heading;result.floor=floor;
    at.copy(candidate);
    return result;
  }
  // The rider's head and Mallow's crest are both higher than a pedestrian.
  // Sweep the next rise before the vertical integrator commits it.
  function ceiling(at,yaw,rise) {
    if(rise<=0)return false;
    head.copy(at);head.y+=HULL.head-.298;
    if(contact.cast(head,up,rise+.298))return true;
    offset(head,at,yaw,.956);head.y+=2.103;
    return !!contact.cast(head,up,rise+.273);
  }
  function surface(p) {
    const floor=wetFloor(contact,p);
    if(floor==null)return false;
    p.y=floor;return true;
  }
  function slope(at,yaw) {
    const span=.593;
    const ahead=wetFloor(contact,offset(nose,at,yaw,span),.466,.67);
    const rear=wetFloor(contact,offset(nose,at,yaw,-span),.466,.67);
    if(ahead==null||rear==null)return 0;
    return clamp(Math.atan2(ahead-rear,span*2),-MAX_GRADE,MAX_GRADE);
  }

  // Scout unobstructed bridle paths before the whistle. A call brings
  // Mallow to the traveller's *side*, already pointing down the road.
  function recall(actor,spawn,finish,location,yaw) {
    const stride=3.487;
    for(const turn of [0,.291,-.291,.707,-.707,1.267,-1.267,2.38,-2.38,Math.PI]) {
      const heading=actor.heading+turn;
      for(const side of [-1,1]) {
        offset(finish,actor.pos,heading,-BOARD.fore,-side*BOARD.side);
        if(!spot(finish,heading)||!contact.clear(actor.pos,finish.x-actor.pos.x,finish.z-actor.pos.z))continue;
        const nearby=location.distanceTo(finish)<6.395;
        // A horse facing back down the lane can pass the player and roll
        // around the hind quarters. Swing away from the player, leaving
        // room for the muzzle. Verify the whole swept arc before setting off.
        if(nearby) {
          const turnStart=heading-side*Math.PI;
          const centre=offset(V(),finish,heading,-PIVOT_ARM);
          const gate=offset(V(),centre,turnStart,PIVOT_ARM);
          const towards=Math.atan2(gate.z-location.z,gate.x-location.x);
          if(Math.abs(angleGap(towards,turnStart))<.524&&spot(gate,turnStart)
            &&passable(location,gate,towards)&&pivot(location,yaw,towards)
            &&rollClear(centre,turnStart,heading,gate)) {
            spawn.copy(location);
            return {heading,arrival:towards,initial:yaw,gate,turnStart,centre};
          }
          const toward=Math.atan2(finish.z-location.z,finish.x-location.x);
          if(passable(location,finish,toward)&&pivot(location,yaw,toward)&&pivot(finish,toward,heading)) {
            spawn.copy(location);
            return {heading,arrival:toward,initial:yaw};
          }
        }
        for(const run of [stride,stride*.57]) {
          offset(spawn,finish,heading,-run);
          if(spot(spawn,heading)&&passable(spawn,finish,heading))
            return {heading,arrival:heading,initial:heading};
        }
      }
    }
    return null;
  }
  function rollback(at,yaw,centre,heading) {
    offset(candidate,centre,heading,PIVOT_ARM);
    const floor=wetFloor(contact,candidate);
    if(floor==null||!contact.clear(at,candidate.x-at.x,candidate.z-at.z,HULL)
      ||!sweep(at,yaw,candidate,heading,false,true))return false;
    at.copy(candidate);at.y=floor;
    return true;
  }
  function rollClear(centre,start,end,gate) {
    const steps=12;
    nose.copy(gate);
    for(let i=0;i<steps;i++) {
      const heading=start+(end-start)*i/steps;
      if(!rollback(nose,heading,centre,heading+(end-start)/steps))return false;
    }
    return true;
  }
  function pivot(p,yaw,heading) {
    const arc=angleGap(yaw,heading),n=Math.ceil(Math.abs(arc)/.181);
    for(let i=1;i<=n;i++)if(!sweep(p,yaw+arc*(i-1)/n,p,yaw+arc*i/n,false,false))return false;
    return true;
  }
  function passable(p,q,yaw) {
    axis.subVectors(q,p);
    const count=Math.max(1,Math.ceil(axis.length()/.567));
    nose.copy(p);
    for(let i=1;i<=count;i++) {
      point.lerpVectors(p,q,i/count);
      if(!surface(point)||!contact.clear(nose,point.x-nose.x,point.z-nose.z,HULL)
        ||!sweep(nose,yaw,point,yaw,false,true))return false;
      nose.copy(point);
    }
    return true;
  }
  function approach(position,at,yaw,side,leaving=false) {
    const path=[position.clone()];
    const lon=(position.x-at.x)*cos(yaw)+(position.z-at.z)*sin(yaw);
    const lat=(position.z-at.z)*cos(yaw)-(position.x-at.x)*sin(yaw);
    let distance=0;
    function add(x,z) {
      offset(point,at,yaw,x,z);
      const base=path[path.length-1];
      const floor=wetFloor(contact,point,.432,.496);
      if(floor==null)return false;
      point.y=floor;
      if(contact.overlap(point)||!contact.clear(base,point.x-base.x,point.z-base.z))return false;
      distance+=point.distanceTo(base);
      path.push(point.clone());
      return true;
    }
    if(!leaving) {
      if(lat*side<-.245) {
        const end=lon>.28?1.925:-1.432;
        if(!add(end,-side*.826)||!add(end,side*.826))return null;
      } else if(Math.abs(lat)<.655&&(lon<-.951||lon>1.257)) {
        if(!add(clamp(lon,-1.31,1.71),side*.858))return null;
      }
    }
    if(!add(BOARD.fore,side*BOARD.side))return null;
    return {distance,path,side,stand:path[path.length-1]};
  }
  return {outdoors,surface,spot,slope,steer,ceiling,recall,rollback,approach};
}
