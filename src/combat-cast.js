import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Forge} from './kit.js';
import {color,TAU,smooth} from './field.js';
import {reflectMetal} from './combat-metal.js';
import {species} from './combat-profile.js';

const vector=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const disc=new THREE.Quaternion().setFromAxisAngle(vector(1,0,0),-Math.PI/2);
const hinge=new THREE.Quaternion().setFromAxisAngle(vector(0,1,0),Math.PI/2);
const dark=color('pupil'), fire=color('poppy'), flare=color('noon'), frost=color('summer');
const RIGHT=1,LEFT=-1;
const SIDES=[LEFT,RIGHT];

// Press each rigid part into a single draw. Brass bezels, rotor blades,
// rivets and lacquered panels all keep their own linear vertex colours.
export class Press extends Forge {
  finish() {
    const list=[];
    for(const [key,parts] of this.pieces) {
      const tint=color(key);
      for(const part of parts) {
        const count=part.attributes.position.count;
        const rgb=new Float32Array(count*3);
        for(let i=0;i<count;i++)tint.toArray(rgb,i*3);
        part.setAttribute('color',new THREE.BufferAttribute(rgb,3));
        list.push(part);
      }
    }
    return mergeGeometries(list,false);
  }
  // Double-sided metal feathers with a raised spine and a pale bevel.
  feather(tint,start,finish,span,arch) {
    const mid=start.clone().lerp(finish,.47);
    const left=mid.clone().sub(span),right=mid.clone().add(span);
    const rib=mid.clone().add(arch);
    this.sheet(tint,[left,finish,rib, rib,finish,right, start,left,rib, rib,right,start]);
    this.pipe('inlay',start,rib,.008,.006,5);
    this.pipe('silver',rib,finish,.006,.002,5);
  }
}

function fuselage(type) {
  const frame=new Press(),{colour,stripe,armour,shoots,boss}=type;
  frame.bead('bronze',0,-.032,0,.268,.207,.246,24);
  frame.bead(colour,0,.031,-.038,.253,.23,.243,24);
  // A riveted spine and the gaps between the radial shell plates follow
  // the same ellipsoid as the lacquer. The crest reads up close through
  // the sight while the large colour blocks remain legible at a distance.
  for(const side of SIDES) {
    for(const seam of [.536,1.144,1.746]) {
      const petal=angle=>vector(side*Math.sin(seam)*Math.cos(angle)*.255,
        .031+.232*Math.sin(angle),-.038+.245*Math.cos(seam)*Math.cos(angle));
      let previous=petal(.066);
      for(let i=1;i<=8;i++) {
        const end=petal(.066+.168*i);
        frame.pipe('soot',previous,end,.0026,.0022,5);
        if(i===3||i===5||i===7)frame.bead(stripe,end.x,end.y,end.z,.0052,.0052,.0052,6);
        previous=end;
      }
    }
    frame.pipe(stripe,vector(side*.037,.184,.147),vector(side*.012,.241,.065),.0073,.003,6);
    frame.pipe('brass',vector(side*.012,.241,.065),vector(0,.24,.073),.003,.003,5);
    frame.pipe('soot',vector(side*.198,-.14,.018),vector(side*.144,-.139,.194),.009,.006,7);
  }
  frame.pipe('soot',vector(0,0,.13),vector(0,0,.258),.203,.184,32);
  for(const [z,r,gauge,alloy] of [[.187,.19,.017,stripe],[.232,.19,.013,'bronze'],[.25,.175,.009,'inlay'],[.269,.124,.011,'silver'],[.288,.106,.006,'pupil']])
    frame.ring(alloy,0,0,z,r,gauge,null,28);
  for(let i=0;i<12;i++) {
    const a=i*TAU/12;
    const x=Math.cos(a),y=Math.sin(a);
    frame.pipe(i%3?'brass':stripe,vector(.122*x,.122*y,.266),vector(.17*x,.17*y,.258),.008,.011,5);
    frame.bead('glint',.171*x,.171*y,.26,.008,.008,.013,6);
    for(let j=1;j<=3;j++) {
      const mark=a+j*TAU/48;
      const thread=(radius,depth)=>vector(Math.cos(mark)*radius,Math.sin(mark)*radius,depth);
      frame.pipe(j===2?'silver':'tarnish',thread(.149,.261),thread(j===2?.17:.161,.262),.0021,.0019,4);
    }
  }
  frame.pipe('pupil',vector(0,0,.238),vector(0,0,.28),.16,.111,20);
  frame.ring('inlay',0,0,.278,.104,.011);
  for(const side of SIDES){
    frame.pipe('pupil',vector(side*.192,.032,0),vector(side*.308,.07,0),.097,.07);
    frame.ring(stripe,side*.275,.062,0,.069,.016,hinge,16);
    frame.pipe('smoked',vector(side*.107,-.138,-.032),vector(side*.18,-.27,.041),.042,.018);
    frame.pipe('inlay',vector(side*.18,-.27,.041),vector(side*.094,-.23,.208),.023,.006,8);
    frame.feather(colour,vector(side*.061,-.048,-.157),vector(side*.214,.043,-.531),
      vector(side*.068,0,.036),vector(0,.047,0));
    if(shoots||boss) {
      frame.pipe('pupil',vector(side*.203,-.07,.079),vector(side*.23,-.085,.393),.062,.046);
      for(const z of [.228,.307,.387])frame.pipe(stripe,vector(side*.229,-.085,z-.012),vector(side*.229,-.085,z),.054);
    }
  }
  if(armour) {
    const count=boss?11:7;
    for(let i=0;i<count;i++) {
      const n=i/(count-1)-.5, angle=n*2.18;
      const x=Math.sin(angle),y=Math.cos(angle);
      const span=(boss?.49:.355)+(i%2?.052:0);
      frame.feather(i%2?stripe:colour,vector(x*.185,y*.185,.043),
        vector(x*span,y*span,-.057),vector(y*.044,-x*.044,0),vector(0,0,.057));
    }
    frame.ring('inlay',0,.023,.043,.251,.017,null,30);
  }
  // Concentric aperture, light sensor and two offset catchlights.
  frame.ring('pupil',0,0,.333,.052,.009,null,20);
  frame.bead('smoked',0,0,.338,.044,.044,.017,12);
  frame.bead('pupil',0,0,.35,.033,.033,.016,10);
  frame.bead('glint',-.013,.014,.364,.011,.011,.005,7);
  return frame.finish();
}

