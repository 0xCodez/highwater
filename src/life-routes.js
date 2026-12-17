import {DEG,clamp,mix,range,smooth} from './field.js';

// Metres east and south. These are the clear approaches surveyed on foot
// with rounds-run. Keep counters, shop porches and door axes tied to the
// live addresses. Only turns out on the public streets belong here.
const STREET={
  main:0,ember:-25.92,post:4.31,arcade:57.81,landing:1.31
};
const across=sign=>[
  [599,sign>0?-12.32:12.37,'Crossing'],[602,-9.7*sign,'Past the garden'],
  [602,9.7*sign,'Cross the square'],[599,sign>0?12.37:-12.32,'Past the garden']
];
const RELAY=[
  [602,STREET.post,'Clock tower'],[602,10.18,'South arcade'],
  [600,12.32,'Past the garden'],[600,STREET.arcade,'Gallery corner']
];
const ROUTES={
  coffee:[[592.99,STREET.ember,'Shop corner']],
  sample:[[599,-38,'Boulevard'],...across(1),[599,25.99,'Shop corner']],
  gloves:[[591.74,25.99,'Shop corner']],
  gauge:[[591.74,25.99,'Shop corner'],[599,25.99,'Boulevard'],...across(-1),[599,STREET.ember,'Shop corner']],
  letter:RELAY,reply:[...RELAY].reverse()
};
const WALK={
  // Tighter gates at stairs and door posts. No need to hit the centre
  // of a broad junction, especially at a running pace.
  threshold:.24,corner:.64,landing:.32,
  hysteresis:.18,lead:2.65,drift:.72,rejoin:2.1,shortcut:1.68,side:.37,porch:1.08
};
const pin=([x,z],turn,radius=WALK.corner)=>({x,z,turn,radius});
const gap=(pos,point)=>range(pos,point.x,point.z);
function approach(shop,leaving) {
  const {id,counter,door,outside}=shop;
  const desk=pin(counter,'To the counter');
  if(id==='post')return [desk,pin([counter[0],STREET.post],leaving?'Step back':'Postal window',WALK.threshold)];
  if(id==='galley')return [desk,pin(door,leaving?'Exit canteen':'Enter canteen',WALK.landing),
    pin([counter[0],STREET.arcade],leaving?'Gallery':'Canteen door',WALK.landing)];
  if(shop.trade) {
    // Reach the inside landing before turning to the offset counter.
    // A line from the bottom tread to the desk would cut the door frame.
    const angle=door[2]*DEG;
    const inner=[door[0]+STREET.landing*Math.cos(angle),door[1]+STREET.landing*Math.sin(angle)];
    return [desk,pin(inner,leaving?'To the door':'Enter shop',WALK.threshold),
      pin(outside,leaving?'Down the steps':'Shop steps',WALK.landing)];
  }
  return [desk,pin(door,leaving?'Exit shop':'Enter shop',WALK.threshold),
    pin(id==='ember'?[outside[0],STREET.ember]:outside,leaving?'To the street':'Shop door',WALK.landing)];
}

// Stairs extend beyond the shop interior. A courier leaving the wrong
// shop must still clear those steps after resuming from a save.
function porch(shop) {
  const [,inner,outer]=approach(shop,true);
  const length=gap(inner,outer);
  const dx=(inner.x-outer.x)/length,dz=(inner.z-outer.z)/length;
  return {shop,outer,length,dx,dz,exit:inner,apron:{outer,exit:outer}};
}
function onSteps(steps,pos,room) {
  if(!steps)return true; // The post office and canteen use public counters.
  if(room)return room===steps.shop;
  const {outer,length,dx,dz}=steps;
  const x=pos.x-outer.x,z=pos.z-outer.z;
  const inward=x*dx+z*dz;
  return inward>outer.radius&&inward<=length&&Math.abs(x*dz-z*dx)<=WALK.porch;
}
function wrongDoor(porches,pos,room) {
  for(const steps of porches) {
    if(!onSteps(steps,pos,room))continue;
    const {outer,length,dx,dz}=steps;
    const x=pos.x-outer.x,z=pos.z-outer.z;
    const inward=x*dx+z*dz,lateral=Math.abs(x*dz-z*dx);
    return inward>length+WALK.side||(inward>length-WALK.side&&lateral>WALK.side)?
      steps:steps.apron;
  }
  return null;
}

