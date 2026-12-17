import {furnishLobby} from './city-salons.js';
import {Craft,SURFACE as M} from './city-craft.js';
import {TAU,mulberry32} from './field.js';

const SIDES=[-1,1],HALF=Math.PI*.5;
const BINDINGS=['flag','larch','seam','brass','pavement','iron','lake','hide','smoked','bronze','enamel','cedar'];
const CLOTH=['mist','hide','signal','cornflower','lake','lilac','tag','soot'];
const FRONDS=['moss','leaf','willow','clover','larch'];
const pick=(items,rng)=>items[Math.floor(rng()*items.length)];
const TOP=1.072;
function framed(b,x,y,z,w,h,slot,turn=0) {
  b.box('shadowRoot',x,y,z,w+.119,h+.119,.088,M.oak,turn);
  b.box('inlay',x+.049*Math.sin(turn),y,z+.049*Math.cos(turn),w+.037,h+.037,.025,M.metal,turn);
  b.picture('tag',x+.072*Math.sin(turn),y,z+.072*Math.cos(turn),w,h,slot,turn);
}

function planter(b,x,y,z,size,seed) {
  const gen=mulberry32(seed);
  b.taper('seam',x,y+.182*size,z,.188*size,.356*size,M.ceramic);
  b.drum('inlay',x,y+.335*size,z,.196*size,.044*size,M.metal);
  b.drum('shadowRoot',x,y+.365*size,z,.17*size,.011*size);
  for(let i=0;i<13;i++) {
    const angle=gen()*TAU,reach=(.136+.216*gen())*size;
    const px=x+Math.sin(angle)*reach,pz=z+Math.cos(angle)*reach,py=y+(.69+.55*gen())*size;
    b.pipe('larch',[x,y+.337*size,z],[px,py,pz],.007*size,M.paint);
    b.bud(pick(FRONDS,gen),px,py,pz,.133*size,.31*size,.032*size,M.paint,angle,.54+gen());
    if(i%3===0)b.bud('poppy',px,py+.028*size,pz,.066*size,.076*size,.063*size,M.fabric);
  }
}

function bindingRack(width,height,gen) {
  const b=new Craft(),shelves=Math.floor(height/.364);
  const spacing=(height-.092)/shelves;
  b.box('hair',0,height*.5,-.166,width,height,.086,M.oak);
  b.box('cedar',0,height-.03,0,width+.122,.11,.516,M.oak);
  b.box('inlay',0,height-.101,.226,width+.078,.019,.035,M.metal);
  for(const side of SIDES) {
    b.box('hide',side*(width-.079)*.5,height*.5,0,.079,height,.449,M.oak);
    b.box('bronze',side*(width-.079)*.5,height*.5,.231,.026,height-.126,.016,M.metal);
  }
  for(let i=0;i<shelves;i++) {
    const y=i*spacing+.094;
    b.box('cedar',0,y-.028,0,width,.056,.429,M.oak);
    b.box('brass',0,y-.048,.22,width,.012,.016,M.metal);
    for(let u=-width*.5+.101;u<width*.5-.209;) {
      const w=.033+.047*gen(),h=(spacing-.066)*(.63+.37*gen());
      const z=.163+.034*gen();
      const ink=pick(BINDINGS,gen);
      b.box(ink,u+w*.5,y+h*.5,z-.114,w,h,.228,M.hide);
      const band=h*(.68+gen()*.191);
      b.box(gen()>.35?'tag':'inlay',u+w*.5,y+band,z+.002,w*.802,.011,.006,M.ink);
      if(gen()>.61)b.box('brass',u+w*.5,y+.04,z+.002,w*.897,.018,.006,M.ink);
      u+=w+.005;
    }
  }
  return b;
}

