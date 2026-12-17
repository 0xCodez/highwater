import * as THREE from 'three';
import {posing,swing} from './pose.js';
import {Detail} from './town-portraits.js';
import {angleGap,bearing,color,mulberry32,clamp,smooth,TAU} from './field.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z),finger=new THREE.Vector3();
const GOODS=['bread','crate','case','book'];
const TIMING={wave:6.13,beckon:5.47,talk:2.85,gesture:3.218,rest:4.57,blink:4.916};
const contents=key=>color(key);
const tint=(key,t)=>contents(key).multiplyScalar(t);
const unitBox=new THREE.BoxGeometry(1,1,1);
export function box(shape,pigment,x,y,z,w,h,d) {
  const body=unitBox;
  const positions=body.attributes.position;
  const first=shape.positions.length/3;
  for(let i=0;i<positions.count;i++){
    shape.positions.push(x+w*positions.getX(i),y+h*positions.getY(i),z+d*positions.getZ(i));
    shape.uv.push(body.attributes.uv.getX(i),body.attributes.uv.getY(i));
    shape.colours.push(pigment.r,pigment.g,pigment.b);
  }
  for(const index of body.index.array)shape.indices.push(index+first);
}

function crate(loaves) {
  const form=new Detail();
  const oak=contents('cedar'),slat=contents('cork'),gilt=contents('inlay');
  const paper=contents('chalk');
  const h=loaves?.112:.195;
  const random=mulberry32(9813);
  for(let side of [-1,1]) {
    for(let post of [-1,1])box(form,oak,side*.191,0,post*.142,.028,h,.031);
    for(let i=0;i<2;i++){
      const y=(i-.5)*h*.48;
      box(form,tint('cord',.76+random()*.46),side*.205,y,0,.012,h*.41,.312);
      box(form,i===0?slat:oak,0,y,side*.157,.423,h*.41,.013);
      for(const post of [-1,1])form.ellipsoid(gilt,V(post*.192,y,side*.164),.004,.004,.0024,6,4);
    }
  }
  box(form,oak,0,-h*.5,0,.42,.014,.303);
  if(loaves){
    box(form,paper,0,.009,0,.393,.055,.291);
    for(let j=-2;j<=2;j++) {
      const x=j*.075;
      form.ellipsoid(tint('wax',1.15+random()*.27),V(x,.057,0),.041,.047,.131,10,7);
      for(let g=-2;g<=2;g++){
        const z=g*.039;
        form.ellipsoid(tint('flax',1.18),V(x,.102-.0078*g*g,z),.022,.004,.0048,5,3);
      }
    }
  } else {
    box(form,tint('hide',.6),0,.044,0,.387,.043,.287);
    for(let j=-2;j<=2;j++)for(let k=-1;k<3;k++) {
      const x=j*.073,z=(k-.5)*.071;
      form.ellipsoid(contents(random()>.36?'poppy':'pollen'),V(x,.097+random()*.019,z),.036,.033,.036,7,4);
      form.ellipsoid(contents('leaf'),V(x+.012,.138,z),.016,.004,.007,5,3);
    }
  }
  return form.panel(loaves?'Warm bread':'Market produce',.743);
}
function casework() {
  const form=new Detail();
  const hide=contents('hide'),trim=contents('seam'),strap=contents('hair'),brass=contents('brass');
  box(form,hide,0,0,0,.166,.279,.415);
  for(const side of [-1,1]){
    box(form,strap,0,0,.149*side,.172,.289,.027);
    box(form,brass,-.089,.046,.149*side,.007,.042,.035);
    box(form,brass,0,.155,.092*side,.043,.027,.026);
    for(const top of [-1,1])box(form,trim,0,.121*top,.182*side,.178,.051,.062);
  }
  form.cord(strap,[V(0,.145,-.097),V(0,.18,-.085),V(0,.196,-.049),V(0,.196,.052),V(0,.18,.083),V(0,.145,.098)],.016,7,10);
  box(form,contents('tag'),-.087,.013,.028,.004,.057,.117);
  box(form,contents('signal'),-.09,.024,.036,.003,.007,.071);
  return form.panel('Rail case',.533);
}
function ledger() {
  const form=new Detail();
  const paper=contents('chalk'),ink=contents('smoked'),linen=contents('lake');
  for(const side of [-1,1]){
    box(form,linen,side*.074,-.017,0,.156,.008,.211);
    box(form,paper,side*.074,-.006,0,.139,.021,.192);
    box(form,contents('signal'),side*.074,.006,.079,.098,.003,.01);
    for(let i=0;i<8;i++)box(form,ink,side*.074,.006,.051-i*.016,.096-(i%3)*.016,.0025,.003);
  }
  box(form,linen,0,-.012,0,.019,.033,.206);
  box(form,contents('poppy'),.003,.009,-.022,.008,.003,.192);
  return form.panel('Shipping ledger',.754);
}

