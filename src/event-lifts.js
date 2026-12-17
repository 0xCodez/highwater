import {AdditiveBlending,DoubleSide,DynamicDrawUsage,InstancedMesh,Matrix4,
  MeshBasicMaterial,RingGeometry,Vector3} from 'three';
import {DEG,clamp,color,mix,range,smooth,vec} from './field.js';
import {command,face} from './event-motion.js';
import {drum} from './event-shaft.js';

const PLATE={height:.267,lowerLip:.035,reach:1.29,align:.36,dropBase:3.16,perMetre:.095};
const WAVE={speed:12,hold:.51,width:.7,spread:1.5};
const RIDE={sight:1.617,lowerPitch:-43,upperPitch:56};
const target=new Vector3();

// The pulse in the grass moves at the same speed as the brass contact rings.
// One batched mesh handles all 48 lights, with no draw calls while silent.
function signal(world,pads) {
  const material=new MeshBasicMaterial({
    color:color('summer').lerp(color('glint'),.72).multiplyScalar(1.26),
    side:DoubleSide,transparent:true,opacity:.86,depthWrite:false,
    blending:AdditiveBlending,toneMapped:false
  });
  const mesh=new InstancedMesh(new RingGeometry(.725,.81,56),material,pads.length);
  mesh.name='Signal lamps';
  mesh.visible=mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  world.scene.add(mesh);
  const transform=new Matrix4(),origin=new Vector3(),size=new Vector3();
  const wave=world.lights.state.uWave.value;
  let struck=-Infinity;
  function start(point) {
    struck=world.t;
    origin.copy(point);
  }
  function update(t) {
    const age=t-struck;
    if(age<0||age>7) {
      if(mesh.visible||wave.w)reset();
      return;
    }
    wave.set(origin.x,origin.z,age,1-smooth(age,5.15,7));
    let count=0;
    for(const pad of pads) {
      const delay=age-pad.distanceTo(origin)/WAVE.speed;
      if(delay<0||delay>WAVE.hold+WAVE.width)continue;
      const hot=smooth(delay,0,.071)*(1-smooth(delay,WAVE.hold,WAVE.hold+WAVE.width));
      if(hot<.005)continue;
      const radius=1+WAVE.spread*smooth(delay,.121,1.62);
      transform.makeRotationX(-Math.PI/2).scale(size.set(radius,radius,1));
      transform.setPosition(pad.x,pad.y+PLATE.height+.024+hot*delay*.168,pad.z);
      mesh.setMatrixAt(count,transform);
      mesh.setColorAt(count,glow.copy(material.color).multiplyScalar(hot));
      count++;
    }
    mesh.count=count;
    mesh.visible=count>0;
    if(count) {
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor.needsUpdate=true;
    }
  }
  const glow=color('glint');
  function reset() {
    wave.set(0,0,0,0);
    mesh.visible=false;
    struck=-Infinity;
  }
  return {start,update,reset};
}

export function apertures(world,api) {
  const {actor,scenery}=world;
  const data=world.app.data;
  const pads=data.pads.map(vec);
  const chime=signal(world,pads);
  const shaft=drum(world);
  const forest=vec(data.underground.hatch);
  const stations=[...pads,forest];
  const hall=data.underground.floor+PLATE.lowerLip;
  let travel=null;
  const lift={
    name:'Plate lift',get shelter(){return 1-smooth(actor.pos.y,-3,6)},
    commands:()=>[command('Finish lift ride',()=>{travel.age=travel.duration+PLATE.align},true)],
    // This narrow brass shaft has no room for a chase camera behind the head.
    camera(view,person,forward) {
      view.position.copy(person.pos);
      view.position.y+=RIDE.sight;
      view.fov=mix(73,38,person.zoom);
      view.lookAt(target.copy(view.position).add(forward));
      return false;
    }
  };
  function select() {
    const {pos}=actor;
    if(!actor.grounded||pos.z<271||pos.z>371||pos.x<536||pos.x>636)return null;
    for(const pad of stations) {
      const level=pos.y<0?hall:pad.y+PLATE.height;
      if(Math.abs(pos.y-level)<.69&&range(pos,pad.x,pad.z)<PLATE.reach)return pad;
    }
    return null;
  }
  function ring(pad) {
    chime.start(pad);
    world.beacon?.ignite(world.t);
    api.cue('Chime',.94);
    world.record('chime');
  }
  function board(pad,up) {
    const first=actor.first;
    if(!api.board(lift))return;
    const hatch=pad===forest;
    const deck=pad.y+PLATE.height;
    const duration=PLATE.dropBase+PLATE.perMetre*(deck-hall);
    const yaw=hatch?(up?0:Math.PI/4):Math.atan2(data.arena.y-pad.z,data.arena.x-pad.x);
    const initialPitch=up?RIDE.upperPitch:RIDE.lowerPitch;
    travel={up,first,hatch,pad,age:0,duration,start:up?hall:deck,finish:up?deck:hall,
      initialPitch,from:actor.pos.clone(),yaw};
    shaft.open(pad,travel.start);
    face(actor,yaw,initialPitch);
    api.cue('Roll',.54);
    api.cue('Mechanism',.64);
  }
  function setDeck(height) {
    const {pad}=travel;
    scenery.each('HWAperture',matrix=>{
      const m=matrix.elements;
      if(Math.abs(m[12]-pad.x)<.01&&Math.abs(m[14]-pad.z)<.01)m[13]=height-PLATE.height;
    });
  }
  function step(dt,t) {
    chime.update(t);
    if(!travel)return;
    const {from,pad,duration,start,finish,up,hatch,first,yaw,initialPitch}=travel;
    const elapsed=travel.age+=dt;
    const progress=smooth((elapsed-PLATE.align)/duration);
    const height=mix(start,finish,progress);
    setDeck(height);
    shaft.move(height);
    actor.pos.copy(from).lerp(target.set(pad.x,height,pad.z),smooth(elapsed/PLATE.align));
    actor.yLook=actor.pos.y;
    actor.pitch=mix(initialPitch,up?6:2,smooth(progress,.68,.99))*DEG;
    if(progress<1)return;

    // A safety cover closes overhead when the lower door releases.
    if(!up)setDeck(pad.y+PLATE.height);
    shaft.close();
    api.leave([pad.x,pad.z,yaw/DEG,finish],up?6:3,first||!up);
    api.stop('Roll');
    api.cue('Mechanism',.7);
    if(!up)world.record('under');
    if(up&&hatch)world.record('forest');
    travel=null;
  }
  function commands() {
    const pad=select();
    if(!pad)return;
    const up=actor.pos.y<0,hatch=pad===forest;
    const title=hatch?(up?'Rise to the flowers':'Enter service tunnel'):(up?'Rise to the arena':'Descend to launch hall');
    const ride=command(title,()=>board(pad,up),true);
    return up||hatch?[ride]:[command('Ring disc '+(pads.indexOf(pad)+1),()=>ring(pad)),ride];
  }
  function reset() {
    if(travel){setDeck(travel.pad.y+PLATE.height);api.stop('Roll')}
    travel=null;
    chime.reset();
    shaft.close();
  }
  return {step,commands,reset};
}
