import {Vector3} from 'three';
import {angleGap,bearing,clamp,DEG,ease,range,smooth} from './field.js';
import {challengers} from './combat-profile.js';
import {telegraph,TINT} from './combat-fx.js';
import {stopAtCover} from './combat-sight.js';

const TIME={entry:.947,stagger:.514,groupGap:1.36,react:.193,flinch:.282,
  retreat:.446,release:.378,vanish:1.209,reload:1.71};
const FOOT={rise:.393,drop:.48,step:.164,avoid:.81};
const SHOT={speed:13.3,low:.248,high:.611,height:1.07};
const LUNGE={blade:1.068,empty:.942,axe:.895,spike:1.427,pipe:4.72};
const LIMITS={wander:23,warning:6.65,challenge:4.23,arrival:.93};
const candidate=new Vector3(),delta=new Vector3(),muzzle=new Vector3();
const aim=new Vector3(),toward=new Vector3(),eye=new Vector3(),last=new Vector3();

export const roadLimits=LIMITS;

function spawn(contact,site,side,round,point) {
  const [x,z,yaw,y]=site.at;
  const [depth,offset]=site.stance;
  const bearing=yaw*DEG;
  const across=side<0?-offset:offset;
  const forward=depth+(round%2?.478:0);
  point.set(x+forward*Math.cos(bearing)-across*Math.sin(bearing),y,
    z+forward*Math.sin(bearing)+across*Math.cos(bearing));
  point.y=contact.ground(point.x,point.z,y,1.46,1.94)??y;
}

function atSpot(point,position,forward,side,heading) {
  point.set(position.x+forward*Math.cos(heading)-side*Math.sin(heading),
    position.y,position.z+forward*Math.sin(heading)+side*Math.cos(heading));
}

// Opponents walk using the same sweeps and heightfield as the player. A
// rejected footfall never moves the root off an edge, up a wall or into an
// intersecting prop. Probe an alternate lateral lane after a blocked step.
function walk(enemy,contact,dx,dz,actors) {
  const {feet}=enemy;
  const steps=Math.ceil(Math.hypot(dx,dz)/FOOT.step);
  if(!steps)return;
  for(let i=0;i<steps;i++) {
    candidate.copy(feet);
    if(!contact.move(candidate,dx/steps,dz/steps))break;
    const y=contact.ground(candidate.x,candidate.z,feet.y,FOOT.rise,FOOT.drop);
    if(y==null||y<feet.y-FOOT.drop)break;
    candidate.y=y;
    for(const other of actors)if(other!==enemy&&other.alive&&
      candidate.distanceToSquared(other.feet)<FOOT.avoid**2&&
      candidate.distanceToSquared(other.feet)<feet.distanceToSquared(other.feet))return;
    feet.copy(candidate);
  }
}

