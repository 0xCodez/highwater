import {Color,Matrix4,Quaternion,Vector3} from 'three';
import {angleGap,bearing,clamp,color,DEG,ease,range,smooth,TAU,vec} from './field.js';
import {command,originOf,pitch,roll,shift,stretch,turn} from './event-motion.js';
import {HOLSTER} from './arms.js';
import {posing} from './pose.js';
import {handRig} from './combat-grip.js';

const CUE={
  call:11.4,carrier:.583,swing:6.62,period:.864,drag:.813,reed:8.11,cycle:1.25,
  cover:1.338,lever:.483,shutter:3.54,tap:.604,broadcast:.946,gesture:.82
};
const PRESSURE={
  minimum:.24,delay:.186,cutoff:2.077,drain:.953,refill:.1026,open:.314,
  close:.409,tail:1.633,damping:13,frequency:19,sweep:125,turn:267
};
const BOOK=[
  ['First page','Under the rain marks, someone drew the two oaks. Between them, a tiny stool and a row of blue notes.'],
  ['In the margin','The old bells do not all sound alike. The mill calls us out. The bronze bell calls us in. The flowers call us down.'],
  ['A folded note','Meet us at the Summer House. I’ve left the lamp on by the stairs.   — Mira']
];

const line=new Vector3(),receiver=new Vector3(),goal=new Vector3();
const dock=new Quaternion(),atEar=new Quaternion(),axis=new Vector3();
const up=new Vector3(0,1,0);
// The earpiece is 175 mm out from the pivot in authoring coordinates.
// Its grille faces -Y. Aim that face inwards, keeping the grip clear of hair.
const CALL={scale:.62,cup:[.175,-.083,0],ear:[.105,1.636,.042]};
const rail=new Vector3(.151,.438,-.89).normalize();
const fingers=new Vector3(1,0,0).cross(rail).normalize();
const basis=new Matrix4(),outside=new Vector3(),transverse=new Vector3();
const base=color('worklight'),cool=color('summer').lerp(color('glint'),.38);
const fire=color('wax').lerp(base,.64);
const oneShotNear=(source,at,limit)=>1-smooth(at.distanceTo(source),limit*.23,limit);

// Restrict each prompt by horizontal reach and by the source's own floor.
// A high bell hangs above the cord, so its allowance is larger than a dial's.
const DEVICES=[
  ['bell','HWAssemblyBell',3.4,3.07],
  ['reed','HWReed',2.45,1.82],
  ['book','HWBookCover',2.14,1.67],
  ['lamp','HWHearthLamp',2.48,1.93],
  ['mill','HWMillValve',2.35,1.97],
  ['gates','HWSpillLever',2.71,2.03],
  ['fire','HWCampEmbers',3.43,2.09],
  ['wire','HWPhone',2.09,2.02],
  ['gram','HWDisc',2.24,1.95],
  ['tap','HWTap',2.13,1.86],
  ['radio',[539.5,61.81,13.35],4.26,2.02],
  ['studio',[560,64.33,13.1],3.63,1.97]
];