function bound(b,x,y,z,w,ink,yaw=0) {
  const book=new Craft();
  book.box('tag',0,.024,0,w,.042,w*.748,M.plaster);
  for(const yy of [.002,.046])book.box(ink,0,yy,0,w+.018,.006,w*.779,M.hide);
  book.box(ink,0,.024,w*.382,w+.019,.047,.015,M.hide);
  book.box('inlay',0,.052,0,w*.5,.006,w*.155,M.metal);
  b.put(book,x,y,z,yaw);
}
function brassLamp(b,x,y,z,ink='patina') {
  b.drum('bronze',x,y+.016,z,.136,.032,M.metal);
  b.taper('brass',x,y+.056,z,.081,.056,M.metal);
  b.drum('brass',x,y+.245,z,.014,.321,M.metal);
  b.pipe('brass',[x,y+.402,z],[x,y+.401,z+.108],.017);
  b.globe('noon',x,y+.384,z+.154,.226,.114,.132,M.lamp);
  b.shade(ink,x,y+.469,z+.154,.183,.129,M.ceramic);
  b.drum('inlay',x,y+.409,z+.154,.186,.012,M.metal);
}

function coffee(b,x,y,z) {
  (b.cups??=[]).push([x,y+.121,z]);
  b.drum('cloud',x,y+.007,z,.117,.014,M.ceramic);
  b.taper('quartz',x,y+.064,z,.067,.101,M.ceramic);
  b.drum('hair',x,y+.118,z,.061,.008,M.ceramic);
  b.ring('quartz',x+.067,y+.073,z,.071,.065,.091,M.ceramic);
  b.ring('inlay',x,y+.123,z,.072,.06,.029,M.ceramic,HALF);
  b.pipe('silver',[x-.073,y+.017,z+.056],[x-.102,y+.017,z-.088],.004);
}
function seat(ink) {
  const b=new Craft();
  for(const side of SIDES) {
    for(const end of SIDES)b.pipe('hide',[side*.216,.023,end*.196],[side*.166,.437,end*.157],.023,M.oak);
    b.pipe('hide',[side*.17,.421,-.169],[side*.184,.871,-.24],.023,M.oak);
  }
  b.round('cedar',0,.425,0,.477,.086,.446,M.oak);
  b.round(ink,0,.486,0,.433,.065,.42,M.hide);
  b.round(ink,0,.761,-.224,.389,.201,.072,M.hide,0,-.148);
  b.round('cedar',0,.885,-.247,.432,.057,.061,M.oak,0,-.148);
  return b;
}

function placeTables(room) {
  const {a,b,hull,mark,style}=room;
  const chair=seat(style.textile);
  for(const hand of SIDES) {
    const x=hand*a.width*.336;
    for(const dz of [.355,.737]) {
      const z=-a.depth*dz;
      b.drum(style.wood,x,.75,z,.642,.101,M.oak);
      b.drum('inlay',x,.747,z,.652,.021,M.metal);
      b.drum('smoked',x,.394,z,.061,.701,M.metal);
      b.taper('bronze',x,.681,z,.147,.115,M.metal);
      b.drum('bronze',x,.044,z,.293,.081,M.metal);
      hull.box(x,.43,z,1.172,.863,1.172);
      mark(x,z,1.231,1.231);
      for(const end of SIDES) {
        const cx=x+end*hand*.103,cz=z+end*.912;
        b.put(chair,cx,0,cz,(end>0?Math.PI:0)-.112*hand);
        hull.box(cx,.444,cz,.483,.901,.533);
        mark(cx,cz,.485,.551);
        coffee(b,x+.103*end,.801,z+end*.32);
      }
      planter(b,x-.251*hand,.803,z,.307,Math.floor(1183+z*10+x));
    }
  }
}

function roaster(b,x,y,z) {
  const bar=new Craft();
  bar.round('smoked',0,.083,0,.719,.154,.499,M.metal);
  bar.round('bronze',0,.314,-.098,.721,.431,.289,M.metal);
  bar.round('signal',0,.477,.079,.759,.229,.309,M.metal);
  bar.box('brass',0,.479,.24,.741,.029,.03,M.metal);
  for(const hand of SIDES) {
    const u=hand*.177;
    bar.drum('tarnish',u,.331,.144,.086,.096,M.metal);
    bar.drum('silver',u,.276,.144,.034,.046,M.metal);
    bar.pipe('hair',[u,.315,.144],[u+hand*.075,.302,.367],.018);
    bar.globe('cloud',u,.481,.248,.101,.101,.02,M.ceramic);
    bar.ring('brass',u,.481,.265,.099,.099,.106,M.metal);
    bar.pipe('soot',[u-.018,.465,.267],[u+.019,.501,.269],.004);
    bar.taper('quartz',u,.213,.163,.059,.078,M.ceramic);
  }
  for(let j=-1;j<=1;j++)bar.drum('quartz',j*.153,.649,.029,.062,.118,M.ceramic);
  b.put(bar,x,y,z);
}

