// Skyline profiles use the original setback widths and cornice heights.
// Above the service rooms, all roofs stay within the perimeter of the tower.
import {Matrix4} from 'three';
import {TAU,mulberry32} from './field.js';
import {FINISH as F,RANGE} from './city-works.js';

const CORNICE=.765;
const FACES=[-1,1];
const origin=new Matrix4(),offset=new Matrix4();
const trims=['patina','brass','smoked','signal','bronze','enamel'];
const profiles={
  DawnSpire:['diadem'],
  Ministry:['needle','diadem','lantern'],
  Slender:['lantern','needle','diadem'],
  Townhouse:['winter','mansard','garden','winter','mansard'],
  BandTower:['mansard','winter','garden','winter','mansard','garden'],
  CivicCrown:['dome','clock','dome'],
};

function watch(kit,y,radius,depth,turn,shade) {
  const {box,panel}=kit;
  const x=Math.sin(turn)*depth,z=Math.cos(turn)*depth;
  box(shade,x,y,z,radius*2.29,radius*2.25,.34,F.alloy,0,turn);
  panel('quartz',x+Math.sin(turn)*.221,y,z+Math.cos(turn)*.221,2*radius,2*radius,F.clock,turn);
  for(const side of FACES)box('brass',x,y+side*radius*1.12,z,radius*2.46,.16,.55,F.alloy,0,turn);
}

// A glazed barrel vault fits around the flat inherited service penthouse.
function winter(kit,w,d,shade) {
  const {box}=kit;
  const width=w*.86,depth=d*.426;
  const segments=12,bend=Math.PI/segments;
  const base=3.45,rise=3.62;
  const rim=t=>[Math.sin(t)*depth,base+Math.cos(t)*rise];
  box('patina',0,base,0,width+.126,.284,depth*2+.214);
  for(let i=0;i<segments;i++){
    const [z0,y0]=rim(-Math.PI*.5+i*bend),[z1,y1]=rim(-Math.PI*.5+(i+1)*bend);
    const len=Math.hypot(z1-z0,y1-y0);
    const angle=-Math.atan2(y1-y0,z1-z0);
    const pane=i%3===0?'lake':shade;
    box(pane,0,(y0+y1)*.5,(z0+z1)*.5,width,.145,len+.08,F.glass,angle);
    box('bronze',0,y0,z0,width+.22,.217,.14);
  }
  for(let i=-3;i<=3;i++){
    const z=i*depth/3.5;
    const h=rise*Math.sqrt(1-(z/depth)**2)*.953;
    box('smoked',0,base+h*.5,z,width-.13,h,depth*.29,F.glass);
  }
  for(const side of FACES) {
    box('enamel',0,1.79,side*depth,width,3.037,.173,F.glass);
    box('brass',0,.341,side*depth,width+.13,.325,.337);
    box(shade,side*width*.5,1.858,0,.23,3.188,depth*2,F.wood);
    for(let i=-4;i<=4;i++)box('bronze',width*i/8,1.814,side*depth,.142,3.035,.301);
    const x=side*(width*.5+.189);
    for(let i=-2;i<=2;i++) {
      const z=depth*.346*i;
      const high=rise*Math.sqrt(1-(z/depth)**2);
      box('enamel',x,base+high*.453,z,.108,high*.86,depth*.301,F.glass);
      box('inlay',x+side*.061,base+high*.456,z,.074,high*.94,.068);
    }
  }
}

