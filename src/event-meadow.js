import {Matrix4,Quaternion,Vector3} from 'three';
import {emitter} from './event-particles.js';
import {angleGap,bearing,clamp,DEG,ease,mix,mulberry32,range,smooth,TAU,vec} from './field.js';
import {command,frame,pitch,roll} from './event-motion.js';

const FLOCK={alarm:4.19,notice:1.49,retreat:1.32,walk:.88,return:.29,stride:.194,
  foot:.0514,turn:276*DEG,range:34.5,first:.618,second:1.433};
const VALVE={interval:.316,rise:.151,hold:1.545,close:.518,duration:4.33,trigger:1.32,release:4.21};
const WINGS={radius:2.93,release:4.58,reset:6.67,flutter:7.31,sweep:.813};
const trunk=new Matrix4(),arch=new Matrix4(),aim=new Matrix4(),basis=new Matrix4(),joint=new Matrix4();
const bodyPosition=new Vector3(),direction=new Vector3(),candidate=new Vector3(),offset=new Vector3();
const thorax=new Quaternion(),turning=new Quaternion();

function hinge(output,point,yaw,tilt,lean,parent=null) {
  frame(output,0,0,0,yaw,tilt,lean);
  offset.copy(point).applyMatrix4(output).negate();
  if(parent)offset.add(candidate.copy(point).applyMatrix4(parent));
  else offset.add(point);
  return output.setPosition(offset);
}

