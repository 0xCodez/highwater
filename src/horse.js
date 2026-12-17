import * as THREE from 'three';
import {TAU,DEG,clamp,mix,smooth,ease,angleGap,range,vec,color} from './field.js';
import {Forge} from './kit.js';
import {posing} from './pose.js';
import {notice} from './ui.js';
import {button,keycap} from './ui.js';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const NAMES=['Barrel','Poll','Tail','FrontUpper','FrontLower','FrontShoe','BackUpper','BackLower','BackShoe'];
const MOTION={rise:1.045,hopOff:.748,walk:2.32,trot:5.43,gallop:9.56,seat:.727,reach:2.86,call:3.56};
const sine=Math.sin,cosine=Math.cos,up=V(0,1,0);
const ax=new THREE.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2);

function tack(surface) {
  const part=new Forge();
  const {strap,cord,brass,blue,patina,black}=surface;
  part.bead(blue,-.102,1.554,0,.472,.119,.394,24);
  part.bead(strap,-.103,1.635,0,.387,.101,.31,24);
  part.bead(cord,-.414,1.67,0,.117,.139,.337,20);
  part.bead(black,.211,1.665,0,.104,.111,.187,14);
  part.rod(brass,1.702,1.705,.008);
  for(const sign of [-1,1]) {
    part.bead(blue,-.103,1.423,sign*.341,.413,.217,.061,16);
    part.bead(strap,-.137,1.431,sign*.377,.34,.163,.049,14);
    part.bead(cord,-.52,1.29,sign*.36,.155,.214,.103,16);
    part.box(strap,-.538,1.328,sign*.44,.278,.179,.041);
    part.box(patina,-.537,1.353,sign*.466,.058,.051,.009);
    part.pipe(strap,V(.278,1.456,sign*.296),V(.277,1.116,sign*.39),.036);
    part.pipe(strap,V(.277,1.116,sign*.39),V(.25,.839,sign*.211),.035);
    part.pipe(black,V(-.098,1.63,sign*.266),V(.126,.852,sign*.462),.014);
    part.ring(brass,.126,.766,sign*.462,.079,.009);
    part.box(strap,.12,.692,sign*.462,.169,.017,.062);
    for(let i=0;i<8;++i)part.bead(brass,i*.072-.371,1.532,sign*.404,.0085);
  }
  const model=part.collect('Embossed saddle');
  return model;
}

