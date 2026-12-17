import {TAU,mix,smooth} from './field.js';
import {Ironwork,run,SIDES,collision} from './railworks-iron.js';
import {LEVEL} from './railworks-roofs.js';
import {suitcase} from './railworks-luggage.js';
import {platformLight} from './railworks-light.js';
import {tinted} from './village-geometry.js';

// Surveyed in the gaps between the station crew, the two porter paths and
// the cast columns. No furniture crosses either exit or the loading line.
const WAITING=-69.505;
const END=31.762;
const OPPOSITE=-52.481;
const SEAT=.467;
const SIGN_Y=2.443;

function layout({x,city}) {
  const benches=(city?[-32.723,-24.6,-16.4,-6.073,6.075,16.4,24.6]:[-6.014,11.383])
    .map(d=>[x+d,LEVEL,WAITING,0]);
  const lamps=(city?[-34.747,-26.592,-14.58,-5.001,5.003,14.541,26.496,30.444]:
    [-13.139,-7.229,3.006,10.139,14.735]).map(d=>[x+d,LEVEL,-69.831,0]);
  const boards=(city?[-8.2,8.2,22.44,-22.44]:[-10.517,6.36]).map(d=>[x+d,-69.839]);
  const bags=city?[[x+3.002,LEVEL,WAITING,.79,-.331,'signal',0],
      [x-6.474,LEVEL+SEAT,WAITING,.806,.159,'weave',2],
      [x-17.887,LEVEL,WAITING,.819,.091,'seam',1]]:
    [[x+4.102,LEVEL,WAITING,.867,-.231,'weave',0],
      [x+12.975,LEVEL,WAITING,.791,.273,'signal',2],
      [x-5.601,LEVEL+SEAT,WAITING,.732,-.061,'mill',0]];
  if(city) {
    for(const d of [-32.8,-16.4,-8.2,8.2,16.4,24.6])
      benches.push([x+d,LEVEL,OPPOSITE-.518,Math.PI]);
    for(const d of [-34.533,-26.294,-18.198,-6.49,6.49,18.198,26.321])
      lamps.push([x+d,LEVEL,OPPOSITE,Math.PI]);
  }
  return {benches,lamps,boards,bags};
}

function waitingBench(g,ink) {
  // The slatted seat rises gently at the nose. The back is raked and the
  // wrought frame makes a continuous loop between the two cast feet.
  for(let i=0;i<5;i++) {
    const t=i/4;
    const y=.423+.013*(2*t-1)**2;
    g.mould('Oak',tinted('cedar',.88+.063*(i%3)),0,y,-.178+t*.443,1.947,.061,.103,.026,.009,1,1);
    g.box('Oak',i===4?'seam':'cedar',0,.573+i*.117,-.198-i*.024,1.93,.104,.047,0,-.204);
  }
  for(const sign of SIDES) {
    const x=.834*sign;
    const profile=[[.13,-.241],[.063,-.243],[.044,-.188],[.115,-.13],
      [.379,-.057],[.405,.059],[.119,.196],[.055,.259],[.111,.311]];
    g.tube('Metal',ink,profile.map(([y,z])=>[x,y,z]),.042,8);
    for(const pos of [-.234,.246]) {
      g.drum('Metal','smoked',x,.044,pos,.096,.089,.078,8);
      g.drum('Brass','bronze',x,.105,pos,.072,.025,.071,8);
    }
    g.beam('Metal',ink,[x,.306,-.202],[x,1.122,-.354],.068,.061);
    g.tube('Metal',ink,[[x,.397,-.264],[x,.326,-.107],[x,.324,.148],[x,.399,.305]],.043);
    const arm=run(12,u=>[x,.486+.239*Math.sin(Math.PI*u),-.239+.519*u]);
    g.tube('Metal',ink,arm,.031,7);
    g.tube('Oak','hide',arm.slice(3,10),.046,8);
    for(let i=0;i<5;i++)
      g.pipe('Brass','brass',[x,.574+i*.117,-.199-i*.024],[x,.574+i*.117,-.161-i*.024],.015,.014,6);
  }
  g.pipe('Metal','iron',[-.86,.338,0],[.86,.338,0],.029,.029,7);
}

