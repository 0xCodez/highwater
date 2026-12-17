import {Euler,Matrix4,Quaternion,Vector3} from 'three';
import {posing} from './pose.js';
import {TAU,mix,smooth} from './field.js';

const vector=(...xyz)=>new Vector3(...xyz);
const turn=new Quaternion(),parent=new Quaternion(),orientation=new Quaternion();
const frame=new Matrix4(),extension=vector(),across=vector(),inward=vector(),wrist=vector();
const offset=vector(),worldOffset=vector(),normal=vector(),flat=vector(),shoulder=vector();
const shaft=vector(),hub=vector(),guide=vector(),assist=vector(),cameraPitch=new Euler();
const HOLD={long:.106,side:.034,thumb:.011,rotations:[.593,.722,.397]};
const pulse=(phase,a,b,c,d)=>smooth(phase,a,b)-smooth(phase,c,d);

// Build a palm frame from actual knuckles. Using measured grip directions
// lets the same gesture work on hands with mirrored local bone axes.
function handRig(model,side,solve) {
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
  function curl(amount) {
    for(const digits of fingers)for(let i=0;i<digits.length;i++){
      digits[i].rotateX(HOLD.rotations[i]*amount);
    }
    opposable[0].rotateX(.084*amount);
    opposable[1].rotateX(.378*amount);
    opposable[2].rotateX(.39*amount);
  }
  function place(grip,axis,direction,force) {
    across.copy(axis);
    extension.copy(direction).addScaledVector(across,-direction.dot(across)).normalize();
    inward.crossVectors(across,extension).normalize();
    orientation.setFromRotationMatrix(frame.makeBasis(inward,normal.copy(extension).negate(),across));
    offset.copy(extension).multiplyScalar(HOLD.long).addScaledVector(inward,-side*HOLD.side).addScaledVector(across,HOLD.thumb);
    wrist.copy(grip).sub(offset);
    solve(wrist.x,wrist.y,wrist.z,1,side*.75,-1,-.637);
    palm.parent.getWorldQuaternion(parent).invert();
    palm.quaternion.copy(parent).multiply(model.quaternion).multiply(orientation).multiply(rest);
    curl(force);
    palm.getWorldPosition(assist);
    grip.copy(model.worldToLocal(assist)).add(offset);
  }
  return place;
}

function viewer(tool,camera,id,out,hit) {
  const aspect=Math.min(1,camera.aspect);
  const low=.572*Math.tan(camera.fov*Math.PI/360);
  const horizontal=id==='pipe'||id==='spike';
  const x=aspect*(.231-.058*out-hit*.166);
  tool.position.set(x,-low*.978+out*.107,-.572-hit*.103).applyMatrix4(camera.matrixWorld);
  const tilt=horizontal?-1.096-hit*.33:-.647-hit*.838+out*.77;
  const lean=-.124+hit*.617;
  tool.quaternion.copy(camera.quaternion).multiply(turn.setFromEuler(cameraPitch.set(tilt,0,lean,'YXZ')));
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

export function gripPose(world,tool,tools) {
  const lead=world.cast.lead,model=lead.model;
  const actorPose=posing(lead);
  const right=handRig(model,-1,actorPose.right),left=handRig(model,1,actorPose.left);
  const spine=model.getObjectByName('spine_02');
  const neck=model.getObjectByName('head');
  function twist(bone,magnitude) {
    bone.parent.getWorldQuaternion(parent).invert();
    shoulder.set(0,1,0).applyQuaternion(model.quaternion).applyQuaternion(parent);
    bone.quaternion.premultiply(turn.setFromAxisAngle(shoulder,magnitude));
    bone.updateWorldMatrix(false,true);
  }
  function update(arm,phase,casting,ready,t) {
    const {actor,camera}=world;
    const id=arm.id,peak=arm.hit;
    const pipe=id==='pipe',pike=id==='spike',knife=id==='knife';
    const bare=id==='empty',axe=id==='axe';
    const thrown=knife&&casting&&phase>peak&&phase<.84;
    tool.visible=!bare&&!thrown&&!world.events.vehicle;
    const winding=casting?pulse(phase,0,peak*.59,peak*.59,peak+.02):0;
    const hit=casting?pulse(phase,peak*.57,peak+.041,peak+.148,1):0;
    const hanging=actor.pace>1.1?Math.sin(lead.phase*TAU)*.052:0;
    const readyHeight=(ready?.097:0)+Math.sin(t*2.43)*.0052;
    if(bare&&!casting&&!ready||world.events.vehicle)return;
    for(const key in tools)tools[key].visible=id===key;
    if(!model.visible) {
      viewer(tool,camera,id,winding,hit);
      return;
    }
    actorPose.prepare();
    const torsion=pipe?0:hit*.321-winding*.236;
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
      hub.set(-.186+.154*hit,1.112+hit*.45,.251+hit*.079);
      shaft.set(.64-.625*hit,.272-.26*hit,.773+.227*hit);
      reach=mix(.329,.222,hit);
    } else if(pike) {
      hub.set(-.262+hit*.185,1.046+readyHeight*.48+hit*.188,.184-winding*.179+hit*.224);
      shaft.set(.678-.50*hit,.391-.37*hit,.633+.366*hit);
      reach=mix(.456,.246,hit);
    } else if(axe) {
      hub.set(-.357+.277*hit,1.104+readyHeight+winding*.601+.17*hit,.292-.136*winding+.292*hit);
      shaft.set(-.163+.22*hit,.934-hit*1.397,.352-.71*winding+.643*hit);
    } else if(knife||bare) {
      hub.set(-.286-.147*winding+.154*hit,1.141+readyHeight+.462*winding+.231*hit,.32-.243*winding+.318*hit);
      shaft.set(-.218+.32*hit,.837+.139*winding-.824*hit,.46+.533*hit);
      if(bare)shaft.set(0,1,0);
    } else {
      hub.set(-.346-winding*.106+hit*.443,1.075+readyHeight+winding*.326+hit*.153,.346+hanging-winding*.194+hit*.244);
      shaft.set(-.288-.522*winding+.944*hit,.604+.062*winding-hit*.822,.771-.39*winding+.262*hit);
    }
    shaft.normalize();
    right(hub,shaft,guide,thrown?.11:1);
    alignTool(tool,model,id);
    if(support) {
      const second=worldOffset.copy(hub).addScaledVector(shaft,reach);
      left(second,shaft,guide.set(-1,.041,.582),1);
    } else if(bare&&ready) {
      left(worldOffset.set(.192,1.304,.372),shaft,guide.set(-.21,.24,1),1);
    } else if(ready||casting) {
      actorPose.left(.242+hit*.063,1.044+.074*winding,.207-hit*.103,.73,1,-1,-.718);
    }
  }
  return {restore:actorPose.release,update};
}