function horseBody(world,inventory) {
  const {scene,scenery}=world;
  const root=new THREE.Group();root.name='Mallow';scene.add(root);
  const diagram=world.app.data.procession;
  const parts={};
  for(const label of NAMES) {
    const row=scenery.moving.get('HWTeam'+label)[0];
    const sample=row.models[0];
    const count=label.startsWith('Front')||label.startsWith('Back')?2:1;
    parts[label]=Array.from({length:count},()=>{
      const node=new THREE.Mesh(sample.geometry,sample.material);
      node.castShadow=true;node.receiveShadow=true;node.name='Mallow '+label;
      root.add(node);
      return node;
    });
  }
  const girth=tack(inventory);root.add(girth);
  const [body]=parts.Barrel,[head]=parts.Poll,[tail]=parts.Tail;
  const neck=vec(diagram.neck),dock=vec(diagram.dock);
  const joints=[];
  for(let i=0;i<4;++i) {
    const front=i<2,side=(i%2)*2-1;
    const upper=vec(front?diagram.shoulder:diagram.hip);
    const knee=vec(front?diagram.knee:diagram.hock);
    const shoe=vec(front?diagram.frontPastern:diagram.rearPastern);
    const piece=kind=>parts[(front?'Front':'Back')+kind][i%2];
    joints.push({front,side,upper,knee,shoe,first:piece('Upper'),second:piece('Lower'),toe:piece('Shoe'),
      a:upper.distanceTo(knee),b:knee.distanceTo(shoe),
      turnA:Math.atan2(knee.y-upper.y,knee.x-upper.x),turnB:Math.atan2(shoe.y-knee.y,shoe.x-knee.x)});
  }
  let cycle=0;
  function pose(at,yaw,dt,t,pace,slant=0,air=0) {
    root.position.copy(at);
    root.rotation.set(0,-yaw,slant,'YXZ');
    const active=smooth(pace,.032,1.35),gallop=smooth(pace,4.6,7.87);
    const period=mix(2.68,4.43,gallop);
    const contact=mix(.605,.401,gallop);
    cycle=(cycle+dt*pace/period)%1;
    const angle=cycle*TAU;
    const pulse=-active*(.024+.035*sine(2*angle-.79))+.038*gallop*sine(angle-.91);
    const breath=.007*sine(1.859*t);
    body.position.y=pulse;body.scale.set(1,1+breath,1+breath);
    girth.position.y=pulse;
    head.position.copy(neck);head.position.y+=pulse;
    tail.position.copy(dock);tail.position.y+=pulse;
    head.rotation.z=-.052+breath*3.16+.053*active*cosine(angle*2)+.056*gallop*Math.sin(angle);
    head.rotation.y=.063*Math.sin(t*1.21)/(1+active*3.6);
    tail.rotation.z=-active*.17;
    tail.rotation.x=.163*sine(t*1.684)+active*.092*sine(angle);
    joints.forEach((leg,index)=>{
      const {front,side,first,second,toe,upper,shoe,a,b}=leg;
      const channel=mix([.5,0,0,.5][index],[.493,.701,.021,.202][index],gallop);
      const phase=(cycle+channel)%1;
      const swing=clamp((phase-contact)/(1-contact));
      const extension=sine(Math.PI*swing)**2;
      const travel=(contact*.5-phase+smooth(swing))*active*period;
      const lift=(front?.258:.215)*active*extension*(1+.36*gallop)+.151*air;
      const tip=(front?.641:.435)*active*extension*(1-swing);
      const sx=shoe.x+travel-.19*sine(tip),sy=shoe.y+lift;
      const px=upper.x+travel*.428;
      const py=Math.min(upper.y+pulse,sy+Math.sqrt(Math.max(.013,(a+b-.0004)**2-(px-sx)**2)));
      const dist=clamp(Math.hypot(sx-px,sy-py),Math.abs(a-b)+.001,a+b-.00034);
      const dx=(sx-px)/dist,dy=(sy-py)/dist;
      const reach=(a*a-b*b+dist*dist)/(2*dist);
      const offset=Math.sqrt(Math.max(0,a*a-reach*reach))*(front?1:-1);
      const kx=px+dx*reach-dy*offset,ky=py+dy*reach+dx*offset;
      const z=side*(front?.172:.181);
      first.position.set(px,py,z);first.rotation.z=Math.atan2(ky-py,kx-px)-leg.turnA;
      second.position.set(kx,ky,z);second.rotation.z=Math.atan2(sy-ky,sx-kx)-leg.turnB;
      toe.position.set(sx,sy,z);toe.rotation.z=-tip;
    });
    return pulse;
  }
  return {root,pose};
}

