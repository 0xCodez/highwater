import {Vector3} from 'three';
import {angleGap,clamp,ease,mix,range,smooth} from './field.js';
import {docks,PIER} from './marine-pier.js';

export const DRIVE={top:10.7,reverse:3.48,thrust:3.21,brake:5.53,drag:.411,
  rudder:1.124,approach:7.35,turning:5.38,step:1/64,level:0};
const ROUTE={centre:362,bridge:[278,303,332.5,362,391.5,421,445],rail:[294.8,339.7,383.5,427.3]};
const DISTANCE=docks[1].x-docks[0].x;
const MOOR={clear:20.14,pivot:2.67,tie:1.76};
const FORWARD=1,ASTERN=-1;
// Overlapping waterline sections include the gunwales, rounded transom,
// pilot's head and forefoot. Sample at <= 17 cm intervals at full throttle.
const SECTIONS=[[-2.38,1.051],[-1.55,1.156],[-.62,1.222],[.38,1.23],
  [1.281,1.105],[2.019,.878],[2.55,.57],[2.912,.277]];
const SHAPE={foot:-.459,head:1.778};
const angleTo=(ship,x,z)=>Math.atan2(z-ship.z,x-ship.x);
const nearest=(list,x)=>list.reduce((a,b)=>Math.abs(b-x)<Math.abs(a-x)?b:a);
const lane=PIER.water+2*DRIVE.turning;

export function waters(contact) {
  const probe=new Vector3(),up=new Vector3(0,1,0);
  const shape={...SHAPE,radius:1};
  const collision={name:'',nx:0,nz:0,overlap:0};
  function obstacle(x,z,yaw) {
    // Reach extends under the hills. Sampling just its Y would allow a boat
    // to enter the bank beneath the bridge. Check the actual solid triangles.
    const cos=Math.cos(yaw),sin=Math.sin(yaw);
    const height=contact.water(x,z);
    if(height===null||Math.abs(height-DRIVE.level)>.075) {
      collision.name='Shore';collision.overlap=0;
      return collision;
    }
    contact.focus(x,z);
    const overhead=contact.cast(probe.set(x,height,z),up,60);
    if(overhead?.name.startsWith('Basin_')){
      collision.name=overhead.name;collision.overlap=0;
      return collision;
    }
    for(const section of SECTIONS) {
      const ahead=section[0];
      probe.set(x+ahead*cos,height,z+ahead*sin);
      shape.radius=section[1];
      const hit=contact.overlap(probe,shape);
      if(hit) {
        collision.name=hit.name;collision.nx=hit.nx;collision.nz=hit.nz;
        collision.overlap=hit.overlap;
        return collision;
      }
    }
    return null;
  }
  return obstacle;
}

