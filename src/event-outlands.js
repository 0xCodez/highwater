import {Matrix4,Vector3} from 'three';
import {emitter} from './event-particles.js';
import {angleGap,bearing,clamp,color,DEG,ease,mix,mulberry32,range,smooth,TAU,vec} from './field.js';
import {command,frame,originOf,roll,shift,stretch} from './event-motion.js';

const SKY={radius:124,scatter:8.09,return:19.68,pass:9.47,lookAhead:.047,stagger:.112};
const TRAIL=vec([639,465,30.64]);
const ISLAND=vec([681,353,4.55]);
const EDGE={cooldown:1.42,duration:3.68,reach:3.53,begin:.58,release:1.64};
const HARE={quiet:7.32,wary:3.91,hear:4.92,seen:4.69,range:20.7};
const ahead=new Vector3(),behind=new Vector3(),here=new Vector3();
const offset=new Matrix4(),local=new Matrix4(),hinge=new Vector3(),power=color('summer');

function redwings(world,api) {
  const {actor,scenery}=world;
  const random=mulberry32(6743267);
  const source=scenery.moving.get('HWRedwing')?.[0];
  const birds=Array.from({length:source?.n??0},(_,i)=>({
    jitter:random(),height:.21+.79*random(),spread:random()*2-1,
    flutter:3.27+random()*1.9,scale:source.placements[9*i+4],body:new Matrix4(),flap:0
  }));
  let flight=-Infinity,seen=false,near=false,observed=false;
  function fly(bird,i,t,point) {
    const {height,jitter,spread}=bird;
    const orbit=(.453+.093*height)*t+2.397*i+jitter;
    const span=14.3+4.69*spread;
    const x=4.19+span*Math.sin(orbit),z=6.27+(span+5)*Math.cos(orbit);
    const y=23.13+7.51*height+3.31*Math.sin(orbit*1.92+jitter*6);
    point.set(x,y+.194*x+.327*z,z);
    const age=t-flight;
    if(age>0&&age<=SKY.pass) {
      const beat=age-i*SKY.stagger-.094*jitter-2.259;
      const blend=smooth(beat,-2.226,-.878)*(1-smooth(beat,.918,3.378));
      const along=3.26-8.83*beat+.49*height;
      const across=along*.522+2.42*spread+.48*Math.sin(beat*2.78+i);
      const lift=i%5===0?.92:1.21+1.38*height;
      const dive=lift+(beat>0?2.19:.51)*beat*beat+.247*across+.454*along;
      point.lerp(hinge.set(across,dive,along),blend);
    }
    return point.add(TRAIL);
  }
  function recall() {
    flight=world.t;
    seen=true;
    observed=false;
    api.cue('Flock',.84);
  }
  function step(dt,t) {
    const distance=actor.pos.distanceTo(TRAIL);
    if(distance>SKY.return)seen=false;
    near=distance<SKY.scatter;
    if(distance>SKY.radius)return;
    if(near&&!seen&&t-flight>SKY.pass&&!api.locked)recall();
    if(near&&!observed&&t-flight>.86&&t-flight<SKY.pass) {
      world.record('birds');observed=true;
    }
    for(let i=0;i<birds.length;i++) {
      const bird=birds[i];
      fly(bird,i,t,here);
      fly(bird,i,t-SKY.lookAhead,behind);
      fly(bird,i,t+SKY.lookAhead,ahead);
      const turn=angleGap(bearing(behind,here),bearing(here,ahead));
      const pitch=Math.atan2(ahead.y-behind.y,Math.hypot(ahead.z-behind.z,ahead.x-behind.x));
      const flap=TAU*(t*bird.flutter+bird.jitter);
      const active=.224+.776*smooth(.47+Math.cos(t*3.37+i)*.78);
      const heave=.0089*active*Math.sin(flap+.813);
      frame(bird.body,here.x,here.z,here.y+heave,bearing(behind,ahead),
        clamp(pitch,-47*DEG,44*DEG),clamp(turn*6,-42*DEG,42*DEG),bird.scale);
      bird.tilt=11.7*DEG*Math.cos(flap)*active;
      bird.twist=6.1*DEG*Math.cos(flap);
      bird.sweep=(9.523+active*(43.28*Math.sin(flap)+6.62*Math.sin(2*flap+1.723)))*DEG;
    }
    scenery.each('HWRedwing',(m,i)=>m.copy(birds[i].body));
    const flapWing=(tag,side)=>scenery.each(tag,(matrix,i)=>{
      const {body,twist,tilt,sweep}=birds[i];
      matrix.multiplyMatrices(body,frame(offset,.039,side*.043,.021,-side*twist,tilt,-side*sweep));
    });
    flapWing('HWPinionL',-1);
    flapWing('HWPinionR',1);
  }
  const commands=()=>near&&world.t-flight>SKY.pass?[command('Call redwings',recall)]:null;
  const reset=()=>{flight=-Infinity;seen=near=false};
  return {step,commands,reset};
}

