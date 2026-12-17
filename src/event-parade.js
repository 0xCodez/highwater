import {BufferAttribute,BufferGeometry,DoubleSide,DynamicDrawUsage,CubicBezierCurve3,Matrix4,Mesh,
  MeshStandardMaterial,Vector3} from 'three';
import {angleGap,clamp,color,DEG,ease,mix,smooth,TAU,vec} from './field.js';
import {command,face,frame,steer,stretch} from './event-motion.js';
import {posing} from './pose.js';
import {handRig} from './combat-grip.js';
import {memory} from './save.js';

const TROT={speed:5.01,stride:2.71,stance:.423,wheel:.503,axle:1.245,track:.094,
  boarding:.91,rideHeight:.497,eye:1.62,walkOff:2.21,side:.37};
const DRIVE={canter:6.91,gallop:8.91,accel:1.72,brake:3.84,stop:1.95,turn:1.64,
  queue:.726,join:24.32,entry:1.21,gate:54,moving:2.31,look:1.15};
const BOARD={back:3.24,nose:6.38,side:3.28,top:2.608,low:-.57};
const axis=new Vector3(.042,.967,.25).normalize(),palm=new Vector3(0,0,1);
const SHOW={rise:.78,length:13};
const STAND=vec([600,-231.73,17.52]),BORDER=vec([600,-137,12.64]);
const flight=new Vector3(),toward=new Vector3(),sight=new Vector3(),step=new Matrix4();
const trail=new Matrix4();

const parkedLeather=color('tarnish').convertLinearToSRGB().toArray().map(v=>Math.round(v*255));
// An occupied cab uses live straps instead of the baked loops that lead back
// to the empty coach. The static bank and its collision indices stay intact.
export function hitchedCab(shape,leather) {
  const indices=shape.index.array,draw=[];
  const slot=shape.attributes.materialId.array,dye=shape.attributes.dye.array;
  for(let i=0;i<indices.length;i+=3) {
    const v=indices[i];
    if(slot[v]===leather&&dye[v*4]===parkedLeather[0]&&dye[v*4+1]===parkedLeather[1]&&dye[v*4+2]===parkedLeather[2])continue;
    draw.push(v,indices[i+1],indices[i+2]);
  }
  return draw;
}

const bit=new Vector3(),ring=new Vector3(),along=new Vector3();
// The brass rings around the muzzle are centred at (.983,.322,±.126) in
// poll space. Secure each trace to the rear edge and pass over the girth.
export function rein(points,offset,knots,width,hand,horse,n,t,power){
  const side=n%2===0?-1:1;
  bit.set(.939,.313,.126*side).applyMatrix4(horse.head);
  ring.set(.081,1.785,.676*side).applyMatrix4(horse.torso);
  for(let k=0;k<=knots;k++){
    const u=k/knots;
    along.copy(hand).multiplyScalar((1-u)**2).addScaledVector(ring,2*u*(1-u)).addScaledVector(bit,u*u);
    along.y-=4*u*(1-u)*(.088+.023*side+.018*power*Math.sin(12.94*t+u*4+n));
    points.setXYZ(offset++,along.x,along.y-width,along.z);
    points.setXYZ(offset++,along.x,along.y+width,along.z);
  }
  return offset;
}

// Four leather traces. The top end follows the wrist after the pose solve,
// the other follows the bridle. Sag comes from slack and the trot impulse.
function harness(world) {
  const segments=18;
  const positions=new Float32Array(4*(segments+1)*6),index=[];
  for(let n=0;n<4;n++)for(let i=0;i<segments;i++) {
    const a=2*(n*(segments+1)+i);
    index.push(a,a+1,a+2,a+1,a+3,a+2);
  }
  const geometry=new BufferGeometry();
  const points=new BufferAttribute(positions,3).setUsage(DynamicDrawUsage);
  geometry.setAttribute('position',points);
  geometry.setIndex(index);
  const lines=new Mesh(geometry,new MeshStandardMaterial({color:color('hide'),roughness:.791,side:DoubleSide}));
  lines.name='Parade traces';
  lines.frustumCulled=lines.visible=false;
  world.scene.add(lines);
  const hands=[new Vector3(),new Vector3()];
  const wrist=new Vector3();
  let cab,resting,harnessed;
  function update(horses,bodyVisible,t,speed) {
    if(!cab) {
      cab=world.scenery.moving.get('HWTeamCab')[0].models[0];
      resting=cab.geometry;
      harnessed=new BufferGeometry();
      harnessed.attributes={...resting.attributes};
      harnessed.setIndex(hitchedCab(resting,world.scenery.slots.indexOf('Leather')));
      harnessed.addGroup(0,harnessed.index.count,0);
    }
    cab.geometry=harnessed;
    lines.visible=true;
    let offset=0;
    for(let n=0;n<4;n++) {
      const horse=horses[n>>1];
      if(bodyVisible)wrist.copy(hands[n>>1]);
      else wrist.set(.32,1.61,.188*horse.side).applyMatrix4(trail);
      offset=rein(points,offset,segments,.009,wrist,horse,n,t,speed);
    }
    points.needsUpdate=true;
    geometry.computeVertexNormals();
  }
  return {update,hands,hide(){lines.visible=false;if(cab)cab.geometry=resting}};
}

