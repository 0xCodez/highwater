import {Ray,Vector3} from 'three';
import {angleGap,bearing,range} from './field.js';
import {ARMS,HOLSTER,ranged} from './arms.js';

const FISTS=ARMS[HOLSTER];
const HIT={height:1.311,body:.178,pad:.337,guard:.076,step:.744,near:.006,margin:.015,weight:.93};
const SPEED={dart:42,throw:34};
const FLIGHT=.83;
const center=new Vector3(),axis=new Vector3(),start=new Vector3();
const endA=new Vector3(),endB=new Vector3(),closest=new Vector3(),surface=new Vector3();
const ray=new Ray();
const spans=[
  ['pelvis','spine_02',.165],['spine_02','neck_01',.188],['neck_01','head',.116],
  ...['l','r'].flatMap(side=>[
    ['clavicle_'+side,'upperarm_'+side,.084],['upperarm_'+side,'lowerarm_'+side,.077],
    ['lowerarm_'+side,'hand_'+side,.062],['hand_'+side,'middle_01_'+side,.062],
    ['thigh_'+side,'calf_'+side,.101],['calf_'+side,'foot_'+side,.069],['foot_'+side,'ball_'+side,.069]
  ])
];
const bodies=new WeakMap();
const sizeOf=entry=>entry.person.scale??entry.rig?.model.scale.y??1;
const handsUp=entry=>entry.guard??0;
const body=(point,at,size)=>{point.copy(at);point.y+=HIT.height*size;return point};

export function clearLine(contact,from,to) {
  const length=axis.subVectors(to,from).length();
  if(length<HIT.near)return true;
  const depth=contact.sight(from,axis.multiplyScalar(1/length),length);
  return depth==null||depth>=length;
}

// All callers aim for the same near surface. This is also the hand target
// supplied to the boxer's two-link arm solver during real contact.
export function fistPoint(out,feet,from,guard=0,size=1) {
  body(out,feet,size);
  const toward=bearing(feet,from);
  const depth=(HIT.body+(HIT.pad-HIT.body)*guard)*size;
  out.x+=Math.cos(toward)*depth;
  out.z+=Math.sin(toward)*depth;
  out.y+=HIT.guard*guard*size;
  return out;
}

function silhouette(entry,limit) {
  const {rig,at}=entry;
  const scale=sizeOf(entry);
  center.copy(at);center.y+=.93*scale;
  if(ray.distanceSqToPoint(center)>(1.14*scale)**2)return limit;
  let links=bodies.get(rig);
  if(!links) {
    const bone=name=>rig.model.getObjectByName(name);
    links=spans.map(([a,b,radius])=>[bone(a),bone(b),radius]);
    bodies.set(rig,links);
  }
  rig.model.updateWorldMatrix(true,true);
  for(const [a,b,radius] of links) {
    endA.setFromMatrixPosition(a.matrixWorld);
    endB.setFromMatrixPosition(b.matrixWorld);
    if(b===rig.head)endB.y+=.076*scale;
    const radiusSq=(radius*scale)**2;
    const separation=ray.distanceSqToSegment(endA,endB,closest,surface);
    if(separation>radiusSq)continue;
    const along=closest.sub(ray.origin).dot(ray.direction);
    const depth=along-Math.sqrt(Math.max(0,radiusSq-separation));
    if(depth>HIT.near&&depth<limit)limit=depth;
  }
  return limit;
}

export function watchTargets(world,participants,absent) {
  const {actor,cast}=world;
  const {contact}=actor;
  // Town culling may recycle a distant rig before a projectile arrives.
  // Keep the last traced outfit through one flight, never the skeleton.
  const recent=new Map();
  function remember(entry){
    const {person,at,rig,portrait,yaw,pace}=entry;
    for(const [id,trace] of recent)if(world.t>trace.until)recent.delete(id);
    if(participants.has(person.id))return;
    let trace=recent.get(person.id);
    if(!trace){
      trace={person,at,portrait,levels:rig.levels,material:rig.body.material};
      recent.set(person.id,trace);
    }
    trace.until=world.t+FLIGHT;
    trace.phase=rig.phase;trace.walk=rig.walk;trace.yaw=yaw;trace.pace=pace;
  }
  function each(visit) {
    for(const entry of participants.values()) {
      if(entry.hp>0&&entry.mode!=='leave'&&!entry.protected)visit(entry);
    }
    for(const guest of cast.people) {
      if(guest.rig?.model.visible&&!absent(guest.person.id))visit(guest);
    }
    if(world.life?.staff)for(const seller of world.life.staff) {
      if(seller.rig?.model.visible&&!absent(seller.id))visit(seller);
    }
  }
  function targetRay(origin,unit,limit) {
    ray.set(origin,unit);
    let target=null,distance=limit+HIT.near;
    each(entry=>{
      if(!entry.rig.model.visible)return;
      const depth=silhouette(entry,distance);
      if(depth>limit||depth>=distance)return;
      target=entry;distance=depth;
    });
    if(!target)return null;
    const obstruction=contact.sight(origin,unit,distance);
    if(obstruction!=null&&obstruction<distance)return null;
    remember(target);
    return {distance,id:target.person.id};
  }
  function cone(heading,arm,reach,origin) {
    const from=actor.pos;
    const hits=[];
    each(entry=>{
      const {at}=entry;
      const distance=range(at,from.x,from.z);
      if(distance>reach||Math.abs(at.y-from.y)>HIT.step)return;
      const delta=Math.abs(angleGap(heading,bearing(from,at)));
      if(delta>arm.arc)return;
      const point=fistPoint(new Vector3(),at,from,handsUp(entry),sizeOf(entry));
      if(!clearLine(contact,origin,point))return;
      hits.push({entry,point,score:distance+HIT.weight*delta});
    });
    hits.sort((a,b)=>a.score-b.score);
    if(hits.length>arm.target)hits.length=arm.target;
    return hits;
  }
  function meleeTarget(heading,reach=FISTS.reach) {
    const origin=body(start,actor.pos,1);
    return cone(heading,FISTS,reach,origin)[0]?.point??null;
  }
  function contacts(info) {
    const {arm,heading,origin,point,personId}=info;
    if(info.solid)return [];
    if(!ranged(arm))return cone(heading,arm,arm.reach,origin);
    // A projectile owns the identity it intersected at release. Never turn
    // an empty shot into an assisted hit on a different passer-by.
    if(!point||!info.targeted||!personId)return [];
    const distance=origin.distanceTo(point);
    if(distance>arm.reach+HIT.margin||!clearLine(contact,origin,point))return [];
    let match=null;
    each(entry=>{if(entry.person.id===personId)match=entry});
    if(!match&&!absent(personId)){
      const trace=recent.get(personId);
      if(trace&&world.t<=trace.until)match=trace;
    }
    if(!match)return [];
    const margin=.59+1.42*distance/SPEED[arm.kind];
    const height=point.y-match.at.y;
    if(height<-.17||height>2.04*sizeOf(match)||range(match.at,point.x,point.z)>margin)return [];
    return [{entry:match,point:point.clone()}];
  }
  return {contacts,meleeTarget,targetRay,reset(){recent.clear()}};
}
