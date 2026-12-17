// A short-lived, position-based skeleton, initialised from the walker's
// current stride. All distances are in metres and the simulation uses the
// game clock. The skinned character is the only body that gets rendered.
import {Vector3,Quaternion,Matrix4} from 'three';
import {clamp,mix,smooth,TAU} from './field.js';
import {frame} from './event-motion.js';
import {BUMPER} from './motor-impact.js';

const TIME={step:1/90,sleep:.165,rest:1.27,rise:1.39};
const BODY={gravity:9.81,air:.31,friction:.67,bounce:.119,passes:7,quiet:.237,rise:.32,drop:.61};
const LINKS=[
  // Joint, contact radius, inverse mass, fraction of the initial impulse.
  ['pelvis',.162,.43,1.01],['neck_01',.135,.63,.715],['head',.155,.93,.574],
  ...['l','r'].flatMap(side=>[
    ['thigh_'+side,.124,.68,1.05],['calf_'+side,.091,1.07,1.26],
    ['foot_'+side,.09,1.32,1.19],['ball_'+side,.042,1.8,1.13],
    ['upperarm_'+side,.114,.67,.76],['lowerarm_'+side,.078,1.31,.669],
    ['hand_'+side,.073,1.78,.609]
  ])
];
const up=new Vector3(),right=new Vector3(),forward=new Vector3(),basis=new Matrix4();
const transform=new Matrix4(),inverse=new Matrix4(),local=new Vector3(),normal=new Vector3();
const delta=new Vector3(),probe=new Vector3(),previous=new Vector3(),point=new Vector3();
const axis=new Vector3(),guide=new Vector3(),shoulders=new Vector3(),centroid=new Vector3();
const attitude=new Quaternion();
const shape={foot:0,head:0,radius:0};
const LOW={foot:.154,head:.389,radius:.213};
const push=new Vector3(),exit=new Vector3();
const vector=()=>new Vector3();
const trunk=['pelvis','neck_01','thigh_r','thigh_l','upperarm_r','upperarm_l'];

export function orientation(joints,out) {
  up.subVectors(joints.neck_01.at,joints.pelvis.at).normalize();
  right.subVectors(joints.upperarm_l.at,joints.upperarm_r.at);
  forward.crossVectors(right,up).normalize();
  right.crossVectors(up,forward);
  return out.setFromRotationMatrix(basis.makeBasis(right,up,forward)).normalize();
}

function tethers(joints,scale) {
  const links=[];
  function connect(a,b,stiffness=1,minimum=1,maximum=1) {
    const start=joints[a],end=joints[b];
    const length=start.at.distanceTo(end.at);
    links.push({start,end,min:length*minimum,max:length*maximum,
      factor:stiffness/(start.mass+end.mass)});
  }
  // Use anatomical bounds rather than the initial wrist-to-shoulder
  // distance. A hand can be holding a book or halfway through a wave.
  function range(a,b,minimum,maximum,stiffness=.65) {
    const start=joints[a],end=joints[b];
    links.push({start,end,min:minimum*scale,max:maximum*scale,
      factor:stiffness/(start.mass+end.mass)});
  }
  // The shoulder line and hip line resist twisting past one another.
  for(let i=0;i<trunk.length;i++)for(let j=0;j<i;j++)connect(trunk[i],trunk[j],.9);
  connect('neck_01','head');
  connect('pelvis','head',.64,.938,1.02);
  for(const side of ['l','r']) {
    const shoulder='upperarm_'+side,elbow='lowerarm_'+side,hand='hand_'+side;
    const hip='thigh_'+side,knee='calf_'+side,boot='foot_'+side,toe='ball_'+side;
    connect(shoulder,'head',.46,.93,1.11);
    connect(shoulder,elbow);connect(elbow,hand);
    connect(hip,knee);connect(knee,boot);connect(boot,toe);
    range(hip,boot,.525,.889,.85);
    range(knee,toe,.476,.569,.86);
    range('pelvis',elbow,.25,.793);
    range(shoulder,hand,.189,.521);
    range('head',hand,.225,.758);
    range('pelvis',hand,.234,.949);
    range('neck_01',knee,.698,1.057);
    range('neck_01',boot,.918,1.52);
    range(knee,hand,.178,1.536);
    range('pelvis',toe,.493,1.142);
  }
  range('calf_l','calf_r',.187,.718);
  range('foot_l','foot_r',.157,.894);
  range('hand_l','hand_r',.143,1.447);
  return links;
}