function segments(points) {
  const legs=[];
  let tail=0;
  for(let i=points.length-1;i>0;i--) {
    const start=points[i-1],end=points[i];
    const length=gap(start,end);
    const dx=(end.x-start.x)/length,dz=(end.z-start.z)/length;
    legs[i-1]={start,end,dx,dz,length,tail};
    tail+=length;
  }
  return legs;
}

// This projection only changes the compass. The previous leg breaks ties
// between nearby streets. A shortcut, backtrack or reload works without
// replaying earlier turns or adjusting the distance walked.
export function walkingRoute(job,shops) {
  if(job.mode!=='foot')return null;
  const origin=shops.find(shop=>shop.id===job.from.shop);
  const receiver=shops.find(shop=>shop.id===job.to.shop);
  if(!origin?.door||!receiver?.door||!origin.outside||!receiver.outside)return null;
  const street=ROUTES[job.id]??(origin.trade&&receiver.trade?[
    [origin.outside[0],STREET.main,'Main road'],[receiver.outside[0],STREET.main,'Follow the road']
  ]:null);
  if(!street)return null;
  const exit=approach(origin,true),entry=approach(receiver,false).reverse();
  const legs=segments([...exit,...street.map(point=>pin(point,point[2])),...entry]);
  const firstRoad=exit.length-1,lastRoad=legs.length-entry.length;
  const porches=shops.filter(shop=>typeof shop.front!=='number'&&shop.door&&shop.outside&&shop.counter&&
    !!shop.trade===!!origin.trade).map(porch);
  const sender=porches.find(steps=>steps.shop===origin);
  const recipient=porches.find(steps=>steps.shop===receiver);
  const others=porches.filter(steps=>steps!==sender&&steps!==recipient);
  let prior=-1;
  return function guideTurn(guide,pos,room) {
    let score=Infinity,legIndex=0,along=0;
    const detour=wrongDoor(others,pos,room);
    const foot=detour?.outer??pos;
    // Two sides of a wall can be closer than opposite ends of a room.
    // In a known interior, use only its own route to the threshold.
    let first=firstRoad,last=lastRoad;
    if(!detour) {
      if(onSteps(sender,pos,room))first=0;
      if(onSteps(recipient,pos,room))last=legs.length-1;
      if(room===origin)last=firstRoad-1;
      if(room===receiver)first=lastRoad+1;
    }
    for(let i=first;i<=last;i++) {
      const {start,dx,dz,length}=legs[i];
      const x=foot.x-start.x,z=foot.z-start.z;
      const at=clamp(x*dx+z*dz,0,length);
      const distance=(x-at*dx)**2+(z-at*dz)**2;
      const weight=distance-(i===prior?WALK.hysteresis**2:0);
      if(weight<=score){score=weight;legIndex=i;along=at}
    }
    prior=legIndex;
    let leg=legs[legIndex];
    if(legIndex<legs.length-1) {
      const next=legs[legIndex+1];
      const progress=(foot.x-next.start.x)*next.dx+(foot.z-next.start.z)*next.dz;
      // A diagonal approach can already be past the next street's turn
      // line. This allowance never applies to a shop or its stairs.
      const shortcut=legIndex>=firstRoad&&legIndex<lastRoad&&progress>WALK.landing;
      if(gap(foot,leg.end)<=(shortcut?WALK.shortcut:leg.end.radius)) {
        leg=legs[++legIndex];
        along=clamp(progress,0,leg.length);
      }
    }
    const {start,end,dx,dz,length,tail}=leg;
    let {x,z,turn}=end;
    const side=Math.abs((foot.x-start.x)*dz-(foot.z-start.z)*dx);
    if(legIndex>=firstRoad&&legIndex<=lastRoad) {
      // Steer back onto the street ahead, not at right angles to the
      // pavement. Blend back to the real junction as the player rejoins.
      const correction=smooth(side,WALK.drift,WALK.rejoin);
      const lead=Math.min(length,along+WALK.lead);
      const aim=mix(length,lead,correction);
      x=start.x+dx*aim;z=start.z+dz*aim;
      if(correction===1&&lead<length)turn='Rejoin route';
      guide.remaining=range(foot,x,z)+(length-aim)+tail;
    } else guide.remaining=gap(foot,end)+tail;
    if(detour) {
      guide.remaining+=gap(pos,detour.exit)+gap(detour.exit,foot);
      guide.x=detour.exit.x;guide.z=detour.exit.z;guide.turn='Exit shop';
    } else {
      guide.x=x;guide.z=z;guide.turn=turn;
    }
  };
}