export function fieldDevices(world,api) {
  const {actor,scenery}=world;
  const {uBeacon,uFlow,uPower,uLight,uWake}=world.lights.state;
  const devices=DEVICES.map(([id,tag,radius,height])=>({
    id,center:typeof tag==='string'?originOf(scenery,tag):vec(tag),radius,height
  })).filter(device=>device.center);
  const centres=Object.fromEntries(devices.map(item=>[item.id,item.center]));
  const settings={gram:true,fire:true,radio:true,studio:false,book:false,gates:false,wire:false,tap:false,lamp:true};
  const level={book:0,tap:0,gates:0,lever:0,studio:0,receiver:0};
  const clock={bell:-Infinity,reed:-Infinity,wire:-Infinity,gesture:-Infinity,wade:-Infinity};
  const gauge={start:-Infinity,cut:0,charge:1,pressure:1,meter:1,rate:0};
  const arms=posing(world.cast.lead);
  const hold=handRig(world.cast.lead.model,1,arms.left);
  const sentinel=originOf(scenery,'HWOakSentinel');
  const cradle=originOf(scenery,'HWPhoneLead');
  const powers=uPower.value.map(()=>new Color());
  const changes=new Set();
  const poseTarget=new Vector3();
  let gramRate=1,angle=0,yaw=0,page=0;
  let rang=false,foot=-1,gesture=null;
  const playing=()=>world.t-clock.reed<CUE.reed;
  const whistle=()=>world.t-gauge.start<gauge.cut;
  const label={
    bell:()=> 'Pull bell cord',
    reed:()=>playing()?'Rest accordion':'Play accordion',
    book:()=>settings.book?'Close book':'Open book',
    lamp:()=>settings.lamp?'Turn lamp off':'Turn lamp on',
    mill:()=>whistle()?'Release whistle':gauge.pressure<PRESSURE.minimum?'Building steam':'Sound mill whistle',
    gates:()=>settings.gates?'Lower sluices':'Raise sluices',
    fire:()=>settings.fire?'Put out fire':'Light fire',
    wire:()=>settings.wire?'Hang up':'Lift receiver',
    gram:()=>settings.gram?'Stop record':'Play record',
    tap:()=>settings.tap?'Close tap':'Run water',
    radio:()=>settings.radio?'Turn radio off':'Tune radio',
    studio:()=>settings.studio?'End broadcast':'Switch on studio lights'
  };

  function select() {
    if(!actor.grounded)return null;
    let target=null,best=1;
    for(const device of devices) {
      const {center,radius,height}=device;
      if(Math.abs(actor.pos.y-center.y)>height)continue;
      const weight=range(actor.pos,center.x,center.z)/radius;
      if(weight<best){target=device;best=weight}
    }
    return target;
  }
  function readPage(next) {
    page=next%BOOK.length;
    world.say(BOOK[page][0],BOOK[page][1],8.8);
    api.cue('Page',.75);
  }
  function hangUp() {
    settings.wire=false;
    api.stop('Receiver');
    if(world.speech?.name==='Mira · On the line')world.speech=null;
  }
  function use(id) {
    const t=world.t;
    clock.gesture=t;
    gesture=id;
    if(id==='mill') {
      if(whistle()) {
        gauge.cut=t-gauge.start;
        api.stop('Whistle');
      } else if(gauge.pressure>=PRESSURE.minimum) {
        gauge.start=t;
        gauge.charge=gauge.pressure;
        gauge.cut=PRESSURE.cutoff;
        api.cue('Whistle',.94*gauge.pressure);
      } else return;
      api.cue('Mechanism',.37);
      return;
    }
    if(id in settings)settings[id]=!settings[id];
    switch(id) {
      case 'bell':
        api.stop('Shift');
        api.cue('Shift',.97);
        clock.bell=t;
        break;
      case 'reed':
        if(playing()) {
          api.stop('Reed');
          clock.reed=-Infinity;
        } else {
          api.cue('Reed',.89);
          clock.reed=t;
        }
        break;
      case 'book':
        if(settings.book)readPage(0);
        else {
          if(world.speech?.name===BOOK[page][0])world.speech=null;
          api.cue('Page',.57);
        }
        break;
      case 'wire':
        clock.wire=t;
        api.stop('Ringer');
        if(settings.wire) {
          api.cue('Receiver',.84);
          const progress=world.town?.progress;
          const message=progress?.complete?'Ren left the record on again. Listen. Can you hear the needle turning?':
            progress?.ready?'Four seals! I’ve lit the lanterns. Meet us at the Summer House at sunset.':
            'When you’ve found everyone and cleared the four trials, come to the Summer House. I’ll save you a seat.';
          world.say('Mira · On the line',message,8);
        } else {
          hangUp();
          api.cue('Mechanism',.52);
        }
        break;
      case 'gates':
        api.cue('Mechanism',.74);
        api.stop('Gates');
        api.cue('Gates',.84);
        world.say('Spillway',settings.gates?'The four gates are lifting. Watch the water from Glass cliff.':'The gates are closing. The pool below the dam will quiet down.',5.7);
        break;
      case 'studio':
        api.cue('Mechanism',.71);
        if(settings.studio)world.say('On the air','The red light is on. From the street to the upper gallery, every receiver is listening.',5.7);
        break;
      case 'tap':case 'lamp':
        api.cue('Mechanism',.36);
        return;
      default:
        api.cue('Mechanism',.51);
    }
    world.record(id);
  }
  function commands() {
    const target=select();
    if(!target)return;
    const {id}=target;
    const result=[command(label[id](),()=>use(id))];
    if(id==='book'&&settings.book)result.push(command('Turn page',()=>readPage(page+1),true));
    return result;
  }
  function ramp(name,target,seconds,dt) {
    const initial=level[name];
    const next=level[name]=clamp(initial+(target?dt:-dt)/seconds);
    return next!==initial||next>0&&next<1;
  }
  function mechanisms(dt,t) {
    if(ramp('book',settings.book,CUE.cover,dt)) {
      scenery.each('HWBookCover',matrix=>pitch(matrix,174*DEG*smooth(level.book,0,.687)));
      scenery.each('HWBookLeaf',matrix=>pitch(matrix,167*DEG*smooth(level.book,.258,1)));
    }
    if(ramp('lever',settings.gates,CUE.lever,dt))
      scenery.each('HWSpillLever',matrix=>roll(matrix,-48*DEG*smooth(level.lever)));
    if(ramp('gates',settings.gates,CUE.shutter,dt)) {
      scenery.each('HWSpillGate',(matrix,i)=>{
        const delay=.063*(Math.abs(i-1.5)-.5);
        shift(matrix,0,0,2.48*smooth(level.gates,delay,.844+delay));
      });
      scenery.each('HWSpillFlow',(matrix,i)=>{
        const delay=.081+.063*(Math.abs(i-1.5)-.5);
        const head=smooth(level.gates,delay,.856+delay);
        // Packed placements already have the .28 m minimum spill width.
        stretch(matrix,1,1,1+head*.72/.28);
      });
    }
    uFlow.value.z=.28+.72*smooth(level.gates);
    if(ramp('tap',settings.tap,CUE.tap,dt)||level.tap>0) {
      const water=smooth(level.tap,.286,.74);
      const radius=.611+.368*water+.061*Math.sin(t*32);
      const rim=.951+.047*Math.sin(t*18);
      scenery.each('HWTap',matrix=>turn(matrix,-117*DEG*smooth(level.tap,0,.692)));
      scenery.each('HWThread',matrix=>water>.002&&stretch(matrix,radius,water,radius));
      scenery.each('HWPool',matrix=>water>.935&&stretch(matrix,rim,.83+.308*Math.cos(t*31),rim));
      uFlow.value.x=water;
    }
    ramp('studio',settings.studio,CUE.broadcast,dt);
    uBeacon.value.x=smooth(level.studio);
    uBeacon.value.w=+settings.radio;
    uFlow.value.w=+settings.fire;
    scenery.each('HWCampEmbers',()=>settings.fire);
    scenery.each('HWHearthLamp',()=>settings.lamp);
  }
  function steam(dt,t) {
    const elapsed=t-gauge.start;
    const available=elapsed<gauge.cut;
    if(elapsed-dt>gauge.cut+10&&t-dt>0)return;
    const spent=Math.max(0,Math.min(elapsed,gauge.cut)-PRESSURE.delay);
    const refill=Math.max(0,elapsed-gauge.cut);
    const before=gauge.pressure;
    gauge.pressure=Math.min(1,gauge.charge*Math.exp(-PRESSURE.drain*spent)+PRESSURE.refill*refill);
    const error=gauge.meter-gauge.pressure;
    const phase=PRESSURE.frequency*dt;
    const c=Math.cos(phase),s=Math.sin(phase);
    const initial=(gauge.rate+PRESSURE.damping*error)/PRESSURE.frequency;
    const decay=Math.exp(-PRESSURE.damping*dt);
    gauge.meter=gauge.pressure+decay*(error*c+initial*s);
    gauge.rate=decay*PRESSURE.frequency*(initial*c-error*s)-PRESSURE.damping*(gauge.meter-gauge.pressure);
    const flutter=available?1.38*Math.sin(18.63*elapsed)*gauge.pressure:0;
    const angle=DEG*(PRESSURE.sweep*(2*gauge.meter-1)+flutter);
    scenery.each('HWMillNeedle',matrix=>pitch(matrix,angle));
    scenery.each('HWMillFloat',matrix=>shift(matrix,0,0,.32*gauge.pressure));
    const open=smooth(elapsed,0,PRESSURE.open)*(1-smooth(refill,0,PRESSURE.close));
    const discharge=smooth(elapsed,.082,.46)*(1-smooth(refill,.06,PRESSURE.tail));
    scenery.each('HWMillValve',matrix=>pitch(shift(matrix,0,-.03*open,0),PRESSURE.turn*DEG*open));
    scenery.each('HWMillSteam',matrix=>{
      if(discharge<.004)return false;
      const shape=discharge*(.84+.16*before);
      shift(matrix,0,0,refill*.49);
      stretch(matrix,shape,shape,shape);
    });
    uBeacon.value.y=gauge.pressure;
    if(elapsed>=gauge.cut&&elapsed-dt<gauge.cut)api.cue('Mechanism',.23);
  }

  function instruments(dt,t) {
    const bell=t-clock.bell;
    if(bell-dt<CUE.swing) {
      const swing=Math.sin(bell*TAU/CUE.period)*Math.exp(-bell*CUE.drag)*(1-smooth(bell,5.93,CUE.swing));
      scenery.each('HWAssemblyBell',matrix=>roll(matrix,16.94*DEG*swing));
    }
    const age=t-clock.reed;
    if(age-dt<CUE.reed+.2||gesture==='reed'&&t-clock.gesture<.28) {
      const breath=Number.isFinite(age)?(.5-.5*Math.cos(TAU*age/CUE.cycle)):0;
      const weight=smooth(age,0,.164)*(1-smooth(age,7.21,CUE.reed));
      const width=1+(.03-.361*breath)*weight;
      scenery.each('HWReed',matrix=>stretch(matrix,width,1,1));
      scenery.each('HWReedBass',matrix=>{
        const m=matrix.elements;
        const slide=.43*(width-1);
        shift(matrix,m[0]*slide,m[2]*slide,m[1]*slide);
      });
    }
    if(centres.gram&&centres.gram.distanceToSquared(actor.pos)<52*52) {
      gramRate=ease(gramRate,+settings.gram,3.65,dt);
      angle=(world.frozen?t*200*DEG:angle+dt*200*DEG*gramRate)%TAU;
      scenery.each('HWDisc',matrix=>turn(matrix,angle));
    }
    if(sentinel&&sentinel.distanceToSquared(actor.pos)<20*20) {
      const targetYaw=bearing(sentinel,actor.pos)-Math.PI/2;
      const bound=71*DEG*dt;
      yaw+=clamp(angleGap(yaw,targetYaw),-bound,bound);
      scenery.each('HWOakSentinel',matrix=>turn(matrix,yaw));
    }
  }
  function phone(dt,t) {
    if(!cradle||!centres.wire)return;
    const distance=actor.pos.distanceTo(centres.wire);
    if(!rang&&!settings.wire&&distance<5.11) {
      api.cue('Ringer',.72);
      rang=true;
    }
    if(distance>8.38&&rang) {
      api.stop('Ringer');
      rang=false;
    }
    if(settings.wire&&(distance>3.22||t-clock.wire>CUE.call||world.ride?.active))hangUp();
    if(!ramp('receiver',settings.wire,CUE.carrier,dt)&&!settings.wire)return;
    const lift=smooth(level.receiver);
    uBeacon.value.z=lift;
    const c=Math.cos(actor.yaw),s=Math.sin(actor.yaw);
    axis.set(c*rail.z+s*rail.x,rail.y,s*rail.z-c*rail.x);
    outside.set(s,0,-c).addScaledVector(axis,-rail.x).normalize();
    transverse.crossVectors(axis,outside);
    atEar.setFromRotationMatrix(basis.makeBasis(axis,outside,transverse));
    dock.identity().slerp(atEar,lift);
    const [left,height,front]=CALL.ear;
    goal.set(actor.pos.x+left*s+front*c,actor.pos.y+height,actor.pos.z-left*c+front*s);
    goal.sub(line.fromArray(CALL.cup).multiplyScalar(CALL.scale).applyQuaternion(atEar));
    receiver.lerpVectors(centres.wire,goal,lift);
    receiver.y+=.114*Math.sin(lift*Math.PI);
    scenery.each('HWPhone',matrix=>{
      matrix.makeRotationFromQuaternion(dock);
      stretch(matrix,CALL.scale,CALL.scale,CALL.scale);
      matrix.setPosition(receiver);
    });
    // The cast lead is a short vertical coil. Stretch only along its length.
    line.set(-.1085,-.0118,0).applyQuaternion(dock).add(receiver).sub(cradle);
    const distanceToPlug=line.length();
    if(distanceToPlug>.001) {
      atEar.setFromUnitVectors(up,line.normalize());
      scenery.each('HWPhoneLead',matrix=>{
        matrix.makeRotationFromQuaternion(atEar);
        stretch(matrix,.62,distanceToPlug/.147,.62);
        matrix.setPosition(cradle);
      });
    }
  }
  function gesturePose(t) {
    if(!gesture||!world.cast.lead.model.visible||api.locked||world.ride?.active||world.combat?.active)return;
    const age=t-clock.gesture;
    const lift=gesture==='wire'?smooth(level.receiver):0;
    if(age>CUE.gesture&&lift===0)return;
    const reach=smooth(age,0,.244)*(1-smooth(age,.338,CUE.gesture));
    if(reach+lift<.001)return;
    const model=world.cast.lead.model;
    arms.prepare();
    poseTarget.copy(centres[gesture]);
    if(gesture==='bell')poseTarget.y-=1.12;
    if(lift>0)poseTarget.copy(receiver);
    model.worldToLocal(poseTarget);
    poseTarget.y=clamp(poseTarget.y,.86,1.69);
    if(poseTarget.z<0&&lift===0)return;
    if(lift>.532) {
      hold(poseTarget,rail,fingers,.96*smooth(lift,.532,.84),.624,-1.86,.932);
      return;
    }
    const hand=lift>0||poseTarget.x>=0||world.wheel?.equipped!==HOLSTER?1:-1;
    const solve=hand<0?arms.right:arms.left;
    solve(poseTarget.x,poseTarget.y,poseTarget.z,Math.max(lift,.9*reach),hand*.692,-1,-.53);
  }

  function step(dt,t) {
    arms.release();
    for(const i of changes)uPower.value[i].copy(powers[i]);
    changes.clear();
    steam(dt,t);
    instruments(dt,t);
    mechanisms(dt,t);
    phone(dt,t);
    const {pos}=actor;
    const falloff=(id,radius)=>centres[id]?oneShotNear(centres[id],pos,radius):0;
    api.ambience.Fire=Math.max(settings.fire?falloff('fire',11):0,falloff('lamp',10)*.72);
    api.ambience.Record=Math.max(settings.gram?falloff('gram',15):0,settings.radio?falloff('radio',11):0);
    api.ambience.Basin=falloff('tap',8)*uFlow.value.x;
    const beat=Math.floor(actor.stride/.734);
    if(actor.wet&&actor.grounded&&actor.pace>.19&&beat!==foot) {
      const sign=beat%2?.137:-.137;
      clock.wade=t;
      uWake.value.set(pos.x-sign*Math.sin(actor.yaw),pos.z+sign*Math.cos(actor.yaw),0,clamp(actor.pace*.59,.45,1));
      foot=beat;
    }
    uWake.value.z=clamp(t-clock.wade,0,7);
    if(t-clock.wade>3.21)uWake.value.w=0;
  }

  // Restore authored illumination at the next step before the scene selects
  // its closest lamps again. This avoids frame-to-frame intensity drift.
  function after(dt,t) {
    const feed=(index,tint,strength)=>{
      const energy=uPower.value[index];
      powers[index].copy(energy);
      energy.copy(tint).multiplyScalar(strength);
      changes.add(index);
    };
    for(let i=0;i<uLight.value.length;i++) {
      const {x,y,z}=uLight.value[i];
      if(Math.abs(x-528)<.05&&Math.abs(z-282)<.05) {
        const flutter=1+.133*Math.sin(t*10.93)+.076*Math.cos(t*28.6)+.063*Math.sin(t*4.28);
        feed(i,fire,settings.fire?flutter*(world.lighting===2?4.1:2.7):0);
      } else if(Math.abs(x-66.45)<.05&&Math.abs(z-64.69)<.05) {
        feed(i,base,settings.lamp?1.4:0);
      } else if(Math.abs(x-560)<2.9&&Math.abs(z-64.33)<3.4&&y>14.5&&y<17.45) {
        const live=smooth(level.studio,.098*i,.098*i+.46);
        const brightness=1.22+live*(3.58+.802*Math.cos(t*2.166+2.41*i));
        feed(i,i%2&&live>.24?cool:base,brightness);
      } else if(settings.radio&&Math.abs(x-539.46)<.05&&Math.abs(z-60.86)<.05) {
        feed(i,base,1.58+.17*Math.sin(t*4.3));
      }
    }
    gesturePose(t);
  }
  function reset() {
    arms.release();
    if(playing())api.stop('Reed');
    if(rang)api.stop('Ringer');
    if(settings.wire)hangUp();
    if(whistle())api.stop('Whistle');
    scenery.each('HWReed',()=>true);
    scenery.each('HWReedBass',()=>true);
    scenery.each('HWAssemblyBell',()=>true);
    scenery.each('HWPhone',()=>true);
    scenery.each('HWPhoneLead',()=>true);
    scenery.each('HWMillSteam',()=>false);
    scenery.each('HWThread',()=>settings.tap);
    scenery.each('HWPool',()=>settings.tap);
    level.receiver=0;
    foot=-1;gesture=null;rang=false;
    uBeacon.value.z=uWake.value.w=0;
    for(const key of Object.keys(clock))clock[key]=-Infinity;
    Object.assign(gauge,{start:-Infinity,cut:0,charge:1,pressure:1,meter:1,rate:0});
    steam(0,0);
  }
  return {step,after,commands,reset,get melody(){return world.t-clock.reed}};
}
