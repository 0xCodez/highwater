import {BufferGeometry,DetachedBindMode,Group,Matrix4,SkinnedMesh,Vector3} from 'three';
import {clamp,ease,mix,smooth} from './field.js';

// Share the traveller’s real joints, UVs and clothing. A compact index selects
// just the forearms. No second character, duplicate skin or animation state.
const handBone=/^(?:hand|upperarm|lowerarm|thumb|index|middle|ring|pinky)(?:_.*)?_[rl]$/;
function sleeves(model,holder) {
  model.traverse(source=>{
    if(!source.isSkinnedMesh)return;
    const mesh=source.geometry;
    const {skinWeight,skinIndex}=mesh.attributes;
    const bones=source.skeleton.bones.map(bone=>handBone.test(bone.name));
    const arm=new Uint8Array(skinIndex.count);
    for(let i=0;i<arm.length;i++) {
      const joint=skinIndex.getX(i);
      if(bones[joint]&&skinWeight.getX(i)>.16)arm[i]=1;
    }
    const indices=[];
    const triangles=mesh.index?.array;
    const length=triangles?.length??arm.length;
    for(let i=0;i<length;i+=3) {
      const a=triangles?triangles[i]:i;
      const b=triangles?triangles[i+1]:i+1;
      const c=triangles?triangles[i+2]:i+2;
      if(arm[a]&&arm[b]&&arm[c])indices.push(a,b,c);
    }
    if(!indices.length)return;
    const geometry=new BufferGeometry();
    for(const [key,attribute] of Object.entries(mesh.attributes))geometry.setAttribute(key,attribute);
    geometry.setIndex(indices);
    const sleeve=new SkinnedMesh(geometry,source.material);
    sleeve.name=source.material.name+' · first person';
    sleeve.frustumCulled=false;
    sleeve.receiveShadow=true;
    sleeve.bind(source.skeleton,source.bindMatrix);
    sleeve.bindMode=DetachedBindMode;
    holder.add(sleeve);
  });
}

const inverse=new Matrix4(),compression=new Matrix4(),forward=new Vector3();
const PIPE={guard:.051,minimum:.156,extent:1.09};
export function presentation(model,tool,parent,contact) {
  const holder=new Group(),arms=new Group(),view=new Matrix4();
  holder.name='Arms and equipment';
  holder.matrixAutoUpdate=false;
  holder.add(tool,arms);arms.visible=false;
  parent.add(holder);
  function reset() {
    arms.visible=false;
    holder.matrix.identity();holder.matrixWorldNeedsUpdate=true;
  }
  function prepare(){if(!arms.children.length)sleeves(model,arms)}
  function first(camera,id,hit,aiming,kick) {
    prepare();
    arms.visible=true;
    // Keep the wrist within the lower third when the horizontal field of
    // view narrows, preserving forearm length and the authored grip.
    const focus=1-Math.min(1,camera.fov/58);
    const portrait=1-Math.min(1,camera.aspect);
    const pipe=id==='pipe'?hit:0;
    const fists=id==='empty';
    const depth=fists?.151+.203*portrait:aiming?.009+.126*portrait-.028*kick:.004+.153*portrait+.077*focus;
    const eye=fists?1.532:aiming?1.692+.012*kick:1.648+.083*pipe-.071*focus;
    const shift=aiming?.018:.031*pipe;
    view.makeRotationY(Math.PI).setPosition(shift,-eye,-depth);
    if(fists) {
      // A normal focus zoom crops both gloves. Hold a wider cone in guard.
      camera.fov=Math.max(camera.fov,55+portrait*13.92);
      camera.updateProjectionMatrix();
      view.premultiply(compression.makeScale(.718,.718,.718));
    } else if(aiming) {
      // Compress the close-up about the eye. This preserves its projection
      // while keeping the barrel on the near side of a nearby wall.
      const length=PIPE.extent+depth;
      const stop=contact.cast(camera.position,camera.getWorldDirection(forward),length,false,true);
      if(stop) {
        const scale=clamp((stop.length-PIPE.guard)/length,PIPE.minimum,1);
        view.premultiply(compression.makeScale(scale,scale,scale));
      }
    }
    inverse.copy(model.matrixWorld).invert();
    holder.matrix.copy(camera.matrixWorld).multiply(view).multiply(inverse);
    holder.matrixWorldNeedsUpdate=true;
  }
  return {reset,first,prepare};
}

