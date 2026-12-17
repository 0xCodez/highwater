// Working ground floors beyond the canal. In each room the axis between the
// threshold and the reception point stays free. Furnishings are built in
// local metres and batched into the same two surfaces as the room lining.
import {Craft,SURFACE as M} from './city-craft.js';
import {TAU} from './field.js';

const SIDES=[-1,1],HALF=Math.PI*.5;
const PRINT={rail:8,stars:9,leaf:10,post:11,lake:12,dining:13,clock:14,service:15};
const FRUIT=['poppy','signal','leaf','willow','pollen','wax'];
const PARCEL=['pavement','cork','tag','wax','straw','chalk'];
const ROOMS={
  0:['hotel','seam','hide','flag','twine',PRINT.service],
  1:['nursery','cedar','shade','leaf','willow',PRINT.leaf],
  2:['instruments','smoked','lake','patina','mist',PRINT.lake],
  3:['market','tarnish','cedar','poppy','cord',5],
  4:['clocks','hair','hide','bronze','granite',PRINT.clock],
  8:['hotel','shade','flue','patina','tag',PRINT.service],
  9:['garden','enamel','pine','clover','mist',PRINT.leaf],
  10:['exchange','smoked','soot','lake','twine',6],
  11:['restaurant','seam','hide','signal','twine',PRINT.dining],
  12:['post','hide','seam','signal','cork',PRINT.post],
  13:['station','smoked','enamel','patina','mist',PRINT.rail],
  14:['stars','pupil','smoked','ocean','lake',PRINT.stars],
  15:['library','hide','mill','enamel','patina',PRINT.lake],
};
// A tenant's trade determines the inventory. Its district finish determines
// the timber, lining, upholstery, walls, floor, wall pattern and lamps.
const FINISHES={
  quay:  ['smoked','enamel','lake','mist',1,1,2],
  court: ['shade','patina','pine','foam',2,3,3],
  berry: ['hair','seam','flag','sclera',3,2,1],
  lake:  ['soot','smoked','inlet','riverEye',3,1,1],
  gilt:  ['seam','tarnish','straw','smoked',0,1,2],
  fern:  ['hide','pine','patina','twine',3,3,1],
  rose:  ['mill','hide','jewel','tag',1,2,3],
  stone: ['soot','iron','lake','granite',2,1,2],
  wood:  ['cedar','mill','signal','cork',1,0,3],
};
const BRANCH={
  'CivicCrown-3':'berry','CivicCrown-5':'court','CivicCrown-6':'stone',
  'Slender-2':'gilt','Slender-3':'lake','Slender-4':'rose','Slender-6':'quay',
  'Slender-7':'fern','Slender-8':'wood',
  'BandTower-0':'court','BandTower-1':'berry','BandTower-2':'gilt','BandTower-3':'wood',
  'BandTower-4':'lake','BandTower-5':'rose','BandTower-6':'fern','BandTower-7':'berry',
  'BandTower-8':'quay','BandTower-9':'lake','BandTower-10':'quay','BandTower-11':'court',
  'Townhouse-0':'fern','Townhouse-1':'quay','Townhouse-2':'rose',
  'Townhouse-5':'wood','Townhouse-6':'berry','Townhouse-7':'stone',
  'Townhouse-8':'lake','Townhouse-9':'fern',
};
export function clubStyle(lease) {
  const [type,wood,lining,textile,wall,print]=ROOMS[lease.trade];
  const finish=FINISHES[BRANCH[lease.id]];
  const profile={type,wood,lining,textile,wall,print,brass:lease.seed%3===0?'bronze':'inlay',
    page:lease.seed%4,pattern:0,shade:0};
  if(finish) {
    [profile.wood,profile.lining,profile.textile,profile.wall,profile.page,profile.pattern,profile.shade]=finish;
  }
  return profile;
}
const pick=(arr,gen)=>arr[Math.floor(gen()*arr.length)];

function clock(b,x,y,z,r,pitch,ink='tag') {
  b.pipe('tarnish',[x,y,z-.047],[x,y,z+.032],r,M.metal);
  b.pipe(ink,[x,y,z+.029],[x,y,z+.044],.936*r,M.ceramic);
  b.ring('inlay',x,y,z+.052,2*r,2*r,.128,M.metal);
  for(let j=0;j<12;j++) {
    const angle=j*TAU/12;
    b.box('pupil',x+.759*r*Math.sin(angle),y+.759*r*Math.cos(angle),z+.056,.044*r,.151*r,.034,M.metal,0,0,-angle);
  }
  for(const [length,angle] of [[r*.491,pitch*.1+2.21],[r*.704,pitch]])
    b.pipe('pupil',[x,y,z+.083],[x+length*Math.sin(angle),y+length*Math.cos(angle),z+.083],r*.035);
  b.bud('bronze',x,y,z+.091,r*.174,r*.174,.051,M.metal);
}