export function knockDown(vehicle,hit,rig) {
  const {walk,normal,closing,angle,across,at}=hit;
  const joints={},particles=[];
  rig.model.updateWorldMatrix(true,true);
  const scale=rig.model.scale.y;
  const offset=vector().subVectors(at,rig.model.position);
  const shove=clamp(closing,.79,18);
  const side=Math.sign(across)||1;
  const twist=clamp(across,-1,1)*shove*.146+side*(.633+.089*shove);
  const lift=Math.min(3.37,.37+.183*shove);
  for(const [name,radius,mass,kick] of LINKS) {
    const position=vector().setFromMatrixPosition(rig.model.getObjectByName(name).matrixWorld).add(offset);
    const velocity=walk.clone().clampLength(0,4.6).addScaledVector(normal,shove*kick);
    // The bumper catches the legs before the shoulders. An off-centre
    // strike adds angular motion and only modest tangential carry.
    const distal=name.endsWith('_r')?1:name.endsWith('_l')?-1:0;
    const lateral=twist*(1.63-kick);
    velocity.x-=Math.sin(angle)*lateral;
    velocity.z+=Math.cos(angle)*lateral;
    velocity.y=lift*(1.48-.45*kick)+distal*side*.21;
    const particle={at:position,prior:position.clone(),velocity,radius:radius*scale,
      mass,ground:at.y,surface:new Vector3(0,1,0),down:0,wall:false};
    particles.push(particle);joints[name]=particle;
  }
  const bias=orientation(joints,new Quaternion()).invert().multiply(rig.model.quaternion);
  const previous={at:hit.center.clone(),heading:angle,pitch:vehicle.pitch,roll:vehicle.roll};
  const legs=['l','r'].map(side=>({
    hip:joints['thigh_'+side].at,knee:joints['calf_'+side].at,
    boot:joints['foot_'+side].at,toe:joints['ball_'+side].at,sign:side==='l'?1:-1
  }));
  const weight=particles.reduce((total,part)=>total+1/part.mass,0);
  return {vehicle,previous,particles,joints,legs,scale,weight,links:tethers(joints,scale),bias,time:hit.time,age:0,
    speed:shove,face:hit.face,quiet:0,settled:false,landed:false,rest:0,up:0,
    start:at.clone(),kneel:at.clone(),stand:at.clone(),wait:TIME.rest+shove*.133};
}

function constrain(links) {
  for(const {start,end,min,max,factor} of links) {
    delta.subVectors(end.at,start.at);
    const length=delta.length();
    if(length<1e-6||length>=min&&length<=max)continue;
    delta.multiplyScalar((1-clamp(length,min,max)/length)*factor);
    start.at.addScaledVector(delta,start.mass);
    end.at.addScaledVector(delta,-end.mass);
  }
}

// Keep the knee in front of the hip-to-ankle line. A soft hinge allows
// splay, while a limit on inward travel prevents crossed, inverted legs.
function bendKnees({joints,legs,scale}) {
  up.subVectors(joints.neck_01.at,joints.pelvis.at).normalize();
  shoulders.subVectors(joints.upperarm_l.at,joints.upperarm_r.at).normalize();
  forward.crossVectors(shoulders,up).normalize();
  for(const {hip,knee,boot,toe,sign} of legs) {
    axis.subVectors(boot,hip).normalize();
    guide.copy(forward).projectOnPlane(axis).normalize();
    const flex=delta.subVectors(knee,hip).dot(guide);
    if(flex<.017*scale) {
      const bias=Math.min(.012,(.017*scale-flex)*.42);
      knee.addScaledVector(guide,bias);
      boot.addScaledVector(guide,-bias*.617);
      hip.addScaledVector(guide,-bias*.318);
    }
    const side=delta.subVectors(knee,hip).dot(shoulders)*sign;
    const spread=clamp(side,-.048*scale,.278*scale);
    const nudge=clamp((spread-side)*sign*.56,-.014,.014);
    knee.addScaledVector(shoulders,nudge);
    hip.addScaledVector(shoulders,-.636*nudge);
    const angle=delta.subVectors(toe,boot).dot(guide);
    if(angle<.033*scale) {
      const pivot=Math.min(.009,(.033*scale-angle)*.34);
      toe.addScaledVector(guide,pivot);
      boot.addScaledVector(guide,-.733*pivot);
    }
  }
}