function pools(kit,{lamps,benches,bags},city) {
  const light=[],shade=[];
  for(const [x,,z,yaw] of lamps){
    light.push([x,z+(yaw===0?.987:-.987),2.411,2.223,.264]);
    shade.push([x,z,.367,.38,-.513]);
  }
  for(const [x,,z] of benches) {
    shade.push([x,z,1.363,.624,-.384]);
    for(const sign of SIDES)for(const hand of SIDES)
      shade.push([x+sign*.834,z+hand*.245,.209,.169,-.481]);
  }
  for(const [x,y,z,w] of bags)if(y===LEVEL)shade.push([x,z,w*.966,w*.476,-.54]);
  if(!city)for(let i=0;i<20;i+=3)light.push([16.5+(i-9.5)*1.528,-67.81,3.351,2.786,.164]);
  platformLight(kit,light,shade);
}

function standard(g,ink) {
  // Cast-iron swan neck with a ribbed opal shade and a copper rain cap.
  g.turned('Metal',ink,0,0,0,[[0,.159],[.186,.158],[.254,.131],[.329,.099],
    [.355,.119],[.397,.095],[1.319,.083],[1.428,.086],[1.521,.069],[2.729,.059],[2.819,.074]],10);
  for(const h of [.282,1.293,1.352,2.504,2.769])
    g.drum('Brass','bronze',0,h,0,h<.5?.14:.087,.057,h<.5?.119:.087,10);
  const hook=run(14,u=>[0,2.812+.417*Math.sin(u*Math.PI),.426*(1-Math.cos(Math.PI*u))]);
  g.tube('Metal',ink,hook,.044,8);
  g.tube('Metal',ink,[[0,2.413,0],[0,2.639,.131],[0,2.913,.397],[0,3.031,.698]],.022);
  g.ring('Brass','tarnish',0,2.984,.268,.147,.017,0,Math.PI*.5,13);
  const z=.852;
  g.turned('Enamel',ink,0,2.813,z,[[.004,.069],[-.106,.107],[-.197,.271],[-.227,.287]],14);
  g.drum('Brass','brass',0,2.579,z,.298,.038,.293,14);
  g.turned('Lamp','noon',0,2.189,z,[[0,.077],[.046,.137],[.183,.195],[.298,.203],[.383,.179]],14);
  for(let i=0;i<7;i++){
    const phi=TAU*i/7;
    const point=(h,d)=>[Math.cos(phi)*d,h,z+Math.sin(phi)*d];
    g.tube('Metal','tarnish',[point(2.157,.081),point(2.247,.156),point(2.424,.217),point(2.558,.206)],.011,4);
  }
  g.turned('Brass','tarnish',0,2.1,z,[[.01,.013],[.043,.082],[.093,.123],[.102,.125]],10);
}

function billboard({g,stamp,glass},x,z,city) {
  const y=LEVEL+2.116;
  const ink=city?'lake':'signal';
  g.mould('Metal','smoked',x,y,z,1.966,1.486,.126,.122,.025);
  for(const hand of SIDES) {
    const at=x+hand*.457;
    g.mould('Brass','brass',at,y,z+.056,.915,1.353,.055,.047,.009);
    g.panel('Cloth','tag',at,y,z+.089,.833,1.294);
    stamp(hand===1?'litho':city?'back':'out',at,y,z+.092,.817,1.263);
    glass.panel('Glass','summer',at,y,z+.102,.87,1.312);
    const post=x+hand*.928;
    g.drum('Metal',ink,post,LEVEL+1.813,z,.046,2.489,.052,8);
    g.drum('Brass','tarnish',post,LEVEL+2.861,z,.071,.149,.073,8);
    g.oval('Brass','bronze',post,LEVEL+3.011,z,.132,.169,.132);
  }
  g.mould('Enamel',ink,x,y+.788,z,2.09,.128,.29,.052,.014,1,2);
  g.box('Brass','tarnish',x,y-.707,z+.082,1.833,.035,.038);
  g.box('Lamp','noon',x,y+.713,z+.128,1.675,.02,.033);
}

