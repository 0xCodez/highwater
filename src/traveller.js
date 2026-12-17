import {Vector3} from 'three';
import {angleGap,clamp,DEG,ease,mix,range,smooth,vec} from './field.js';

const STEP={normal:1.565,sprint:4.93,launch:4.145,gravity:11.7,deep:.43,wet:.11};
const VIEW={boom:3.385,min:1.67,max:6.16,shoulder:.328,focus:1.286,eye:1.632,
  horizon:-7,portrait:-3,pitchMin:-73,pitchMax:64,speed:126};
const EPS=.00001;
const forward=new Vector3(),side=new Vector3(),pivot=new Vector3(),target=new Vector3();
const ahead=new Vector3(),look=new Vector3(),goal=new Vector3();
const wetFloor=new Set(['Lake','Brook']);

export class Traveller {
  constructor(contact) {
    this.contact=contact;
    this.pos=new Vector3();this.vel=new Vector3();
    this.pace=0;this.grounded=true;this.air=0;
    this.yaw=0;this.gaze=0;this.wet=false;this.still=0;
    this.touch='Grit';this.floor='';this.yLook=0;this.zoom=0;
    this.distance=this.radius=VIEW.boom;this.inspect=false;
    this.anchor=new Vector3();this.stride=0;
  }
  arrive(at,options={}) {
    const [x,z,yaw,y]=at;
    this.pos.set(x,y,z);
    this.yaw=this.direction=yaw*DEG;
    this.pitch=clamp(options.pitch??VIEW.horizon,VIEW.pitchMin,VIEW.pitchMax)*DEG;
    this.first=!!options.firstPerson;
    this.inspect=false;this.zoom=0;this.gaze=0;this.still=0;
    this.vel.set(0,0,0);this.pace=this.air=this.stride=0;
    const floor=this.terrain(.62,1.6);
    if(floor!=null)this.pos.y=floor;
    this.grounded=true;this.anchor.copy(this.pos);
    this.yLook=this.pos.y;
    this.heading=this.direction;this.tilt=this.pitch;
  }
  terrain(rise,drop) {
    const {x,y,z}=this.pos;
    const h=this.contact.ground(x,z,y,rise,drop);
    if(h!==null) {
      this.floor=this.contact.lastGround.name;
      this.touch=this.contact.lastGround.slot;
      this.wet=wetFloor.has(this.touch)||(range(this.pos,600,336)<150&&h<3.125&&h>1.55);
      if(this.wet&&h<3.146&&h>1.55)return Math.max(h,3.15-STEP.deep);
    }
    return h;
  }
  jump() {
    if(!this.grounded||this.contact.ceiling(this.pos,.21))return false;
    this.grounded=false;this.vel.y=STEP.launch*(this.wet?.76:1);this.air=.013;
    return true;
  }
  view(first) {
    this.first=first;this.inspect=false;this.direction=this.yaw;
    this.pitch=(first?-3:VIEW.horizon)*DEG;
  }
  portrait() {
    if(this.inspect)return this.view(false);
    this.first=false;this.inspect=true;
    this.direction=this.yaw+Math.PI+.29;
    this.pitch=VIEW.portrait*DEG;
  }
  pan(x,y) {
    this.direction+=x;
    this.pitch=clamp(this.pitch-y,VIEW.pitchMin*DEG,VIEW.pitchMax*DEG);
  }
  dolly(change) {this.distance=clamp(this.distance+change,VIEW.min,VIEW.max)}
  walk(input,dt,locked=false) {
    const {vel,pos}=this;
    const weight=locked?0:Math.min(1,Math.hypot(input.forward,input.right));
    if(weight>.015&&this.inspect)this.view(false);
    const angle=this.heading+Math.atan2(input.right,input.forward);
    let speed=(input.fast?STEP.sprint:STEP.normal)*weight;
    if(this.wet)speed*=.62;
    if(input.focus)speed=Math.min(speed,1);
    const control=this.grounded?(weight>.015?13:20):4.2;
    vel.x=ease(vel.x,Math.cos(angle)*speed,control,dt);
    vel.z=ease(vel.z,Math.sin(angle)*speed,control,dt);
    const lastX=pos.x,lastZ=pos.z;
    if(!locked&&(Math.abs(vel.x)>EPS||Math.abs(vel.z)>EPS))this.contact.move(pos,vel.x*dt,vel.z*dt);
    if(!locked)this.fall(dt);
    const pace=Math.hypot(pos.x-lastX,pos.z-lastZ)/Math.max(dt,EPS);
    this.pace=ease(this.pace,pace,29,dt);
    this.still=this.pace>.127?0:this.still+dt;
    if(this.grounded)this.stride+=pace*dt;
    if(!locked) {
      if(this.first||weight>.03)this.yaw+=angleGap(this.yaw,this.first?this.heading:angle)*(1-Math.exp(-dt*13.2));
      this.gaze=this.first||this.inspect?0:ease(this.gaze,clamp(-angleGap(this.yaw,this.heading),-.385,.385),4.5,dt);
    }
  }
  fall(dt) {
    const {pos,vel}=this;
    const h=this.terrain(this.grounded?.409:.085,Math.max(.53,.18-vel.y*dt));
    if(this.grounded&&h!==null&&h>=pos.y-.386) {
      pos.y=h;vel.y=0;
      this.anchor.copy(pos);
      return;
    }
    this.grounded=false;
    vel.y=Math.max(-29,vel.y-STEP.gravity*dt);
    if(vel.y>0&&this.contact.ceiling(pos,vel.y*dt))vel.y=0;
    pos.y+=vel.y*dt;
    if(h!==null&&pos.y<=h&&vel.y<=0) {
      if(vel.y< -2.9)this.landed=-vel.y;
      this.air=0;this.grounded=true;
      pos.y=h;vel.y=0;
      this.anchor.copy(pos);
    } else this.air=clamp(.5-.46*vel.y/STEP.launch,.03,.94);
    if(pos.y< -26||pos.y<this.anchor.y-12.5) {
      pos.copy(this.anchor);vel.set(0,0,0);
      this.air=0;this.grounded=true;
    }
  }
  steer(input,dt) {
    this.pan(input.horizontal*dt*VIEW.speed*DEG,input.vertical*dt*VIEW.speed*DEG*.725);
    this.heading+=angleGap(this.heading,this.direction)*(1-Math.exp(-dt*32));
    this.tilt=ease(this.tilt,this.pitch,26,dt);
    this.zoom=ease(this.zoom,+input.focus,13,dt);
    this.radius=ease(this.radius,this.distance,11,dt);
  }
  compose(camera,dt,snap,vehicle) {
    if(snap) {
      this.yLook=this.pos.y;
      this.heading=this.direction;this.tilt=this.pitch;
    } else this.yLook=ease(this.yLook,this.pos.y,this.grounded?17:32,dt);
    const {heading,tilt}=this;
    const cos=Math.cos(heading),sin=Math.sin(heading);
    forward.set(cos*Math.cos(tilt),Math.sin(tilt),sin*Math.cos(tilt));
    side.set(-sin,0,cos);
    const aspect=camera.aspect;
    const narrow=clamp((1.07-aspect)/.56);
    const bob=this.grounded?.012*this.pace*Math.sin(this.stride*Math.PI*2/1.525):0;
    pivot.copy(this.pos);
    const distance=this.inspect?1.348:this.radius*(1+.16*narrow);
    const shoulder=this.inspect?0:mix(VIEW.shoulder,.432,this.zoom)*(1-.61*narrow);
    let visible=!this.first;
    if(this.first) {
      pivot.y=this.yLook+VIEW.eye+bob;
      camera.position.copy(pivot);
      look.copy(pivot).add(forward);
    } else {
      pivot.y=this.yLook+(this.inspect?1.496:VIEW.focus)+bob*.31;
      target.copy(pivot).addScaledVector(side,shoulder);
      goal.copy(target).addScaledVector(forward,-distance);
      this.contact.arm(pivot,goal);
      const boom=goal.distanceTo(pivot);
      if(snap||this.lastBoom==null)this.lastBoom=boom;
      this.lastBoom=Math.min(boom,ease(this.lastBoom,boom,11.7,dt));
      camera.position.copy(pivot).lerp(goal,this.lastBoom/Math.max(.001,boom));
      if(this.lastBoom<.672) {
        visible=false;
        camera.position.copy(this.pos);
        camera.position.y=this.yLook+VIEW.eye;
      }
      look.copy(camera.position).add(forward);
    }
    const tight=this.first||this.inspect?0:1-smooth(this.lastBoom,1.1,2.79);
    const standard=this.inspect?34:this.first?64:49.75+14*tight;
    camera.fov=mix(standard+(this.inspect?8:14)*narrow+smooth(this.pace,2,4.61)*4.6,this.inspect?23.67:27.4,this.zoom);
    camera.up.set(0,1,0);
    camera.lookAt(look);
    if(vehicle?.camera)visible=vehicle.camera(camera,this,forward,side,visible);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return visible;
  }
}