function neckwear(look) {
  const form=new Detail();
  const mira=look===0,kaya=look===2;
  const main=contents(mira?'poppy':kaya?'smoked':'hide');
  const stripe=contents(mira?'inlay':kaya?'cloud':'brass');
  if(mira||kaya){
    const width=kaya?.129:.117;
    form.grid(44,18,(u,v)=>{
      const fold=1.08-.28*Math.sin(v*TAU*3+u*TAU*2);
      return (kaya?stripe:main).clone().multiplyScalar(fold);
    },(u,v)=>{
      const angle=u*TAU,front=Math.cos(angle);
      const wave=.012*Math.cos(3*angle+v*5)+.0038*Math.sin(9*angle);
      const r=width+.006*Math.sin(v*5.6*TAU+angle)-.033*v+.014*Math.sin(v*Math.PI);
      const sag=(kaya?.159:.123)*Math.pow(Math.max(0,front),3)*(1-v);
      return V(r*Math.sin(angle),1.498+.081*v+wave-sag,.041+(r+.018)*front+(kaya?.046*(1-v)*Math.max(0,front):0));
    });
    for(const height of [.19,.79]) {
      const thread=[];
      for(let i=0;i<=44;i++){
        const angle=TAU*i/44,front=Math.cos(angle),v=height;
        const r=width+.006*Math.sin(v*5.6*TAU+angle)-.033*v+.014*Math.sin(v*Math.PI)+.002;
        const sag=(kaya?.159:.123)*Math.pow(Math.max(0,front),3)*(1-v);
        thread.push(V(r*Math.sin(angle),1.498+.081*v+.012*Math.cos(3*angle+v*5)+.0038*Math.sin(9*angle)-sag,.041+(r+.018)*front+(kaya?.046*(1-v)*Math.max(0,front):0)));
      }
      form.cord(kaya?main:stripe,thread,.0022,4,48);
    }
    if(mira) {
      form.cord(main,[V(-.073,1.527,.135),V(-.105,1.48,.156),V(-.108,1.388,.202),V(-.079,1.295,.222)],v=>.042*(1-.23*v),6,13,.32);
      form.ellipsoid(main,V(-.09,1.49,.16),.046,.032,.028);
      form.ellipsoid(stripe,V(-.089,1.494,.186),.011,.011,.004,12,6);
    } else {
      form.cord(contents('inlay'),[V(-.087,1.482,.156),V(-.04,1.381,.217),V(.002,1.331,.257),V(.047,1.387,.216),V(.09,1.48,.152)],.003,5,18);
      form.ellipsoid(contents('bronze'),V(0,1.328,.26),.028,.028,.008);
      form.ellipsoid(contents('riverEye'),V(0,1.328,.268),.022,.022,.005);
    }
  } else {
    // A cross-grain leather apron and brass buckles identify the armoursmith.
    form.grid(16,18,(u,v)=>main.clone().multiplyScalar(.84+.11*Math.sin(18*u+v*3)+.12*v),(u,v)=>{
      const width=.201-.058*v;
      const x=width*(u*2-1);
      return V(x,.986+v*.449,.231+.036*Math.sin(v*3.2)-x*x*1.37+.004*Math.sin(37*u+4*v));
    },false,false);
    for(const side of [-1,1]) {
      form.cord(contents('hair'),[V(side*.138,1.427,.209),V(side*.149,1.506,.13),V(side*.147,1.552,.036),V(side*.149,1.519,-.085),V(side*.166,1.354,-.153)],.023,7,12,.57);
      form.ellipsoid(stripe,V(side*.129,1.418,.22),.015,.016,.005);
    }
    box(form,contents('wax'),0,1.19,.274,.181,.022,.008);
    box(form,contents('bronze'),.073,1.19,.28,.014,.013,.004);
  }
  return form.panel('Working clothes',.705);
}

function bind(surface,rig,bone) {
  const skeleton=rig.body.skeleton;
  const index=skeleton.bones.indexOf(bone);
  if(index<0)return;
  surface.matrixAutoUpdate=false;
  surface.matrix.copy(skeleton.boneInverses[index]);
  surface.matrixWorldNeedsUpdate=true;
  bone.add(surface);
}
function lookAt(guest,world,t,speaking,turn) {
  const {rig,person}=guest;
  const actor=world.actor;
  const glance=turn||guest.follow&&guest.pace<.31;
  const weight=glance?.73:.21;
  const side=angleGap(guest.yaw,bearing(guest.at,actor.pos));
  const tilt=clamp((guest.at.y+1.592*person.scale-actor.pos.y-1.6)*.55,-.21,.21);
  const nod=speaking?.048*Math.sin(t*6.36):.014*Math.sin(t*1.51);
  rig.head.rotateY(-clamp(side,-.7,.7)*weight+.041*Math.sin(t*1.91));
  rig.head.rotateX((glance?tilt:person.prop==='book'?.287:.017)+nod);
  if(!person.friend)return;
  const face=guest.portrait.face,cycle=t+person.look*.929;
  const closed=smooth(Math.cos(cycle*TAU/TIMING.blink),.987,1);
  face.morphTargetInfluences[0]=.165+.835*closed;
  guest.portrait.lashes.morphTargetInfluences[0]=face.morphTargetInfluences[0];
  face.morphTargetInfluences[1]=speaking?clamp(.31+.54*Math.sin(18.6*t)+.27*Math.cos(t*31.33)):0;
  face.morphTargetInfluences[2]=glance?.61+.12*Math.sin(3.1*t):.16;
}