function parcel(b,x,y,z,size,ink,gen) {
  const w=size*(.91+.519*gen()),h=size*(.421+.386*gen()),d=size*.912;
  b.box(ink,x,y+h*.5,z,w,h,d,M.fabric);
  b.box('tag',x+w*.14,y+h*.5,z,.024,h+.016,d+.015,M.fabric);
  b.box('cord',x,y+h*.5,z-d*.111,w+.014,h+.009,.027,M.fabric);
  b.box('chalk',x-w*.123,y+.603*h,z+.5*d,.253*w,.297*h,.019,M.ink);
  return h;
}
function valise(b,x,y,z,w,ink) {
  const h=w*.651;
  b.round(ink,x,y+h*.5,z,w,h,w*.363,M.hide);
  for(const side of SIDES) {
    b.box('honey',x+side*w*.325,y+h*.5,z,w*.077,h+.014,w*.373,M.hide);
    b.box('inlay',x+side*w*.325,y+h*.707,z+w*.201,.064,.056,.031,M.metal);
  }
  b.ring('bronze',x,y+h,z,w*.303,h*.283,.329,M.metal);
}
function orrery(b,x,y,z,k,movement=M.metal) {
  const model=new Craft();
  model.drum('flue',0,.04,0,.329,.081,M.oak);
  model.taper('bronze',0,.148,0,.122,.141,M.metal);
  model.drum('brass',0,.422,0,.025,.531,M.metal);
  model.ring('inlay',0,.876,0,1.392,1.392,.326,M.metal,.079);
  model.ring('bronze',0,.876,0,1.241,1.241,.391,movement,HALF+.172);
  model.ring('brass',0,.876,0,1.203,1.203,.404,movement,.419,1.289);
  model.ring('inlay',0,.876,0,.953,.953,.471,M.metal,-.741,.322);
  model.globe('lake',0,.876,0,.652,.652,.652,M.ceramic);
  model.ring('bronze',0,.876,0,.689,.689,.116,M.metal,1.229);
  model.pipe('inlay',[-.296,.182,.14],[.296,1.57,-.14],.017);
  model.globe('noon',.296,1.57,-.14,.092,.092,.092,M.lamp);
  b.put(model,x,y,z,.261,k);
}

function telescope(b,x,y,z,spin) {
  const model=new Craft();
  for(let j=0;j<3;j++) {
    const angle=TAU*j/3;
    model.pipe('hide',[.412*Math.sin(angle),0,.412*Math.cos(angle)],[0,1.092,0],.031,M.oak);
  }
  model.drum('brass',0,1.106,0,.13,.124,M.metal);
  model.pipe('smoked',[0,1.021,-.483],[0,1.546,.464],.116);
  model.pipe('brass',[0,1.547,.464],[0,1.638,.63],.159);
  model.pipe('lake',[0,1.639,.63],[0,1.652,.653],.131,M.ceramic);
  model.pipe('bronze',[0,1.067,-.399],[0,.941,-.631],.056);
  b.put(model,x,y,z,spin);
}
function rack(room,x,z,w,h) {
  const {b,style,hull,mark}=room;
  b.round(style.wood,x,h*.5,z,w,h,.489,M.oak);
  b.box(style.lining,x,h*.5,z+.251,w-.15,h-.327,.046,M.oak);
  for(const y of [h-.047,.122])b.round(style.brass,x,y,z,w+.101,.094,.569,M.metal);
  mark(x,z,w,.54);
  hull.box(x,h*.5,z,w,h,.53);
}
function casework(room,x,z,w,h) {
  const {style,b,gen}=room;
  const {type}=style;
  rack(room,x,z,w,h);
  const cols=Math.max(3,Math.round(w/(type==='hotel'?.337:.411)));
  const rows=Math.min(7,Math.floor((h-.378)/.31));
  const step=(h-.416)/rows,div=(w-.231)/cols;
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++) {
    const px=x+div*(j+.5-cols*.5),py=.207+step*(i+.5);
    if(type==='hotel') {
      b.box('pupil',px,py,z+.291,div-.023,step-.021,.032,M.oak);
      b.box('inlay',px,py+.066,z+.315,.086,.051,.016,M.metal);
      if(gen()>.23) {
        b.pipe('brass',[px,py+.036,z+.31],[px,py-.067,z+.341],.013);
        b.box('cork',px,py-.061,z+.339,.057,.063,.016,M.hide);
      }
    } else if(type==='post') {
      b.box('shadowRoot',px,py,z+.295,div-.041,step-.035,.032,M.oak);
      const letters=gen()>.52?3:gen()>.31?1:0;
      for(let k=0;k<letters;k++)
        b.box(pick(PARCEL,gen),px,py-.368*step+.024*k,z+.347+gen()*.037,div*.787,.027,.118,M.ink);
    } else {
      b.box(style.wood,px,py,z+.295,div-.024,step-.025,.061,M.oak);
      b.box('bronze',px,py,z+.341,.129,.055,.023,M.metal);
      b.box('tag',px,py+.036,z+.35,.091,.028,.018,M.ink);
    }
  }
}

