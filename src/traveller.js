import {BODY} from './hull.js';
import {Vector3} from 'three';
import {angleGap,clamp,DEG,ease,mix,smooth} from './field.js';

const STEP={normal:1.565,sprint:4.93,launch:4.145,gravity:11.7};
const TIDE={immersion:1.255,start:1.068,leave:.919,lip:.047,idle:.91,sprint:1.93};
const RESET={rings:14,points:16,stride:.304,roof:1.74,near:.082,skin:.002};
const VIEW={boom:3.385,min:1.67,max:6.16,shoulder:.328,focus:1.286,eye:1.632,
  horizon:-7,portrait:-3,pitchMin:-73,pitchMax:64,speed:126};
const EPS=.00001;
// A walking step may clear a kerb. A jump cannot add another step on
// top of its ballistic apex or pass sideways through handrails.
const LANDING={tolerance:.001,airChecks:4,groundChecks:24};
const AIRBORNE=Object.freeze({...BODY,foot:.047});
const forward=new Vector3(),side=new Vector3(),pivot=new Vector3(),target=new Vector3();
const ahead=new Vector3(),look=new Vector3(),goal=new Vector3();
const swimOrigin=new Vector3(),up=new Vector3(0,1,0);

export class Traveller {
  constructor(contact) {
    this.contact=contact;
    this.pos=new Vector3();this.vel=new Vector3();
    this.pace=0;this.grounded=true;this.air=0;
    this.yaw=0;this.gaze=0;this.wet=false;this.still=0;
    this.touch='Grit';this.floor='';this.yLook=0;this.zoom=0;
    this.distance=this.radius=VIEW.boom;
    this.roomLimit=VIEW.max;this.inspect=false;
    this.anchor=new Vector3();this.stride=0;
    this.depth=0;this.swimming=false;this.wasRescued=false;this.lastDry=new Vector3();
  }
  arrive(at,options={}) {
    const [x,z,yaw,y]=at;
    this.pos.set(x,y,z);
    this.yaw=this.direction=yaw*DEG;
    this.pitch=clamp(options.pitch??VIEW.horizon,VIEW.pitchMin,VIEW.pitchMax)*DEG;
    this.first=!!options.firstPerson;
    this.inspect=false;this.zoom=0;this.gaze=0;this.still=0;
    this.vel.set(0,0,0);this.pace=this.air=this.stride=this.landed=0;
    this.wasRescued=false;this.depth=0;this.swimming=false;this.wet=false;this.floor='';
    const floor=this.terrain(.62,1.6);
    if(floor!=null)this.pos.y=floor;
    if(options.safeAt) {
      const unsafe=floor==null||this.obstructed();
      if(unsafe&&!this.safeStep()) {
        const [px,pz,heading,py]=options.safeAt;
        this.pos.set(px,py,pz);
        this.direction=this.yaw=heading*DEG;
        this.pos.y=this.terrain(.65,1.75)??py;
      }
      this.wasRescued=unsafe||this.pos.y>y+.91;
    }
    // Take a second sample at the corrected height before the first frame
    // or the automatic save. Ground checks originally ran at the stale y.
    const corrected=this.terrain(.138,1.61);
    if(corrected!=null)this.pos.y=corrected;
    this.lastDry.copy(this.pos);
    this.grounded=true;this.anchor.copy(this.pos);
    this.yLook=this.pos.y;
    this.heading=this.direction;this.tilt=this.pitch;
  }
  obstructed() {
    const {contact,pos}=this;
    if(contact.overlap(pos))return true;
    swimOrigin.copy(pos);swimOrigin.y+=.105;
    return !!contact.cast(swimOrigin,up,RESET.roof-.105);
  }
  safeStep() {
    // A saved point from an earlier map can be inside a new rail or door.
    // Probe outwards on the same floor before falling back to the landmark.
    const {x,y,z}=this.pos;
    // Upholstery and sloped moulding can touch a saved coat by a few
    // millimetres. Resolve that contact on the original deck before
    // trying a full stride. Stop if the normals oppose in a narrow gap.
    for(let pass=0;pass<4;pass++) {
      const wall=this.contact.overlap(this.pos);
      if(!wall||wall.overlap>RESET.near)break;
      const offset=wall.overlap+RESET.skin;
      this.pos.x+=offset*wall.nx;this.pos.z+=offset*wall.nz;
      if(Math.hypot(this.pos.x-x,this.pos.z-z)>RESET.near)break;
      const ground=this.terrain(.14,.14);
      if(ground==null||Math.abs(ground-y)>RESET.near)break;
      this.pos.y=ground;
      if(!this.obstructed())return true;
    }
    for(let ring=1;ring<=RESET.rings;ring++) {
      const distance=ring*RESET.stride;
      for(let i=0;i<RESET.points;i++) {
        const angle=i*Math.PI*2/RESET.points;
        this.pos.set(x+distance*Math.cos(angle),y,z+distance*Math.sin(angle));
        const ground=this.terrain(.56,1.65);
        if(ground==null||Math.abs(ground-y)>1.65)continue;
        this.pos.y=ground;
        if(!this.obstructed())return true;
      }
    }
    return false;
  }
  terrain(rise,drop) {
    const {x,y,z}=this.pos;
    const floor=this.contact.supportAt(x,z,y,rise,drop);
    const water=this.contact.water(x,z);
    const prior=this.swimming;
    this.depth=0;this.wet=this.swimming=false;
    if(floor!=null) {
      this.floor=this.contact.lastGround.name;
      this.touch=this.contact.lastGround.slot;
    }
    if(water==null||y>water+drop||floor!=null&&floor>=water-TIDE.lip)return floor;
    // The launch chamber, underpass and valve gallery can lie below a
    // lake's footprint. A solid ceiling isolates them from the surface.
    if(y<water-RESET.roof) {
      // The lift opening in the launch network deliberately has no roof.
      // Its floor is nevertheless dry and well below the open lake tiles.
      if(/^(ServiceTunnel|TransferDisc|LowerPlate|FloorKey|BayWall|ChamberGate|FieldHatch|LowerRail|Ducts)/.test(this.floor)
        &&(floor!=null||y< -12&&x>520&&z>263))return floor;
      swimOrigin.set(x,Math.max(y,floor??y)+.29,z);
      const cover=this.contact.cast(swimOrigin,up,water-swimOrigin.y);
      if(cover&&/^(ServiceTunnel|LowerPlate|LowerRing|BayWall|WeirArch|WeirHouse|BlueLanding|BellmouthVault)/.test(cover.name))return floor;
    }
    const depth=floor==null?TIDE.immersion:Math.min(TIDE.immersion,water-floor);
    const support=water-depth;
    if(support<=y-drop)return floor;
    this.depth=depth;
    this.wet=y<=water+.145||support>y;
    this.swimming=this.wet&&depth>(prior?TIDE.leave:TIDE.start)&&y<=support+.22;
    if(floor==null||support>floor+.001) {
      this.floor=this.contact.wetHit.name;
      this.touch=this.contact.slots[this.contact.wetHit.slot];
    }
    return support;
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
    let speed=(input.fast?STEP.sprint*(this.runningBoots&&!this.wet?1.08:1):STEP.normal)*weight;
    if(this.swimming)speed=(input.fast?TIDE.sprint:TIDE.idle)*weight;
    else if(this.wet)speed*=mix(1,.51,smooth(this.depth,.08,1));
    if(input.focus)speed=Math.min(speed,1);
    const control=this.grounded?(weight>.015?13:20):4.2;
    vel.x=ease(vel.x,Math.cos(angle)*speed,control,dt);
    vel.z=ease(vel.z,Math.sin(angle)*speed,control,dt);
    const lastX=pos.x,lastZ=pos.z;
    if(!locked&&(Math.abs(vel.x)>EPS||Math.abs(vel.z)>EPS))this.contact.move(pos,vel.x*dt,vel.z*dt,this.grounded?BODY:AIRBORNE);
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
  settleRim() {
    // A narrow slot between two lips cannot contain a full body. If both
    // normals keep pushing in opposite directions, put a foot on the rim.
    const {pos,contact}=this;
    const {x,y,z}=pos;
    const count=16;
    for(let i=0;i<count;i++) {
      const angle=i*Math.PI*2/count;
      const px=x+Math.cos(angle)*(BODY.radius+.028);
      const pz=z+Math.sin(angle)*(BODY.radius+.028);
      const floor=contact.ground(px,pz,y,.486,.01);
      if(floor==null||floor<y+BODY.foot)continue;
      pos.set(px,floor,pz);
      if(!this.obstructed()) {
        this.floor=contact.lastGround.name;
        this.touch=contact.lastGround.slot;
        return;
      }
    }
    pos.copy(this.anchor);
    this.vel.set(0,0,0);
  }
  fall(dt) {
    const {pos,vel}=this;
    const h=this.terrain(this.grounded?.409:.085,Math.max(.53,.18-vel.y*dt));
    if(this.grounded&&h!==null&&h>=pos.y-.386) {
      pos.y=h;vel.y=0;
      this.anchor.copy(pos);
      if(!this.wet)this.lastDry.copy(pos);
      return;
    }
    this.grounded=false;
    vel.y=Math.max(-29,vel.y-STEP.gravity*dt);
    if(vel.y>0&&this.contact.ceiling(pos,vel.y*dt))vel.y=0;
    pos.y+=vel.y*dt;
    if(vel.y<0) {
      // A drop next to a ledge may bring the lower leg into a face even
      // with no XZ motion. Resolve the new contact before saving an anchor.
      const level=pos.y;
      if(h!=null)pos.y=Math.max(level,h);
      const checks=h!==null&&level<=h?LANDING.groundChecks:LANDING.airChecks;
      for(let i=0;i<checks;i++){
        const wall=this.contact.overlap(pos);
        if(!wall||wall.overlap<LANDING.tolerance||wall.overlap>BODY.radius+BODY.skin)break;
        const shift=wall.overlap+BODY.skin;
        pos.x+=wall.nx*shift;
        pos.z+=wall.nz*shift;
      }
      pos.y=level;
    }
    if(h!==null&&pos.y<=h&&vel.y<=0) {
      if(vel.y< -2.9)this.landed=-vel.y;
      this.air=0;this.grounded=true;
      pos.y=h;vel.y=0;
      if((this.contact.overlap(pos)?.overlap??0)>LANDING.tolerance)this.settleRim();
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
    this.radius=ease(this.radius,Math.min(this.distance,this.roomLimit),11,dt);
  }
  compose(camera,dt,snap,vehicle,aiming=false) {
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
    const bob=this.grounded&&!this.swimming?.012*this.pace*Math.sin(this.stride*Math.PI*2/1.525):0;
    pivot.copy(this.pos);
    const distance=this.inspect?1.348:this.radius*(1+.16*narrow);
    // In the tall entrance bay show the full span and keep the traveller
    // clear of the clock. Fade gently into the walking lens on either side.
    const portico=this.inspect||this.first||vehicle?0:1-smooth(Math.hypot(this.pos.x-592,this.pos.z,this.pos.y-12.617),1.4,9.6);
    const shoulder=this.inspect?0:mix(VIEW.shoulder+portico*.337,.432,this.zoom)*(1-.61*narrow);
    let visible=!(this.first||aiming);
    if(!visible) {
      pivot.y=this.yLook+VIEW.eye+bob;
      camera.position.copy(pivot);
      look.copy(pivot).add(forward);
    } else {
      pivot.y=this.yLook+(this.swimming?1.563:this.inspect?1.496:VIEW.focus)+bob*.31;
      target.copy(pivot).addScaledVector(side,shoulder);
      goal.copy(target).addScaledVector(forward,-distance);
      const cone=Math.tan((69+14*narrow)*DEG*.5);
      const guard=camera.near*Math.sqrt(1+(1+aspect*aspect)*cone*cone)+.006;
      this.contact.arm(pivot,goal,guard);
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
    const standard=this.inspect?34:this.first?64:49.75+14*tight+8.6*portico;
    camera.fov=mix(standard+(this.inspect?8:14)*narrow+smooth(this.pace,2,4.61)*4.6,this.inspect?23.67:27.4,this.zoom);
    if(aiming)camera.fov=46+9*narrow;
    camera.up.set(0,1,0);
    camera.lookAt(look);
    if(vehicle?.camera)visible=vehicle.camera(camera,this,forward,side,visible);
    if(!vehicle) {
      // A low orbit in deep water must remain above the reflected plane.
      const surface=this.contact.water(camera.position.x,camera.position.z);
      if(surface!=null&&camera.position.y<surface+.115&&pivot.y>=surface) {
        camera.position.y=surface+.115;
        camera.lookAt(look.copy(camera.position).add(forward));
      }
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return visible;
  }
}