function pastry(b,x,y,z) {
  b.drum('quartz',x,y+.012,z,.193,.024,M.ceramic);
  const gen=mulberry32(8172);
  for(let i=0;i<6;i++) {
    const a=TAU*i/6;
    b.bud('cord',x+Math.cos(a)*.106,y+.053,z+Math.sin(a)*.106,.095,.081,.083,M.ink);
    b.bud(pick(['poppy','tag','bronze'],gen),x+Math.cos(a)*.106,y+.087,z+Math.sin(a)*.106,.04,.02,.046);
  }
}

function dining(room) {
  const {a,b,hull,mark,h,style}=room;
  placeTables(room);
  const z=-a.counterDepth;
  roaster(b,-1.076,TOP,z-.077);
  pastry(b,1.05,TOP,z+.169);
  coffee(b,.28,TOP,z+.198);
  const back=-a.depth+.457;
  for(const hand of SIDES) {
    const x=hand*a.width*.311;
    b.round(style.lining,x,.522,back,2.82,1.026,.64,M.oak);
    b.round('chalk',x,1.082,back,2.944,.128,.748,M.stone);
    hull.box(x,.598,back,2.95,1.126,.74);
    mark(x,back,2.95,.74);
    for(let i=0;i<3;i++) {
      const y=1.156+i*.446;
      if(i)b.box('hide',x,y-.042,back-.109,2.73,.075,.506,M.oak);
      for(let j=-4;j<=4;j++) {
        const jar=x+j*.268;
        const size=.192+room.gen()*.145;
        b.drum(i?pick(BINDINGS,room.gen):'tarnish',jar,y+size*.5,back-.042,.089,size,M.ceramic);
        b.drum('bronze',jar,y+size,back-.042,.092,.042,M.metal);
        b.box('tag',jar,y+size*.47,back+.049,.117,.079,.012,M.ink);
      }
    }
    framed(b,hand*1.617,h*.547,-a.depth+.257,1.042,1.121,M.art+(hand===1?0:4));
    framed(b,hand*(a.width*.5-.189),h*.586,-a.depth*.53,1.662,1.468,M.art+(hand===1?6:5),-hand*HALF);
  }
}


export function fitOut(room) {
  if(room.a.kind==='lobby')return furnishLobby(room,{
    framed,planter,brassLamp,pastry,coffee,bound,compass,seat,wovenRug,bindingRack
  });
  const {a,b,style,h,solid}=room;
  const span=Math.min(a.width*.48,3.42),z=-a.counterDepth;
  solid(style.wood,0,.511,z,span,1.022,.813,M.oak);
  b.round('chalk',0,1.017,z,span+.235,.11,.995,M.stone);
  for(let i=0;i<20;i++)b.box(style.lining,(i-9.5)*span/20,.512,z+.409,.062,.825,.097,M.oak);
  for(const y of [.097,.903])b.box(style.brass,0,y,z+.47,span,.073,.04,M.metal);
  framed(b,0,h-.78,-a.depth+.226,1.93,.46,M.sign+room.sign);
  if(a.kind==='cafe')dining(room);
  else if(a.kind==='bookshop')library(room);
  else if(a.kind==='outfitter')tailor(room);
  else if(a.kind==='gear')gear(room);
}