function marketDisplay(room,hand,x,z,w) {
  const {b,style,solid,hull,mark,gen}=room;
  solid(style.wood,x,.456,z,w,.911,.839,M.oak);
  for(let j=0;j<4;j++)b.box('bronze',x+w*(j/4-.375),.443,z+.421,.034,.792,.043,M.metal);
  for(let j=0;j<3;j++) {
    const y=.937+j*.374,pz=z-j*.171;
    b.box('cedar',x,y,pz,w+.059,.059,.473,M.oak);
    b.box('seam',x,y+.068,pz+.227,w+.062,.137,.043,M.oak);
    b.box('inlay',x,y+.124,pz+.242,w+.062,.013,.019,M.metal);
    for(const side of SIDES)b.box('cork',x+side*w*.5,y+.075,pz,.041,.147,.467,M.oak);
    const ink=FRUIT[j+(hand>0?3:0)];
    for(let i=0;i<Math.floor(w/.174);i++)for(let q=0;q<2;q++) {
      const px=x-w*.5+.121+.171*i+gen()*.023;
      b.bud(ink,px,y+.1+q*.044,pz+.071-q*.157,.168,.149+gen()*.039,.177,M.ceramic);
      if(i%2===0)b.box('larch',px+.017,y+.202+q*.047,pz+.07-q*.157,.078,.023,.042,M.paint,gen(),0,.38);
    }
    b.box('tag',x+w*.14,y+.109,pz+.277,.287,.147,.022,M.ink);
  }
  hull.box(x,1.341,z-.111,w,.912,.812);
  mark(x,z,w,1);
}

function buffet(room,hand,x,z,w,h,help) {
  const {style,b,solid,gen}=room;
  const floral=style.type==='nursery'||style.type==='garden';
  solid(style.wood,x,.512,z,w,1.024,.623,M.oak);
  const count=Math.max(2,Math.floor(w/.72));
  for(let j=0;j<2;j++) {
    const lift=floral?.688:.472;
    const y=1.051+lift*j;
    b.round('chalk',x,y,z,w+.095,.075,.674,M.stone);
    b.box('inlay',x,y-.009,z+.343,w,.027,.038,M.metal);
    for(let i=0;i<count;i++) {
      const px=x+w*((i+.5)/count-.5);
      if(floral) {
        help.planter(b,px,y+.041,z,.41+gen()*.142,481+Math.floor(gen()*1611));
      } else if(style.type==='station') {
        valise(b,px,y+.042,z,Math.min(.566,w/count-.117),pick(['seam','patina','flag'],gen));
      } else {
        const ink=pick(['smoked','signal','patina','enamel'],gen);
        for(const side of SIDES) {
          const at=px+side*.173;
          b.drum(ink,at,y+.16,z,.078,.239,M.ceramic);
          b.globe(ink,at,y+.28,z,.155,.091,.155,M.ceramic);
          b.drum(ink,at,y+.329,z,.027,.106,M.ceramic);
          b.drum('inlay',at,y+.39,z,.032,.039,M.metal);
          b.box('tag',at,y+.165,z+.081,.116,.075,.019,M.ink);
        }
      }
    }
  }
  help.framed(b,x,h-.499,-room.a.depth+.222,Math.min(1.39,w*.619),.509,M.art+((hand===1)?5:6));
}