function mansard(kit,w,d,shade) {
  const {box}=kit;
  const height=4.4;
  const slope=d*.128,rake=Math.atan(slope/height);
  const roof='smoked';
  const length=Math.hypot(slope,height);
  const width=w*.782;
  for(const side of FACES) {
    const z=d*.414*side;
    box(roof,0,height*.5,z,width,length,.226,F.wood,-side*rake);
    box(shade,0,.22,d*.481*side,width+.103,.244,.314);
    for(let i=-4;i<=4;i++) {
      box('patina',i*width/8,height*.5,z+side*.107,.164,length,.154,F.alloy,-side*rake);
    }
    for(let i=-1;i<=1;i++) {
      const x=i*width*.297;
      box('chalk',x,1.51,z,2.06,2.618,1.938,F.stone);
      box('smoked',x,1.56,z+side*.989,1.665,2.069,.195,F.glass);
      box('inlay',x,1.58,z+side*1.111,.076,2.077,.089);
      box('tarnish',x,1.797,z+side*1.116,1.64,.074,.078);
      for(const hand of FACES)box(shade,x+hand*.563,3.05,z,1.39,.21,2.409,F.alloy,0,0,-hand*.482);
    }
    box('patina',side*width*.5,2.113,0,.157,4.195,d*.725);
    box('mill',side*width*.417,4.379,-d*.201,1.237,4.734,.937,F.stone);
    box('bronze',side*width*.417,6.733,-d*.201,1.441,.219,1.218);
  }
  box('slate',0,height,0,width+.224,.312,d*.73);
  box('patina',0,height+.338,0,width-.12,.481,d*.481);
  for(const side of FACES) {
    const x=side*(width*.5+.132);
    for(const hand of FACES) {
      const z=hand*d*.181;
      box('smoked',x,1.91,z,.125,2.547,1.742,F.glass);
      for(const jamb of FACES)box('bronze',x+.09*side,1.91,z+jamb*.823,.159,2.663,.131);
      box('inlay',x+.112*side,1.932,z,.102,2.597,.08);
      for(const y of [.548,2.415,3.239])box('brass',x+.123*side,y,z,.164,.116,1.758);
      box('tag',x+.193*side,.518,z,.437,.124,1.963,F.stone);
    }
    for(let i=-3;i<=3;i++)box('iron',x,3.774,d*i*.076,.141,.079,d*.067);
  }
  for(let i=-3;i<=3;i++)box('bronze',i*width*.132,4.946,0,.078,.059,d*.494);
}

function arboretum(kit,w,d,shade,gen) {
  const {box,shrub}=kit;
  box('patina',0,3.966,0,w*.762,.417,d*.719);
  for(const side of FACES) {
    for(let i=-3;i<=3;i++) {
      const x=i*w*.12,z=side*d*.369;
      box('iron',x,2.05,z,.145,3.913,.23);
      box(shade,x,4.388,0,.268,.31,d*.863);
      const h=2.31+3.78*gen();
      shrub(x,.17,side*d*.42,1.67,h,12+Math.floor(4*gen())*2);
    }
    box('granite',0,.301,side*d*.429,w*.863,.66,.945,F.stone);
    box(shade,0,.611,side*d*.43,w*.885,.19,.991);
    box('bronze',side*w*.36,5.72,0,.21,3.218,.24);
    box('noon',side*w*.36,7.49,0,.37,.395,.37,F.lamp);
  }
  for(let i=0;i<9;i++) {
    const height=2.1+3.04*gen();
    shrub(w*(gen()-.5)*.605,4.157,d*(gen()-.5)*.506,height*.856,height,Math.floor(gen()*6)*2);
  }
}

function dome(kit,w,d,shade,clock) {
  const {box}=kit;
  const spokes=16;
  for(let i=0;i<spokes;i++) {
    const a=i*TAU/spokes;
    const x=Math.sin(a),z=Math.cos(a);
    box(shade,x*w*.524,1.486,z*d*.524,2.579,2.251,.257,F.alloy,0,a);
    box('inlay',x*w*.52,2.52,z*d*.52,2.823,.29,.47,F.alloy,0,a);
    box('quartz',x*w*.532,1.186,z*d*.532,.298,2.521,.312,F.stone,0,a);
    if(clock&&i%4===0)watch(kit,1.891,1.356,w*.544+.19,a,shade);
    if(i%2===0)box('brass',x*w*.457,4.737,z*d*.457,.144,5.437,.139,F.alloy,-.294,a);
  }
  box(shade,0,10.173,0,1.42,2.87,1.42);
  box('noon',0,10.712,0,1.543,1.426,1.543,F.lamp);
  box('bronze',0,11.682,0,2.08,.551,2.03);
}