// A slight orbit during close bouts puts both fighters in profile. Keep the
// movement heading, vertical mouse look, player zoom and wall sweep intact.
// This is never used for ranged aim, vehicles, first person or reduced motion.
const FRAME={enter:.72,leave:.49,turn:.973,weapon:.633,eye:1.286,near:1.44,kneeDrop:.294};
export function ringCamera(world) {
  const {actor,camera}=world;
  const ray=new Vector3(),chest=new Vector3(),aim=new Vector3(),goal=new Vector3();
  const up=new Vector3(0,1,0);
  let clock=0,offset=.452,side=0,turn=.527;
  function reset(){clock=0;offset=.452;side=0;turn=.527}
  function compose(dt,trial,enemies,bare,shooting,reduced) {
    if(shooting||reduced||actor.first||actor.inspect||!world.cast.lead.model.visible){
      if(clock)reset();
      return;
    }
    const human=trial?.site.human;
    let nearest=Infinity,other=null,active=0;
    if(human)for(const enemy of enemies) {
      if(!enemy.alive)continue;
      active++;
      const distance=enemy.feet.distanceTo(actor.pos);
      if(distance<nearest){nearest=distance;other=enemy}
    }
    const moving=actor.pace>2.89;
    const range=bare?3.67:2.95;
    const frame=human&&(trial.result?trial.close-world.t>FRAME.leave:nearest<range);
    if(frame&&!moving)clock=clamp(clock+dt/FRAME.enter);
    else clock=clamp(clock-dt/FRAME.leave);
    if(!clock)return;

    chest.copy(actor.pos);chest.y=actor.yLook+FRAME.eye;
    const boom=camera.position.distanceTo(chest);
    const gain=smooth(clock)*smooth(boom,FRAME.near,2.769)*(1-smooth(Math.abs(actor.tilt),.46,.89));
    if(gain<.001)return;
    const narrow=clamp((1.07-camera.aspect)/.56);
    const along=Math.cos(actor.heading),across=Math.sin(actor.heading);
    if(other) {
      // Save room on a phone for the second opponent and don't let a
      // nearby fighter run out of frame during the approach.
      const wide=smooth(nearest,1.167,2.45);
      const squeeze=(1-narrow*(.078+wide*.723))*(active>1?.681:1);
      turn=ease(turn,(bare?FRAME.turn:FRAME.weapon)*squeeze,6.83,dt);
      const local=ray.subVectors(other.feet,actor.pos);
      const depth=local.x*along+local.z*across;
      const drift=local.z*along-local.x*across;
      offset=ease(offset,clamp(depth*.438,.152,.748),5.92,dt);
      side=ease(side,clamp(drift*.413,-.392,.392),5.92,dt);
    }
    const angle=turn*gain;
    aim.set(along*offset-across*side,0,across*offset+along*side).multiplyScalar(gain).add(chest);
    // Follow the downward transfer to the knee while leaving room for the
    // standing rival. The existing sweep still constrains the lowered view.
    if(trial?.defeat)aim.y-=FRAME.kneeDrop*gain*smooth(world.t-trial.ended,.062,.527);
    ray.subVectors(camera.position,chest);
    const shoulder=(ray.z*along-ray.x*across)*gain*narrow;
    ray.x+=across*shoulder;ray.z-=along*shoulder;
    ray.applyAxisAngle(up,angle);
    goal.copy(aim).add(ray);
    actor.contact.arm(chest,goal);
    if(goal.distanceTo(chest)<FRAME.near)return;
    camera.position.copy(goal);
    camera.getWorldDirection(ray).applyAxisAngle(up,angle);
    goal.copy(camera.position).add(ray);
    camera.lookAt(goal);
    const minFov=(bare?40.37:44.1)+narrow*19.34;
    camera.fov=mix(camera.fov,Math.max(minFov,camera.fov),gain);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  return {compose,reset};
}