function wovenRug(b,x,z,w,d,ink) {
  b.box(ink,x,.006,z,w,.012,d,M.tapestry);
  for(const side of SIDES)for(const edge of [.045,.084,.152]) {
    const thread=edge===.084?'chalk':'inlay';
    b.box(thread,x,.013,z+side*(d*.5-edge),w-edge*2,.007,.018,M.fabric);
    b.box(thread,x+side*(w*.5-edge),.013,z,.018,.008,d-edge*2,M.fabric);
  }
  for(const end of SIDES)for(let i=0;i<28;i++) {
    const px=x+w*((i+.5)/28-.5);
    b.box(i%3?'flax':'tag',px,.006,z+end*(d*.5+.023),w*.019,.013,.052,M.fabric);
  }
}
function library(room) {
  const {a,b,hull,mark,h,gen}=room;
  const c=-a.counterDepth;
  const shelf=(x,z,w,height,yaw)=>{
    b.put(bindingRack(w,height,gen),x,0,z,yaw);
    const width=yaw?.48:w,depth=yaw?w:.48;
    hull.box(x,height*.5,z,width,height,depth);mark(x,z,width,depth);
  };
  for(const hand of SIDES) {
    const x=hand*2.093;
    shelf(x,.403-a.depth,1.783,h-.321,0);
    for(let i=0;i<2;i++)shelf(hand*(a.width*.5-.412),-2.936-i*2.572,2.53,h-.373,-hand*HALF);
    brassLamp(b,hand*1.143,TOP,c-.101);
    const deskX=hand*2.153,deskZ=-2.64;
    b.round('hide',deskX,.803,deskZ,1.081,.119,.706,M.oak);
    b.box('bronze',deskX,.753,deskZ,1.107,.032,.689,M.metal);
    for(const side of SIDES)for(const end of SIDES) {
      b.drum('hide',deskX+side*.438,.393,deskZ+end*.265,.041,.733,M.oak);
    }
    mark(deskX,deskZ,1.12,.764);
    hull.box(deskX,.406,deskZ,1.152,.907,.793);
    for(const side of SIDES)for(let j=0;j<5+(hand===1?2:0);j++)
      bound(b,deskX+.216*side,.871+.052*j,deskZ,.347,pick(BINDINGS,gen),.26*(gen()-.5));
    const chairX=hand*2.206,chairZ=-3.402;
    b.put(seat('patina'),chairX,0,chairZ,-hand*.135);
    hull.box(chairX,.448,chairZ,.497,.897,.526);mark(chairX,chairZ,.512,.531);
    for(let j=0;j<hand+5;j++)bound(b,hand*.579,TOP+.052*j,c+.101,.361,pick(BINDINGS,gen),gen()*.345);
  }
  framed(b,0,1.394,-a.depth+.213,.941,.923,M.art+1);
  wovenRug(b,0,-3.268,2.35,2.34,'signal');
  for(const side of SIDES)b.pipe('brass',[side*2.816,.078,-4.58],[side*3.024,h-.419,-4.38],.027);
}

function displayJacket(ink,trim) {
  const b=new Craft();
  b.drum('smoked',0,.038,0,.266,.076,M.metal);
  b.drum('brass',0,.639,0,.021,1.183,M.metal);
  b.drum('cord',0,1.559,0,.064,.241,M.oak);
  b.bud('inlay',0,1.699,0,.131,.091,.131,M.metal);
  b.globe(ink,0,1.252,0,.412,.676,.265,M.fabric);
  b.round(ink,0,1.072,0,.383,.43,.202,M.fabric);
  b.globe(ink,0,1.477,0,.51,.18,.234,M.fabric);
  b.round(trim,0,.881,0,.388,.066,.208,M.fabric);
  for(const hand of SIDES) {
    b.globe(ink,hand*.229,1.223,0,.139,.64,.183,M.fabric,0,.024,hand*.112);
    b.round(trim,hand*.264,.977,0,.1,.074,.098,M.fabric);
    b.round(trim,hand*.084,1.44,.106,.088,.263,.043,M.fabric,0,-.086,hand*-.414);
    b.round(trim,hand*.107,1.053,.112,.131,.034,.02,M.fabric,0,0,.112*hand);
  }
  for(let j=0;j<4;j++)b.bud('inlay',0,1.012+j*.081,.131,.023,.023,.017,M.metal);
  return b;
}

