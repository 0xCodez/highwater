// Small additions to the existing open premises. Stay clear of the book,
// turntable, hearth controls, hoist, luggage, traders and journal standpoints.
import {SIDES} from './village-plan.js';
import {tinted} from './village-geometry.js';
import {TAU,mulberry32} from './field.js';
import {turned} from './village-provisions.js';

function wallSign(g,signs,print,site,x,y,z,w,h) {
  g.box('DarkWood','hide',x,y,z,w+.069,h+.067,.075);
  g.box('Brass','brass',x,y,z-.042,w+.017,h+.014,.016);
  print.stamp(signs,site,x,y,z-.053,w,h);
}
function lantern(g,x,y,z,h) {
  g.drum('Metal','soot',x,y+h*.5,z,.012,h,.012,6);
  g.drum('Brass','tarnish',x,y+.168,z,.143,.119,.073,8);
  g.drum('Lamp','worklight',x,y,z,.093,.246,.117,8);
  g.drum('Brass','brass',x,y-.155,z,.078,.079,.119,8);
  for(const side of SIDES)g.beam('Metal','soot',[x+side*.092,y-.12,z],[x+side*.119,y+.145,z],.013);
}
function basket(g,x,y,z,gen) {
  turned(g,'Oak','seam',x,y,z,.251,.294,[[.524,0],[.81,.117],[.99,.817],[1,.973],[.919,1],[.899,.754]],14);
  g.drum('Earth','hair',x,y+.261,z,.224,.026);
  for(const sign of SIDES)g.pipe('Cloth','twine',[x+sign*.221,y+.214,z],[x,y+.936,z],.009,.011,5);
  g.ring('Metal','iron',x,y+.97,z,.062,.008);
  for(let i=0;i<31;i++) {
    const phi=TAU*gen(),r=.186+gen()*.229;
    const u=x+r*Math.cos(phi),v=z+r*Math.sin(phi);
    const top=y+.169+gen()*.286;
    const ink=i%2?'willow':'leaf';
    g.triangle('Cloth',ink,[x,y+.294,z],[u-.063,top+.139,v],[u,top,v]);
    if(i%3===2)g.oval('Cloth',i%2?'poppy':'thistle',u,top+.042,v,.106,.112,.104,0,0,0,6);
  }
}
export function familiar(work,g,signs,print) {
  const {site}=work;
  const gen=mulberry32(33146+site.name.length*37);
  const sign=(...a)=>wallSign(g,signs,print,site,...a);
  switch(site.id) {
    case 'Lamp':
      sign(0,2.756,-.198,1.776,.307);
      for(const hand of SIDES)basket(g,hand*3.213,1.528,-1.977,gen);
      break;
    case 'Trade':
      sign(0,3.798,-.257,3.223,.377);
      for(const side of SIDES)for(const hand of SIDES)lantern(g,side*3.04+hand*1.51,2.321,-1.334,.691);
      break;
    case 'Ridge':
      sign(4,2.881,-.363,1.876,.361);
      for(const hand of SIDES)basket(g,4+hand*2.387,2.039,-1.962,gen);
      break;
    case 'Summer':
      for(const hand of SIDES) {
        const x=hand*5.414;
        for(const z of [1.318,8.712,13.05]) {
          const h=2.399+gen()*.271;
          basket(g,x,h,z,gen);
          g.drum('Metal','iron',x,h+1.318,z,.011,.831);
        }
        lantern(g,hand*6.135,2.937,11.032,1.311);
      }
      break;
    case 'Clock':
      for(const hand of SIDES) {
        const x=hand*4.609;
        g.box('DarkWood','hide',x,1.487,4.602,1.442,.77,.238);
        print.stamp(signs,site,x,1.487,4.472,1.353,.677,Math.PI,hand===1?2:0);
        lantern(g,x,3.561,4.263,2.126);
      }
      break;
    case 'Still':
      sign(-1.831,2.956,.219,1.666,.431);
      lantern(g,2.473,2.565,1.701,1.093);
      for(let i=0;i<8;i++) {
        const x=-2.509+.317*i,depth=5.451;
        const height=2.976-gen()*.446;
        g.pipe('Cloth','cord',[x,3.034,depth],[x,height-.19,depth],.008,.007,5);
        for(let j=0;j<6;j++) {
          const p=[x,height,depth];
          const q=[x-.165+gen()*.33,height-.231-gen()*.077,depth-.111];
          g.triangle('Cloth',tinted('leaf',.73+gen()*.512),p,[x+.037,height-.242,depth],q);
        }
      }
      break;
    case 'Parcel':
      // A suspended enamel sign in the fixed canopy, away from the coach.
      sign(0,3.942,2.024,2.498,.516);
      for(const hand of SIDES)g.drum('Brass','brass',hand*.943,4.682,2.024,.021,1.006);
      break;
    case 'Platform':
      // Existing city station graphics own the centre. Two bell pendants
      // bracket the quiet eastern end where the platform canopy is bare.
      for(const side of SIDES)lantern(g,11.917,3.328,2.303+side*1.441,2.158);
      break;
  }
}