function pointFingers(guest,side,x,y,z,weight) {
  const {rig}=guest;
  const fingers=side===1?rig.leftTip:rig.rightTip;
  if(!fingers)return;
  finger.set(x,y,z).applyMatrix4(rig.model.matrixWorld);
  swing(fingers.parent,fingers,finger,weight);
}

export function arrivals(world) {
  const goods={bread:crate(true),crate:crate(false),book:ledger(),case:casework()};
  const trim=[0,1,2].map(neckwear);
  function restore(guest){guest.rig.pose?.release()}
  function release(guest){
    restore(guest);
    if(guest.parcel)guest.parcel.removeFromParent();
    if(guest.portrait) {
      guest.portrait.head.removeFromParent();guest.portrait.collar.removeFromParent();
    }
  }
  function dress(guest) {
    const {rig,person}=guest;
    rig.leftTip??=rig.model.getObjectByName('middle_01_l');
    rig.rightTip??=rig.model.getObjectByName('middle_01_r');
    if(person.friend){
      if(!guest.portrait){
        const head=world.cast.portraits[person.look],collar=trim[person.look];
        guest.portrait={head,collar,face:head.getObjectByName('Face'),lashes:head.getObjectByName('Eyelashes')};
      }
      bind(guest.portrait.head,rig,rig.head);
      bind(guest.portrait.collar,rig,rig.model.getObjectByName('spine_03'));
    }
    if(GOODS.includes(person.prop)){
      guest.parcel??=goods[person.prop].clone();
      rig.model.add(guest.parcel);
    }
  }
  function pose(guest,t,speaking,turn) {
    const {person,rig,range}=guest;
    if(guest.first)dress(guest);
    const produce=guest.parcel;
    if(produce) {
      produce.visible=range<19&&!guest.follow&&!guest.meeting;
      produce.castShadow=world.tuning.shadows&&range<11;
    }
    const atWork=produce?.visible;
    if(range>16&&!person.friend&&!atWork)return;
    const hands=rig.pose??=posing(rig);
    hands.prepare();
    lookAt(guest,world,t,speaking,turn);
    const cycle=t+person.phase*13;
    const wave=.5+.5*Math.sin(TIMING.wave*cycle);
    const step=Math.sin(rig.phase*TAU);
    if(atWork) {
      const up=rig.walk*(.013-.018*Math.abs(step));
      if(person.prop==='case') {
        const depth=.023+step*.097*rig.walk;
        produce.position.set(-.375,.691+up,depth);
        produce.rotation.x=step*.154*rig.walk;
        hands.right(-.362,.973+up,depth-.011,1,-.82,-.61,-.43);
        pointFingers(guest,-1,-.377,.855+up,depth+.012,.84);
      } else if(person.prop==='book') {
        const rise=1.246+up+.028*Math.cos(cycle*1.28);
        produce.position.set(.012,rise,.371);
        produce.rotation.x=-.59+.03*Math.cos(cycle*1.28);
        hands.left(.157,rise-.052,.324,.989,.93,-1,-.41);
        hands.right(-.157,rise-.043,.318,.98,-.93,-1,-.31);
        for(let side of [-1,1])pointFingers(guest,side,side*.077,rise-.023,.395,.76);
      } else {
        const rise=1.094+up;
        produce.position.set(0,rise,.375);
        for(const side of [-1,1]){
          const arm=side===-1?hands.right:hands.left;
          arm(side*.259,rise-.027,.303,1,side*.81,-1,-.49);
          pointFingers(guest,side,side*.212,rise-.055,.396,.92);
        }
      }
      return;
    }
    if(guest.follow&&guest.pace>.29)return;
    const pulse=smooth(Math.sin(cycle*TAU/TIMING.gesture),.05,.63);
    const waveCue=smooth(Math.cos(cycle*TAU/TIMING.beckon),.46,.94);
    if(guest.stepAside>.08){
      hands.right(-.31,1.32,.31,.76*guest.stepAside,-.97,-1,-.38);
    } else if((person.prop==='wave'||person.friend)&&turn&&!speaking) {
      const emphasis=person.friend?Math.max(0,1-smooth(t-world.begin,.83,1.54)):waveCue;
      hands.left(.421+.075*wave,1.608,.209,emphasis,.87,-1,-.048);
      pointFingers(guest,1,.399+.153*wave,1.777,.245,emphasis*.97);
    } else if(speaking||person.prop==='chat') {
      const amount=pulse*(speaking?.96:.73);
      hands.right(-.177-.028*wave,1.225+.075*wave,.401,amount,-.83,-1,-.29);
      pointFingers(guest,-1,-.101,1.345,.485,amount*.87);
    } else if(person.prop==='wave'&&guest.pace<.2) {
      hands.left(.232,1.121,.229,.54*waveCue,.91,-1,-.21);
    }
  }
  return {restore,release,pose};
}
