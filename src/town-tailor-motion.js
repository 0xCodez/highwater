import {Vector3} from 'three';
import {angleGap,bearing,clamp,ease,smooth,TAU} from './field.js';
import {posing,swing} from './pose.js';

// Residents can trade places in the animation pool or move into the street
// response system. The appearance and blink phase travel with the outfit.
const people=new WeakMap();
export function identity(material,profile) {people.set(material,profile)}

const counter=new Vector3(),sight=new Vector3();
const gesture=(time,length)=>smooth(Math.cos(time*TAU/length),.527,.975);
function attendant(rig) {
  const stance=posing(rig);
  const joint=name=>rig.model.getObjectByName(name);
  const spine=joint('spine_02'),chest=joint('spine_03'),head=joint('head');
  const hand=joint('hand_r'),index=joint('middle_01_r');
  const fingers=['index','middle','ring','pinky'].flatMap(digit=>[joint(digit+'_01_r'),joint(digit+'_02_r')]);
  let attention=0;
  function pose(profile,at,yaw,time,dt,visitor) {
    const pace=profile.pace,stamp=profile.phase;
    const clock=time*pace+stamp;
    const gap=angleGap(yaw,bearing(at,visitor.pos));
    const near=1-smooth(at.distanceToSquared(visitor.pos),6.4,20.3);
    const interest=near*(1-smooth(Math.abs(gap),.36,1.28));
    attention=ease(attention,interest,5.34,dt);
    const lookDown=gesture(clock+.92,8.76)*(1-.88*attention);
    const nod=gesture(clock+.52,5.17)*attention;
    const greeting=gesture(clock+2,6.72)*(.29+.71*attention);
    const breath=Math.sin(clock*1.667),shift=Math.sin(clock*.824);
    const shoulder=shift*.027+.014*Math.sin(clock*.39);
    stance.prepare();
    // Feet stay in the floor animation. Let the thorax carry a small weight
    // shift before the head settles on the customer or the counter.
    spine.rotateZ(shoulder);
    spine.rotateX(.019+.032*attention+.083*lookDown);
    chest.rotateY(.052*shift+greeting*.139);
    chest.rotateX(.0093*breath);
    head.rotateY(-clamp(gap,-.524,.524)*attention*.527-.047*shift+.057*Math.cos(clock*.946));
    head.rotateX(.219*lookDown+.068*nod+.017*Math.sin(clock*3.57));
    head.rotateZ(-shoulder*1.19-.048*nod);
    const handHeight=1.121+.103*greeting+.014*breath;
    stance.right(-.262+.132*greeting,handHeight,.287+.135*greeting,.726+.261*greeting,-.854,-1,-.29);
    stance.left(.214+.042*shift,1.041+.037*lookDown,.312,.61+.242*lookDown,.75,-1,-.341);
    counter.set(-.046,handHeight+.025+.118*greeting,.561).applyMatrix4(rig.model.matrixWorld);
    swing(hand,index,counter,.69+.16*greeting);
    for(let i=0;i<fingers.length;i++)fingers[i].rotateX((.162+.016*i)*(1-greeting*.78));
    return attention;
  }
  return {pose,restore:stance.release};
}

// The walk and run clips continue to plant both feet. Offset three upper
// joints only, before a parcel, a book or a greeting places the hands.
// The prop solve is restored first by town-crowd on the next animation tick.
function pedestrian(rig) {
  const spine=rig.model.getObjectByName('spine_02');
  const chest=rig.model.getObjectByName('spine_03');
  const joints=[spine,chest,rig.head];
  const original=joints.map(joint=>joint.quaternion.clone());
  let held=false;
  function restore() {
    if(!held)return;
    for(let i=0;i<joints.length;i++)joints[i].quaternion.copy(original[i]);
    held=false;
  }
  function pose(profile,clock,interest,speaking,range) {
    const strength=(1-smooth(range,12.3,18))*(1-.66*rig.run);
    if(strength<.001)return;
    for(let i=0;i<joints.length;i++)original[i].copy(joints[i].quaternion);
    held=true;
    const lean=profile.features.w,weight=profile.features.z;
    const resting=1-rig.walk;
    const step=Math.sin(rig.phase*TAU)*rig.walk;
    const inhale=Math.sin(clock*(1.29+weight*.411));
    const shoulder=resting*(.032*Math.sin(clock*.738)+.019*lean)+step*.017;
    const turn=resting*.051*Math.cos(clock*.44)+step*(.011+.027*weight);
    spine.rotateZ(shoulder*strength);
    spine.rotateX((.048*weight+.008*inhale+.021*interest)*strength);
    chest.rotateY(turn*strength);
    chest.rotateX((.012*inhale+.016*lean)*strength);
    // Let the head lag the shift in weight. A sideways glance relaxes when
    // the existing dialogue pose turns the head to face the traveller.
    rig.head.rotateZ((-shoulder*.928+.016*lean)*strength);
    rig.head.rotateY((.071*Math.sin(clock*.753)*(1-interest)-.828*turn)*strength);
    rig.head.rotateX((-.034*weight-.011*inhale+(speaking?.021*Math.sin(clock*7.28):0))*strength);
  }
  return {restore,pose};
}

export function manner(rig) {
  let host=null,walker=null;
  function restore(){host?.restore();walker?.restore()}
  function animate(time,dt,at,yaw,state) {
    const profile=people.get(rig.body.material);
    if(!profile)return;
    const {actor,clerks,speaking}=state;
    const member=rig.guest;
    const serving=!member&&rig.model.parent===clerks;
    const face=profile.life;
    const cycle=time*profile.pace+profile.phase;
    const speakingNow=!!member&&member.person.id===speaking;
    let gaze=0,interest=0;
    if(actor) {
      const distance=at.distanceToSquared(actor.pos);
      // Pedestrians already turn and nod through their ordinary prop poses.
      // Only clerks placed directly in the street scene need a counter pose.
      if(serving) {
        if(distance<48){
          host??=attendant(rig);
          interest=host.pose(profile,at,yaw,time,dt,actor);
        }
      } else if(member) {
        interest=1-smooth(distance,2.96,13.65);
        if(member.range<18&&!member.roadStep) {
          walker??=pedestrian(rig);
          walker.pose(profile,cycle,interest,speakingNow,member.range);
        }
      }
      if(distance<28) {
        sight.subVectors(actor.pos,at);
        const angle=angleGap(yaw,Math.atan2(sight.z,sight.x));
        if(Math.abs(angle)<.87)gaze=-clamp(angle,-.353,.353)*.0046;
      }
    }
    const blinkTime=cycle%profile.period;
    const blink=1-smooth(Math.abs(blinkTime-.114),.015,.10);
    const second=profile.double?1-smooth(Math.abs(blinkTime-.424),.003,.079):0;
    const dart=Math.sin(cycle*2.279)+Math.cos(cycle*4.122)*.37;
    face.x=Math.max(blink,second);
    face.y=gaze+.00084*dart;
    face.z=clamp(profile.smile+interest*(serving?.475:.346)+.058*Math.sin(cycle*2.81),-.32,1);
    const syllable=clamp(.393+.406*Math.sin(cycle*17.61)+.298*Math.sin(cycle*31.17));
    face.w=speakingNow?syllable:serving?syllable*interest*gesture(cycle+2,6.72)*.41:0;
  }
  return {animate,restore};
}