// Signed support planes in the moving chassis frame. A shoulder can roll
// on to the sloped bonnet, while feet below it meet the chrome bar. Never
// treat a roof as ground or keep applying a fresh hit at each substep.
function carContact(particle) {
  const {at,radius}=particle;
  local.copy(at).applyMatrix4(inverse);
  const x=Math.abs(local.x),z=Math.abs(local.z);
  if(x>BUMPER.end+radius||z>BUMPER.width+radius||local.y>2.131+radius||local.y<-.25)return;
  const sx=Math.sign(local.x)||1,sz=Math.sign(local.z)||1;
  // Slight crown across the bumper and bonnet. A body carried on an
  // off-centre contact rolls towards the nearer wing instead of becoming
  // pinned to an infinite planar bar at a steady low speed.
  const bevel=.129*local.z;
  const end=x+.5*bevel*local.z;
  let distance=end-BUMPER.end;
  normal.set(sx,0,bevel).normalize();
  const side=z-BUMPER.width;
  if(side>distance){distance=side;normal.set(0,0,sz)}
  const corner=(x+z-2.974)*Math.SQRT1_2;
  if(corner>distance){distance=corner;normal.set(sx*Math.SQRT1_2,0,sz*Math.SQRT1_2)}
  // A body on the pavement can pass below the leading bar. The low
  // running boards and wheel tracks remain solid along the flanks.
  const wheel=smooth(x,.815,1.145)*(1-smooth(x,1.539,1.871));
  const clearance=.35-(.021+.195*wheel)*smooth(z,.543,.78);
  const underside=clearance-local.y;
  if(underside>distance){distance=underside;normal.set(0,-1,0)}
  const roof=local.y-2.131;
  if(roof>distance){distance=roof;normal.set(0,1,0)}
  if(sx>0) {
    const bonnet=(end+.31*local.y-2.35)*.955;
    if(bonnet>distance){distance=bonnet;normal.set(1,.31,bevel).normalize()}
    const screen=(x+.868*local.y-2.853)*.755;
    if(screen>distance){distance=screen;normal.set(.755,.656,0)}
  }
  if(distance>=radius)return false;
  at.addScaledVector(normal.transformDirection(transform),radius-distance);
  return true;
}

function groundContact(p,contact) {
  const {at,prior,radius}=p;
  // Sweep a short cylinder for each link. Keep a little clearance below
  // its equator so a sloping road doesn't get mistaken for a vertical wall.
  const dx=at.x-prior.x,dz=at.z-prior.z;
  p.wall=false;
  if(dx*dx+dz*dz>1e-9) {
    previous.copy(prior);
    previous.y=Math.max(previous.y,p.ground+radius);
    shape.radius=radius;
    shape.foot=-radius*.37;shape.head=radius*.91;
    // The pedestrian solver normally sweeps an adult's torso. A ball of
    // the foot can be smaller than its stride. Keep each test shorter
    // than this joint's radius, even against a single triangle.
    const count=Math.ceil(Math.hypot(dx,dz)/radius);
    for(let i=0;i<count;i++)contact.move(previous,dx/count,dz/count,shape);
    p.wall=Math.hypot(previous.x-at.x,previous.z-at.z)>.0001;
    at.x=previous.x;at.z=previous.z;
  }
  contact.focus(at.x,at.z);
  const floor=contact.down(at.x,at.z,p.ground,BODY.rise,BODY.drop);
  if(!floor||floor.normal.y<.58) {
    at.x=prior.x;at.z=prior.z;
    p.wall=true;
  } else {
    p.ground=floor.position.y;
    p.surface.copy(floor.normal);
  }
  if(at.y<p.ground+radius)at.y=p.ground+radius;
}