function geese(world,api,devices) {
  const {scenery,actor}=world;
  const legs=scenery.moving.get('HWGooseFootL')[0];
  const all=Array.from({length:legs.n},(_,i)=>{
    const start=legs.placements.subarray(i*9,i*9+9);
    const origin=vec(start);
    return {origin,pos:origin.clone(),scale:start[4],home:start[3]*DEG,heading:start[3]*DEG,
      body:new Matrix4(),neck:new Matrix4(),skull:new Matrix4(),bill:new Matrix4(),feet:[new Matrix4(),new Matrix4()],
      clock:0,weight:0,look:0,yaw:0,call:-Infinity};
  });
  // The two authored goose poses are in different instance batches. Match
  // parts by rest position so the foot order never decides which head follows.
  const assignments=new Map();
  const tags=['HWGoose','HWGooseUp','HWGooseDown','HWGooseSkull','HWGooseBill','HWGooseFootL','HWGooseFootR'];
  for(const tag of tags)for(const row of scenery.moving.get(tag)) {
    const instances=Array.from({length:row.n},(_,i)=>{
      const initial=vec(row.placements.subarray(i*9,i*9+9));
      const bird=all.find(item=>item.origin.distanceToSquared(initial)<1e-6);
      if(tag==='HWGooseDown')bird.peck=true;
      if(tag==='HWGoose')return bird.body;
      if(tag==='HWGooseSkull')return bird.skull;
      if(tag==='HWGooseBill')return bird.bill;
      if(tag==='HWGooseFootL')return bird.feet[0];
      if(tag==='HWGooseFootR')return bird.feet[1];
      return bird.neck;
    });
    assignments.set(row,instances);
  }
  const patch=vec([-18.14,-131.9,45.05]);
  const pivot=[vec([.172,0,.35]),vec([.205,0,.361])];
  const crown=[vec([.278,.031,.892]),vec([.558,0,.104])];
  const beak=crown.map(point=>point.clone().add(new Vector3(.059,-.019,0)));
  let previous=Infinity,cooldown=-Infinity;
  const call=(bird,reply,gain)=>{
    bird.call=world.t;
    cooldown=world.t+FLOCK.alarm;
    api.cue(reply?'UpCall':'DownCall',gain);
  };
  function animate(bird,i,dt,t,music,playing) {
    const {pos,origin,home,scale}=bird;
    const gap=range(pos,actor.pos.x,actor.pos.z);
    const away=range(origin,pos.x,pos.z);
    const seed=2.39996*i;
    const startle=FLOCK.retreat+Math.min(.57,.117*actor.pace);
    const avoid=smooth(startle-gap,0,.62);
    const reset=away>.057&&gap>3.94;
    let distance=0;
    if(actor.pace>.24&&gap<1.16&&t>cooldown&&!playing)call(bird,i%2===1,.55);
    const speed=reset?Math.min(FLOCK.return,away*1.87):FLOCK.walk*avoid;
    if(speed>.01) {
      direction.subVectors(reset?origin:pos,reset?pos:actor.pos);
      direction.y=0;
      direction.normalize();
      const target=Math.atan2(direction.z,direction.x);
      const limit=FLOCK.turn*dt;
      bird.heading+=clamp(angleGap(bird.heading,target),-limit,limit);
      const move=speed*dt*clamp(.1+.9*Math.cos(target-bird.heading));
      candidate.copy(pos).addScaledVector(direction,move);
      const floor=scenery.contact.ground(candidate.x,candidate.z,pos.y,.071,.077);
      if(floor!==null&&Math.abs(floor-pos.y)<.067) {
        pos.copy(candidate);pos.y=floor;distance=move;
      }
    } else if(!playing&&gap>3.86)bird.heading+=clamp(angleGap(bird.heading,home),-54*DEG*dt,54*DEG*dt);
    bird.clock+=distance*Math.PI/FLOCK.stride;
    const beat=bird.clock;
    const walk=distance/Math.max(.00001,dt*FLOCK.walk);
    bird.weight=ease(bird.weight,walk>.07?1:0,11.27,dt);
    const alert=Math.max(playing?smooth(music-i*.063,0,.297):0,bird.weight,1-smooth(gap,FLOCK.notice,FLOCK.notice+1.19));
    bird.look=ease(bird.look,alert,alert>bird.look?6.74:2.59,dt);
    const face=angleGap(bird.heading,bearing(pos,actor.pos));
    const listen=clamp(face,-63*DEG,63*DEG)*(1-.71*bird.weight);
    bird.yaw=ease(bird.yaw,mix(11*DEG*Math.sin(2.06*t+seed),listen,bird.look),4.16,dt);
    const sound=Math.sin(clamp((t-bird.call)/.47)*Math.PI);
    const sway=Math.sin(beat)*bird.weight;
    const bounce=bird.weight*.0172*Math.sin(beat)**2+.00426*Math.sin(4.1*t+seed);
    frame(trunk,pos.x,pos.z,pos.y,bird.heading,0,0,scale);
    frame(bird.body,0,.0191*sway,bounce,0,-1.74*DEG*bird.weight,7.17*DEG*sway).premultiply(trunk);
    const peck=bird.peck?1:0;
    const feed=(3.41+3.06*Math.sin(t*6.76+seed))*(1-bird.look);
    const nod=peck?feed+58.6*bird.look:4.1*Math.sin(2.27*t+seed)-7.1*bird.look;
    hinge(arch,pivot[peck],bird.yaw*.572,(nod+4.4*sound)*DEG,-3.18*DEG*sway);
    bird.neck.multiplyMatrices(bird.body,arch);
    const tilt=peck?-7.2+10.9*bird.look:-.93-4.39*bird.look;
    hinge(aim,crown[peck],bird.yaw,(tilt+5.2*sound+2.7*Math.sin(t*3+seed))*DEG,-2.5*DEG*sway,arch);
    bird.skull.multiplyMatrices(bird.body,aim);
    bird.bill.multiplyMatrices(bird.skull,hinge(joint,beak[peck],0,-17.8*DEG*sound,0));
    for(let k=0;k<2;k++) {
      const phase=beat+k*Math.PI;
      const lift=Math.max(0,Math.cos(phase))*bird.weight;
      frame(bird.feet[k],FLOCK.stride*.475*Math.sin(phase)*bird.weight,0,FLOCK.foot*lift,0,11*DEG*lift).premultiply(trunk);
    }
  }
  function step(dt,t) {
    if(actor.pos.distanceToSquared(patch)>FLOCK.range*FLOCK.range)return;
    const music=devices.melody,playing=music<7.94;
    if(playing) {
      if(music>=FLOCK.first&&previous<FLOCK.first)call(all[0],false,.45);
      if(music>=FLOCK.second&&previous<FLOCK.second)call(all.at(-1),true,.48);
    }
    previous=music;
    for(let i=0;i<all.length;i++)animate(all[i],i,dt,t,music,playing);
    for(const tag of tags)scenery.each(tag,(matrix,i,row)=>matrix.copy(assignments.get(row)[i]));
  }
  function reset() {
    cooldown=-Infinity;previous=Infinity;
    for(const bird of all) {
      bird.pos.copy(bird.origin);
      bird.heading=bird.home;
      bird.clock=bird.weight=bird.look=bird.yaw=0;
      bird.call=-Infinity;
    }
  }
  return {step,reset};
}
function blossom(world,api) {
  const {scenery,actor}=world;
  const patch=vec([559,274,10]);
  const stems=scenery.moving.get('HWVent').map(row=>({
    origin:vec(row.placements),index:Number(row.key.slice('Pollen'.length)),
    release:-Infinity,approach:false
  })).sort((a,b)=>a.index-b.index);
  const cloud=Array.from({length:3},(_,i)=>({emitter:emitter(world,'pollen',323787+i),stem:null}));
  let plume=0;
  const random=mulberry32(632265);
  const bodies=scenery.moving.get('HWAzure')[0];
  const insects=Array.from({length:bodies.n},(_,i)=>{
    const matrix=new Matrix4().fromArray(bodies.initial,i*16);
    const origin=new Vector3(),rotation=new Quaternion(),scale=new Vector3();
    matrix.decompose(origin,rotation,scale);
    return {matrix,origin,rotation,scale,phase:random()*TAU,delay:random()*.45,duration:2.34+2.61*random(),
      rise:-Infinity,direction:0,fold:0,close:false};
  });
  let nearest=null,last=-Infinity,near=false;
  function lift(insect,away) {
    insect.rise=world.t;
    insect.direction=away;
    insect.close=true;
  }
  function release(stem) {
    stem.approach=true;
    last=stem.release=world.t;
    cloud[plume].stem=stem;
    plume=(plume+1)%cloud.length;
    api.cue('Breath',.79);
    for(const insect of insects) {
      if(stem.origin.distanceToSquared(insect.origin)>WINGS.release**2)continue;
      lift(insect,bearing(stem.origin,insect.origin));
    }
    nearest=null;
  }
  function flowers(t) {
    nearest=null;
    let best=VALVE.release;
    for(const stem of stems) {
      const gap=actor.pos.distanceTo(stem.origin);
      if(gap>8.45)stem.approach=false;
      if(t-stem.release>VALVE.duration&&gap<best) {nearest=stem;best=gap}
    }
    if(nearest&&!nearest.approach&&best<VALVE.trigger&&t-last>1.429)release(nearest);
    scenery.each('HWValve',(m,i,row)=>{
      const age=t-stems[i].release;
      if(age>VALVE.duration)return;
      const order=Number(row.key.slice(-1));
      const local=age-order*VALVE.interval;
      const open=smooth(local,0,VALVE.rise)*(1-smooth(local,VALVE.hold,VALVE.hold+VALVE.close));
      const elapsed=Math.max(0,local-VALVE.rise);
      const rebound=Math.sin(elapsed*41)*Math.exp(-elapsed*13);
      pitch(m,-open*(1.919+.112*rebound));
    });
    for(const burst of cloud)if(burst.stem) {
      const age=t-burst.stem.release;
      burst.emitter.update(age,burst.stem.origin);
      if(age>=VALVE.duration)burst.stem=null;
    }
  }
  function hover(blue,t) {
    const {origin,phase,delay,duration,rotation,scale}=blue;
    const gap=origin.distanceTo(actor.pos);
    if(gap>WINGS.reset)blue.close=false;
    const radius=WINGS.radius+.64*Math.sin(phase)+Math.min(1.12,actor.pace*.224);
    if(gap<radius&&!blue.close)lift(blue,bearing(actor.pos,origin)+.867*Math.sin(phase));
    const time=clamp((t-blue.rise-delay)/duration);
    const arc=Math.sin(time*Math.PI);
    const motion=smooth(time,0,1/21)*(1-smooth(time,17/18,1));
    const cycle=time*TAU;
    const yaw=blue.direction+cycle*WINGS.sweep+.231*Math.sin(cycle*3+phase);
    const distance=arc*(.78+.29*Math.cos(phase));
    const ripples=Math.sin(t*2.492+phase);
    const liftOff=arc*(1.11+.37*Math.cos(cycle*2.156+phase)+.084*ripples);
    bodyPosition.set(origin.x+distance*Math.cos(yaw),origin.y+liftOff,origin.z+distance*Math.sin(yaw));
    frame(basis,0,0,0,yaw+177*DEG*time,DEG*(18*Math.cos(cycle*.5)+6*ripples),22*DEG*Math.sin(cycle+phase));
    turning.setFromRotationMatrix(basis);
    thorax.slerpQuaternions(rotation,turning,motion);
    blue.matrix.compose(bodyPosition,thorax,scale);
    const flutter=TAU*t*(WINGS.flutter+.73*Math.sin(phase))+phase;
    const rest=27+15*ripples+4*Math.cos(t*1.74-phase);
    blue.fold=mix(rest,14+46*Math.sin(flutter),motion)*DEG;
  }
  function step(dt,t) {
    if(actor.pos.distanceToSquared(patch)>42*42) {
      if(near)reset();
      near=false;
      return;
    }
    near=true;
    flowers(t);
    for(const insect of insects)hover(insect,t);
    scenery.each('HWAzure',(m,i)=>m.copy(insects[i].matrix));
    scenery.each('HWAzureL',(m,i)=>roll(m.copy(insects[i].matrix),insects[i].fold));
    scenery.each('HWAzureR',(m,i)=>roll(m.copy(insects[i].matrix),-insects[i].fold));
  }
  function reset() {
    for(const stem of stems) {stem.release=-Infinity;stem.approach=false}
    for(const blue of insects) {blue.rise=-Infinity;blue.close=false}
    last=-Infinity;nearest=null;near=false;
    plume=0;
    for(const burst of cloud){burst.stem=null;burst.emitter.hide()}
    scenery.each('HWVent',()=>false);
    scenery.each('HWValve',()=>true);
  }
  const commands=()=>nearest?[command('Release pollen',()=>release(nearest))]:null;
  return {step,commands,reset};
}

export function meadow(world,api,devices) {
  const pond=geese(world,api,devices),garden=blossom(world,api);
  return {
    step(dt,t){pond.step(dt,t);garden.step(dt,t)},
    reset(){pond.reset();garden.reset()},
    commands:garden.commands
  };
}