function tailor(room) {
  const {a,b,hull,mark,h,gen,solid}=room;
  const c=-a.counterDepth;
  for(const side of SIDES) {
    const x=side*a.width*.319,z=-a.depth+.501;
    const textile=side<0?'patina':'poppy';
    solid('hide',x,.432,z,2.501,.864,.69,M.oak);
    b.round('brass',x,.857,z,2.547,.054,.738,M.metal);
    for(let j=0;j<3;j++) {
      const y=.894+j*.429;
      if(j>0)b.box('hide',x,y-.042,z,2.501,.072,.663,M.oak);
      for(let i=-3;i<=3;i++) {
        const ink=pick(CLOTH,gen);
        const sx=x+i*.338;
        b.pipe(ink,[sx,y+.142,z-.231],[sx,y+.142,z+.318],.134,M.fabric);
        b.pipe('soot',[sx,y+.142,z+.317],[sx,y+.142,z+.331],.039);
        b.ring('tag',sx,y+.142,z+.313,.229,.229,.081,M.fabric);
      }
    }
    framed(b,side*1.603,h*.545,-a.depth+.176,.947,1.104,M.art+(side<0?2:6));
    const dais=-3.064;
    b.drum('flue',x,.086,dais,.719,.172,M.oak);
    b.drum('inlay',x,.151,dais,.724,.046,M.metal);
    b.put(displayJacket(textile,'quartz'),x,.18,dais,-side*.443,1.098);
    hull.box(x,.895,dais,1.061,1.827,1.061);mark(x,dais,1.281,1.281);
    const railX=side*4.627;
    for(const d of [-4.28,-7.05]) {
      b.drum('brass',railX,.076,d,.167,.145,M.metal);
      b.drum('brass',railX,1.013,d,.027,1.978,M.metal);
    }
    b.pipe('brass',[railX,1.976,-4.245],[railX,1.976,-7.08],.032);
    for(let j=0;j<12;j++) {
      const z=-4.528-j*.204;
      const ink=pick(CLOTH,gen);
      b.ring('brass',railX,1.977,z,.117,.117,.094,M.metal);
      for(const end of SIDES)b.pipe('cork',[railX,1.921,z],[railX+end*.259,1.779,z],.017);
      b.round(ink,railX,1.263,z,.493,1.042,.151,M.fabric);
      b.box('tag',railX-side*.245,1.589,z,.016,.117,.083,M.fabric);
    }
    mark(railX,-5.68,.579,2.832);
    hull.box(railX,1.01,-5.68,.6,2.022,2.832);
    for(let j=0;j<4;j++)b.round(pick(CLOTH,gen),side*1.21,TOP+.04+j*.075,c,.569,.082,.391,M.fabric,gen()*.072);
  }
  wovenRug(b,0,-3.609,3.891,2.927,'lake');
  for(let i=0;i<4;i++) {
    const x=.361+i*.1;
    b.drum('cord',x,TOP+.068,c+.241,.045,.135,M.oak);
    b.drum(pick(CLOTH,gen),x,TOP+.069,c+.241,.053,.094,M.fabric);
  }
  for(const side of SIDES) {
    const x=-.521;
    b.ring('inlay',x-.115,TOP+.015,c+.084*side,.151,.137,.081,M.metal,HALF);
    b.pipe('silver',[x-.09,TOP+.014,c+.062*side],[x+.253,TOP+.017,c-.077*side],.015);
  }
}