function lamps(g,parcel) {
  const z=-67.81;
  if(parcel) {
    for(const x of [-10.64,-5.313,-.811]){
      const y=LEVEL+3.218;
      g.ring('Brass','bronze',x,y-.091,z,.327,.023,Math.PI*.5);
      g.turned('Metal','smoked',x,y,z,[[.059,.119],[.181,.087],[.19,.059],[.258,.054]],12);
      for(let j=0;j<6;j++){
        const phi=TAU*j/6;
        const p=(radius,dy)=>[x+radius*Math.cos(phi),y+dy,z+radius*Math.sin(phi)];
        g.tube('Brass','tarnish',[p(.221,-.081),p(.18,-.161),p(.094,-.204),p(.006,-.214)],.009,5);
      }
    }
    return;
  }
  for(let i=0;i<20;i+=3) {
    const x=16.5+(i-9.5)*1.528;
    const y=LEVEL+4.781;
    g.turned('Enamel','smoked',x,y,z,[[.099,.462],[.142,.374],[.216,.287],[.308,.113],[.373,.066]],16);
    g.ring('Brass','brass',x,y+.101,z,.451,.028,Math.PI*.5,0,21);
    g.ring('Metal','tarnish',x,y-.009,z,.293,.016,Math.PI*.5,0,17);
    for(let k=0;k<6;k++) {
      const at=run(6,u=>[x+.313*Math.cos(k*TAU/6)*Math.sin(u*Math.PI*.5),
        y-.247*Math.cos(u*Math.PI*.5),z+.313*Math.sin(k*TAU/6)*Math.sin(u*Math.PI*.5)]);
      g.tube('Brass','tarnish',at,.012,4);
    }
    g.drum('Brass','tarnish',x,y-.244,z,.058,.051,.097,9);
  }
}

function stationName({g,stamp},x,z,key,number=false) {
  const y=LEVEL+SIGN_Y;
  const size=number?.84:4.746;
  const ink=key==='capital'?'lake':'smoked';
  for(const sign of SIDES){
    const at=x+sign*size*.368;
    g.turned('Metal','smoked',at,LEVEL,z,[[0,.112],[.336,.094],[.381,.067],[2.967,.056],[3.027,.073]],9);
    g.drum('Brass','bronze',at,LEVEL+3.088,z,.083,.126,.031,9);
  }
  g.mould('Brass','bronze',x,y,z,size,1.115,.186,.231,.023);
  g.mould('Enamel',ink,x,y,z-.09,size-.114,1.035,.083,.201,.023);
  stamp(key,x,y,z-.136,size-.213,number?.747:.937,Math.PI);
  g.box('Metal','smoked',x,y+.597,z,size+.122,.093,.308);
  g.box('Lamp','worklight',x,y+.531,z-.159,size-.226,.026,.042);
}

function expressPlatform(kit,x){
  const {g}=kit;
  const a=511.729,b=583.858,z=-51.974;
  for(const height of [.127,.614,1.186]) {
    const y=LEVEL+height;
    const ink=height>1?'bronze':'smoked';
    g.tube('Metal',ink,[[a,y,z],[b,y,z]],height>1?.052:.039,7);
    for(const end of [a,b])g.tube('Metal',ink,[[end,y,z],[end,y,z-4.466]],.049,7);
  }
  for(let i=0;i<=62;i++) {
    const cx=mix(a,b,i/62);
    g.box('Metal','smoked',cx,LEVEL+.623,z,.068,1.255,.081);
  }
  for(const end of [a,b])for(let i=1;i<5;i++)
    g.box('Metal','iron',end,LEVEL+.605,z-i*1.116,.085,1.234,.085);
  for(const [position,key,number] of [[x,'capital'],[x-24.6,'through'],[x+16.4,'through'],
    [x-3.127,'number2',true],[x+3.127,'number2',true]])stationName(kit,position,OPPOSITE,key,number);
  const span=b-a,mid=(a+b)*.5;
  for(const z of [-56.063,-55.998])g.box('Enamel','pollen',mid,LEVEL+.008,z,span,.012,.044);
  g.box('FineStone','iron',mid,LEVEL+.003,-55.802,span,.007,.268);
  for(let i=0;i<172;i++)g.box('FineStone','chalk',a+(i+.5)*span/172,LEVEL+.008,-55.802,.369,.007,.188);
}