function limb(source,index,basis) {
  const front=index<2,side=index%2===0?-1:1;
  const top=vec(front?source.shoulder:source.hip);
  const joint=vec(front?source.knee:source.hock);
  const hoof=vec(front?source.frontPastern:source.rearPastern);
  const upper=new Matrix4(),lower=new Matrix4(),shoe=new Matrix4();
  const a=joint.distanceTo(top),b=joint.distanceTo(hoof);
  const first=Math.atan2(joint.y-top.y,joint.x-top.x);
  const second=Math.atan2(hoof.y-joint.y,hoof.x-joint.x);
  const advance=(track,phase,power,bounce)=>{
    const z=track+side*(front?.172:.181);
    // Hermite return matches track velocity at both ends. The inside legs
    // travel a shorter arc and the two horses do not place their hooves in sync.
    const gait=(phase+(front===(side<0)?.5:0))%1;
    const swing=clamp((gait-TROT.stance)/(1-TROT.stance));
    const arc=Math.sin(Math.PI*swing)**2*power;
    const stride=TROT.stride*(1+z/source.radius);
    const travel=(TROT.stance*.5-gait+smooth(swing))*power*stride;
    const tip=(front?34:24)*DEG*arc*(1-swing);
    const rise=(front?.2187:.1761)*arc;
    const footX=hoof.x+travel-.19*Math.sin(tip),footY=hoof.y+rise;
    const topX=top.x+travel*.388;
    const sag=Math.sqrt(Math.max(0,(a+b-.00033)**2-(topX-footX)**2));
    const topY=Math.min(top.y+bounce,footY+sag);
    const length=clamp(Math.hypot(footX-topX,footY-topY),Math.abs(a-b)+.0012,a+b-.00033);
    const dx=(footX-topX)/length,dy=(footY-topY)/length;
    const run=(a*a-b*b+length*length)/(2*length);
    const depth=Math.sqrt(Math.max(0,a*a-run*run))*(front?1:-1);
    const jointX=topX+dx*run-dy*depth,jointY=topY+dy*run+dx*depth;
    frame(upper,source.lead+topX,z,topY,0,Math.atan2(jointY-topY,jointX-topX)-first).premultiply(basis);
    frame(lower,source.lead+jointX,z,jointY,0,Math.atan2(footY-jointY,footX-jointX)-second).premultiply(basis);
    frame(shoe,source.lead+footX,z,footY,0,-tip).premultiply(basis);
  };
  return {upper,lower,shoe,advance};
}