export function riding(world,inventory) {
  const {actor,app,scenery,cast}=world;
  const horse=horseBody(world,inventory);
  const body=cast.lead.model;
  const rider=posing(cast.lead);
  const spine=body.getObjectByName('spine_01');
  const home=V(5.68,26.58,1.283);
  const location=home.clone();
  const cameraFocus=V(),cameraGoal=V(),travel=V(),seat=V(),stand=V();
  const candidate=V(),lastGood=home.clone(),upper=V(),track=V();
  const height=(p,rise=.49,drop=1.22)=>scenery.contact.ground(p.x,p.z,p.y,rise,drop);
  const resting=height(home);
  if(resting!=null)location.y=home.y=resting;
  let yaw=-.487,pace=0,state='still',elapsed=0,weight=0,pulse=0,turn=0,stride=0,phase=0,slope=0,fromYaw=0,savedDistance=0;
  const leadIcon=button('Call Mallow','horse',()=>world.act('horse'),'tool whistle');
  if(!world.small)leadIcon.append(keycap('Z'));
  app.hud.append(leadIcon);
  function outdoors(p) {
    if(p.y<.07||p.y>90)return false;
    const h=3.26;
    scenery.contact.focus(p.x,p.z);
    upper.copy(p);upper.y+=1.94;
    const roof=scenery.contact.cast(upper,up,h);
    if(roof&&roof.normal.y<-.52)return false;
    return !(p.x>483&&p.z>27&&p.z<122&&p.x<671) && !(p.z< -36&&p.z> -82&&p.y>46);
  }
  function floorPoint(base,heading,distance,max=1.06) {
    candidate.copy(base);
    candidate.x+=Math.cos(heading)*distance;candidate.z+=Math.sin(heading)*distance;
    const floor=height(candidate,max,max);
    if(floor===null)return false;
    candidate.y=floor;
    const ray=travel.subVectors(candidate,base);ray.y=0;
    const far=ray.length();ray.normalize();
    scenery.contact.focus(base.x,base.z);
    upper.copy(base);upper.y+=1.12;
    if(scenery.contact.cast(upper,ray,far+.345))return false;
    return outdoors(candidate);
  }
  const near=()=>state==='still'&&location.distanceTo(actor.pos)<MOTION.reach;
  function call() {
    if(state==='saddle')return dismount();
    if(state!=='still'||world.events.vehicle||world.events.locked||!actor.grounded)return;
    if(near())return mount();
    if(!outdoors(actor.pos))return notice('Find open ground to call Mallow.');
    for(const delta of [.344,-.378,.828,-.866,1.4,-1.42,2.648,-2.742]) {
      if(!floorPoint(actor.pos,actor.heading+delta,MOTION.call))continue;
      location.copy(candidate);yaw=Math.atan2(actor.pos.z-location.z,actor.pos.x-location.x);
      lastGood.copy(location);state='called';elapsed=0;pace=0;
      app.audio?.effect('Whistle',.25);
      return;
    }
    notice('There isn’t room here. Try an open road.');
  }
  function mount() {
    if(!near()||!actor.grounded||world.events.locked)return;
    world.combat?.release();
    actor.view(false);actor.inspect=false;
    savedDistance=actor.distance;
    stand.copy(actor.pos);fromYaw=actor.yaw;
    actor.vel.set(0,0,0);actor.pace=0;
    actor.direction=yaw;actor.pitch=-.159;
    state='on';elapsed=0;world.keys.clear();
    app.audio?.effect('Leather',.32);
  }
  function dismount() {
    if(state!=='saddle'||!actor.grounded)return;
    let found=false;
    for(const angle of [1.571,-1.571,1.154,-1.154,2.1,-2.1]) {
      if(!floorPoint(location,yaw+angle,1.096))continue;
      stand.copy(candidate);found=true;break;
    }
    if(!found)return notice('Ride into the open to dismount.');
    fromYaw=yaw;state='off';elapsed=0;
    world.keys.clear();actor.vel.set(0,0,0);actor.view(false);
    app.audio?.effect('Leather',.26);
  }
  function reset(atStable=false) {
    rider.release();
    if(atStable){location.copy(home);yaw=-.487;lastGood.copy(home);slope=phase=stride=0;}
    if(state!=='still')actor.distance=savedDistance||3.385;
    weight=pace=turn=elapsed=0;state='still';
  }
  function update(dt,t,input) {
    rider.release();elapsed+=dt;
    leadIcon.hidden=world.frozen||!!world.combat?.active||state!=='still'||!!world.events.vehicle||world.events.locked;
    const mounted=state==='saddle';
    const midway=state==='on'||state==='off';
    if(state==='called') {
      const travel=location.distanceTo(actor.pos);
      const target=Math.atan2(actor.pos.z-location.z,actor.pos.x-location.x);
      yaw+=angleGap(yaw,target)*(1-Math.exp(-dt*4.51));
      pace=ease(pace,travel>1.84?2.65:0,9,dt);
      candidate.copy(location);
      if(travel>1.84)scenery.contact.move(candidate,Math.cos(yaw)*dt*pace,Math.sin(yaw)*dt*pace);
      const ground=height(candidate);
      if(ground!=null) {location.copy(candidate);location.y=ground}
      if(elapsed>2.17||travel<1.87) {
        state='still';pace=0;
        yaw=actor.heading;
      }
    }
    if(midway) {
      const phase=clamp(elapsed/(state==='on'?MOTION.rise:MOTION.hopOff));
      weight=smooth(state==='on'?phase:1-phase);
      actor.yaw=fromYaw+angleGap(fromYaw,yaw)*weight;
      actor.pos.copy(stand).lerp(location,weight);actor.anchor.copy(actor.pos);
      actor.grounded=true;actor.air=actor.pace=0;pace=0;
      if(phase>=1) {
        if(state==='on') {
          state='saddle';elapsed=0;lastGood.copy(actor.pos);
          world.record('horse');
          notice(world.small?'Use the stick to ride and turn. Push further to gallop.':'WASD  Ride     Shift  Gallop');
        } else {
          state='still';actor.distance=savedDistance;weight=0;
          actor.anchor.copy(stand);world.store();
        }
      }
    } else if(mounted) {
      const forward=clamp(input.forward,-1,1);
      const wish=forward>0?forward*(input.fast?MOTION.gallop:input.stick&&forward<.67?MOTION.walk:MOTION.trot):forward*1.923;
      pace=ease(pace,wish,Math.abs(wish)<Math.abs(pace)?6.1:3.19,dt);
      turn=ease(turn,clamp(input.right,-1,1),9,dt);
      const manual=!!input.drag||Math.abs(input.horizontal)>.001;
      yaw+=turn*dt*mix(2.1,1.29,clamp(Math.abs(pace)/9.5));
      if(!manual&&!actor.first) {
        if(Math.abs(pace)>.7&&Math.abs(turn)<.03)yaw+=angleGap(yaw,actor.direction)*Math.min(1,dt*2.72);
        actor.direction+=angleGap(actor.direction,yaw)*Math.min(1,dt*(Math.abs(turn)>.03?9:2.1));
      } else if(actor.first) {
        if(Math.abs(turn)>.03)actor.direction=yaw;
        else yaw+=angleGap(yaw,actor.direction)*Math.min(1,dt*4.1);
      }
      actor.yaw=yaw;actor.pace=0;actor.gaze=0;actor.vel.x=actor.vel.z=0;
      const parts=Math.max(1,Math.ceil(dt/.016));
      const distance=dt*pace/parts;
      for(let i=0;i<parts;i++) {
        const dx=distance*Math.cos(yaw),dz=distance*Math.sin(yaw);
        candidate.copy(actor.pos);
        scenery.contact.move(candidate,dx,dz);
        const floor=height(candidate);
        let clear=floor!=null&&floor>-.13;
        if(!actor.grounded)clear=true;
        if(clear) {
          upper.copy(actor.pos);upper.y+=1.42;
          travel.set(dx,0,dz).normalize();
          clear=!scenery.contact.cast(upper,travel,Math.abs(distance)+.89);
        }
        if(!clear||candidate.distanceToSquared(actor.pos)<.00000001){pace*=.71;break}
        actor.pos.copy(candidate);
        actor.fall(dt/parts);
        if(actor.grounded)lastGood.copy(actor.pos);
      }
      if(!actor.grounded&&Math.abs(pace)<.26)actor.fall(dt);
      if(actor.pos.y<lastGood.y-1.31){actor.pos.copy(lastGood);actor.grounded=true;actor.air=actor.vel.y=0}
      location.copy(actor.pos);
      stride+=dt*Math.abs(pace);
      if(stride>mix(.74,1.115,clamp(Math.abs(pace)/9))) {
        stride=0;app.audio?.hoof(++phase,Math.abs(pace));
      }
    }
    horse.root.visible=location.distanceToSquared(actor.pos)<76*76;
    if(!horse.root.visible)return;
    track.copy(location);track.x+=Math.cos(yaw)*.686;track.z+=Math.sin(yaw)*.686;
    const front=height(track,.48,.59);
    slope=ease(slope,front==null?0:clamp(Math.atan2(front-location.y,.686),-.313,.313),8,dt);
    pulse=horse.pose(location,yaw,dt,t,Math.abs(pace),slope,Math.sin(Math.PI*actor.air));
  }
  function pose() {
    if(weight<=0||!body.visible)return;
    const hop=sine(Math.PI*weight);
    const active=clamp(Math.abs(pace)/MOTION.gallop);
    body.position.y+=(MOTION.seat+.076+1.36*pulse)*weight+hop*.164;
    body.position.x-=.107*weight*Math.cos(yaw);
    body.position.z-=.107*weight*Math.sin(yaw);
    rider.prepare();
    spine.rotateX(weight*(.117+.212*active));
    body.updateMatrixWorld(true);
    for(const sign of [-1,1]) {
      const left=sign>0;
      const transfer=left?hop*.439:0;
      rider.legs[left?1:0](sign*(.448+transfer),-.061+.08*active+transfer,.253-.154*active,weight,sign*.64,.04,1);
      const hand=left?rider.left:rider.right;
      hand(sign*.15,1.196-.127*active,.485+active*.077,weight,sign*.651,-1,-.4);
    }
  }
  function camera(view,player,forward,side,visible) {
    if(weight<.001)return visible;
    const speed=clamp(Math.abs(pace)/MOTION.gallop);
    cameraFocus.copy(player.pos);cameraFocus.y+=2.134+pulse*.62;
    if(player.first) {
      view.position.copy(cameraFocus);view.position.y+=.281;
      view.position.addScaledVector(forward,.14);upper.copy(view.position).add(forward);view.lookAt(upper);
      return false;
    }
    cameraGoal.copy(cameraFocus).addScaledVector(forward,-5.12-speed*1.57);
    cameraGoal.addScaledVector(side,.336*turn);cameraGoal.y+=.274+speed*.16;
    scenery.contact.arm(cameraFocus,cameraGoal);
    view.position.lerp(cameraGoal,weight);
    upper.copy(view.position).add(forward);view.lookAt(upper);
    view.fov=mix(view.fov,54.9+speed*6.32+8.07*clamp(1-view.aspect),weight);
    return cameraGoal.distanceTo(cameraFocus)>.554&&visible;
  }
  return {horse,location,update,pose,camera,call,near,mount,dismount,reset,
    get active(){return state==='saddle'||state==='on'||state==='off'},get mounted(){return state==='saddle'},
    get riding(){return state},get speed(){return Math.abs(pace)}};
}
