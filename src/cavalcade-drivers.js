// All coachmen use the town's existing cloth, skin, hands and skeletons.
// The long reins terminate at animated bit rings and the actual hand solve.
import {BufferAttribute,BufferGeometry,DoubleSide,DynamicDrawUsage,Group,Mesh,
  MeshStandardMaterial,Vector3} from 'three';
import {handRig} from './combat-grip.js';
import {posing} from './pose.js';
import {color,TAU} from './field.js';
import {rein} from './event-parade.js';

const UNIFORMS=['Operator','Steward','Porter','Baker'];
const GRIP={left:new Vector3(.042,.967,.25).normalize(),along:new Vector3(0,0,1)};
const BEAT={step:2.71,ride:.497,behind:-.141,knots:13,trace:.011};
const seat=new Vector3();
function reins(root,capacity) {
  const knots=BEAT.knots;
  const shape=new BufferGeometry();
  const points=new BufferAttribute(new Float32Array(capacity*4*(knots+1)*6),3).setUsage(DynamicDrawUsage);
  const faces=[];
  for(let trace=0;trace<capacity*4;trace++)for(let i=0;i<knots;i++) {
    const n=(trace*(knots+1)+i)*2;
    faces.push(n,n+1,n+2,n+2,n+1,n+3);
  }
  shape.setIndex(faces);
  shape.setAttribute('position',points);
  const lines=new Mesh(shape,new MeshStandardMaterial({color:color('hide'),roughness:.78,side:DoubleSide}));
  lines.frustumCulled=false;
  lines.name='Cavalcade · reins';lines.visible=false;
  root.add(lines);
  let count=0;
  function add(pair,hands,t) {
    for(let n=0;n<4;n++)count=rein(points,count,knots,BEAT.trace,hands[n>>1],pair.rig.horses[n>>1],n,t,pair.power);
  }
  function end(){
    lines.visible=count>0;
    if(!count)return;
    shape.setDrawRange(0,count/(2*(knots+1))*knots*6);
    points.needsUpdate=true;
    shape.computeVertexNormals();
  }
  return {begin(){count=0},add,end};
}

function driver(world,pair,root) {
  const suit=UNIFORMS[pair.i%UNIFORMS.length];
  const cast=world.cast.rival(suit,3+(pair.i*7)%15);
  const {model,body}=cast;
  model.name='Cavalcade · driver '+(pair.i+1);
  root.add(model);
  const pose=posing(cast);
  const hands=[new Vector3(),new Vector3()];
  const left=handRig(model,1,pose.left),right=handRig(model,-1,pose.right);
  let previous=-Infinity;
  function record(pair,t,dt,leather) {
    body.geometry=cast.levels[pair.detail];
    body.castShadow=pair.detail<2&&world.tuning.shadows;
    model.visible=true;
    const offset=pair.path/BEAT.step*TAU*2;
    seat.set(BEAT.behind,BEAT.ride,0).applyMatrix4(pair.basis);
    // Keep the root in continuous motion. Distant fine gestures can be
    // sampled more sparsely with no jitter in the carriage's silhouette.
    if(pair.detail===2&&t>previous&&t-previous<.136) {
      model.position.copy(seat);model.rotation.y=Math.PI/2-pair.heading;
      return;
    }
    previous=t;
    pose.release();
    cast.animate(seat,pair.heading,0,t+pair.i*.47,dt);
    pose.prepare();
    const tug=.026*pair.power*Math.sin(offset-.62);
    if(pair.detail===2){
      pose.left(.178,1.137+tug,.442,1,.67,-1,-.14);
      pose.right(-.178,1.142-tug,.438,1,-.67,-1,-.14);
      return;
    }
    left(hands[0].set(.19,1.187+tug,.497+tug),GRIP.left,GRIP.along,1,.67,-1,-.14);
    right(hands[1].set(-.19,1.197-tug,.497-tug),GRIP.left,GRIP.along,1,-.67,-1,-.14);
    for(const hand of hands)hand.applyMatrix4(model.matrixWorld);
    leather.add(pair,hands,t);
  }
  return {model,record};
}

export function coachmen(world,entries) {
  const root=new Group();
  root.name='Cavalcade · outriders';
  world.scene.add(root);
  const occupants=[];
  const leather=reins(root,entries.length);
  function begin() {
    root.visible=true;
    leather.begin();
    for(const cast of occupants)if(cast)cast.model.visible=false;
  }
  function record(pair,t,dt){
    const cast=occupants[pair.i]??=driver(world,pair,root);
    cast.record(pair,t,dt,leather);
  }
  return {begin,record,end:leather.end,hide(){root.visible=false}};
}
