import {Vector3} from 'three';
import {liftCabins} from './event-lift-details.js';
import {rollingStock} from './event-rolling-stock.js';
import {angleGap,clamp,DEG,ease,mix,smooth} from './field.js';
import {command,face,railCurve} from './event-motion.js';

const PLATFORM={gate:-65.683,gateDepth:1.49,clearance:.077,doorTravel:2.519,liftSpeed:5.413};
const COACH={rear:-17.09,nose:8.918,aisle:.31,door:.879,bay:.86,vestibule:1.27,speed:1.191};
const SCHEDULE={slide:1.472,callRate:3.15,board:1.417,exit:1.187};
const target=new Vector3(),pivot=new Vector3(),goal=new Vector3();
const stationName=['Lower Works','Meridian'];
const carGroups=['HWShuttle','HWWoodwork'];
const liftGroups=['HWLift0','HWLift1'];
const gateGroups=['HWGate0','HWGate1'];

// One local coach runs between the elevated platforms. Use its moving
// coordinate frame for foot travel so acceleration never slides the rider.
export function railway(world,api) {
  const {actor,scenery}=world;
  const {localLine,express}=world.app.data;
  const {upper,stations,lower,liftY,bayY,doorY,floorZ,travel}=localLine;
  const duration=travel+2*SCHEDULE.slide;
  const stock=rollingStock(world,PLATFORM.doorTravel);
  const stops=stations.map((x,i)=>({x,low:lower[i],height:lower[i],top:false,age:-1}));
  const cabins=liftCabins(world,stops);
  const offset=new Vector3(),velocity=new Vector3(),start=new Vector3();
  let dock=0,carX=stations[0],open=1,trip=-1,stage='free',time=0;
  let hoist=-1,outer=false,heading=0;
  const service={name:'Lake Limited',get shelter(){return outer?0:1},
    commands:onboard,camera:view};
  const lift={name:'Station lift',shelter:.43,camera:liftView,commands:()=>{
    const stop=stops[hoist];
    return [command('Finish lift ride',()=>{stop.age=stop.duration},true)];
  }};

  function liftView(camera,person,forward,side) {
    const stop=stops[hoist];
    if(!stop)return false;
    const at=person.pos;
    let visible=false;
    camera.position.copy(at);
    camera.position.y+=1.636;
    if(!person.first) {
      // Keep the boom inside the moving cage. A glass upper panel is
      // intentionally transparent to ordinary outdoor camera probes.
      goal.copy(at).addScaledVector(side,.28).addScaledVector(forward,-2.414);
      goal.x=clamp(goal.x,stop.x-1.548,stop.x+1.548);
      goal.z=clamp(goal.z,liftY-1.503,liftY+1.503);
      goal.y=clamp(goal.y+1.371,stop.height+.561,stop.height+3.077);
      if(Math.hypot(goal.x-at.x,goal.z-at.z)>.73) {
        camera.position.copy(goal);
        visible=true;
      }
    }
    camera.lookAt(target.copy(camera.position).add(forward));
    camera.fov=mix(camera.aspect<1?86:71,37,person.zoom);
    return visible;
  }
  function arrange() {
    for(const part of carGroups)scenery.each(part,m=>m.setPosition(carX,floorZ,doorY));
    scenery.each('HWClosure',m=>m.setPosition(carX+PLATFORM.doorTravel*open,floorZ,doorY-PLATFORM.clearance));
    for(let i=0;i<stops.length;i++) {
      const stop=stops[i];
      const gate=Math.abs(stop.x-carX)<.066?open*PLATFORM.gateDepth:0;
      scenery.each(gateGroups[i],m=>m.setPosition(stop.x,upper-gate,PLATFORM.gate));
      scenery.each(liftGroups[i],m=>m.setPosition(stop.x,stop.height,liftY));
    }
  }
  function hoistTo(index,call) {
    const stop=stops[index];
    if(stop.age>=0)return;
    if(!call) {
      if(!api.board(lift))return;
      hoist=index;
      offset.set(clamp(actor.pos.x-stop.x,-.917,.917),0,clamp(actor.pos.z-liftY,-1.21,.108));
      face(actor,Math.PI/2-.41,-6.1);
    }
    stop.start=stop.height;
    stop.goal=stop.top?stop.low:upper;
    stop.duration=Math.abs(stop.goal-stop.start)/PLATFORM.liftSpeed+1.33;
    stop.age=0;
    api.cue('Mechanism',.64);
  }
  function moveHoist(index,dt) {
    const stop=stops[index];
    if(stop.age<0)return;
    stop.age+=dt;
    const progress=railCurve(stop.age/stop.duration);
    stop.height=mix(stop.start,stop.goal,progress);
    if(index===hoist) {
      actor.pos.set(stop.x+offset.x,stop.height+.068,liftY+offset.z);
      actor.yLook=stop.height;
    }
    if(progress>=1) {
      stop.age=-1;stop.top=!stop.top;
      stop.height=stop.goal;
      if(actor.pos.distanceToSquared(target.set(stop.x,stop.height,liftY))<36)api.cue('Mechanism',.55);
      if(index===hoist) {
        arrange();
        api.leave([actor.pos.x,actor.pos.z,90,stop.height+.068],-5.2);
        hoist=-1;
      }
    }
  }
  function depart(call=false) {
    if(trip>=0)return;
    if(!call) {
      if(api.vehicle!==service&&!embark(true))return;
      stage='crossing';
      world.record('rail');
      world.say('Lake Limited','Walk the aisle, look through the windows or switch to the rail camera.',5.5);
    } else {
      world.say('Lake Limited','The empty train is on its way. Wait by the gate or signal it in.',4.3);
    }
    api.cue('Mechanism',.69);
    trip=0;
  }
  function embark(onFoot=false) {
    if(!api.board(service))return false;
    stage=onFoot?'station':'boarding';
    outer=false;
    start.copy(actor.pos);
    heading=actor.heading;
    velocity.set(0,0,0);
    if(onFoot)offset.set(clamp(actor.pos.x-carX,COACH.rear,COACH.nose),0,clamp(actor.pos.z-doorY,-1.23,1.19));
    else offset.set(0,0,-.22);
    face(actor,onFoot?Math.PI/2:heading,-4.9);
    time=0;
    if(!onFoot)api.cue('Mechanism',.44);
    return true;
  }
  function stepOff() {
    outer=false;
    stage=Math.abs(offset.x)>.78?'return':'leaving';
    start.copy(actor.pos);
    actor.first=true;
    heading=actor.heading;
    time=0;
  }
  function passage(dt) {
    if(stage==='return') {
      time+=dt;
      const lateral=Math.sign(offset.x);
      const travel=clamp(offset.x,-dt*1.98,dt*1.98);
      offset.x-=travel;
      offset.z=ease(offset.z,0,8,dt);
      actor.pos.set(carX+offset.x,floorZ,doorY+offset.z);
      actor.pace=Math.abs(travel)/Math.max(.001,dt);
      actor.stride+=actor.pace*dt;
      const yaw=lateral>0?Math.PI:0;
      face(actor,heading+angleGap(heading,yaw)*smooth(time/.47),-4);
      if(Math.abs(offset.x)<.001)stepOff();
      return;
    }
    const leaving=stage==='leaving';
    time+=dt;
    const length=leaving?SCHEDULE.exit:SCHEDULE.board;
    const progress=clamp(time/length),s=smooth(progress);
    const end=leaving?bayY:doorY+offset.z;
    const gap=Math.abs(start.z-end);
    actor.pos.set(
      mix(start.x,carX,smooth(progress,0,.55)),
      mix(start.y,leaving?upper:floorZ,smooth(progress,.37,.69)),
      mix(start.z,end,s)
    );
    actor.pace=clamp(6*progress*(1-progress)*gap/length,0,2.1);
    actor.stride+=dt*actor.pace;
    const yaw=leaving?-Math.PI/2:Math.PI/2;
    face(actor,heading+angleGap(heading,yaw)*smooth(progress,0,.56),-4.1);
    if(progress<1)return;
    actor.pace=0;
    if(leaving) {
      stage='free';
      api.leave([carX,bayY,-90,upper],-4.2);
    } else {
      stage='station';
      offset.set(0,0,actor.pos.z-doorY);
    }
  }
  function aisle(dt) {
    const input=world.keys.input;
    const heading=actor.heading,c=Math.cos(heading),s=Math.sin(heading);
    const pace=COACH.speed/Math.max(1,Math.hypot(input.forward,input.right));
    velocity.x=ease(velocity.x,(c*input.forward-s*input.right)*pace,12.4,dt);
    velocity.z=ease(velocity.z,(s*input.forward+c*input.right)*pace,12.4,dt);
    const priorX=offset.x,priorZ=offset.z;
    const bay=priorX> -15.28&&priorX< -13.427;
    const width=Math.abs(priorX)<COACH.door?COACH.vestibule:bay?COACH.bay:COACH.aisle;
    const nextX=clamp(priorX+dt*velocity.x,COACH.rear,COACH.nose);
    const crossing=Math.abs(priorZ)>COACH.aisle&&Math.abs(velocity.x)>.16;
    if(crossing)offset.z=priorZ-clamp(priorZ,-dt*COACH.speed,dt*COACH.speed);
    else {
      offset.x=nextX;
      offset.z=clamp(priorZ+velocity.z*dt,-width,width);
    }
    const deltaX=offset.x-priorX,deltaZ=offset.z-priorZ;
    actor.pos.set(carX+offset.x,floorZ,doorY+offset.z);
    actor.pace=Math.hypot(deltaX,deltaZ)/Math.max(dt,.001);
    actor.stride+=actor.pace*dt;
    actor.yLook=floorZ;
    if(actor.pace>.08&&!actor.first)actor.yaw+=angleGap(actor.yaw,Math.atan2(deltaZ,deltaX))*(1-Math.exp(-dt*9));
    else if(actor.first)actor.yaw=actor.heading;
    if(stage==='station'&&offset.z<-1.2&&input.forward>.14&&Math.sin(actor.heading)<-.45)stepOff();
  }
  function view(camera,person,forward,side,visible) {
    if(outer) {
      // Elevated outside the glass. The swinging camera follows both directions.
      const sign=dock===0?1:-1;
      const angle=clamp(angleGap(Math.PI/2,person.heading),-1.24,1.24);
      const reach=clamp(8.2*person.radius,22.4,44)*(camera.aspect<1?1.52:1);
      const spin=.45*sign+angle*.5;
      target.set(carX+1.72,floorZ+1.25,doorY);
      camera.position.set(target.x-Math.sin(spin)*reach,target.y+4.62-person.tilt*3,
        target.z+Math.cos(spin)*reach);
      camera.lookAt(target);
      camera.fov=mix(55,38,person.zoom);
      return true;
    }
    if(person.first||stage==='boarding'||stage==='leaving'||stage==='return') {
      camera.position.copy(person.pos);
      camera.position.y+=1.61+Math.sin(person.stride*4.3)*person.pace*.0075;
      camera.lookAt(target.copy(camera.position).add(forward));
      camera.fov=mix(camera.aspect<1?81:68,31,person.zoom);
      return false;
    }
    // Window panes are transparent to the ordinary camera ray. Clamp its
    // distance analytically to keep the shoulder camera on the inside.
    pivot.copy(person.pos);pivot.y+=1.34;
    goal.copy(pivot).addScaledVector(side,.245).addScaledVector(forward,-1.91);
    goal.x=clamp(goal.x,carX-17.41,carX+9.34);
    goal.z=clamp(goal.z,doorY-1.47,doorY+1.47);
    goal.y=clamp(goal.y,floorZ+.44,floorZ+2.63);
    person.contact.arm(pivot,goal);
    const room=goal.distanceTo(pivot);
    if(room>.61)camera.position.copy(goal);
    else {camera.position.copy(person.pos);camera.position.y+=1.6}
    camera.lookAt(target.copy(camera.position).add(forward));
    camera.fov=mix(67,31,person.zoom);
    return room>.61;
  }
  function onboard() {
    if(stage==='boarding')return [command('Ride to '+stationName[1-dock],()=>{
      time=SCHEDULE.board;passage(0);depart();
    })];
    if(stage==='station')return [command('Ride to '+stationName[1-dock],()=>depart()),
      command('Leave coach',stepOff,true)];
    if(stage==='return')return [command('Skip to platform',()=>{
      offset.x=0;offset.z=0;
      actor.pos.set(carX,floorZ,doorY);
      stepOff();
    },true)];
    if(stage==='crossing')return [command(outer?'Return inside':'Rail camera',()=>{outer=!outer}),
      command('Skip to station',()=>{trip=duration},true)];
    return [];
  }
  function commands() {
    const {pos}=actor;
    if(!actor.grounded||pos.z<liftY-2.35||pos.z>doorY+2.61)return;
    const index=Math.abs(pos.x-stations[0])<Math.abs(pos.x-stations[1])?0:1;
    const stop=stops[index];
    const lateral=Math.abs(pos.x-stop.x);
    const upstairs=Math.abs(pos.y-upper)<.69;
    const downstairs=Math.abs(pos.y-stop.low)<.73;
    if(lateral<2.23&&pos.z<liftY+4.118&&(upstairs||downstairs)) {
      if(stop.age>=0)return [command('Bring lift here',()=>{stop.age=stop.duration})];
      const call=upstairs!==stop.top;
      const label=call?'Call lift':upstairs?'Descend to street':'Rise to platform';
      return [command(label,()=>hoistTo(index,call))];
    }
    if(!upstairs)return;
    const along=pos.x-stop.x;
    const inside=Math.abs(pos.z-doorY)<1.75&&along>COACH.rear-.42&&along<9.667;
    if(!inside&&(pos.z<PLATFORM.gate-4.93||pos.z>PLATFORM.gate+.79||lateral>11.8))return;
    if(trip>=0)return dock!==index?[command('Signal train in',()=>{trip=duration})]:null;
    if(index!==dock)return [command('Call Lake Limited',()=>depart(true))];
    if(inside)return [command('Ride to '+stationName[1-dock],()=>depart()),
      command('Leave coach',()=>{if(embark(true))stepOff()},true)];
    if(lateral<4.63)return [command('Board Lake Limited',()=>embark())];
  }
  function step(dt,t) {
    const expressX=express.start+((express.offset+t/express.period)%1)*express.length;
    scenery.each('HWTrain',matrix=>{matrix.elements[12]=expressX});
    const expressDistance=actor.pos.distanceTo(target.set(expressX,47.71,-58.82));
    const localDistance=actor.pos.distanceTo(target.set(carX,floorZ,doorY));
    const crossing=stage==='crossing';
    const approaching=trip>=0;
    api.ambience.Train=Math.max(
      approaching?.79*(1-smooth(localDistance,13,62)):0,
      .71*(1-smooth(expressDistance,15,76))
    );
    let changed=approaching;
    for(let i=0;i<stops.length;i++) {
      if(stops[i].age>=0)changed=true;
      moveHoist(i,dt);
    }
    if(approaching) {
      trip+=dt*(crossing?1:SCHEDULE.callRate);
      const leg=railCurve((trip-SCHEDULE.slide)/travel);
      carX=mix(stations[dock],stations[1-dock],leg);
      open=1-smooth(trip/SCHEDULE.slide)+smooth((trip-SCHEDULE.slide-travel)/SCHEDULE.slide);
      if(trip>=duration) {
        dock=1-dock;
        carX=stations[dock];
        open=1;trip=-1;
        if(localDistance<40||crossing)api.cue('Mechanism',.51);
        if(crossing) {
          stage='station';
          outer=false;
          world.say('Lake Limited',stationName[dock]+'. The doors are open.',3.1);
          // Leave straight through the door if within the vestibule. Otherwise
          // stay in the aisle until the player walks back or requests an exit.
          if(Math.abs(offset.x)<.86) {
            actor.pos.set(carX+offset.x,floorZ,doorY+offset.z);
            stepOff();
          }
        }
      }
    }
    if(changed)arrange();
    stock(carX,open,expressX,t);
    cabins();
    if(stage==='free'&&!api.locked&&Math.abs(actor.pos.y-upper)<.57) {
      // The station gates use the same decorative mesh as the folding car
      // doors, so guard the open drop explicitly when no service is docked.
      for(const stop of stops) {
        if(Math.abs(actor.pos.x-stop.x)>1.36)continue;
        const atGate=actor.pos.z>PLATFORM.gate-.24&&actor.pos.z<PLATFORM.gate+1;
        if(atGate&&(Math.abs(carX-stop.x)>.066||open<.91))actor.pos.z=PLATFORM.gate-.24;
        if(!stop.top&&actor.pos.z<liftY+1.91&&actor.pos.z>liftY-1.87)actor.pos.z=liftY+1.91;
      }
    }
    if(stage==='boarding'||stage==='leaving'||stage==='return')passage(dt);
    else if(stage!=='free')aisle(dt);
  }
  function reset() {
    if(trip>duration*.5)dock=1-dock;
    carX=stations[dock];
    for(const stop of stops) {
      if(stop.age<0)continue;
      stop.top=stop.age>=stop.duration*.5?!stop.top:stop.top;
      stop.height=stop.top?upper:stop.low;
      stop.age=-1;
    }
    stage='free';trip=-1;hoist=-1;outer=false;open=1;
    arrange();
    cabins();
    stock(carX,open,express.start+((express.offset+world.t/express.period)%1)*express.length,world.t);
  }
  return {step,commands,reset};
}