function tallClock(room,x,z,h) {
  const {b,gen}=room;
  rack(room,x,z,.907,h);
  const front=z+.331;
  b.box('pupil',x,h*.397,front,.591,h*.524,.062,M.oak);
  for(const side of SIDES)b.box('bronze',x+.295*side,h*.398,front+.052,.031,h*.551,.042,M.metal);
  room.mat.uniforms.uDrive.value.set(Math.abs(x),h*.675,h*.428);
  b.pipe('inlay',[x,h*.675,front+.077],[x,h*.248,front+.068],.014,M.pendulum);
  b.bud('inlay',x,h*.247,front+.078,.287,.287,.061,M.pendulum);
  clock(b,x,h-.436,front+.083,.407,gen()*TAU);
  b.round('hide',x,h+.059,z,.988,.102,.674,M.oak);
  for(const side of SIDES)b.bud('inlay',x+side*.383,h+.164,z,.124,.124,.124,M.metal);
}
function salonBack(room,hand,help) {
  const {a,b,hull,style,gen,mark,h}=room;
  const {type}=style;
  const width=Math.min(a.width*.267,3.36);
  const height=Math.min(3.643,h-.386);
  const x=hand*a.width*.307,z=-a.depth+.514;
  if(type==='market')marketDisplay(room,hand,x,z+.133,width);
  else if(type==='clocks') {
    tallClock(room,x,z,height);
    if(width>2.441)for(const s of SIDES)clock(b,x+s*.924,h*.61,z-.207,.323,gen()*TAU);
  } else if(type==='library') {
    b.put(help.bindingRack(Math.min(1.933,width),height,gen),x,0,z);
    hull.box(x,height*.5,z,Math.min(1.933,width),height,.541);mark(x,z,width,.64);
  } else if(type==='stars'||type==='instruments') {
    const count=type==='stars'?3:1;
    for(let j=0;j<count;j++){
      const px=x+(j-(count-1)*.5)*.938;
      const r=.391+gen()*.232;
      b.box('smoked',px,h*.49,z-.282,.039,h*.812,.111,M.metal);
      b.ring('bronze',px,h*.513,z-.171,r*2,r*2,.283,M.metal);
      b.ring('inlay',px,h*.513,z-.154,r*1.78,r*1.78,.201,M.metal,.317);
      b.globe(j===0?'inlet':j===1?'brass':'flag',px,h*.513,z-.12,r*.751,r*.75,r*.75,M.ceramic);
      b.bud('noon',px-r*.6,h*.513+r*.77,z-.125,.136,.136,.136,M.lamp);
    }
  } else if(type==='post'||type==='exchange'||type==='hotel')casework(room,x,z,width,height);
  else buffet(room,hand,x,z,width,h,help);
}