// Each pair has a private frame for the same articulated trot. Only the
// player's arrange() writes to the boardable rig and its collision bodies.
export function team(world,basis=trail,source=world.app.data.procession) {
  const {scenery}=world;
  const neck=vec(source.neck),dock=vec(source.dock);
  const origin=vec(source.center);
  const horses=[-1,1].map(side=>({
    side,track:side*source.separation,torso:new Matrix4(),head:new Matrix4(),tail:new Matrix4(),wheel:new Matrix4(),
    legs:[0,1,2,3].map(i=>limb(source,i,basis))
  }));
  const cab=new Vector3();
  function pose(yaw,path,speed,t) {
    frame(basis,cab.x,cab.z,cab.y,yaw);
    for(let i=0;i<horses.length;i++) {
      const {side,track,torso,head,tail,wheel,legs}=horses[i];
      const phase=path/TROT.stride+.37*i;
      const stride=TAU*phase;
      const nod=speed*(-.0274*Math.sin(2*stride-.79)-.01891);
      const breath=Math.sin(t*1.857+i*2.936);
      const turn=Math.sin(t*1.137+i*2.52);
      const flex=1.144*breath+speed*1.426*Math.cos(2*stride);
      frame(torso,source.lead,track,nod).premultiply(basis);
      stretch(torso,1,1,1+.009*breath);
      frame(head,source.lead+neck.x,track,nod+neck.y,1.319*DEG*turn,flex*DEG).premultiply(basis);
      frame(tail,source.lead+dock.x,track,nod+dock.y,0,-speed*10.91*DEG,
        DEG*(6.68*turn+speed*6.63*Math.sin(stride))).premultiply(basis);
      const roll=-path*(1+side*TROT.axle/source.radius)/TROT.wheel;
      frame(wheel,-TROT.track,side*TROT.axle,TROT.wheel,0,roll).premultiply(basis);
      for(const leg of legs)leg.advance(track,phase,speed,nod);
    }
  }
  function arrange(yaw,path,speed,t) {
    pose(yaw,path,speed,t);
    for(const [tag,transforms] of parts)scenery.each(tag,(m,i)=>m.copy(transforms[i]));
  }
  const MOTOR=[['HWTeamBarrel','torso'],['HWTeamPoll','head'],['HWTeamTail','tail'],['HWTeamWheel','wheel']];
  const JOINTS=[['HWTeamFrontUpper','upper',0],['HWTeamFrontLower','lower',0],['HWTeamFrontShoe','shoe',0],
    ['HWTeamBackUpper','upper',2],['HWTeamBackLower','lower',2],['HWTeamBackShoe','shoe',2]];
  const parts=[['HWTeamCab',[basis]]];
  for(const [tag,key] of MOTOR)parts.push([tag,horses.map(h=>h[key])]);
  for(const [tag,key,start] of JOINTS)parts.push([tag,horses.flatMap(h=>[h.legs[start][key],h.legs[start+1][key]])]);
  return {horses,cab,arrange,origin,pose,parts};
}

// All five carriages can be boarded. Reuse the animated rig and suspend
// just the parked instance the player chose, including its collision body.
function staging(scenery,origin) {
  const berths=[];
  const waiting=()=>scenery.moving.get('HWParadeReserve');
  let chosen=-1;
  function discover() {
    if(berths.length||!waiting())return;
    for(const row of waiting())for(let i=0;i<row.n;i++) {
      const basis=new Matrix4().fromArray(row.initial,i*16);
      berths.push({basis,point:new Vector3().setFromMatrixPosition(basis),i,row});
    }
  }
  function near(position) {
    flight.copy(position).applyMatrix4(step.copy(trail).invert());
    if(touching(flight))return -1;
    if(position.distanceToSquared(origin)>89*89)return null;
    discover();
    for(let i=0;i<berths.length;i++) {
      if(i===chosen)continue;
      const basis=berths[i].basis;
      flight.copy(position).applyMatrix4(step.copy(basis).invert());
      if(touching(flight))return i;
    }
    return null;
  }
  function touching(p) {
    return p.x>=-BOARD.back&&p.x<=BOARD.nose&&Math.abs(p.z)<=BOARD.side&&p.y>BOARD.low&&p.y<BOARD.top;
  }
  function take(index) {
    chosen=index;
    const active=berths[index];
    scenery.each('HWParadeReserve',(_,i,row)=>active?.row!==row||active.i!==i);
    return active;
  }
  return {near,take};
}

