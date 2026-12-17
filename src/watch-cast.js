import {CylinderGeometry,Group,Mesh,MeshStandardMaterial,Vector3} from 'three';
import {Press} from './combat-cast.js';
import {boxing} from './combat-box.js';
import {fallenPose} from './motor-impact-pose.js';
import {smooth} from './field.js';
import {fistPoint} from './watch-targets.js';

export const MAX_RESIDENTS=4;
const DETAIL={near:6.8,mid:14.3,shadow:12.8,boxing:2.69,obscure:.47};
const target=new Vector3(),eye=new Vector3();
const line=new Vector3(),offset=new Vector3(),intercept=new Vector3();
const point=(x,y,z)=>new Vector3(x,y,z);

function fasten(rig,joint,item) {
  const bone=rig.model.getObjectByName(joint);
  const {skeleton,bindMatrix}=rig.body;
  item.matrixAutoUpdate=false;
  item.matrix.copy(skeleton.boneInverses[skeleton.bones.indexOf(bone)]).multiply(bindMatrix);
  item.matrixWorldNeedsUpdate=true;
  bone.add(item);
}

// Two small fittings, each pressed into a single draw. The double gold
// chevron on the watch coats and peaked caps also appears on the warrant.
function uniform() {
  const cap=new Press(),yoke=new Press();
  const band=(shade,y,wide,deep,height,flare=1)=>{
    const drum=new CylinderGeometry(flare,1,height,32).scale(wide,1,deep);
    cap.add(drum,shade,0,y,.058);
  };
  band('smoked',1.796,.121,.149,.126,1.058);
  band('pupil',1.737,.123,.152,.043);
  band('inlay',1.72,.124,.153,.006);
  band('inlay',1.756,.124,.153,.005);
  band('riverEye',1.858,.13,.159,.021,.921);
  band('inlay',1.851,.131,.16,.004);
  cap.bead('pupil',0,1.704,.162,.114,.014,.093,22);
  cap.bead('brass',0,1.703,.165,.111,.009,.093,22);
  for(const sign of [-1,1]){
    cap.bead('inlay',.124*sign,1.737,.06,.006,.009,.009,8);
    const top=point(.142*sign,1.512,.045);
    const front=point(.142*sign,1.456,.161);
    const chest=point(.113*sign,1.386,.205);
    yoke.pipe('pupil',top,front,.034,.034,8);
    yoke.pipe('pupil',front,chest,.034,.029,8);
    yoke.pipe('inlay',point(.142*sign,1.484,.164),point(.113*sign,1.405,.226),.008,.008,6);
    yoke.pipe('poppy',point(.08*sign,1.446,.184),point(0,1.369,.236),.021,.019,8);
    yoke.pipe('inlay',point(.08*sign,1.441,.203),point(0,1.364,.253),.004,.005,6);
    yoke.bead('inlay',.143*sign,1.465,.193,.011,.011,.008,8);
    for(let i=0;i<2;i++){
      const y=1.801+i*.021;
      cap.pipe('noon',point(.03*sign,y-.015,.208),point(0,y,.212),.005,.005,6);
      const h=1.298+i*.034;
      yoke.pipe('noon',point(.04*sign,h-.022,.256),point(0,h,.257),.008,.008,6);
    }
  }
  yoke.bead('brass',0,1.304,.232,.071,.083,.017,14);
  yoke.bead('riverEye',0,1.304,.242,.061,.074,.012,14);
  const cloth=new MeshStandardMaterial({vertexColors:true,roughness:.568,metalness:.185});
  const hat=new Mesh(cap.finish(),cloth),badge=new Mesh(yoke.finish(),cloth);
  hat.name='Tide cap';badge.name='Double chevron';
  return {hat,badge};
}