function lounge(room,x,z,hand) {
  const {a,b,style,hull,mark}=room;
  const span=Math.min(2.52,a.depth*.24+.105);
  const ink=style.textile;
  b.round(style.wood,x,.219,z,.742,.324,span,M.oak);
  b.box(style.brass,x,.372,z,.769,.054,span+.055,M.metal);
  b.round(ink,x+hand*.286,.736,z,.237,.828,span,M.hide);
  for(const side of SIDES) {
    b.round(ink,x-hand*.063,.453,z+side*span*.233,.706,.193,span*.454,M.hide);
    b.round(ink,x,.627,z+side*span*.47,.74,.4,.123,M.hide);
    for(let i=-2;i<3;i++){
      b.bud('brass',x+hand*.17,.86,z+span*i*.16,.039,.055,.055,M.metal);
    }
    b.box('smoked',x,.079,z+side*span*.39,.693,.157,.093,M.metal);
  }
  hull.box(x,.567,z,.789,1.13,span+.11);
  mark(x,z,.91,span+.105);
}
function dinner(room,x,z,help) {
  const {b,style,hull,mark}=room;
  b.drum('tarnish',x,.06,z,.329,.113,M.metal);
  b.drum('brass',x,.418,z,.041,.733,M.metal);
  b.drum('quartz',x,.782,z,.597,.082,M.stone);
  b.drum('inlay',x,.78,z,.6,.024,M.metal);
  for(const side of SIDES) {
    const px=x+.298*side;
    b.drum('glint',px,.841,z,.155,.031,M.ceramic);
    b.ring('brass',px,.856,z,.268,.268,.137,M.metal,HALF);
    b.pipe('silver',[px,.843,z-.234],[px+side*.112,.844,z-.236],.012);
    help.coffee(b,px,.824,z+.293);
  }
  help.planter(b,x,.827,z,.263,1885);
  hull.box(x,.437,z,1.092,.869,1.091);
  mark(x,z,1.19,1.19);
  const chairZ=z-.81;
  b.put(help.seat(style.textile),x,0,chairZ);
  hull.box(x,.42,chairZ,.47,.89,.46);mark(x,chairZ,.53,.53);
}
function sideExhibit(room,hand,help) {
  const {a,b,gen,style,hull,mark,h}=room;
  const {type}=style;
  const x=hand*a.width*.349,z=-a.depth*.447;
  const wall=hand*(a.width*.5-.227);
  const print=hand===1?style.print:4+a.seed%4;
  help.framed(b,wall,h*.6,z,1.462,1.249,M.art+print,-hand*HALF);
  if(type==='stars'||type==='instruments') {
    telescope(b,x,.005,z,-hand*(.5+gen()*.193));
    hull.box(x,.829,z,.832,1.664,.968);mark(x,z,.93,.83);
  } else if(type==='restaurant')dinner(room,x,z,help);
  else if(type==='nursery'||type==='garden'||type==='market') {
    const height=type==='market'?.508:.24;
    b.drum(style.wood,x,height*.5,z,.594,height,M.oak);
    b.drum(style.brass,x,height-.072,z,.601,.071,M.metal);
    const scale=type==='market'?.965:Math.min(1.84,(h-height)*.68);
    help.planter(b,x,height,z,scale,1423+a.seed*78+hand);
    mark(x,z,1.23,1.23);hull.box(x,(height+scale*.65)*.5,z,.921,height+scale*.65,.924);
  } else if(type==='clocks') {
    b.drum(style.wood,x,.363,z,.477,.719,M.oak);
    b.drum('brass',x,.762,z,.493,.092,M.metal);
    b.round('seam',x,1,z,.672,.421,.251,M.oak);
    clock(b,x,1.162,z+.122,.317,gen()*TAU);
    mark(x,z,.98,.98);hull.box(x,.622,z,.871,1.313,.865);
  } else {
    lounge(room,x,z,hand);
    if(type==='station'||type==='hotel') {
      const where=z+.147*a.depth+.599;
      valise(b,x,0,where,.61,hand===1?'hide':'patina');
      hull.box(x,.246,where,.672,.487,.298);mark(x,where,.673,.339);
    }
  }
  if(a.width>9.6) {
    const px=hand*a.width*.37,pz=-a.depth*.706;
    const scale=Math.min(1.684,h*.4);
    help.planter(b,px,0,pz,scale,519+a.seed*3+hand);
    mark(px,pz,.64,.64);hull.box(px,scale*.43,pz,.613,scale*.84,.61);
  }
  if(a.width>12.8) {
    const px=hand*a.width*.194,pz=-a.depth*.708;
    b.drum('smoked',px,.511,pz,.434,1.022,M.oak);
    b.drum('inlay',px,1.031,pz,.451,.069,M.metal);
    orrery(b,px,1.071,pz,.635);
    mark(px,pz,.89,.89);hull.box(px,1.011,pz,.887,2.03,.88);
  }
}

