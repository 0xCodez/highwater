import {Quaternion,Vector3} from 'three';
import {angleGap,clamp,DEG,ease,mix,range,smooth} from './field.js';
import {posing} from './pose.js';
import {handRig} from './combat-grip.js';
import {HELM} from './marine-launch.js';
import {docks} from './marine-pier.js';

const up=new Vector3(0,1,0),facing=new Quaternion().setFromAxisAngle(up,Math.PI/2);
const EYELINE={pivot:.089,front:.14,sweep:76*DEG,deck:.177,grip:1.092,foot:.276};
const BOOM={near:4.4,far:10.7,scale:2.256,focus:.973,pierRadius:24};

export function pilot(world,boat,basis) {
  const {actor}=world;
  const lead=world.cast.lead,body=lead.model;
  const pose=posing(lead);
  const hands=[handRig(body,-1,pose.right),handRig(body,1,pose.left)];
  const feet=['foot_r','foot_l'].map(name=>body.getObjectByName(name));
  const saved=new Quaternion(),orient=new Quaternion(),sole=new Quaternion(),parent=new Quaternion();
  const anchor=new Vector3(),start=new Vector3(),wrist=new Vector3(),axis=new Vector3(),reach=new Vector3(0,0,1);
  const sight=new Vector3(),eye=new Vector3(),focus=new Vector3(),goal=new Vector3();
  const direction=new Vector3(),head=new Vector3();
  let active=false,boom=null,wasFirst=false,atWheel=0;
  function release(){
    if(!active)return;
    pose.release();
    body.quaternion.copy(saved);
    body.position.copy(anchor);
    active=false;
  }
  function reset() {
    release();atWheel=0;wasFirst=false;boom=null;
  }
  function begin() {
    reset();start.copy(actor.pos);
  }
  function seat(boarding,leaving) {
    const blend=smooth(boarding)*(1-smooth(leaving));
    const stride=Math.sin(Math.PI*blend);
    const direction=leaving?boat.moored:boat.origin;
    if(leaving)start.set(direction.at[0],direction.at[3],direction.at[1]);
    actor.pos.set(HELM.seat,EYELINE.deck,0).applyMatrix4(basis);
    actor.pos.lerpVectors(start,actor.pos,blend);
    actor.pos.y+=stride*.449;
    actor.yLook=actor.pos.y;
    actor.pace=stride*1.184;
    atWheel=smooth(blend,.48,1);
    if(actor.first!==wasFirst) {
      wasFirst=actor.first;boom=null;
      actor.pitch=actor.tilt=(actor.first?-16:-15)*DEG;
      actor.heading=actor.direction=boat.yaw;
    }
    if(actor.first) {
      actor.direction=boat.yaw+clamp(angleGap(boat.yaw,actor.direction),-EYELINE.sweep,EYELINE.sweep);
      actor.pitch=clamp(actor.pitch,-58*DEG,31*DEG);
    }
  }
  function camera(view,person,forward,side) {
    const narrow=clamp((1.17-view.aspect)/.69);
    const first=person.first&&atWheel>.86;
    if(!first) {
      // The camera follows the vessel's centre of mass, not its roll.
      focus.set(boat.x,BOOM.focus,boat.z);
      const tilt=clamp(person.tilt,-66*DEG,-3*DEG);
      const yaw=person.heading;
      direction.set(Math.cos(yaw)*Math.cos(tilt),Math.sin(tilt),Math.sin(yaw)*Math.cos(tilt));
      const radius=clamp(person.radius*BOOM.scale,BOOM.near,BOOM.far)*(1+narrow*.28);
      goal.copy(focus).addScaledVector(direction,-radius).addScaledVector(side,.308);
      person.contact.arm(focus,goal);
      const clear=goal.distanceTo(focus);
      let gap=clear;
      if(docks.some(dock=>range(boat,dock.x,dock.z)<BOOM.pierRadius)) {
        // Sweep the view of the stern too. A pier sign can clip the
        // lower part of the boat without crossing the central sightline.
        sight.copy(focus);sight.y-=.724;
        eye.copy(goal);eye.y-=.621;
        person.contact.arm(sight,eye);
        gap=Math.min(gap,sight.distanceTo(eye));
      }
      boom=boom===null?gap:Math.min(gap,ease(boom,gap,6,frameTime));
      if(boom>3.19) {
        view.position.copy(focus).lerp(goal,boom/clear);
        view.fov=mix(48.8+narrow*18+boat.power*4.17,32,person.zoom);
        view.lookAt(focus);
        return true;
      }
    }
    eye.set(HELM.seat+EYELINE.pivot,HELM.eye,0).applyMatrix4(basis);
    view.position.copy(eye).addScaledVector(forward,EYELINE.front);
    view.fov=mix(80+12*narrow,42,person.zoom);
    view.up.copy(up).transformDirection(basis).lerp(up,.63).normalize();
    view.lookAt(sight.copy(view.position).add(forward));
    // The lens is ahead of the face. Keep the actual sleeves and hands
    // attached to the wheel in both views.
    return true;
  }
  let frameTime=0;
  function after() {
    if(!body.visible||!atWheel)return;
    saved.copy(body.quaternion);anchor.copy(body.position);
    pose.prepare();active=true;
    orient.setFromRotationMatrix(basis).multiply(facing);
    body.quaternion.slerp(orient,atWheel);
    head.set(HELM.seat,HELM.root,0).applyMatrix4(basis);
    body.position.lerp(head,atWheel);
    body.updateMatrixWorld(true);
    for(let j=0;j<2;j++) {
      const sign=j?1:-1;
      // Bend the knees ahead of the seat. Restore each boot relative to
      // the deck after the two-link solve, so the toes stay on the boards.
      const foot=feet[j];
      foot.getWorldQuaternion(sole);
      pose.legs[j](sign*.166,EYELINE.foot-HELM.root,.457,atWheel,sign*.16,.08,1);
      foot.parent.getWorldQuaternion(parent);
      foot.quaternion.copy(parent.invert().multiply(sole));
      const angle=-sign*EYELINE.grip+boat.rudder*HELM.lock;
      const level=Math.cos(angle)*HELM.radius;
      const x=-HELM.radius*Math.sin(angle);
      const y=HELM.height+level*Math.cos(HELM.tilt)-HELM.root;
      const z=HELM.axle-level*Math.sin(HELM.tilt)-HELM.seat;
      if(atWheel<.96) {
        const solve=j?pose.left:pose.right;
        solve(x,y,z,atWheel,sign*.51,-1,-.32);
        continue;
      }
      axis.set(-sign*Math.cos(angle),-sign*Math.sin(angle)*Math.cos(HELM.tilt),
        sign*Math.sin(angle)*Math.sin(HELM.tilt));
      hands[j](wrist.set(x,y,z),axis,reach,.91,sign*.54,-1,-.32);
    }
    body.updateMatrixWorld(true);
  }
  return {release,begin,reset,camera,after,step(dt,boarding,leaving){
    frameTime=dt;
    seat(boarding,leaving);
  }};
}