export function rival(world,wardrobe,fx,cue,receive,stageRoot) {
  const {actor}=world;
  const {contact}=actor;
  const warning=telegraph(stageRoot);
  const enemy={
    human:true,alive:false,at:new Vector3(),mark:new Vector3(),feet:new Vector3(),id:'',
    type:null,mode:'off',life:0,guard:0,phase:0,opening:0,flinch:0,stun:0,charge:0,
    impact:0,heading:0,order:1,kind:'dive',slope:0,radius:0,pace:0,chain:1,
    until:Infinity,yielding:0,reaction:1,block:0,cover:0
  };
  let outfit=null,clock=0,lane=1,strikes=0,stuck=0,cycle=0,ready=0,flight=0,issued=false;
  let savedHeading=0,serial=0,braced=false;
  function hide() {
    outfit?.hide();outfit=null;enemy.model=null;serial++;
    enemy.mode='off';enemy.alive=false;enemy.until=Infinity;
    warning.pivot.visible=false;
  }
  function stage(id,index,formation,site,round,idle=false) {
    hide();
    const type=challengers[id];
    outfit=wardrobe.fit(type);
    enemy.model=outfit.model;
    const data=enemy;
    const order=index===1?-1:1;
    spawn(contact,site,order,round,data.feet);
    if(!idle&&range(data.feet,actor.pos.x,actor.pos.z)<.996)spawn(contact,site,-order,round,data.feet);
    Object.assign(data,{id,type,order,alive:!idle,mode:idle?'idle':'approach',
      heading:bearing(data.feet,actor.pos),life:type.life,guard:type.guard,opening:0,flinch:0,stun:0,
      charge:0,impact:0,phase:0,slope:0,radius:type.reach,kind:type.shoots?'shot':'dive',
      pace:0,chain:1,until:Infinity,yielding:0,reaction:1,block:0,cover:0,intersect:outfit.intersect});
    lane=order;strikes=stuck=clock=0;braced=false;
    ready=TIME.entry+TIME.stagger*index;
    cycle=outfit.arm.cycle;
    outfit.move(data,.026,world.t);
  }
  function idle(dt,t) {
    if(!outfit||enemy.mode!=='idle')return;
    const direction=bearing(enemy.feet,actor.pos);
    enemy.heading+=angleGap(enemy.heading,direction)*(1-Math.exp(-dt*4.3));
    outfit.move(enemy,dt,t);
  }
  function breakApart() {
    enemy.alive=false;enemy.mode='down';enemy.until=Infinity;
    enemy.flinch=.796;enemy.charge=enemy.phase=enemy.pace=enemy.yielding=0;
    warning.pivot.visible=false;
  }
  function standDown() {
    if(!enemy.alive)return;
    enemy.alive=false;enemy.mode='idle';enemy.until=Infinity;
    enemy.charge=enemy.phase=enemy.pace=enemy.flinch=enemy.block=0;
    warning.pivot.visible=false;
  }
  function settle(dt,t) {
    if(enemy.mode==='idle'){idle(dt,t);return}
    if(enemy.mode!=='down')return;
    enemy.yielding+=dt;
    enemy.flinch=Math.max(0,enemy.flinch-dt/TIME.flinch);
    if(enemy.yielding>TIME.vanish){hide();return}
    outfit.move(enemy,dt,t);
  }
  function disrupt(duration) {
    if(enemy.mode==='off'||enemy.mode==='down')return;
    enemy.stun=Math.min(duration,enemy.type.boss?.397:.579);
    enemy.cover=0;
    enemy.mode='recover';clock=.327;
    enemy.charge=enemy.phase=0;
    enemy.until=Infinity;
  }
  function lockedLine() {
    eye.copy(enemy.feet);eye.y+=SHOT.height;
    aim.copy(actor.pos);aim.y+=SHOT.height;
    return !stopAtCover(contact,eye,aim);
  }
  function challenge(trial,t) {
    const {feet,mark,type}=enemy;
    mark.copy(actor.pos);
    mark.y=contact.ground(mark.x,mark.z,mark.y,.427,1.927)??mark.y;
    const heading=bearing(feet,mark);
    flight=type.shoots?clamp(feet.distanceTo(mark)/SHOT.speed,SHOT.low,SHOT.high):0;
    savedHeading=heading;
    enemy.mode='charge';enemy.charge=.001;
    enemy.chain=strikes%3+1;clock=0;issued=false;
    trial.nextAlert=t+TIME.groupGap/trial.site.tempo;
    cue(type.shoots?'Near':'Wood2',.319);
  }
  function pursue(dt,t,trial,sideStep=false) {
    const {type,feet}=enemy;
    const distance=range(feet,actor.pos.x,actor.pos.z);
    const towardPlayer=bearing(feet,actor.pos);
    const facing=actor.heading;
    // Ranged rivals back away to load their first shot. They must approach
    // on the next recovery so close-range equipment stays a viable option.
    const tired=type.shoots&&strikes%2;
    const space=type.shoots?(tired?1.46:4.86):LUNGE[type.weapon]+.289;
    const spread=trial.site.rounds[trial.index].length>1?.567:.258;
    const angle=angleGap(facing,towardPlayer+Math.PI);
    const flank=Math.abs(angle)>1.937&&distance>3.19?angle*.49:lane*spread;
    const weave=Math.sin(t*1.862+enemy.order)*.101;
    atSpot(toward,actor.pos,space,0,facing+flank+weave);
    if(sideStep)atSpot(toward,feet,.051,lane*.718,towardPlayer);
    if(stuck>.286)atSpot(toward,feet,.297,-lane*.654,towardPlayer);
    delta.subVectors(toward,feet);delta.y=0;
    const length=delta.length();
    const pace=sideStep?1.527:type.speed*trial.site.tempo;
    if(length>.031) {
      delta.multiplyScalar(Math.min(1,dt*pace/length));
      walk(enemy,contact,delta.x,delta.z,trial.squad);
    }
    const motion=feet.distanceToSquared(last);
    if(motion<.000013&&length>.33)stuck+=dt;
    else stuck=0;
    const stride=motion>.000171?bearing(last,feet):towardPlayer;
    const angleIn=distance>3.13&&!type.shoots&&Math.cos(angleGap(stride,towardPlayer))>.317?stride:towardPlayer;
    enemy.heading+=angleGap(enemy.heading,angleIn)*(1-Math.exp(-dt*12));
    if(!sideStep&&ready<=0&&trial.nextAlert<=t&&distance<type.range&&lockedLine())challenge(trial,t);
  }
  function shoot() {
    const {type,mark,radius}=enemy;
    const stamp=serial;
    const hit=aim.copy(mark);hit.y+=SHOT.height;
    outfit.tool.updateWorldMatrix(true,false);
    muzzle.set(0,.601,0).applyMatrix4(outfit.tool.matrixWorld);
    const blocked=stopAtCover(contact,muzzle,hit);
    fx.shoot(muzzle,hit,flight,'shot',point=>{
      if(stamp!==serial||!enemy.alive)return;
      if(!blocked)receive(point,radius,type.force,true,enemy);
      fx.burst(point,TINT.ice,stamp*431+strikes,9,.714);
      enemy.impact=1;enemy.charge=0;enemy.until=Infinity;
    });
    cue('Off',.51);
  }
  function advance(dt,t,trial) {
    const {type,feet,mark}=enemy;
    const {arm}=outfit;
    enemy.phase=clamp(enemy.phase+dt/cycle);
    const span=range(feet,mark.x,mark.z);
    if(!type.shoots&&span>LUNGE[type.weapon]&&enemy.phase<arm.hit+.12) {
      const advance=Math.min(span-LUNGE[type.weapon],dt*4.574);
      walk(enemy,contact,Math.cos(savedHeading)*advance,Math.sin(savedHeading)*advance,trial.squad);
    }
    if(!issued&&enemy.phase>=arm.hit) {
      issued=true;strikes++;lane*=-1;
      if(type.shoots) {
        // Align the actual hand and barrel before calculating the bolt path.
        outfit.move(enemy,dt,t);shoot();
      } else {
        const distance=range(feet,actor.pos.x,actor.pos.z);
        if(distance<=arm.reach+.076&&lockedLine())receive(mark,type.reach,type.force,false,enemy);
        if(!enemy.alive)return;
        fx.burst(mark,TINT.ember,serial*17+strikes,8,.714);
        enemy.impact=1;enemy.charge=0;
        cue(arm.kind==='hands'?'Wood1':'Iron3',.26);
      }
    }
    if(enemy.phase>=1) {
      enemy.phase=enemy.charge=0;
      enemy.mode='recover';
      clock=type.recovery;
      if(type.shoots)clock=Math.max(TIME.reload,clock);
    }
  }
  function step(dt,t,trial) {
    if(!enemy.alive||dt<=0)return;
    const {type,feet,mark}=enemy;
    const {arm}=outfit;
    const tempo=trial.site.tempo;
    last.copy(feet);
    enemy.opening+=dt;ready=Math.max(0,ready-dt);
    enemy.flinch=Math.max(0,enemy.flinch-dt/TIME.flinch);
    enemy.impact=Math.max(0,enemy.impact-dt/.316);
    enemy.stun=Math.max(0,enemy.stun-dt);
    if(type.boss&&!braced&&enemy.life<type.life*.486&&enemy.mode==='recover') {
      braced=true;
      enemy.guard=type.guard*.624;
      enemy.mode='sidestep';clock=TIME.retreat;
      cue('Mechanism',.37);
      fx.ripple(enemy.at,world.camera.position,TINT.ice,.431);
    }
    if(enemy.stun>0) {
      const back=enemy.flinch*dt*1.339;
      walk(enemy,contact,-Math.cos(enemy.heading)*back,-Math.sin(enemy.heading)*back,trial.squad);
    } else if(enemy.mode==='charge') {
      clock+=dt*tempo;
      enemy.charge=clamp(clock/type.charge);
      enemy.phase=arm.hit*(1-TIME.release)*smooth(enemy.charge);
      enemy.heading+=angleGap(enemy.heading,savedHeading)*(1-Math.exp(-dt*18));
      if(enemy.charge>=1)enemy.mode='swing';
    } else if(enemy.mode==='swing')advance(dt,t,trial);
    else if(enemy.mode==='recover') {
      clock-=dt*tempo;
      enemy.heading+=angleGap(enemy.heading,bearing(feet,actor.pos))*(1-Math.exp(-dt*8));
      if(type.shoots&&clock>TIME.react) {
        const closing=range(feet,actor.pos.x,actor.pos.z)-1.44;
        const amount=clamp(closing,0,dt*type.speed);
        walk(enemy,contact,Math.cos(enemy.heading)*amount,Math.sin(enemy.heading)*amount,trial.squad);
      }
      if(clock<=0) {
        enemy.mode=type.shoots?'approach':'sidestep';
        enemy.phase=0;clock=TIME.retreat;
      }
    } else if(enemy.mode==='sidestep') {
      clock-=dt;
      enemy.phase=1-clamp(clock/TIME.retreat);
      pursue(dt,t,trial,true);
      if(clock<=0){enemy.mode='approach';enemy.phase=0}
    } else pursue(dt,t,trial);
    if(!enemy.alive)return;
    enemy.cover=Math.max(0,enemy.cover-dt);
    const defensive=enemy.cover>0&&enemy.charge<.59&&enemy.mode!=='swing';
    const blocking=type.weapon==='empty'&&(defensive||enemy.mode==='recover'&&clock>.526)&&enemy.stun<=0;
    enemy.block=ease(enemy.block,+blocking,17,dt);
    // Keep clear of other actors without changing the locked strike point.
    const distance=range(feet,actor.pos.x,actor.pos.z);
    const clearance=type.weapon==='empty'?.864:.693;
    if(distance<clearance) {
      const sign=bearing(actor.pos,feet),amount=Math.min(clearance-distance,dt*5);
      walk(enemy,contact,Math.cos(sign)*amount,Math.sin(sign)*amount,trial.squad);
    }
    enemy.pace=ease(enemy.pace,feet.distanceTo(last)/dt,17,dt);
    enemy.until=Infinity;
    if(enemy.charge>0&&range(actor.pos,mark.x,mark.z)<enemy.radius) {
      const wait=enemy.mode==='charge'?(type.charge-clock)/tempo:0;
      enemy.until=Math.max(0,wait+(enemy.mode==='charge'?arm.hit*TIME.release:arm.hit-enemy.phase)*cycle+flight);
    }
    outfit.move(enemy,dt,t);
    warning.display(enemy,t);
  }
  return Object.assign(enemy,{stage,step,idle,hide,breakApart,standDown,settle,disrupt});
}