function integrate(fall,contact,dt,alpha) {
  const {vehicle,previous,particles,joints,links}=fall;
  const centre=point.lerpVectors(previous.at,vehicle.at,alpha);
  frame(transform,centre.x,centre.z,centre.y,mix(previous.heading,vehicle.heading,alpha),
    mix(previous.pitch,vehicle.pitch,alpha),mix(previous.roll,vehicle.roll,alpha));
  inverse.copy(transform).invert();
  const near=centre.distanceToSquared(joints.pelvis.at)<16;
  const drag=Math.exp(-BODY.air*dt);
  let available=0,energy=0,carried=false;
  for(const p of particles) {
    p.prior.copy(p.at);
    p.velocity.multiplyScalar(drag);
    p.velocity.y-=BODY.gravity*dt;
    if(fall.crawl) {
      // A conscious person can pull with their elbows while lying low.
      // Drive velocities only. The same hinges, walls and ground probes
      // still constrain every link, including a hand braced on a kerb.
      const arm=p===joints.hand_r||p===joints.lowerarm_r?1:
        p===joints.hand_l||p===joints.lowerarm_l?-1:0;
      const effort=fall.crawl.pace+arm*.51*Math.cos(fall.age*12.4);
      const fraction=1-Math.exp(-dt*23);
      p.velocity.x+=(push.x*effort-p.velocity.x)*fraction;
      p.velocity.z+=(push.z*effort-p.velocity.z)*fraction;
    }
    available+=p.velocity.lengthSq()/p.mass;
    p.down=Math.max(0,-p.velocity.dot(p.surface));
    p.at.addScaledVector(p.velocity,dt);
  }
  for(let i=0;i<BODY.passes;i++) {
    bendKnees(fall);
    constrain(links);
    for(const p of particles) {
      if(near&&carContact(p))carried=true;
      if(i===BODY.passes-1)groundContact(p,contact);
      else {
        const {surface,at,prior}=p;
        // During constraint passes use the previous support *plane*.
        // Reusing its world height would leave a descending body floating.
        const drop=((at.x-prior.x)*surface.x+(at.z-prior.z)*surface.z)/surface.y;
        at.y=Math.max(at.y,p.ground+p.radius-drop);
      }
    }
  }
  let peak=0;
  centroid.set(0,0,0);
  for(const p of particles) {
    const {velocity,at,prior,radius,ground}=p;
    velocity.subVectors(at,prior).multiplyScalar(1/dt);
    velocity.clampLength(0,Math.max(7.5,fall.speed*1.55));
    if(p.wall)velocity.multiplyScalar(.73);
    if(at.y<=ground+radius+.0004) {
      // Stop the *normal* component, preserving the downhill component
      // until dry friction has absorbed it. Zeroing world Y on a descent
      // leaves the body airborne for most of the following frame.
      const impact=Math.max(p.down,-velocity.dot(p.surface));
      velocity.projectOnPlane(p.surface);
      const friction=BODY.friction*(BODY.gravity*p.surface.y*dt+.35*impact);
      velocity.multiplyScalar(Math.max(0,1-friction/Math.max(.001,velocity.length())));
      if(impact>.71)velocity.addScaledVector(p.surface,BODY.bounce*impact);
    }
    energy+=velocity.lengthSq()/p.mass;
    centroid.addScaledVector(velocity,1/p.mass);
  }
  // Constraint projection must not manufacture kinetic energy. Only a
  // moving chassis can add it. Damp internal motion around the centre of
  // mass separately so angular jitter dies without erasing forward carry.
  centroid.multiplyScalar(1/fall.weight);
  if(carried)available=Math.max(available,fall.weight*vehicle.speed**2);
  const budget=energy>available?Math.sqrt(available/energy):1;
  const damping=1-Math.exp(-(fall.landed?6.8:1.2)*dt);
  for(const p of particles) {
    p.velocity.lerp(centroid,damping).multiplyScalar(budget);
    peak=Math.max(peak,p.velocity.lengthSq());
  }
  const low=joints.pelvis.at.y-joints.pelvis.ground<.241;
  fall.quiet=low&&peak<BODY.quiet**2?fall.quiet+dt:0;
  fall.settled=!fall.crawl&&fall.quiet>TIME.sleep;
  return low;
}

function underCab(vehicle,at) {
  local.copy(at).applyMatrix4(vehicle.contact.inverse);
  // A shell is hollow. A vertical cylinder can miss every face when
  // its centre is between the wheels and its top is below the roof.
  return Math.abs(local.y)<1&&Math.abs(local.x)<BUMPER.end+.317&&Math.abs(local.z)<BUMPER.width+.317;
}