function endRail(g){
  for(const x of [END,-13.28]) {
    const sign=x===END?-1:1;
    const face=x+sign*.094;
    for(const y of [.148,1.227])g.box('Brass','tarnish',face,LEVEL+y,-67.81,.101,.089,4.368);
    for(let i=0;i<7;i++) {
      const z=-67.81+(i-3)*.607;
      g.mould('Metal','patina',face,LEVEL+.684,z,.067,.906,.562,.081,.014,0,2);
      g.mould('Metal','smoked',face+.039*sign,LEVEL+.684,z,.027,.818,.475,.062,.008,0,2);
      for(const h of [.321,1.047])g.box('Brass','bronze',face+.062*sign,LEVEL+h,z,.017,.035,.411);
    }
  }
}

// The original MillStop supports all walking and carrier traffic. Follow its
// exact easing per board so the tubular returns stay attached at both landings.
const rampPoint=(t,sign,lift)=>[16.5+sign*2.062,27.129+5.489*smooth(t)+lift,mix(-55.3,-71.934,t)];
function approachContacts(scenery){
  const body=new Ironwork(scenery.slots);
  for(const sign of SIDES) {
    for(let i=0;i<26;i++) {
      const a=rampPoint(i/26,sign,1.115),b=rampPoint((i+1)/26,sign,1.115);
      body.beam('Metal','iron',a,b,.097,.097);
      if(i%12===0)body.box('Metal','iron',a[0],a[1]+.292,a[2],.235,.731,.235);
    }
  }
  collision(scenery,'MillApproach',body);
}

function approach(g) {
  const point=rampPoint;
  for(const sign of SIDES) {
    for(const h of [.49,1.115]){
      const pipe=run(26,t=>point(t,sign,h));
      g.tube(h>.8?'Brass':'Metal',h>.8?'bronze':'iron',pipe,h>.8?.049:.026,8);
    }
    for(let i=0;i<=24;i+=3) {
      const [x,y,z]=point(i/26,sign,0);
      for(const h of [.142,.496,1.105])g.drum('Brass','tarnish',x,y+h,z,.089,.081,.089,8);
      if(i%12===0) {
        g.drum('Metal','smoked',x,y+1.26,z,.092,.272,.109,9);
        g.drum('Lamp','noon',x,y+1.482,z,.092,.207,.117,11);
        g.drum('Metal','signal',x,y+1.646,z,.166,.146,.047,11);
        g.drum('Brass','bronze',x,y+1.731,z,.062,.064,.036,9);
      }
    }
    for(let i=0;i<26;i++) {
      const toe=point(i/26,sign,.014),next=point((i+1)/26,sign,.014);
      toe[0]-=sign*.218;next[0]-=sign*.218;
      g.beam('Metal','tarnish',toe,next,.077,.018);
    }
  }
}

// Exposed flanges, stitched stiffeners and saddles seat the cantilevered
// Mill and Parcel decks on their existing street-level trestles.
function trestles(g) {
  const a=-13.284,b=31.911,z=-70.206;
  for(const end of [-12.54,-6.992,-1.112,2.5,8.5,24.5,30.5]){
    g.box('Metal','iron',end,46.917,z+.093,.599,1.281,.395);
    for(const sign of SIDES) {
      g.beam('Metal','smoked',[end,44.886,z+.216],[end+sign*1.598,47.304,z],.249,.221);
      g.box('Metal','patina',end+sign*.218,46.971,z-.116,.084,.719,.142);
    }
    for(const y of [46.43,47.213])g.box('Metal','tarnish',end,y,z+.012,.856,.147,.523);
  }
  for(const y of [47.385,48.344])g.box('Metal','smoked',(a+b)*.5,y,z,b-a,.142,.346);
  for(const [from,to] of [[a,14.301],[18.699,b]])
    g.box('Metal','smoked',(from+to)*.5,49.687,z,to-from,.142,.346);
  g.box('BlueIron','patina',(a+b)*.5,47.901,z,b-a,.868,.133);
  for(let i=0;i<=28;i++) {
    const x=mix(a,b,i/28);
    g.box('Metal','iron',x,47.893,z-.118,.088,.911,.177);
    if(Math.abs(x-16.5)<2.286)continue;
    g.box('Metal','iron',x,49.048,z+.081,.083,1.124,.173);
    g.box('Brass','bronze',x,49.473,z-.041,.123,.119,.113);
  }
}