export function navigation(contact) {
  const obstacle=waters(contact);
  const boat={x:0,z:0,yaw:0,speed:0,rudder:0,power:0,path:0,time:0,auto:false,
    origin:null,target:null,mooring:null,moored:null,obstruction:'',blockedFor:0};
  const route=[];
  let slip=0,turn=0,midLake=false;
  const reachable=dock=>range(boat,dock.x,dock.z)<DRIVE.approach&&boat.z>PIER.edge+.97;
  function park(dock) {
    Object.assign(boat,{x:dock.x,z:dock.z,yaw:dock.yaw,speed:0,rudder:0,power:0,
      origin:dock,target:docks.find(next=>next!==dock),auto:false,mooring:null,moored:null,
      time:0,path:0,obstruction:'',blockedFor:0});
    midLake=false;turn=slip=0;
    route.length=0;
  }
  function toggle() {
    if(boat.mooring)return;
    boat.auto=!boat.auto;
    if(!boat.auto)return;
    const {x,z,target}=boat;
    boat.blockedFor=0;
    route.length=0;
    // Open water corridors are surveyed between the real piers. The helmsman
    // still obeys exactly the same contact checks as the human pilot.
    if(z< -51) {
      const opening=nearest(ROUTE.rail,x);
      if(z< -61)route.push([opening,-74]);
      route.push([opening,-49]);
    }
    if(z<9) {
      const opening=nearest(ROUTE.bridge,route.at(-1)?.[0]??x);
      if(z<0)route.push([opening,-10]);
      route.push([opening,9]);
    }
    const gap=(x-target.x)*target.dir;
    if(gap<23&&z<lane+4&&!route.length) {
      if(reachable(target)){moor(target);return}
      route.push([target.x+target.dir*21,lane+5]);
    }
    route.push([target.x+target.dir*18,lane],[target.x,lane]);
  }
  function moor(dock,arc=false) {
    if(boat.mooring||boat.moored||!arc&&!reachable(dock))return false;
    boat.auto=false;
    turn=slip=0;
    const {x,z,yaw}=boat;
    const angle=angleGap(yaw,dock.yaw);
    const radius=DRIVE.turning;
    // An assisted arrival turns in open water, ending broadside to the
    // landing. A manual arrival can start at any angle. Work the stern out
    // first for clearance before hauling in on the mooring lines.
    const short=Math.abs(angle)<.12&&Math.abs(x-dock.x)<.48&&Math.abs(z-dock.z)<.36;
    const outset=short?0:clamp(Math.hypot(x-dock.x,z-MOOR.clear)/2.7,.67,2.95);
    const pivot=short?0:Math.abs(angle)*MOOR.pivot/Math.PI;
    const duration=arc?Math.PI*radius/3.78:short?.39:outset+pivot+MOOR.tie;
    boat.mooring={dock,arc,age:0,x,z,yaw,angle,outset,pivot,duration};
    return true;
  }
  function finishTurn(dt) {
    const m=boat.mooring;
    const {dock,duration,outset,pivot}=m;
    const age=m.age=Math.min(m.age+dt,duration);
    let x,z,yaw;
    if(m.arc) {
      const phase=age/duration;
      const angle=Math.PI*phase*(1.5-.5*phase*phase);
      const blend=1-smooth(phase,0,.45);
      x=dock.x-dock.dir*DRIVE.turning*Math.sin(angle)+(m.x-dock.x)*blend;
      z=dock.z+DRIVE.turning*(1+Math.cos(angle))+(m.z-lane)*blend;
      yaw=dock.yaw-dock.dir*(Math.PI-angle)+angleGap(dock.yaw+Math.PI,m.yaw)*blend;
    } else {
      const approach=outset?smooth(age/outset):smooth(age/duration);
      const swivel=pivot?smooth((age-outset)/pivot):approach;
      const tie=outset?smooth((age-outset-pivot)/MOOR.tie):1;
      x=mix(m.x,dock.x,approach);
      z=mix(m.z,mix(MOOR.clear,dock.z,tie),approach);
      yaw=m.yaw+swivel*m.angle;
    }
    if(obstacle(x,z,yaw)) {
      boat.mooring=null;
      boat.speed=0;
      return 'blocked';
    }
    boat.rudder=ease(boat.rudder,clamp(angleGap(boat.yaw,yaw)/dt),6,dt);
    boat.speed=ease(boat.speed,Math.hypot(x-boat.x,z-boat.z)/dt,10,dt);
    boat.power=ease(boat.power,.16*Math.abs(boat.rudder)+Math.abs(boat.speed)/DRIVE.top,5,dt);
    boat.x=x;boat.z=z;boat.yaw=yaw;
    if(age>=duration) {
      boat.mooring=null;boat.moored=dock;
      boat.speed=boat.rudder=boat.power=0;
      return 'landed';
    }
  }
  function move(dt) {
    const delta=turn*dt;
    const yaw=boat.yaw+delta;
    const distance=boat.speed*dt;
    const course=boat.yaw+.5*delta-slip;
    const dx=Math.cos(course)*distance,dz=Math.sin(course)*distance;
    let x=boat.x+dx,z=boat.z+dz;
    const hit=obstacle(x,z,yaw);
    if(hit) {
      const {name,nx,nz}=hit;
      const normal=dx*nx+dz*nz;
      // A pillar can touch two sections at once. Project off one face,
      // then check the other before accepting the turn. Bound the total
      // correction to less than one step, even in a tight corner.
      let obstruction=hit,budget=.171;
      for(let i=0;i<4&&obstruction&&obstruction.overlap>0&&budget>0;i++){
        const push=Math.min(budget,obstruction.overlap+.003);
        x+=obstruction.nx*push;z+=obstruction.nz*push;
        budget-=push;
        obstruction=obstacle(x,z,yaw);
      }
      if(!obstruction){
        boat.speed*=1-clamp(-normal/Math.max(.001,Math.abs(distance)))*.79;
      } else {
        x=boat.x;z=boat.z;
        boat.speed=0;
        if(obstacle(x,z,yaw))turn=0;
      }
      boat.obstruction=name;
      // Fenders may stay in contact while the stern swings away. Only
      // yield the helm when contact actually prevents making headway.
      boat.blockedFor=!obstruction&&Math.abs(turn)>.23?Math.max(0,boat.blockedFor-dt):boat.blockedFor+dt;
    } else {
      boat.blockedFor=Math.max(0,boat.blockedFor-dt*2);
    }
    boat.path+=Math.hypot(x-boat.x,z-boat.z);
    boat.x=x;boat.z=z;
    if(turn)boat.yaw=yaw;
    if((boat.x-ROUTE.centre)*boat.origin.dir>1.5)midLake=true;
  }
  function drive(dt,input) {
    if(boat.mooring)return finishTurn(dt);
    if(boat.moored)return;
    boat.time+=dt;
    const {x,z,target}=boat;
    const away=range(boat,target.x,target.z);
    let stick=clamp(input.right,-1,1),throttle=clamp(input.forward,-1,1);
    if(boat.auto&&Math.hypot(stick,throttle)>.115)boat.auto=false;
    let request=throttle*(throttle<0?DRIVE.reverse:DRIVE.top);
    if(boat.auto) {
      if(boat.blockedFor>.42) {
        boat.auto=false;boat.speed=0;
        return 'blocked';
      }
      while(route.length>1&&range(boat,...route[0])<4.45)route.shift();
      const [ax,az]=route[0];
      const distance=range(boat,ax,az);
      if(route.length===1&&distance<.47) {
        moor(target,true);
        return;
      }
      const error=angleGap(boat.yaw,angleTo(boat,ax,az));
      stick=clamp(error*2.6-turn*.5,-1,1);
      const approach=route.length===1?4.75:5.41;
      const cruising=mix(approach,DRIVE.top,smooth(distance,6,24));
      request=cruising*(1-smooth(Math.abs(error),.16,1.19));
      throttle=request/DRIVE.top;
    } else if(away<25&&Math.abs(angleGap(boat.yaw,angleTo(boat,target.x,target.z)))<1.035) {
      // Give the pilot time to catch a line without cutting the motor if
      // they turn away and carry on exploring.
      request=Math.min(request,mix(1.34,DRIVE.top,smooth(away,5,25)));
    }
    const speed=Math.abs(boat.speed);
    const braking=Math.sign(boat.speed)!==Math.sign(request)||Math.abs(request)<speed;
    const rate=braking?(throttle||boat.auto?DRIVE.brake:.322+speed*DRIVE.drag):DRIVE.thrust;
    boat.speed+=clamp(request-boat.speed,-rate*dt,rate*dt);
    const thrust=clamp(Math.abs(boat.speed)/DRIVE.top+.142*Math.abs(throttle));
    boat.power=ease(boat.power,thrust,3.46,dt);
    boat.rudder=ease(boat.rudder,stick,7.8,dt);
    const way=boat.speed<-.23?ASTERN:FORWARD;
    const authority=mix(.73,1,smooth(speed,.05,1.9))*(1-.319*smooth(speed,4,DRIVE.top));
    turn=ease(turn,boat.rudder*way*authority*DRIVE.rudder,5.6,dt);
    slip=ease(slip,turn*.158*smooth(speed,.1,5.7),5.26,dt);
    move(dt);
  }
  function step(dt,input) {
    boat.obstruction='';
    const steps=Math.ceil(dt/DRIVE.step);
    for(let j=0;j<steps;j++) {
      const result=drive(dt/steps,input);
      if(result)return result;
    }
  }
  function delivered() {
    return boat.moored===boat.target&&midLake&&boat.path>DISTANCE*.923&&boat.time>DISTANCE*.91/DRIVE.top;
  }
  return {boat,step,park,moor,toggle,reachable,delivered};
}