function outrigger(type,side) {
  const plate=new Press(),{stripe,colour,boss,shoots}=type;
  const hub=side*.324;
  plate.pipe('pupil',vector(),vector(hub,.031,0),.039,.049,10);
  for(const sign of SIDES) {
    plate.pipe('inlay',vector(0,0,.018*sign),vector(hub*.799,0,.136*sign),.022,.012,7);
    plate.pipe('smoked',vector(hub*.799,0,.136*sign),vector(hub,.037,0),.016,.033,7);
  }
  plate.ring('pupil',hub,0,0,.23,.035,disc,26);
  plate.ring(stripe,hub,.029,0,.235,.012,disc,26);
  plate.ring('brass',hub,-.029,0,.238,.008,disc,24);
  plate.bead('bronze',hub,0,0,.054,.091,.054,10);
  plate.bead('glint',hub,.076,0,.024,.014,.024,8);
  plate.bead(colour,hub-.12*side,.008,.077,.159,.074,.098,10);
  const count=boss?5:shoots?2:3;
  for(let i=0;i<count;i++) {
    const reach=(boss?.594:.445)-.073*i;
    const z=(i/(count-1)-.5)*.412;
    plate.feather(i===0?stripe:colour,vector(hub+side*.16,.0,z*.53),
      vector(hub+side*reach,.035+i*.023,z-.232),vector(.018*side,0,.065),vector(0,.052,0));
  }
  return plate.finish();
}
function propeller() {
  const fan=new Press();
  for(let i=0;i<5;i++){
    const a=i*TAU/5;
    const spin=v=>v.applyAxisAngle(vector(0,1,0),a);
    const p=spin(vector(.03,0,.02)),q=spin(vector(.186,-.012,.043));
    const r=spin(vector(.201,.018,-.023)),s=spin(vector(.049,.016,-.004));
    fan.sheet(i%2?'iron':'inlay',[p,q,r,p,r,s]);
  }
  return fan.finish();
}

function guardRing() {
  const shield=new Press();
  const count=36;
  for(let i=0;i<count;i++) {
    if(i%6===5)continue;
    const p=(r,a,z)=>vector(Math.cos(a)*r,Math.sin(a)*r,z);
    const a=i*TAU/count,b=(i+1)*TAU/count;
    const x=p(.235,a,.282),y=p(.235,b,.282),z=p(.369,b,.201),w=p(.369,a,.201);
    shield.sheet('patina',[x,y,z,z,w,x]);
    shield.pipe('inlay',z,w,.015,.015,6);
    shield.pipe('inlay',x,y,.009,.009,6);
    if(!i||i%6===0)shield.pipe('silver',x,w,.01,.01,6);
  }
  return shield.finish();
}