function tradeCounter(room,help) {
  const {a,b,style,hull,mark,gen,solid}=room;
  const {type}=style;
  const z=-a.counterDepth;
  const width=Math.min(a.width*.442,3.769);
  const height=type==='stars'?.732:type==='restaurant'?.863:1.067;
  const cap=height-.1;
  if(type==='stars'||type==='garden'||type==='clocks'||type==='instruments') {
    b.drum(style.wood,0,cap*.5,z,.384,cap,M.oak);
    b.drum('tarnish',0,.118,z,.469,.236,M.metal);
    b.drum(style.brass,0,cap-.077,z,.398,.057,M.metal);
    b.drum('chalk',0,height-.047,z,.571,.097,M.stone);
    hull.box(0,height*.5,z,.91,height,.829);mark(0,z,1.046,1.046);
    if(type==='stars') {
      room.mat.uniforms.uDrive.value.set(0,height,z);
      orrery(b,0,height,z,.941,M.armillary);
    } else if(type==='clocks') {
      b.round('hide',0,height+.141,z,.636,.271,.345,M.oak);
      clock(b,0,height+.352,z+.189,.287,gen()*TAU);
    } else if(type==='garden')help.planter(b,0,height,z,1.077,990+a.seed);
    else help.compass(b,0,height,z);
    return;
  }
  const ornate=type==='hotel'||type==='restaurant'||type==='exchange';
  solid(style.wood,0,cap*.5,z,width,cap,.716,M.oak);
  const slab=ornate?'chalk':style.lining;
  b.round(slab,0,height-.05,z,width+.146,.1,.894,ornate?M.stone:M.oak);
  const bays=width>3?5:3;
  for(let i=0;i<bays;i++) {
    const x=width*((i+.5)/bays-.5);
    b.box(style.brass,x,cap*.5,z+.373,width/bays-.049,cap-.145,.038,M.metal);
    b.round(style.lining,x,cap*.5,z+.394,width/bays-.087,cap-.19,.042,M.oak);
  }
  for(const y of [.104,cap-.012])b.box(style.brass,0,y,z+.404,width+.047,.041,.076,M.metal);
  for(const hand of SIDES) {
    const x=hand*width*.337;
    if(type==='post') {
      let y=height;
      for(let j=0;j<(hand===1?3:1);j++)y+=parcel(b,x,y,z,.417-.062*j,pick(PARCEL,gen),gen);
    } else if(type==='market') {
      b.shade('bronze',x,height+.041,z,.216,.087,M.metal);
      b.taper('enamel',x,height+.153,z,.33,.174,M.ceramic);
      for(let i=0;i<8;i++) {
        const t=i*TAU/8;
        b.bud(pick(FRUIT,gen),x+.216*Math.sin(t),height+.269,z+.216*Math.cos(t),.167,.141,.169,M.ceramic);
      }
    } else if(type==='nursery') {
      help.planter(b,x,height,z,.71,300+a.seed+hand);
    } else if(type==='restaurant') {
      help.pastry(b,x,height,z+.1);help.coffee(b,x-hand*.372,height,z-.15);
    } else if(type==='library') {
      for(let i=0;i<6;i++)help.bound(b,x,height+.054*i,z,.459,pick(['enamel','hide','flag'],gen),gen()*.239);
    } else if(type==='hotel'||type==='station') {
      if(hand===1)help.brassLamp(b,x,height,z-.072,style.textile);
      else {
        b.drum('smoked',x,height+.031,z,.16,.062,M.metal);
        b.globe('brass',x,height+.111,z,.281,.17,.281,M.metal);
        b.drum('inlay',x,height+.202,z,.026,.067,M.metal);
        b.drum('inlay',x,height+.231,z,.069,.026,M.metal);
      }
    } else help.brassLamp(b,x,height,z-.085,'patina');
  }
  if(type==='exchange') {
    const width2=width+.071;
    for(let j=-8;j<=8;j++) {
      if(Math.abs(j)<2)continue;
      b.drum('brass',j*width2/16,height+.491,z+.242,.011,.989,M.metal);
    }
    b.round('smoked',0,height+.981,z+.24,width2+.143,.089,.109,M.metal);
    b.box('inlay',0,height+.994,z+.313,width2+.175,.017,.039,M.metal);
  }
}

export function furnishLobby(room,help) {
  const {a,b,style,h,gen}=room;
  const type=style.type;
  const backZ=.218-a.depth;
  const signWidth=Math.min(a.width*.255,2.815);
  help.framed(b,0,h-.678,backZ,signWidth,.248*signWidth,M.sign+a.sign);
  for(const hand of SIDES) {
    salonBack(room,hand,help);
    sideExhibit(room,hand,help);
  }
  tradeCounter(room,help);
  if(type==='station'||type==='hotel') {
    const mid=Math.min(h*.434,1.647),r=Math.min(.516,h*.131);
    clock(b,0,mid,backZ+.009,r,gen()*TAU);
    b.pipe('signal',[0,mid-r*.228,backZ+.119],[0,mid+r*.796,backZ+.119],.007,M.second);
    room.mat.uniforms.uDrive.value.set(0,mid,backZ);
  } else if(type==='stars') {
    help.framed(b,0,1.473,backZ,1.878,1.876,M.art+PRINT.stars);
  } else if(type!=='clocks'&&h>2.58) {
    const size=Math.min(h*.328,1.318);
    help.framed(b,0,h*.395,backZ,size,size,M.art+style.print);
  }
  if(type==='library'||type==='station'||type==='hotel'||type==='stars'||type==='exchange') {
    const depth=a.counterDepth-2.729;
    if(depth>.96)help.wovenRug(b,0,-2.123-depth*.5,Math.min(4.209,.437*a.width),depth,style.textile);
  }
}