function pinnacles(kit,w,d,shade,profile) {
  const {box}=kit;
  const beacon=profile==='lantern';
  const middle=profile==='diadem';
  const crest=beacon?9.3:middle?15.76:21.54;
  for(let i=0;i<4;i++) {
    const turn=i*Math.PI*.5,x=Math.sin(turn),z=Math.cos(turn);
    const reach=(i%2?w:d)*.492,span=(i%2?d:w)*.943;
    if(beacon) {
      box(shade,x*reach,2.695,z*reach,span,4.584,.521,F.alloy,0,turn);
      watch(kit,3.491,span*.265,reach+.398,turn,'smoked');
    }
    for(let j=-2;j<=2;j++) {
      const offset=span*j*.231;
      const h=crest*(1.-Math.abs(j)*.151);
      const distance=reach-(j===0?.851:.241);
      const accent=j===0?'inlay':shade;
      box(accent,x*distance+z*offset,h*.5,z*distance-x*offset,span*.085,h,.533,F.alloy,-.096,turn);
      const cap=distance-.475*h*Math.sin(.096);
      box('noon',x*cap+z*offset,h*.975,z*cap-x*offset,span*.095,.46,.553,F.lamp,-.096,turn);
    }
  }
  for(let i=0;i<3;i++) {
    const y=(i+1)*crest*.206;
    box(i===1?'brass':shade,0,y,0,w*(1.002-.047*i),.366,d*(1.002-.047*i));
  }
}

function ribs(kit,block,shade) {
  const {box,reach}=kit;
  const light=block.key==='Slender';
  const fluted=block.key==='CivicCrown'||block.key==='Ministry';
  const count=block.faces.length;
  for(let i=0;i<count;i+=4) {
    const face=block.faces[i];
    const tier=block.faces.slice(i,i+4);
    const w=tier.find(p=>p.outward.z>.5).width;
    const d=tier.find(p=>p.outward.x>.5).width;
    const from=face.tier?-.103:1.58;
    const height=face.height-from-.29;
    origin.multiplyMatrices(block.matrix,offset.makeTranslation(0,face.centre.y+from*.5,0));
    kit.set(origin,0,0,0,Math.hypot(w,d,height)*.5);
    reach(RANGE.terrace);
    const deep=(light||fluted)?.418:.267;
    for(const x of FACES)for(const z of FACES){
      const px=x*(w*.5+.715),pz=z*(d*.5+.715);
      box(shade,px,0,pz,deep,height,deep);
      box('inlay',px+x*.131,0,pz+z*.131,.207,height+.184,.207);
      if(fluted)for(const factor of [.057,.512,.924])box('brass',px,(factor-.5)*height,pz,.66,.29,.66);
    }
    if(light||fluted&&face.tier>0) {
      box(shade,0,height*.5-.28,0,w+2.177,.308,d+2.177);
      box('brass',0,height*.5-.46,0,w+2.453,.108,d+2.453);
    }
  }
}

export function skyline(kit,block) {
  const {key,index,faces,matrix}=block;
  const family=profiles[key],profile=family[index%family.length],shade=trims[(index*4+block.id)%trims.length];
  const top=faces.slice(-4);
  const w=top.find(face=>face.outward.z>.5).width;
  const d=top.find(face=>face.outward.x>.5).width;
  const y=top[0].centre.y+top[0].height*.5+CORNICE;
  const gen=mulberry32(98120+block.id*733);
  ribs(kit,block,shade);
  origin.multiplyMatrices(matrix,offset.makeTranslation(0,y,0));
  kit.set(origin,0,5,0,Math.hypot(w,d)*.5+8);
  kit.reach(RANGE.crown);
  if(profile==='winter')winter(kit,w,d,shade);
  else if(profile==='mansard')mansard(kit,w,d,shade);
  else if(profile==='garden')arboretum(kit,w,d,shade,gen);
  else if(profile==='dome'||profile==='clock')dome(kit,w,d,shade,profile==='clock');
  else pinnacles(kit,w,d,shade,profile);
}
