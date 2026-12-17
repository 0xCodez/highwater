import {Matrix4,Quaternion,Vector3} from 'three';
import {cockpit} from './event-cockpit.js';
import {angleGap,clamp,DEG,mix,range,smooth,TAU,vec} from './field.js';
import {command,face,frame,pitch,steer,turn} from './event-motion.js';

const TIME={launch:16.47,door:1.93,rollOut:6.65,hover:8.2,apronClear:1.78,
  retract:7.74,stow:11.31,patrol:48.6,fade:.317};
const CRAFT={rotor:6.65,pin:4.18,rise:1.78,rpm:370,eye:1.665,hatch:2.42,travel:2.62};
const GROUND=vec([512.5,-128.25,12.64]),HOME=[516.8,-130.55,180,12.64];
const SEAT=vec([2.38,-.58,1.18]),PILOT_EYE=vec([3.776,-.562,3.113]);
const pilotPan=77*DEG,defaultPan=9*DEG,pilotTilt=-10;
// Seconds after launch, place, relative azimuth and pitch. Each framing
// leaves the landmark visible beside the aircraft. Apply it only on a jump,
// so a player steering the camera can watch the route uninterrupted.
const PASSAGES=[
  [9,'West Landing',-53,-11],
  [24,'Lower Works',-60,-26],
  [41,'Reservoir crossing',-19,-18],
  [57,'Flower arena',-24,-16],
  [69,'Spillway',-28,-22],
  [77,'Alder Pools',-61,-23],
  [87,'Capital skyline',-20,-17],
  [104,'The parade',-46,-60]
];
const step=new Matrix4(),moving=new Vector3(),focal=new Vector3(),nose=new Vector3();
const localUp=new Vector3(0,1,0),track=new Quaternion(),flight=new Quaternion();
const orientation=new Quaternion(),from=new Quaternion(),to=new Quaternion();

function aircraft() {
  return {body:new Matrix4(),door:new Matrix4(),hinges:[new Matrix4(),new Matrix4()],
    fans:[new Matrix4(),new Matrix4()],spin:0,tilt:0,rate:0,hatch:0};
}

function turnRotors(ship) {
  const {body,hatch,tilt,spin}=ship;
  ship.door.multiplyMatrices(body,step.makeTranslation(CRAFT.hatch*hatch,0,0));
  for(let i=0;i<2;i++) {
    const side=i===0?-1:1;
    const pin=ship.hinges[i];
    pin.multiplyMatrices(body,step.makeTranslation(0,CRAFT.pin,side*CRAFT.rotor));
    pitch(pin,tilt);
    const rotor=ship.fans[i].multiplyMatrices(pin,step.makeTranslation(0,CRAFT.rise,0));
    turn(rotor,side*spin);
  }
}

function direction(yaw,tilt,out) {
  const cos=Math.cos(tilt);
  return out.set(Math.cos(yaw)*cos,Math.sin(tilt),Math.sin(yaw)*cos);
}

function readOrientation(row,quaternion) {
  frame(step,0,0,0,row[3]*DEG,row[4]*DEG,row[5]*DEG);
  quaternion.setFromRotationMatrix(step);
}