function furnitureContacts(scenery,station,furnishings) {
  const {benches,lamps,boards,bags}=furnishings;
  const body=new Ironwork(scenery.slots);
  for(const [x,y,z,yaw] of benches){
    const front=yaw===0?1:-1;
    body.box('Oak','cedar',x,y+.421,z+front*.046,1.943,.096,.558);
    body.box('Oak','cedar',x,y+.794,z-front*.249,1.936,.651,.076,0,-front*.21);
    for(const hand of SIDES) {
      body.box('Metal','iron',x+hand*.835,y+.221,z,.087,.404,.473);
      body.box('Metal','iron',x+hand*.835,y+.616,z,.067,.196,.413);
    }
  }
  for(const [x,y,z,yaw] of lamps) {
    body.box('Metal','iron',x,y+1.421,z,.194,2.842,.194);
    body.box('Metal','iron',x,y+2.414,z+(yaw===0?.852:-.852),.418,.594,.438);
  }
  for(const [x,z] of boards)body.box('Metal','iron',x,LEVEL+2.116,z,1.974,1.627,.205);
  for(const [x,y,z,w,yaw] of bags)
    body.box('Leather','hide',x,y+w*.281,z,w,w*.562,w*.397,yaw);
  if(station.city) {
    const a=511.729,b=583.858;
    body.box('Metal','iron',(a+b)*.5,LEVEL+.601,-51.974,b-a,1.213,.086);
    for(const end of [a,b])body.box('Metal','iron',end,LEVEL+.601,-54.207,.084,1.213,4.466);
    for(const dx of [0,16.4,-24.6,-3.127,3.127]) {
      const x=station.x+dx,w=Math.abs(dx)===3.127?.84:4.746;
      body.box('Metal','iron',x,LEVEL+SIGN_Y,OPPOSITE,w,1.118,.23);
      for(const sign of SIDES)body.box('Metal','iron',x+sign*w*.368,LEVEL+1.112,OPPOSITE,.117,2.261,.117);
    }
  }
  collision(scenery,station.name+'Furniture',body);
}

export function platforms(layer,scenery,stops) {
  for(const station of stops) {
    const {x,name,city,width}=station;
    const furnishings=layout(station);
    const area=[x-width-(city?8.6:0),LEVEL,-70.38,x+width,LEVEL+5.331,city?-51.87:-65.44];
    furnitureContacts(scenery,station,furnishings);
    layer(name,'waiting areas',area,66,kit=>{
      const {g,model}=kit;
      const bench=new Ironwork(g.slots),lamp=new Ironwork(g.slots);
      const ink=city?'lake':'smoked';
      waitingBench(bench,ink);standard(lamp,ink);
      model(bench,' · benches',undefined,true,furnishings.benches);
      model(lamp,' · opal lamps',undefined,false,furnishings.lamps);
      pools(kit,furnishings,city);
      for(const board of furnishings.boards)billboard(kit,...board,city);
      for(const bag of furnishings.bags)suitcase(kit,...bag);
      if(!city) {
        endRail(g);
        lamps(g,false);
      }
    });
    if(city)layer('Meridian','through line',[511.65,LEVEL,-56.51,583.88,LEVEL+3.234,-51.87],144,kit=>expressPlatform(kit,x));
  }
  layer('Mail','pendant cages',[-12,LEVEL,-70,-.2,53.8,-65.34],59,kit=>{
    lamps(kit.g,true);
    platformLight(kit,[-10.64,-5.313,-.811].map(x=>[x,-67.81,3.237,2.838,.247]),
      [[-4.472,-69.168,1.744,.93,-.534],[-9.721,-67.81,1.656,2.514,-.411]]);
  });
  layer('Mill','trestles',[-13.57,44.5,-70.48,32.46,49.87,-69.6],146,({g})=>trestles(g));
  approachContacts(scenery);
  layer('Mill','approach',[14.15,26.781,-71.95,18.92,34.647,-54.93],63,({g})=>approach(g));
}
