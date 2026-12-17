import {BufferGeometry,DoubleSide,Euler,Group,InstancedMesh,Matrix4,Mesh,PlaneGeometry,ShaderMaterial} from 'three';
import {clamp,color,DEG} from './field.js';
import {CHASSIS,coachwork} from './motor-body.js';
import {interior,CAB,speedNeedle,steeringWheel} from './motor-cab.js';
import {fitBody,roofLoad,runningGear} from './motor-fittings.js';
import {coachPaint,safetyGlass,signs} from './motor-paint.js';
import {V,sides} from './motor-shapes.js';

// Original airfield wheel stops first. The remaining vehicles sit on the
// two sides of Meridian Boulevard and on the climb beyond the East Gate.
export const FLEET=[
  ['Apron Tender','104','tender',0,['poppy','quartz','signal'],501.889,-115.757,12.64,-93],
  ['Crew Shuttle','112','saloon',0,['lake','facade','inlay'],505.618,-115.807,12.64,-90],
  ['Cable Van','207','line',2,['smoked','tag','pollen'],516.382,-115.807,12.64,-84],
  ['Field Shuttle','138','saloon',0,['wax','quartz','flag'],520.673,-115.747,12.64,-93],
  ['Ground Service','106','tender',0,['signal','facade','pollen'],524.572,-115.783,12.64,-90],
  ['Meridian Courier','072','post',1,['lake','quartz','inlay'],583.5,10.8,12.617,180],
  ['Quay Service','219','line',2,['ocean','facade','pollen'],524,-9,12.617,0],
  ['Works Tender','042','works',3,['poppy','tag','oil'],48.9,-1.05,28.344,16]
].map(([name,number,type,depot,tones,x,z,y,angle])=>({name,number,type,depot,tones,x,z,y,angle}));
const {axle,track,wheel,hinge}=CHASSIS;
const spindle=new Matrix4(),incline=new Euler(0,0,CAB.lean);
const axleTurn=new Euler(0,0,0,'YXZ');
const shadowGeometry=new PlaneGeometry(5.985,3.613).rotateX(-Math.PI*.5);
const empty=new BufferGeometry();
function footprint(){
  return new ShaderMaterial({
    uniforms:{uUnder:{value:color('pupil')}},side:DoubleSide,
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      varying vec2 vLocal;
      void main(){
        vLocal=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec3 uUnder; // ambient occlusion under the chassis and tread
      varying vec2 vLocal;
      void main(){
        vec2 p=abs(vLocal);
        float a=length(max(vec2(0.),p-vec2(1.61,.478)));
        float b=length((p-vec2(1.34,.808))*vec2(1.03,1.26));
        float shade=.45*(1.-smoothstep(.12,1.08,a))+.19*(1.-smoothstep(.3,.63,a));
        shade+=.49*(1.-smoothstep(.09,.398,b));
        gl_FragColor=vec4(uUnder*.29,min(.92,shade));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}
function node(parent,geometry,material,name,shadow=true) {
  const object=new Mesh(geometry,material);
  object.name='Alder · '+name;object.castShadow=shadow;object.receiveShadow=true;
  parent.add(object);
  return object;
}

// Build only in sight of a depot. Both wheelbases share one set of wheels
// and all eight cars reuse two sheet-metal patterns at two detail levels.
export function garage(world) {
  const units=new Map(),chassis=new Map(),hubs=new Map(),loads=new Map();
  const glass=safetyGlass(world),shadow=footprint();
  let prints,handwheel,needle;
  const group=new Group();group.name='Highwater · motor pool';world.scene.add(group);
  function pattern(type,fine){
    const bus=type==='saloon';
    const id=Number(fine)+Number(bus)*2;
    if(!chassis.has(id)) {
      const coach=coachwork(fine,bus);
      fitBody(coach.body,bus);
      interior(coach.body,bus);
      chassis.set(id,{body:coach.body.build(),glass:coach.glass.build(),doors:coach.doors});
    }
    if(!hubs.has(fine))hubs.set(fine,runningGear(fine));
    const load=type+Number(fine);
    if(!loads.has(load))loads.set(load,roofLoad(type,fine));
    return {...chassis.get(id),load:loads.get(load),wheel:hubs.get(fine)};
  }
  function assign(vehicle,fine) {
    const {index,spec}=vehicle,part=pattern(spec.type,fine);
    const existing=units.get(vehicle);
    if(existing) {
      for(const key of ['body','glass','load','wheel'])existing[key].geometry=part[key];
      for(let j=0;j<2;j++) {
        existing.doors[j].swing.visible=fine;
        for(const key of ['door','pane'])existing.doors[j][key].geometry=part.doors[j]?.[key]??empty;
      }
      existing.fine=fine;
      return existing;
    }
    prints??=signs(FLEET,world.small);
    const {surface,running}=coachPaint(world,prints,spec,index);
    const frame=new Group(),suspension=new Group();
    frame.name='Alder · '+spec.name;
    group.add(frame);frame.add(suspension);
    const body=node(suspension,part.body,surface,'coachwork');
    const windows=node(suspension,part.glass,glass,'windscreen',false);
    const load=node(suspension,part.load,surface,'roof gear');
    const doors=sides.map((side,index)=>{
      const swing=new Group(),panel=new Group();
      swing.position.set(hinge,0,.929*side);panel.position.copy(swing.position).negate();
      suspension.add(swing);swing.add(panel);
      swing.visible=fine;
      const door=node(panel,part.doors[index]?.door??empty,surface,'door');
      const pane=node(panel,part.doors[index]?.pane??empty,glass,'side window',false);
      return {side,swing,door,pane};
    });
    const tyres=new InstancedMesh(part.wheel,surface,4);
    tyres.name='Alder · tyres and hubcaps';
    tyres.castShadow=tyres.receiveShadow=true;
    frame.add(tyres);
    const steering=node(suspension,handwheel??=steeringWheel(),surface,'steering wheel');
    steering.position.copy(CAB.hub);
    const pointer=node(suspension,needle??=speedNeedle(),surface,'speedometer',false);
    pointer.position.copy(CAB.dial).add(V(-.069,0,0).applyEuler(incline));
    const contact=node(frame,shadowGeometry,shadow,'tyre contact',false);
    contact.position.y=.023;contact.renderOrder=-1;
    const unit={frame,suspension,body,glass:windows,load,doors,wheel:tyres,running,steering,pointer,contact,fine};
    units.set(vehicle,unit);
    return unit;
  }
  function arrange(vehicle,active,t) {
    const {spec,at,heading,pitch,roll,steering,turn,speed,door,side}=vehicle;
    const distance=at.distanceTo(world.camera.position);
    const parked=units.get(vehicle);
    if(!active&&distance>124*world.tuning.detail+15){
      if(parked)parked.frame.visible=false;
      return;
    }
    const near=active||distance<(parked?.fine?11.7:10.3)*clamp(world.tuning.detail,.67,1.1);
    const unit=parked&&parked.fine===near?parked:assign(vehicle,near);
    const {frame,suspension,doors,wheel:tyres,running}=unit;
    frame.visible=true;
    const shadows=world.tuning.shadows&&(active||distance<17);
    unit.body.castShadow=unit.load.castShadow=tyres.castShadow=shadows;
    for(const leaf of doors)leaf.door.castShadow=shadows;
    unit.steering.visible=near;
    // Leave the instance buffer on the GPU until a reset, movement or
    // dismount actually changes the pose. Materials follow the global sun.
    if(!active&&unit.parkedAt===vehicle.revision)return unit;
    unit.parkedAt=active?null:vehicle.revision;
    frame.position.copy(at);frame.rotation.set(roll,-heading,pitch,'YZX');
    const motion=vehicle.spring;
    suspension.position.y=motion.bounce;
    suspension.rotation.set(motion.lean,0,motion.dive,'ZXY');
    for(const leaf of doors)leaf.swing.rotation.y=leaf.side===side?side*door:0;
    unit.steering.rotation.set(turn,0,CAB.rake,'ZXY');
    unit.pointer.rotation.set((clamp(Math.abs(speed)*3.6/CAB.limit)-.5)*TAU_DIAL,0,CAB.lean,'ZXY');
    unit.pointer.visible=active;
    running.set(active?1:0,active&&vehicle.braking?1:0,active&&speed<-.03?1:0,
      active&&spec.type!=='saloon'?Math.pow(.5+.5*Math.sin(t*7.53),4):0);
    const bend=Math.tan(steering);
    for(let i=0;i<4;i++) {
      const front=i<2,sign=i%2===0?-1:1;
      const yaw=front?Math.atan2(bend,1-sign*track*bend/(2*axle)):0;
      const steeringYaw=(sign<0?Math.PI:0)-yaw;
      spindle.makeRotationFromEuler(axleTurn.set(0,steeringYaw,-vehicle.spin[i]*sign));
      spindle.setPosition(front?axle:-axle,wheel+vehicle.stroke[i],sign*track);
      tyres.setMatrixAt(i,spindle);
    }
    tyres.instanceMatrix.needsUpdate=true;
    if(!tyres.boundingSphere)tyres.computeBoundingSphere();
    if(active) {
      suspension.updateWorldMatrix(true,false);
      unit.steering.updateWorldMatrix(false,false);
    }
    return unit;
  }
  return {arrange};
}
const TAU_DIAL=261*DEG;