export function watchCast(world) {
  const group=new Group(),locals=[],guards=[];
  group.name='Neighbourhood watch';world.scene.add(group);
  let trim=null;
  function slot(person,officer) {
    const rig=world.cast.rival(person.wardrobe,person.look);
    group.add(rig.model);
    if(officer){
      trim??=uniform();
      fasten(rig,'head',trim.hat.clone());
      fasten(rig,'spine_03',trim.badge.clone());
    }
    return {rig,boxer:boxing(rig),busy:false,head:null,collar:null};
  }
  function release(member) {
    const item=member.slot;
    item.falling?.restore();item.boxer.restore();
    item.rig.model.visible=false;
    item.head?.removeFromParent();
    item.collar?.removeFromParent();
    item.head=item.collar=null;
    item.busy=false;
  }
  function dress(member,origin) {
    const {person,post}=member;
    const officer=post>=0;
    let item=officer?guards[post]:locals.find(item=>!item.busy);
    if(!item){
      item=slot(person,officer);
      if(officer)guards[post]=item;
      else locals.push(item);
    }
    const {rig}=item;
    item.busy=true;
    member.slot=item;
    member.rig=rig;
    rig.model.name='Watch · '+(person.name??person.id);
    rig.model.scale.setScalar(person.scale??origin?.rig?.model.scale.y??1);
    rig.model.rotation.set(0,0,0);
    rig.phase=origin?.rig?.phase??origin?.phase??0;
    rig.walk=origin?.rig?.walk??origin?.walk??0;
    rig.run=rig.air=0;
    if(origin) {
      // All four workwear bodies have the same 53-bone order and inverse
      // binds. Retain this person's actual dyed panels and fitted jacket,
      // independent of which skeleton became available in the small pool.
      rig.levels=origin.rig?.levels??origin.levels;
      rig.body.material=origin.rig?.body.material??origin.material;
      if(origin.portrait) {
        item.head=origin.portrait.head.clone();
        item.collar=origin.portrait.collar.clone();
        const face=item.head.getObjectByName('Face');
        face.morphTargetInfluences.fill(0);
        item.head.getObjectByName('Eyelashes').morphTargetInfluences[0]=0;
        fasten(rig,'head',item.head);
        fasten(rig,'spine_03',item.collar);
      }
    }
    rig.body.geometry=rig.levels[0];
    rig.animate(member.at,member.yaw,member.pace,world.t,0);
  }
  function pose(member,t,dt) {
    const {at,slot,rig,mode,phase,chain,guard,hit,side,pace,yaw}=member;
    const {actor,camera,tuning,combat}=world;
    const model=rig.model;
    const distance=at.distanceTo(camera.position);
    eye.copy(at);eye.y+=member.fall?.joints?member.fall.joints.pelvis.at.y-at.y:1.32;
    model.visible=distance<Math.max(tuning.cast,22)&&eye.distanceToSquared(camera.position)>DETAIL.obscure;
    if(!model.visible)return;
    const level=distance<DETAIL.near?0:distance<DETAIL.mid?1:2;
    rig.body.geometry=rig.levels[level];
    rig.body.castShadow=tuning.shadows&&distance<DETAIL.shadow;
    slot.falling?.restore();slot.boxer.restore();
    model.rotation.set(0,0,0);
    rig.animate(at,yaw,pace,member.fall&&!member.hp?member.lastHit:t+member.offset,dt);
    if(member.fall) {
      slot.falling??=fallenPose(rig);
      slot.falling.apply(member.fall,slot.boxer);
      return;
    }
    const down=mode==='down',swing=phase>0;
    const ready=mode==='fight'||mode==='recover'||mode==='guard';
    const nearby=at.distanceToSquared(actor.pos)<DETAIL.boxing**2;
    const fall=down?smooth(member.elapsed,0,.537):0;
    if(down||swing||hit>.012||ready&&nearby) {
      const destination=swing?fistPoint(target,actor.pos,at,combat.guarding?1:0):null;
      slot.boxer.pose({phase,chain,guard,hit,side,fall,target:destination,duck:member.duck});
      if(down){
        // Sink to a bent knee first, then transfer weight onto the shoulder.
        // The hip settles close to its starting footprint in narrow alleys.
        const roll=smooth(member.elapsed,.294,1.028);
        model.rotateZ(side*roll*1.456);
        model.position.y+=.172*roll;
        model.translateY(-.176*roll);
      }
    }
  }
  // The ordinary crowd culls against the walking camera. A close exchange
  // moves that camera to one side, so repeat its near cull along both new
  // sight lines. The crowd recomputes visibility before the next frame.
  function clearView(fighter,members) {
    const lens=world.camera.position;
    function between(at,subject) {
      target.copy(subject);target.y+=1.31;
      line.subVectors(target,lens);
      eye.copy(at);eye.y+=1.31;
      const along=offset.subVectors(eye,lens).dot(line)/line.lengthSq();
      if(along<0||along>.84)return false;
      intercept.copy(lens).addScaledVector(line,along);
      return Math.hypot(intercept.x-eye.x,intercept.z-eye.z)<.59&&Math.abs(intercept.y-eye.y)<.91;
    }
    function mask(guest) {
      if(guest.rig?.model.visible&&(between(guest.at,world.actor.pos)||fighter&&between(guest.at,fighter.at)))
        guest.rig.model.visible=false;
    }
    for(const guest of world.cast.people)mask(guest);
    for(const member of members.values())if(member!==fighter&&member.mode==='flee')mask(member);
  }
  return {dress,pose,release,clearView};
}