function wayOut(fall,contact,at) {
  const {vehicle}=fall;
  if(!underCab(vehicle,at)||Math.abs(vehicle.speed)>.03)return;
  const {x,z}=local;
  const sx=Math.sign(x)||1,sz=Math.sign(z)||1;
  const end=BUMPER.end+.706,lane=BUMPER.width+.74;
  const paths=[[sx*end,clamp(z,-.43,.43)],[-sx*end,clamp(z,-.43,.43)]];
  const flank=[x,sz*lane];
  if(Math.abs(z)>.67&&(Math.abs(x)<.79||Math.abs(x)>1.82))paths.unshift(flank);
  else paths.push(flank);
  const c=Math.cos(vehicle.heading),s=Math.sin(vehicle.heading);
  const enabled=vehicle.contact.enabled;
  vehicle.contact.enabled=false;
  try {
    for(const [u,w] of paths) {
      exit.set(vehicle.at.x+c*u-s*w,at.y,vehicle.at.z+s*u+c*w);
      const floor=contact.ground(exit.x,exit.z,at.y,.53,.62);
      if(floor==null)continue;
      exit.y=floor;
      if(contact.overlap(exit)||!contact.clear(at,exit.x-at.x,exit.z-at.z,LOW))continue;
      fall.crawl={to:exit.clone(),began:fall.age,pace:0};
      fall.quiet=0;fall.settled=false;
      return;
    }
  } finally {vehicle.contact.enabled=enabled}
}

function roomToStand(fall,contact,at) {
  // Try the pelvis first, then a hand or knee's reach. An obstructed
  // character stays low until there is an actual place to put their feet.
  for(let i=0;i<=16;i++) {
    const radius=i===0?0:i<=8?.362:.719;
    const heading=i*TAU/8;
    probe.copy(at);
    const dx=radius*Math.cos(heading),dz=radius*Math.sin(heading);
    if(i&&!contact.move(probe,dx,dz))continue;
    const floor=contact.ground(probe.x,probe.z,at.y,.365,.465);
    if(floor==null)continue;
    probe.y=floor;
    if(underCab(fall.vehicle,probe)||contact.overlap(probe))continue;
    fall.stand.copy(probe);
    return true;
  }
  return false;
}

export function advanceFall(member,contact,dt,time,onLand) {
  const {fall,at}=member;
  const {vehicle,previous,joints}=fall;
  const elapsed=clamp(time-fall.time,0,dt);
  if(!elapsed)return false;
  fall.time=time;fall.age+=elapsed;
  if(fall.crawl) {
    push.subVectors(fall.crawl.to,at);push.y=0;
    if(push.lengthSq()<.084||Math.abs(vehicle.speed)>.03||fall.age-fall.crawl.began>6)fall.crawl=null;
    else {
      push.normalize();
      fall.crawl.pace=1.067+.27*Math.cos(fall.age*12.4);
    }
  }
  // Wake settled links when the car rolls back. No second report, damage
  // or sound is generated by an overlap with a prone person.
  if(fall.settled&&vehicle.at.distanceToSquared(previous.at)>1e-7&&at.distanceToSquared(vehicle.at)<13&&
      fall.particles.some(p=>{const local=point.copy(p.at).applyMatrix4(vehicle.contact.inverse);return Math.abs(local.x)<BUMPER.end+p.radius&&Math.abs(local.z)<BUMPER.width+p.radius})) {
    fall.quiet=0;fall.settled=false;fall.up=0;
  }
  if(!fall.settled) {
    const enabled=vehicle.contact.enabled;
    vehicle.contact.enabled=false;
    const steps=Math.ceil(elapsed/TIME.step);
    try {
      for(let i=1;i<=steps;i++) {
        const ground=integrate(fall,contact,elapsed/steps,i/steps);
        if(ground&&!fall.landed) {
          fall.landed=true;
          onLand?.(joints.pelvis.at,fall.speed);
        }
      }
    } finally {vehicle.contact.enabled=enabled}
    at.copy(joints.pelvis.at);at.y=joints.pelvis.ground;
  }
  previous.at.copy(vehicle.at);previous.heading=vehicle.heading;
  previous.pitch=vehicle.pitch;previous.roll=vehicle.roll;
  if(!fall.settled||!member.hp)return false;
  fall.rest+=elapsed;
  if(fall.rest<fall.wait)return false;
  if(!fall.up) {
    if(!roomToStand(fall,contact,at)) {
      wayOut(fall,contact,at);
      return false;
    }
    fall.kneel.copy(at);
    // Recover in the closest upright orientation. Keeping the yaw from
    // before impact makes a person unwind a half turn on the way up.
    orientation(joints,attitude).multiply(fall.bias);
    member.yaw=Math.PI/2-2*Math.atan2(attitude.y,attitude.w);
  }
  fall.up=clamp(fall.up+elapsed/TIME.rise);
  at.lerpVectors(fall.kneel,fall.stand,smooth(fall.up,0,.48));
  return fall.up===1;
}