// A hand-built radial falloff at the real lens depth. The glows rotate
// with the drone and vanish behind scenery. They are never hit geometry.
function aperture() {
  const geometry=new THREE.RingGeometry(.046,.356,32,6);
  const {position}=geometry.attributes;
  const strength=[];
  for(let i=0;i<position.count;i++) {
    const radius=Math.hypot(position.getX(i),position.getY(i));
    const fade=1-smooth(radius,.063,.345);
    strength.push(1,1,1,fade*fade);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(strength,4));
  return geometry;
}
const haloGeometry=aperture();
const irisGeometry=new THREE.SphereGeometry(1,20,14).scale(.085,.085,.047);
const shared={fan:null,rim:null,layout:new Map()};
export function prepareFlight(id) {castPieces(id)}
function castPieces(id) {
  const pattern=species[id];
  if(!shared.layout.has(id)) {
    shared.layout.set(id,{body:fuselage(pattern),wings:SIDES.map(side=>outrigger(pattern,side))});
    shared.fan??=propeller();
    if(pattern.armour)shared.rim??=guardRing();
  }
  return shared.layout.get(id);
}

// A pair of gimballed lift fans, a shutter and an optical aperture. Meshes
// are pooled per live slot, while all slots share each species' geometry.
export function automaton(world) {
  const model=new THREE.Group();
  const lacquer=new THREE.MeshStandardMaterial({
    vertexColors:true,metalness:.38,roughness:.295,side:THREE.DoubleSide,
    emissive:dark,emissiveIntensity:.2
  });
  reflectMetal(lacquer,world);
  const lens=new THREE.MeshStandardMaterial({color:flare,emissive:flare,roughness:.21});
  function piece(parent,material= lacquer) {
    const part=new THREE.Mesh(irisGeometry,material);
    part.receiveShadow=true;
    parent.add(part);
    return part;
  }
  const shell=piece(model),eye=piece(model,lens),shield=piece(model);
  const glow=piece(model,new THREE.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending
  }));
  glow.name='Aperture glow';glow.userData.decorative=true;
  glow.receiveShadow=false;glow.geometry=haloGeometry;glow.position.z=.369;
  const wings=SIDES.map(side=>{
    const hinge=piece(model);
    hinge.position.set(side*.284,.059,0);
    const fan=piece(hinge);
    fan.position.set(side*.324,.048,0);
    return {hinge,fan,side};
  });
  eye.position.z=.292;model.visible=false;
  function show(id) {
    const parts=castPieces(id),type=species[id];
    shell.geometry=parts.body;shell.castShadow=true;
    shield.visible=!!type.armour;
    if(type.armour)shield.geometry=shared.rim;
    wings.forEach(({hinge,fan},i)=>{
      hinge.geometry=parts.wings[i];hinge.castShadow=true;
      fan.geometry=shared.fan;
    });
    model.name=type.name;model.visible=true;
  }
  function motion(enemy,t) {
    const {at,heading,charge,stun,flinch,dive,opening,guard,type,phase}=enemy;
    const scale=type.size*smooth(opening,0,.26);
    model.position.copy(at);
    model.scale.setScalar(Math.max(.001,scale));
    const tilt=.054*Math.cos(t*2.55+phase)-charge*.45+dive*.5-flinch*.23;
    const roll=.071*Math.sin(t*3.12+phase)+flinch*.24+(stun>0?.18:0);
    model.rotation.set(tilt,Math.PI/2-heading,roll,'YXZ');
    const fold=1-smooth(opening,0,.49);
    for(const {hinge,fan,side} of wings) {
      hinge.rotation.z=side*(.084+.077*Math.sin(t*8.13+phase)+.477*charge-.3*dive+.76*fold);
      hinge.rotation.y=side*(.086+.51*dive+.42*fold);
      fan.rotation.y=side*(phase+t*41);
    }
    const pulse=.5+.5*Math.sin(t*11);
    shield.visible=guard>0;
    shield.rotation.z=t*1.51;
    lacquer.emissive.copy(dark).multiplyScalar(.39);
    lacquer.emissive.lerp(fire,charge*.294).lerp(flare,flinch*.183);
    lacquer.emissiveIntensity=.883+charge*.36;
    const stalled=stun>0;
    lens.emissive.copy(stalled?frost:flare).lerp(fire,charge);
    lens.emissiveIntensity=.465+charge*(1.06+pulse*.39);
    lens.color.copy(lens.emissive);
    eye.scale.set(1+charge*.116,1+charge*.116,1);
    glow.material.color.copy(stalled?frost:flare).lerp(fire,charge*.738);
    glow.material.opacity=.103+charge*(.339+.127*pulse)+flinch*.369+(stalled?.21:0);
    glow.scale.setScalar(1+charge*.267+flinch*.32);
  }
  function release(fraction) {
    const tumble=smooth(fraction,0,1);
    model.rotation.z+=tumble*1.78;
    model.rotation.x+=tumble*.735;
    model.position.y-=tumble*.562;
    model.scale.multiplyScalar(1-smooth(fraction,.18,1));
    for(const {hinge,side} of wings)hinge.rotation.z+=side*tumble*.98;
  }
  return {model,show,motion,release};
}