export function procession(world,api) {
  const {actor,scenery}=world;
  const source=world.app.data.procession;
  const route=source.radius*TAU;
  const animals=team(world);
  const {origin,cab}=animals;
  const yard=staging(scenery,origin);
  const lead=world.cast.lead;
  const driver=posing(lead);
  const left=handRig(lead.model,1,driver.left),right=handRig(lead.model,-1,driver.right);
  const reins=harness(world);
  const from=new Vector3(),tangent=new Vector3();
  const jets=world.lights.state.uFlow.value;
  const touch=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0;
  let heading=source.angle-Math.PI/2,initial=source.angle,elapsed=0,path=0,power=0,show=-Infinity;
  let nextHoof=0,other=false,skip=false,speed=0,lane=0,angle=0;
  let lap=1,another=false,remaining=route,approach=null,runIn=0,initialLane=0;
  const carriage={name:'Golden chariot',shelter:0,camera,
    get speed(){return speed},get lane(){return lane},get lap(){return lap},get distance(){return path},
    commands:controls};
  const aboard=()=>api.vehicle===carriage;
  function controls() {
    const exit=command('Step off',leave);
    if(remaining<route*(1-DRIVE.queue)) {
      return [exit,command(another?'Stop after lap '+lap:'Ride another lap',()=>{
        another=!another;
        api.cue('Mechanism',.43);
      },true)];
    }
    return [exit,command('Finish circuit',()=>{skip=true},true)];
  }
  function display() {
    if(world.t-show<SHOW.length)return;
    show=world.t;
    world.salute?.ignite(show);
    api.cue('Roll',.54);
  }
  function position(angle,radius) {
    cab.set(origin.x+Math.cos(angle)*radius,origin.y,origin.z+Math.sin(angle)*radius);
  }

  // Ease from the two covered starting bays onto a tangent of the track.
  // Arc-length sampling keeps the pace independent of the bend.
  function lineUp() {
    const radius=Math.hypot(cab.x-origin.x,cab.z-origin.z);
    initial=Math.atan2(cab.z-origin.z,cab.x-origin.x);
    initialLane=radius-source.radius;
    approach=null;runIn=0;
    if(radius>DRIVE.gate) {
      initial=DRIVE.entry;
      const end=new Vector3(Math.cos(initial),0,Math.sin(initial)).multiplyScalar(source.radius).add(origin);
      const entry=cab.clone().addScaledVector(tangent.set(Math.cos(heading),0,Math.sin(heading)),13.8);
      const join=end.clone().addScaledVector(tangent.set(Math.sin(initial),0,-Math.cos(initial)),-14.3);
      approach=new CubicBezierCurve3(cab.clone(),entry,join,end);
      runIn=approach.getLength();
      initialLane=0;
    }
    remaining=runIn+route;
  }
  function board(index) {
    if(!api.board(carriage,false))return;
    from.copy(actor.pos);
    if(index!==-1) {
      const slot=yard.take(index);
      cab.copy(slot.point);
      heading=Math.atan2(slot.basis.elements[2],slot.basis.elements[0]);
    }
    lineUp();
    face(actor,heading,-8.4);
    actor.direction=actor.heading=heading-(approach?6:22)*DEG;
    elapsed=path=power=speed=lane=0;
    nextHoof=TROT.stride*.18;
    skip=other=another=false;lap=1;
    display();
    world.record('horse');
    const help=touch?'Drag the left stick to steer, pull back to brake. Drag right to look around.':
      'W to urge the team on, Shift to gallop, S to brake. Steer with A and D. V changes view.';
    world.say('Golden circuit',help,6.14);
  }
  function leave() {
    flight.set(-TROT.walkOff,0,-TROT.side).applyMatrix4(trail);
    api.leave([flight.x,flight.z,heading/DEG,flight.y],-5.7);
    if(world.speech?.name==='Golden circuit')world.speech=null;
    power=speed=0;
    reins.hide();
    api.cue('Wood0',.41);
  }
  function commands() {
    const berth=yard.near(actor.pos);
    if(berth!==null&&(actor.grounded||actor.air<.239))
      return [command('Ride golden circuit',()=>board(berth))];
    if(actor.pos.distanceTo(STAND)<4.5||actor.pos.distanceTo(BORDER)<3.68)
      return world.t-show>SHOW.length?[command('Start fountain show',display)]:null;
  }
  function fountain(t) {
    const age=world.salute?.age(t)??(t-show);
    if(age<0){jets.y=1;return}
    if(age>=SHOW.length) {jets.y=1;return}
    const strength=smooth(age,0,SHOW.rise)*(1-smooth(age,10.5,SHOW.length));
    jets.y=1-strength*clamp(.298+.437*Math.cos(age*2.114-1.56)-.092*Math.sin(age*4.61),0,.84);
  }
  function drive(dt) {
    const {forward,right,fast,stick}=world.keys.input;
    const sprint=stick?fast:fast!==memory.run;
    const request=forward<0?TROT.speed*(1+clamp(forward,-1,0)):
      sprint?DRIVE.gallop:mix(TROT.speed,DRIVE.canter,clamp(forward));
    const brake=forward<-.1?DRIVE.brake:DRIVE.stop;
    const limit=another?request:Math.min(request,Math.sqrt(2*brake*remaining));
    const change=clamp(limit-speed,-brake*dt,DRIVE.accel*dt);
    const travelled=skip?remaining:Math.min(remaining,(speed+.5*change)*dt);
    speed+=change;
    power=smooth(speed,0,TROT.speed);
    path+=travelled;
    remaining-=travelled;
    if(remaining<=.0001&&another) {
      another=false;lap++;remaining=route;
      display();
      world.say('Golden circuit','Lap '+lap+'. The team knows the way. Take the reins whenever you like.',3.62);
    }
    if(path<runIn) {
      const sample=path/runIn;
      approach.getPointAt(sample,cab);
      approach.getTangentAt(sample,tangent);
      heading=Math.atan2(tangent.z,tangent.x);
      return;
    }
    angle=initial-(path-runIn)/source.radius;
    const join=smooth(path-runIn,0,DRIVE.join);
    const drive=clamp(right,-1,1)*DRIVE.turn;
    const old=lane;
    lane=ease(lane,drive,Math.min(speed*.295,2.57),dt);
    const lean=clamp((lane-old)/Math.max(.001,travelled),-.21,.21);
    const home=another?1:smooth(remaining,0,14.62);
    const across=mix(initialLane,lane*home,join);
    position(angle,source.radius+across);
    const slope=clamp((path-runIn)/DRIVE.join);
    const entering=(lane-initialLane)*6*slope*(1-slope)/DRIVE.join;
    heading=angle-Math.PI/2+Math.atan(lean*join*home+entering);
  }

  function stepTeam(dt,t) {
    driver.release();
    fountain(t);
    api.ambience.Carriage=0;
    if(!aboard()) {
      if(origin.distanceToSquared(actor.pos)<113*113)animals.arrange(heading,path,0,t);
      return;
    }
    elapsed+=dt;
    const last=remaining;
    if(elapsed>TROT.boarding||skip)drive(Math.min(dt,Math.max(0,elapsed-TROT.boarding)));
    animals.arrange(heading,path,power,t);
    api.ambience.Carriage=power*.86;
    if(last>.52*route&&remaining<=.52*route&&!skip)display();
    while(!skip&&path>=nextHoof) {
      api.cue(other?'Off':'Near',.67*power);
      nextHoof+=TROT.stride*(other?.37:.13);
      other=!other;
    }
    const weight=smooth(elapsed/TROT.boarding);
    flight.set(-.14,TROT.rideHeight,0).applyMatrix4(trail);
    actor.pos.lerpVectors(from,flight,weight);
    actor.pos.y+=Math.sin(Math.PI*weight)*.13;
    actor.yLook=actor.pos.y;
    actor.pace=Math.sin(weight*Math.PI)*1.61;
    actor.stride+=actor.pace*dt;
    steer(actor,actor.yaw+angleGap(actor.yaw,heading));
    if(remaining<=.0001) {
      leave();
      skip=false;
    }
  }

  function camera(view,person,forward,side) {
    const narrow=clamp((1.12-view.aspect)/.61);
    const bounce=.023*power*Math.sin(path/TROT.stride*TAU*2);
    const fast=smooth(speed,TROT.speed,DRIVE.gallop);
    if(person.first) {
      view.position.copy(person.pos);
      view.position.y+=TROT.eye+bounce;
      view.fov=mix(68+narrow*13+fast*5,34,person.zoom);
    } else {
      sight.copy(person.pos);
      sight.y+=1.43+bounce*.5;
      const boom=clamp(person.radius*1.39,2.67,7.18)*(1+.226*narrow);
      toward.copy(sight).addScaledVector(side,.568).addScaledVector(forward,-boom);
      scenery.contact.arm(sight,toward);
      view.position.copy(toward);
      view.fov=mix(54+14*narrow+fast*5,32,person.zoom);
    }
    view.lookAt(toward.copy(view.position).add(forward));
    return !person.first;
  }

  function after(dt,t) {
    if(!aboard())return;
    const weight=smooth(elapsed,.41,TROT.boarding);
    if(!weight)return;
    if(lead.model.visible) {
      const tug=.027*power*Math.sin(path/TROT.stride*TAU*2-.62)+lane*.019;
      driver.prepare();
      if(weight<.81) {
        driver.left(.176,1.131+tug,.439,weight,.67,-1,-.14);
        driver.right(-.176,1.141-tug,.436,weight,-.67,-1,-.14);
      } else {
        left(reins.hands[0].set(.19,1.187+tug,.497+tug),axis,palm,1,.67,-1,-.14);
        right(reins.hands[1].set(-.19,1.197-tug,.497-tug),axis,palm,1,-.67,-1,-.14);
        for(const grip of reins.hands)grip.applyMatrix4(lead.model.matrixWorld);
      }
    }
    if(weight>=.81)reins.update(animals.horses,lead.model.visible,t,power);
  }
  function reset() {
    driver.release();
    reins.hide();
    yard.take(-1);
    heading=source.angle-Math.PI/2;
    position(source.angle,source.radius);
    elapsed=path=power=speed=lane=0;
    show=-Infinity;
    jets.y=1;
    animals.arrange(heading,path,0,world.t);
  }
  return {commands,step:stepTeam,after,reset};
}
