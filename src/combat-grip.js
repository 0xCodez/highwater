import {Matrix4,Quaternion,Vector3} from 'three';
import {presentation} from './combat-view.js';
import {posing,swing} from './pose.js';
import {TAU,mix,smooth} from './field.js';

const vector=(...xyz)=>new Vector3(...xyz);
const turn=new Quaternion(),parent=new Quaternion(),orientation=new Quaternion();
const frame=new Matrix4(),extension=vector(),across=vector(),inward=vector(),wrist=vector();
const offset=vector(),worldOffset=vector(),normal=vector(),flat=vector(),shoulder=vector();
const shaft=vector(),hub=vector(),guide=vector(),assist=vector();
const HOLD={long:.106,side:.034,thumb:.011,rotations:[.593,.722,.397]};
const PIPE_HOLD={long:.101,side:.034,relief:[.081,.158,.332,1.036]};
const CLOSED={base:.946,middle:1.097,tip:.778};
const pulse=(phase,a,b,c,d)=>smooth(phase,a,b)-smooth(phase,c,d);

// Build a palm frame from actual knuckles. Using measured grip directions
// lets the same gesture work on hands with mirrored local bone axes.
export function handRig(model,side,solve) {
  const suffix=side<0?'_r':'_l';
  const bone=name=>model.getObjectByName(name+suffix);
  const palm=bone('hand');
  const local=name=>palm.worldToLocal(bone(name).getWorldPosition(vector()));
  const outward=local('middle_01').normalize();
  const thumb=local('index_01').sub(local('pinky_01'));
  thumb.addScaledVector(outward,-thumb.dot(outward)).normalize();
  const cross=thumb.clone().cross(outward).normalize();
  const rest=new Quaternion().setFromRotationMatrix(frame.makeBasis(cross,outward.negate(),thumb)).invert();
  const fingers=['middle','index','ring','pinky'].map(key=>[1,2,3].map(i=>bone(key+'_0'+i)));
  const opposable=[1,2,3].map(i=>bone('thumb_0'+i));
  function curl(amount,round,closed) {
    for(let digit=0;digit<fingers.length;digit++) {
      const joint=fingers[digit];
      if(closed) {
        joint[0].rotateX(CLOSED.base);
        joint[1].rotateX(CLOSED.middle);
        joint[2].rotateX(CLOSED.tip);
        continue;
      }
      // Shorter digits need a wider opening on the round stock.
      const relief=round?PIPE_HOLD.relief[digit]:0;
      joint[0].rotateX((HOLD.rotations[0]-relief)*amount);
      joint[1].rotateX((HOLD.rotations[1]-.29*relief)*amount);
      joint[2].rotateX(HOLD.rotations[2]*amount);
    }
    opposable[0].rotateX(.084*amount);
    opposable[1].rotateX((round?.199:.378)*amount);
    opposable[2].rotateX(.39*amount);
    if(closed) {
      // Fold the thumb over the index finger, never inside the palm.
      swing(opposable[0],opposable[1],fingers[1][1].getWorldPosition(assist),.72);
      swing(opposable[1],opposable[2],fingers[0][1].getWorldPosition(assist),.81);
    }
  }
  function place(grip,axis,direction,force,guideX=side*.75,guideY=-1,guideZ=-.637,round=false,closed=false) {
    across.copy(axis);
    extension.copy(direction).addScaledVector(across,-direction.dot(across)).normalize();
    inward.crossVectors(across,extension).normalize();
    orientation.setFromRotationMatrix(frame.makeBasis(inward,normal.copy(extension).negate(),across));
    const hold=round?PIPE_HOLD:HOLD;
    offset.copy(extension).multiplyScalar(hold.long).addScaledVector(inward,-side*hold.side).addScaledVector(across,HOLD.thumb);
    wrist.copy(grip).sub(offset);
    solve(wrist.x,wrist.y,wrist.z,1,guideX,guideY,guideZ);
    palm.parent.getWorldQuaternion(parent).invert();
    palm.quaternion.copy(parent).multiply(model.quaternion).multiply(orientation).multiply(rest);
    curl(force,round,closed);
    palm.getWorldPosition(assist);
    grip.copy(model.worldToLocal(assist)).add(offset);
  }
  return place;
}