export function airService(world,api) {
  const {actor,scenery}=world;
  const {legs,duration}=world.app.data.flight;
  const landing=TIME.launch+duration,complete=landing+TIME.launch;
  const start=vec(legs[0]),firstYaw=legs[0][3]*DEG;
  const canvas=world.renderer.domElement;
  const cabin=aircraft(),patrol=aircraft(),wheels=new Matrix4(),ramp=new Matrix4();
  const overflight=new Vector3();
  const deck=cockpit(world);
  const body=world.cast.lead.model;
  const service={
    name:'Kestrel',get shelter(){return actor.first?1:0},
    get elapsed(){return elapsed},camera,commands:inFlight
  };
  const aboard=()=>api.vehicle===service;
  let section=0,elapsed=0,shade=null,framing=null,oldOpacity='',stowed=false,wasEye=false;
  let heading=-Math.PI/2,posed=false,pilot=false;

  function arrange() {
    turnRotors(cabin);
    turnRotors(patrol);
    const choose=(row,i)=>row.placements[i*9+2]>31?patrol:cabin;
    scenery.each('HWKestrel',(m,i,row)=>m.copy(choose(row,i).body));
    scenery.each('HWCabinSlide',(m,i,row)=>m.copy(choose(row,i).door));
    scenery.each('HWNacelle',(m,i,row)=>{
      const side=row.placements[i*9]<GROUND.x?0:1;
      m.copy(choose(row,i).hinges[side]);
    });
    scenery.each('HWPortFan',(m,i,row)=>m.copy(choose(row,i).fans[0]));
    scenery.each('HWStarboardFan',(m,i,row)=>m.copy(choose(row,i).fans[1]));
    scenery.each('HWWheels',m=>!stowed&&m.copy(wheels));
    scenery.each('HWBoarding',m=>m.copy(ramp));
    scenery.each('HWBoardingTrim',m=>m.copy(ramp));
    for(const row of scenery.moving.get('HWKestrel')??[]) {
      for(const part of row.contacts??[])part.enabled=choose(row,part.index)===cabin&&!aboard();
    }
  }

  function apron(age) {
    cabin.hatch=smooth(age,.043,TIME.door);
    const taxi=smooth(age,TIME.door,TIME.rollOut);
    const rise=smooth(age,TIME.rollOut-.08,TIME.launch-.36);
    const turn=smooth(age,TIME.hover,TIME.launch-.36);
    cabin.rate=smooth(age,.27,TIME.rollOut);
    cabin.tilt=mix(-6,-2,cabin.rate)*DEG;
    heading=-Math.PI/2+turn*angleGap(-Math.PI/2,firstYaw);
    frame(cabin.body,GROUND.x,mix(GROUND.z,start.z,taxi),mix(GROUND.y,start.y,rise),heading);
    const travel=CRAFT.travel*smooth(age,0,TIME.apronClear);
    frame(ramp,GROUND.x+travel,GROUND.z,GROUND.y,-Math.PI/2);
    const gear=smooth(age,TIME.retract,TIME.stow);
    stowed=gear>=.986;
    wheels.multiplyMatrices(cabin.body,step.makeTranslation(0,1.42*gear,0));
  }
  // Interpolation uses the actual per-knot timestamps. The baked survey path
  // is distance-adapted, so interpolating at a constant table rate would jerk.
  function route(age) {
    while(section+2<legs.length&&legs[section+1][7]<age)section++;
    while(section&&legs[section][7]>age)section--;
    const a=legs[section],b=legs[section+1];
    const time=clamp((age-a[7])/(b[7]-a[7]));
    moving.set(mix(a[0],b[0],time),mix(a[2],b[2],time),mix(a[1],b[1],time));
    readOrientation(a,from);
    readOrientation(b,to);
    flight.slerpQuaternions(from,to,time);
    cabin.body.makeRotationFromQuaternion(flight).setPosition(moving);
    heading=a[3]*DEG+time*angleGap(a[3]*DEG,b[3]*DEG);
    cabin.tilt=mix(a[6],b[6],time)*DEG;
    cabin.rate=cabin.hatch=1;
    ramp.elements[12]=GROUND.x+CRAFT.travel;
    stowed=true;
  }
  function escort(t) {
    const arc=TAU*t/TIME.patrol;
    const sin=Math.sin(arc),cos=Math.cos(arc);
    overflight.set(601+103.4*sin,73.1+11.15*(1-cos),335.2-112.5*cos);
    const yaw=Math.atan2(112.5*sin,103.4*cos);
    const tilt=Math.atan2(11.15*sin,Math.hypot(103.4*cos,112.5*sin))-2*DEG;
    frame(patrol.body,overflight.x,overflight.z,overflight.y,yaw,tilt,10.7*DEG);
    patrol.spin=t*TAU*(CRAFT.rpm/60)*.96%TAU;
    patrol.tilt=-29*DEG;
    patrol.hatch=1;
  }

  function board(flightDeck=false) {
    const windowSeat=flightDeck||actor.first;
    if(!api.board(service,windowSeat))return;
    elapsed=section=0;
    cabin.spin=0;
    pilot=flightDeck;
    wasEye=windowSeat;
    apron(0);
    face(actor,heading-Math.PI/2,pilot?pilotTilt:windowSeat?-13.8:-14);
    if(pilot)actor.direction=actor.heading=heading+defaultPan;
    else if(!windowSeat)actor.direction=actor.heading=heading-28*DEG;
    api.cue('Gates',.49);
    world.record('air');
    world.say('Kestrel',pilot?'Autopilot engaged. Look around the cockpit or change view to follow the aircraft.':'Change view to switch between the window and the sky. Skip to a landmark or stay for the full flight.',5.4);
  }
  function commands() {
    const {pos}=actor;
    if(!actor.grounded||pos.y<11.86||pos.y>15.4)return;
    const apron=range(pos,HOME[0],HOME[1])<2.82;
    const door=Math.abs(pos.z-HOME[1])<1.99&&pos.x>510.55&&pos.x<516.82;
    if(apron||door)return [command('Fly over the valley',board),command('Ride in cockpit',()=>board(true),true)];
  }
  function skip(toTime,passage=null) {
    if(shade)return;
    oldOpacity=canvas.style.opacity;
    shade={elapsed:0,toTime,passage};
  }
  function inFlight() {
    if(elapsed>=landing)return [command('Finish landing',()=>skip(complete))];
    const result=[command('Return to hangar',()=>skip(landing+.26))];
    const passage=PASSAGES.find(([time])=>TIME.launch+time>elapsed+1.1);
    if(passage)result.push(command('Next · '+passage[1],()=>skip(TIME.launch+passage[0],passage),true));
    return result;
  }
  function fade(dt) {
    if(!shade)return;
    const before=shade.elapsed;
    const now=shade.elapsed+=dt;
    if(before<TIME.fade&&now>=TIME.fade) {
      elapsed=shade.toTime;
      framing=shade.passage;
      if(world.speech?.name==='Kestrel')world.speech=null;
    }
    if(now>=TIME.fade*2) {
      shade=null;
      canvas.style.opacity=oldOpacity;
      return;
    }
    canvas.style.opacity=String(smooth(Math.abs(now-TIME.fade)/TIME.fade));
  }
  function camera(view,person) {
    const narrow=clamp((1.06-view.aspect)/.55);
    if(person.first) {
      const relative=angleGap(heading,person.heading);
      const yaw=pilot?clamp(relative,-pilotPan,pilotPan):clamp(relative,-127*DEG,-53*DEG);
      const tilt=pilot?clamp(person.tilt,-54*DEG,35*DEG):clamp(person.tilt,-36*DEG,17*DEG);
      view.position.copy(pilot?PILOT_EYE:SEAT);
      if(!pilot)view.position.y+=CRAFT.eye;
      view.position.applyMatrix4(cabin.body);
      direction(yaw,tilt,nose).transformDirection(cabin.body);
      view.up.set(0,1,0).transformDirection(cabin.body).lerp(localUp,.49).normalize();
      view.lookAt(focal.copy(view.position).add(nose));
      view.fov=mix(pilot?75+12*narrow:61+13*narrow,33,person.zoom);
    } else {
      const high=smooth(cabin.body.elements[13]-GROUND.y,3.7,24);
      const orbit=angleGap(heading,person.heading);
      const apronYaw=143*DEG+clamp(orbit,-68*DEG,68*DEG)*.31;
      const yaw=apronYaw+high*angleGap(apronYaw,person.heading);
      const tilt=mix(-9*DEG,clamp(person.tilt,-64*DEG,26*DEG),high);
      const length=mix(18.1,clamp(person.radius*8.6,21,47.6),high)*(1+narrow*.51);
      focal.set(-.57,3.37,0).applyMatrix4(cabin.body);
      view.position.copy(focal).addScaledVector(direction(yaw,tilt,nose),-length);
      view.lookAt(focal);
      view.fov=mix(mix(59,48,high)+narrow*11,35,person.zoom);
    }
    return !person.first;
  }
  function stepFlight(dt,t) {
    if(posed) {
      body.quaternion.copy(orientation);
      posed=false;
    }
    fade(dt);
    escort(t);
    if(aboard()) {
      elapsed+=dt;
      const remaining=complete-elapsed;
      if(remaining<=0) {
        apron(0);
        arrange();
        api.leave(HOME,-5.3);
        api.cue('Mechanism',.47);
        elapsed=section=0;
      } else {
        if(elapsed<TIME.launch)apron(elapsed);
        else if(elapsed<=landing)route(elapsed-TIME.launch);
        else {
          if(remaining<=TIME.door&&remaining+dt>TIME.door)api.cue('Gates',.41);
          apron(remaining);
        }
        cabin.spin=(cabin.spin+dt*TAU*(CRAFT.rpm/60)*cabin.rate)%TAU;
        actor.pos.copy(SEAT).applyMatrix4(cabin.body);
        actor.yLook=actor.pos.y;
        steer(actor,actor.yaw+angleGap(actor.yaw,heading-Math.PI/2));
        if(wasEye!==actor.first) {
          wasEye=actor.first;
          actor.direction=actor.heading=heading+(actor.first?(pilot?defaultPan:-90*DEG):-28*DEG);
          actor.pitch=actor.tilt=DEG*(actor.first?(pilot?pilotTilt:-13.8):-14);
        }
        if(framing) {
          const azimuth=actor.first?(pilot?defaultPan/DEG:clamp(framing[2],-114,-58)):framing[2];
          const pitch=actor.first?(pilot?pilotTilt:Math.max(-35,framing[3])):framing[3];
          actor.direction=actor.heading=heading+azimuth*DEG;
          actor.pitch=actor.tilt=pitch*DEG;
          framing=null;
        }
        if(actor.first) {
          const relative=angleGap(heading,actor.direction);
          actor.direction=heading+(pilot?clamp(relative,-pilotPan,pilotPan):clamp(relative,-127*DEG,-53*DEG));
          actor.pitch=pilot?clamp(actor.pitch,-54*DEG,35*DEG):clamp(actor.pitch,-36*DEG,17*DEG);
        }
      }
    }
    arrange();
    deck(cabin,t,aboard(),patrol);
    const flyOver=1-smooth(overflight.distanceTo(actor.pos),38,132);
    api.ambience.Wings=aboard()?(actor.first?.66:.9)*cabin.rate:flyOver*.72;
    api.ambience.Sky=aboard()&&!actor.first?.92*cabin.rate:0;
  }

  function after() {
    if(!aboard()||!body.visible)return;
    orientation.copy(body.quaternion);
    track.setFromRotationMatrix(cabin.body);
    // The model faces its own +Z. In the cabin this is the port window.
    body.quaternion.copy(track).multiply(flight.setFromAxisAngle(localUp,Math.PI));
    posed=true;
  }
  function reset() {
    if(posed)body.quaternion.copy(orientation);
    if(shade)canvas.style.opacity=oldOpacity;
    posed=false;
    shade=framing=null;
    elapsed=section=0;
    cabin.spin=0;
    apron(0);escort(world.t);
    arrange();deck(cabin,world.t,false,patrol);
  }
  return {commands,step:stepFlight,after,reset};
}