function rucksack(ink) {
  const b=new Craft();
  b.round(ink,0,.314,0,.426,.584,.238,M.fabric);
  b.round('hide',0,.132,.127,.399,.194,.129,M.hide);
  b.round('hide',0,.516,.069,.44,.148,.211,M.hide);
  b.ring('hide',0,.579,0,.189,.181,.284,M.hide);
  for(const hand of SIDES) {
    b.round('cord',hand*.125,.39,.182,.037,.343,.033,M.hide);
    b.box('brass',hand*.125,.299,.202,.069,.064,.022,M.metal);
  }
  return b;
}
function lantern(b,x,y,z) {
  b.drum('smoked',x,y+.038,z,.118,.076,M.metal);
  b.drum('noon',x,y+.189,z,.069,.194,M.lamp);
  b.shade('smoked',x,y+.304,z,.132,.071,M.metal);
  b.ring('bronze',x,y+.382,z,.127,.143,.111,M.metal);
  for(const hand of SIDES)b.drum('bronze',x+.083*hand,y+.178,z,.009,.201,M.metal);
}
function compass(b,x,y,z) {
  b.drum('brass',x,y+.027,z,.143,.054,M.metal);
  b.drum('tag',x,y+.056,z,.119,.016,M.ink);
  for(let j=0;j<12;j++){
    const angle=j*TAU/12;
    b.box('soot',x+.101*Math.sin(angle),y+.065,z+.101*Math.cos(angle),.009,.006,.018,M.metal,angle);
  }
  b.pipe('flag',[x-.031,y+.072,z+.099],[x+.031,y+.072,z-.099],.012,M.paint);
  b.drum('inlay',x,y+.075,z,.019,.026,M.metal);
}
function gear(room) {
  const {a,b,hull,mark,h,gen,solid}=room;
  const c=-a.counterDepth;
  for(const hand of SIDES) {
    const x=hand*2.079,z=-a.depth+.421;
    solid('seam',x,.433,z,1.579,.866,.591,M.oak);
    for(let i=0;i<2;i++) {
      const y=.932+i*.822;
      b.box('tarnish',x,y-.04,z,1.679,.078,.621,M.metal);
      for(let j=-1;j<=1;j++) {
        if(i===1&&hand===1)lantern(b,x+.506*j,y,z);
        else b.put(rucksack(pick(CLOTH,gen)),x+.503*j,y,z);
      }
    }
    framed(b,hand*(a.width*.5-.199),h*.617,-3.041,1.555,1.198,M.art+(hand===1?5:4),-hand*HALF);
    const chestX=hand*2.554,chestZ=-3.071;
    solid('hide',chestX,.351,chestZ,.804,.703,1.59,M.oak);
    b.round('bronze',chestX,.724,chestZ,.862,.068,1.638,M.metal);
    for(const side of SIDES)b.box('brass',chestX,.378,chestZ+side*.604,.816,.722,.071,M.metal);
    for(let j=-1;j<=1;j++) {
      if(hand===1)compass(b,chestX,.761,chestZ+.465*j);
      else lantern(b,chestX,.761,chestZ+.465*j);
    }
    const tripodX=hand*2.411,tripodZ=-5.363;
    for(let j=0;j<3;j++) {
      const angle=TAU*j/3;
      b.pipe('cedar',[tripodX+.366*Math.cos(angle),.016,tripodZ+.366*Math.sin(angle)],[tripodX,1.186,tripodZ],.027,M.oak);
    }
    b.pipe('bronze',[tripodX,1.141,tripodZ],[tripodX,1.36,tripodZ],.064);
    b.pipe('smoked',[tripodX+.159*hand,1.347,tripodZ-.24],[tripodX-.223*hand,1.588,tripodZ+.393],.102);
    b.pipe('brass',[tripodX-.223*hand,1.588,tripodZ+.393],[tripodX-.261*hand,1.611,tripodZ+.456],.124);
    b.pipe('lake',[tripodX-.261*hand,1.611,tripodZ+.456],[tripodX-.269*hand,1.619,tripodZ+.47],.094,M.ceramic);
    hull.box(tripodX,.858,tripodZ,.699,1.741,.772);mark(tripodX,tripodZ,.794,.861);
  }
  framed(b,0,1.315,-a.depth+.221,.989,.898,M.art+3);
  lantern(b,-1.153,TOP,c+.176);compass(b,.473,TOP,c+.122);
  b.put(rucksack('patina'),1.342,TOP,c-.127,-.427);
  for(const hand of SIDES) {
    const x=-.462+hand*.103;
    b.pipe('smoked',[x,TOP+.094,c-.13],[x,TOP+.094,c+.128],.091);
    b.pipe('brass',[x,TOP+.094,c+.128],[x,TOP+.094,c+.175],.092);
    b.pipe('inlet',[x,TOP+.094,c+.175],[x,TOP+.094,c+.187],.078,M.ceramic);
  }
  b.box('soot',-.462,TOP+.106,c,.263,.067,.111,M.metal);
}