function alignTool(tool,model,id) {
  const axe=id==='axe';
  if(axe)flat.set(0,-shaft.z,shaft.y);
  else flat.set(0,1,0);
  flat.addScaledVector(shaft,-shaft.dot(flat)).normalize();
  normal.crossVectors(flat,shaft).normalize();
  frame.makeBasis(flat,shaft,normal);
  tool.quaternion.setFromRotationMatrix(frame).premultiply(model.quaternion);
  tool.position.copy(hub).applyMatrix4(model.matrixWorld);
}

export function gripPose(world,tool,tools,parentGroup,lead=world.cast.lead) {
  const model=lead.model;
  const actorPose=posing(lead);
  const view=lead===world.cast.lead?presentation(model,tool,parentGroup,world.actor.contact):null;
  if(!view)parentGroup.add(tool);
  const right=handRig(model,-1,actorPose.right),left=handRig(model,1,actorPose.left);
  const spine=model.getObjectByName('spine_02');
  const neck=model.getObjectByName('head');
  function twist(bone,magnitude) {
    bone.parent.getWorldQuaternion(parent).invert();
    shoulder.set(0,1,0).applyQuaternion(model.quaternion).applyQuaternion(parent);
    bone.quaternion.premultiply(turn.setFromAxisAngle(shoulder,magnitude));
    bone.updateWorldMatrix(false,true);
  }
  function stepAside(lean,slip) {
    const side=Math.sin(slip);
    const drive=Math.cos(slip);
    for(let i=0;i<2;i++) {
      const sign=i===0?-1:1;
      const lead=sign*side<0;
      const x=sign*(.127+lean*(lead?.245:.107));
      const y=.09+lean*(lead?.211:.31);
      const z=(i===0?.058:-.042)+lean*drive*sign*.219;
      actorPose.legs[i](x,y,z,lean,sign*.32,.14,1);
    }
  }
  function update(arm,phase,casting,ready,t,lean,slip,aiming=false,kick=0,chain=1,hitWeight=0,hitSide=1,atEase=0) {
    const {camera}=world;
    const id=arm.id,peak=arm.hit;
    const pipe=id==='pipe',pike=id==='spike',knife=id==='knife';
    const bare=id==='empty',axe=id==='axe';
    const thrown=knife&&casting&&phase>peak&&phase<.84;
    tool.visible=!bare&&!thrown&&!world.events.vehicle;
    const winding=casting?pulse(phase,0,peak*.59,peak*.59,peak+.02):0;
    const hit=aiming?1:casting?pulse(phase,peak*.57,peak+.041,peak+.148,1):0;
    const sweep=casting?pulse(phase,peak*.67,peak*1.26,peak*1.428,1):0;
    const hanging=lead.walk>.52?Math.sin(lead.phase*TAU)*.052:0;
    const readyHeight=(ready?.097:0)+Math.sin(t*2.43)*.0052;
    if(bare||world.events.vehicle)return;
    for(const key in tools)tools[key].visible=id===key;
    actorPose.prepare();
    if(lean>0)stepAside(lean,slip);
    const reverse=chain===2&&!pipe&&!pike&&!knife;
    const flinch=hitWeight*hitSide;
    const torsion=(pipe?0:pike?-.24*hit:hit*.297-winding*.242)*(reverse?-1:1)+.281*flinch;
    if(Math.abs(torsion)>.001) {
      twist(spine,torsion);
      twist(neck,-torsion*.61);
    }
    // Weapon directions and hand positions are in the authored metre rig.
    // The back hand sets the exact anchor. The support slides along the
    // pole during extension, so it never reaches through the other hand.
    const support=pike||pipe;
    let reach=0;
    guide.set(.085,-.74,1);
    if(pipe) {
      hub.set(-.186+.17*hit,1.112+hit*.467,.251+hit*.116);
      guide.set(.612+.16*hit,.25+.236*hit,.64);
      shaft.set(.64-.625*hit,.272-.26*hit,.773+.227*hit);
      reach=mix(.329,.188,hit);
      if(aiming) {
        hub.set(-.047,1.579,.348);
        shaft.set(.108,.043,1);
        reach=.208;
      }
    } else if(pike) {
      hub.set(-.262+hit*.056,1.046+readyHeight*.48+hit*.184,.184-winding*.149+hit*.133);
      shaft.set(.678-.399*hit,.391-.349*hit,.633+.328*hit);
      reach=mix(.456,.227,hit);
    } else if(axe) {
      hub.set(-.357+.222*hit,1.104+readyHeight+winding*.601+.212*hit,.292-.136*winding+.339*hit);
      shaft.set(-.163+.22*hit,.934-sweep*1.397,.352-.71*winding+.643*hit);
      if(reverse) {
        hub.x+=.405*winding-.253*sweep;
        shaft.x+=.53*winding-.523*sweep;
        shaft.y+=.267*sweep;
      }
    } else if(knife) {
      hub.set(-.286-.147*winding+.154*hit,1.141+readyHeight+.462*winding+.231*hit,.32-.243*winding+.318*hit);
      shaft.set(-.218+.32*hit,.837+.139*winding-.824*hit,.46+.533*hit);
    } else {
      hub.set(-.346-winding*.146+sweep*.544,1.075+readyHeight+winding*.456+hit*.19,.346+hanging-winding*.208+hit*.231);
      shaft.set(-.301-.556*winding+.849*sweep,.615+.123*winding-sweep*.917,.731-.464*winding+.279*hit-.236*sweep);
      if(reverse) {
        hub.set(-.346+.561*winding-.089*sweep,1.075+readyHeight+.151*winding+.212*hit,
          .346+hanging+.059*winding+.227*hit);
        shaft.set(-.301+1.129*winding-.543*sweep,.615-.533*winding-.314*sweep,.731+.28*hit-.293*sweep);
      } else if(chain===3) {
        hub.set(-.346+.18*hit,1.075+readyHeight+.685*winding+.268*hit,.346-.231*winding+.307*hit);
        shaft.set(-.301+.271*hit,.615+.441*winding-1.061*sweep,.731-.882*winding+.24*hit);
      }
    }
    // A challenger greets the traveller and acknowledges a defeated
    // opponent with the point lowered, clear of either character's face.
    if(atEase>.001&&(id==='blade'||axe)) {
      hub.lerp(assist.set(-.332,.923+hanging,.146),atEase);
      shaft.lerp(assist.set(-.418,-.79,.366),atEase);
    }
    if(hitWeight>0) {
      neck.rotateX(-hitWeight*.166);
      hub.x+=.114*flinch;hub.y-=.127*hitWeight;hub.z-=.108*hitWeight;
      shaft.x+=.15*flinch;
    }
    shaft.normalize();
    right(hub,shaft,guide,thrown?.11:1,-.75,-1,-.637,pipe);
    alignTool(tool,model,id);
    if(support) {
      const second=worldOffset.copy(hub).addScaledVector(shaft,reach);
      left(second,shaft,guide.set(-1,.041,.582),1,.75,-1,-.637,pipe);
    } else if(ready||casting) {
      actorPose.left(.242+hit*.063,1.044+.074*winding,.207-hit*.103,.73,1,-1,-.718);
    }
    if(view&&!model.visible)view.first(camera,id,hit,aiming,kick);
  }
  function restore(){actorPose.release();view?.reset()}
  function fists(camera) {
    tool.visible=false;
    if(view&&!model.visible)view.first(camera,'empty',0,false,0);
  }
  return {restore,update,prepare:view?.prepare,fists};
}