function brook(world,api) {
  const {actor,scenery}=world;
  const den=originOf(scenery,'HWSpringHare');
  const head=originOf(scenery,'HWHareHead');
  const joint=head.clone().sub(den);
  const nearest=originOf(scenery,'HWEarNear').sub(head);
  const farthest=originOf(scenery,'HWEarFar').sub(head);
  const skull=new Matrix4();
  let alert=0,yaw=0,heard=false,observed=false,island=false;
  function step(dt,t) {
    const visiting=Math.abs(actor.pos.y-ISLAND.y)<1.9&&actor.pos.distanceTo(ISLAND)<6.2;
    if(visiting&&!island&&actor.grounded&&!api.locked) {
      world.record('island');
      island=true;
    } else if(!visiting)island=false;
    const distance=actor.pos.distanceTo(den);
    if(distance>HARE.range&&alert<.001)return;
    const attention=1-smooth(distance,HARE.wary,HARE.quiet);
    alert=ease(alert,attention,attention>alert?5.31:1.67,dt);
    if(distance<HARE.hear&&!heard&&!api.locked) {
      api.cue('Leaves',.62);
      heard=true;
    }
    if(distance<HARE.seen&&alert>.32&&!api.locked&&heard&&!observed) {
      world.record('hare');
      observed=true;
    }
    if(distance>HARE.quiet)heard=observed=false;
    const threat=clamp(angleGap(Math.PI,bearing(den,actor.pos)),-54*DEG,54*DEG);
    yaw=ease(yaw,threat*alert,2.84,dt);
    const beat=.5+.5*Math.sin(t*8.26);
    const drink=(1-alert)*beat**3*6.43;
    const breath=1+.018*Math.sin(t*9.4);
    scenery.each('HWSpringHare',m=>stretch(m,1,breath,breath));
    frame(skull,den.x+joint.x,den.z+joint.z*breath,den.y+joint.y*breath,
      yaw,(drink-62.8*alert)*DEG,alert*3.82*DEG);
    scenery.each('HWHareHead',m=>m.copy(skull));
    const ear=(tag,pivot,i)=>{
      const flick=Math.max(0,Math.cos(t*3.626+i*3.91))**11;
      const sway=(i===0?-1:1)*(3.48*Math.sin(t*5.23+i)-24*flick);
      frame(local,pivot.x,pivot.z,pivot.y,-yaw*.34,(8*flick+66.41*alert)*DEG,sway*DEG);
      scenery.each(tag,m=>m.multiplyMatrices(skull,local));
    };
    ear('HWEarNear',nearest,0);
    ear('HWEarFar',farthest,1);
  }
  const reset=()=>{heard=observed=island=false;alert=yaw=0};
  return {step,reset};
}

function boundary(world,api) {
  const {actor,scenery}=world;
  const {uLight,uPower,uScreen}=world.lights.state;
  const panel=originOf(scenery,'HWBoundary');
  const impact=panel.clone(),sparks=emitter(world,'sparks',719667);
  const glow=color('summer').lerp(color('ocean'),.26);
  const slot=uLight.value.length-1,oldPosition=uLight.value[slot].clone();
  let struck=-Infinity,touch=0,close=false,contact=false,hot=false;
  function spark() {
    if(world.t-struck<EDGE.cooldown)return;
    struck=world.t;
    touch=clamp(actor.pos.z-panel.z,-5.6,5.6);
    api.cue('Spark',.92);
    world.record('edge');
  }
  function restore() {
    if(!hot)return;
    uLight.value[slot].copy(oldPosition);
    uPower.value[slot].copy(power);
    hot=false;
  }
  function step(dt,t) {
    restore();
    const distance=actor.pos.distanceTo(panel);
    close=distance<EDGE.reach;
    if(distance>10.5&&t-struck>EDGE.duration&&uScreen.value.x<0) {
      contact=false;
      uScreen.value.y=0;
      return;
    }
    const dx=panel.x-actor.pos.x;
    if(!contact&&dx>0&&dx<EDGE.begin&&Math.abs(actor.pos.z-panel.z)<6.45&&
      Math.abs(actor.pos.y+1.26-panel.y)<1.78&&!api.locked) {
      spark();
      contact=true;
    } else if(Math.abs(dx)>EDGE.release)contact=false;
    const age=t-struck;
    impact.z=panel.z+touch;
    sparks.update(age,impact);
    const phase=age>=EDGE.duration?-1:age;
    const time=phase<0?0:phase;
    const flash=smooth(time,0,.092)*(1-smooth(time,0,1.83))
      *(.78+.16*Math.sin(time*32)+.06*Math.cos(time*41));
    if(phase<0)touch=clamp(actor.pos.z-panel.z,-5.5,5.5);
    uScreen.value.set(phase,1-smooth(distance,.47,2.95),touch,flash);
    scenery.each('HWBoundary',(matrix,i,row)=>{
      if(row.key!=='FaultSparks')return;
      if(flash<.006||time>.245)return false;
      const spread=(.58+time*5.3)*(1-smooth(time,.16,.245));
      shift(matrix,0,touch,-.12*time*time);
      roll(matrix,time*1.43);
      stretch(matrix,1,spread,spread);
    });
  }
  function after() {
    const flash=uScreen.value.w;
    if(flash<.005)return;
    hot=true;
    oldPosition.copy(uLight.value[slot]);
    power.copy(uPower.value[slot]);
    uLight.value[slot].set(panel.x-.55,panel.y,panel.z+touch,6.7);
    uPower.value[slot].copy(glow).multiplyScalar(flash*11.4);
  }
  function reset() {
    restore();
    sparks.hide();
    struck=-Infinity;contact=close=false;
    uScreen.value.set(-1,0,0,0);
    scenery.each('HWBoundary',(m,i,row)=>row.key!=='FaultSparks');
  }
  const commands=()=>close&&world.t-struck>=EDGE.cooldown?[command('Touch boundary',spark)]:null;
  return {step,after,commands,reset};
}

export function outlands(world,api) {
  const birds=redwings(world,api),spring=brook(world,api),wall=boundary(world,api);
  return {
    step(dt,t) {wall.step(dt,t);birds.step(dt,t);spring.step(dt,t)},
    after:wall.after,
    commands:()=>wall.commands()??birds.commands(),
    reset(){wall.reset();birds.reset();spring.reset()}
  };
}
