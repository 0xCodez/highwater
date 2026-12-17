// Breakfast at the Relay. Two curved settees remain aligned with the painted
// rondels, with longitudinal clearways on both sides of the service islands.
import {M,Ware,BOTH,HALF,points,shade,glaze,pull,runner} from './dining-craft.js';
import {ART,plaque} from './dining-print.js';
import {FLOOR,medallion,pendant,planter,sconce,shell} from './dining-rooms.js';
import {bread,croissant,fruit,cup,plate,stack,teapot,placeSetting} from './dining-dishes.js';
import {TAU} from './field.js';

const TABLE={radius:1.462,top:.779};
const BOOTH={inner:1.631,outer:2.416,arc:1.93};
const BUFFET={axis:4.217,top:1.003,w:5.873,d:.882};
const FLANK=[-4.522,4.431];
const RUG={top:FLOOR+.007,radius:2.789};
const position=(a,r,h)=>[r*Math.cos(a),h,r*Math.sin(a)];
const angle=u=>(u-.5)*BOOTH.arc;
const orange=glaze('poppy','wax',.284);

export function salonContacts(h){
  h.drum('Marble',0,TABLE.top*.5,0,TABLE.radius,TABLE.top,36);
  h.drum('Metal',0,2.784,0,.956,.858);
  for(const s of BOTH){
    for(let j=0;j<14;j++){
      const a=angle((j+.5)/14)+(s<0?Math.PI:0);
      for(const [r,d,hgt,y] of [[2.014,.775,.483,.251],[2.323,.192,.846,.819]]){
        h.box('Leather',...position(a,r,y),d,hgt,r*BOOTH.arc/14+.03,-a);
      }
    }
    h.box('Oak',s*BUFFET.axis,BUFFET.top*.5,0,BUFFET.d,BUFFET.top,BUFFET.w);
    h.box('Metal',s*BUFFET.axis,1.267,.127,.669,.554,1.027);
    h.box('Oak',s*6.882,1.567,0,.27,3.143,10.794);
    for(const z of FLANK)h.drum('Marble',s*5.786,.274,z,.277,.538);
  }
  h.box('DarkWood',0,.476,5.114,3.168,.942,.999);
  h.box('Metal',0,1.913,5.188,2.257,1.946,.798);
}

function booth(){
  const b=new Ware();
  const arc=(slot,ink,r,h,tube,n=32)=>b.tube(slot,ink,points(n,t=>position(angle(t),r,h)),tube,6);
  // Profile in radius/height. The upholstery swells towards the sitter
  // between the channels, then rolls back under a double row of cream cord.
  const profile=[[1.71,.041],[1.71,.119],[1.67,.196],[1.67,.383],[2.129,.411],[2.163,.98],
    [2.185,1.196],[2.239,1.237],[2.327,1.229],[2.389,1.163],[2.404,.318],[2.342,.117],[2.312,.041],[1.71,.041]];
  b.sheet(M.velvet,orange,36,profile.length-1,(u,v,i,j)=>{
    const a=angle(u),[r,y]=profile[j],up=j>5&&j<10?.76:j===3?.65:0,sign=j<7?-1:1;
    return [...position(a,r,y),sign*Math.cos(a),up,sign*Math.sin(a),u,v];
  });
  for(const s of BOTH){
    const a=s*BOOTH.arc*.5;
    const centre=position(a,2.239,.291);
    for(let i=1;i<profile.length;i++)
      b.triangle(M.velvet,'signal',centre,position(a,...profile[i-1]),position(a,...profile[i]));
    b.tube(M.linen,'flax',profile.map(([r,y])=>position(a,r,y)),.009,5);
  }
  const plinth=[[1.775,0],[1.775,.075],[2.294,.075],[2.294,0]];
  b.sheet(M.wood,'hide',28,3,(u,v,i,j)=>[...position(angle(u*.984+.008),...plinth[j]),
    Math.cos(angle(u)),0,Math.sin(angle(u)),u,v]);
  for(const s of BOTH){
    const a=angle(s>0?.992:.008);
    b.sheet(M.wood,'hide',1,1,(u,v)=>[...position(a,1.775+u*.519,v*.075),-s*Math.sin(a),0,s*Math.cos(a)]);
  }
  arc(M.wood,'hide',2.374,.152,.047);
  arc(M.metal,'inlay',1.664,.249,.022);
  arc(M.linen,'flax',2.239,1.237,.012);
  arc(M.metal,'inlay',2.386,1.151,.013);
  for(let j=0;j<5;j++){
    const a0=angle(j/5)+.006,a1=angle((j+1)/5)-.006,mid=(a0+a1)/2;
    const seat=(u,v)=>{
      const a=a0+(a1-a0)*u,r=BOOTH.inner+v*.563,y=.449+.054*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
      return position(a,r,y);
    };
    b.sheet(M.velvet,'signal',8,6,(u,v)=>{
      const a=a0+(a1-a0)*u;
      return [...seat(u,v),-.28*Math.cos(a),1,-.28*Math.sin(a),u,v];
    });
    b.sheet(M.velvet,'signal',8,2,(u,v)=>{
      const [x,y,z]=seat(u,0),a=a0+(a1-a0)*u;
      return [x,y-.073*v,z,-Math.cos(a),1-v,-Math.sin(a),u,v];
    });
    b.tube(M.linen,'flax',points(8,u=>seat(u,0)),.009,4);
    for(const edge of [0,1]){
      const a=edge?a1:a0;
      b.sheet(M.velvet,'signal',5,1,(u,v)=>[...position(a,BOOTH.inner+u*.563,.449-.073*v),-Math.sin(a),0,Math.cos(a)]);
      b.tube(M.linen,'flax',points(6,v=>seat(edge,v)),.006,4);
    }
    b.sheet(M.velvet,'flag',18,10,(u,v)=>{
      const a=a0+(a1-a0)*u;
      const roll=Math.sin(v*Math.PI)**.42*Math.sin(u*Math.PI)**.48;
      const pleat=Math.sin(u*6*Math.PI)**2;
      const r=2.14+.056*v-(.088+pleat*.036)*roll;
      return [...position(a,r,.451+.742*v),-Math.cos(a),.183-.28*Math.cos(v*Math.PI),-Math.sin(a),u,v,shade('flag',.717+.294*pleat)];
    });
    const foot=position(mid,2,.008);
    b.shadow(...foot,.887,.951,.528,-mid);
    for(const s of BOTH){
      const a=mid+s*.106;
      b.oval(M.metal,'inlay',...position(a,2.048,.841),.029,.03,.03,0,0,0,6);
    }
  }
  return b;
}

function centre(room){
  const {b}=room;
  b.sheet(M.rug,'lake',88,1,(u,v)=>[...position(TAU*u,RUG.radius*v,RUG.top),0,1,0,u,v]);
  b.loop(M.linen,'inlay',0,RUG.top-.002,0,RUG.radius,RUG.radius,.006,88,0,0,4);
  b.shadow(0,RUG.top,0,3.45,3.45,.29,0,1);
  b.shadow(0,RUG.top,0,1.46,1.46,.66,0,1);
  b.lathe(M.wood,'hide',0,RUG.top,0,[[.587,0],[.629,.029],[.597,.101],[.436,.143],
    [.298,.263],[.231,.486],[.338,.602],[.797,.69],[.839,.702]],32);
  for(const [y,r] of [[.039,.628],[.143,.445],[.462,.246],[.644,.528]])
    b.loop(M.metal,'inlay',0,y,0,r,r,.012,32);
  const {radius:r,top:y}=TABLE;
  b.lathe(M.stone,'facade',0,y,0,[[0,-.093],[r-.11,-.094],[r-.036,-.085],[r,-.041],[r,-.011],[r-.016,0],[0,0]],60);
  for(const [h,radius] of [[-.048,r],[.001,r-.097],[.001,r-.119],[.001,.616]])b.loop(M.metal,'inlay',0,y+h,0,radius,radius,h<0?.019:.004,64);
  b.drum(M.wood,'cedar',0,y+.019,0,.581,.038,.579,48);
  b.loop(M.metal,'brass',0,y+.038,0,.574,.574,.005,48);
  const set=[[],[]];
  for(let i=0;i<8;i++){
    const a=TAU*i/8+.048;
    set[i%2].push([...position(a,1.158,y+.001),-HALF-a]);
  }
  room.batch('Marmalade and pastry',placeSetting(2),set[0]);
  room.batch('Soft eggs and juice',placeSetting(1),set[1]);
  room.batch('Orchard posy',planter(639,true),[[0,y+.039,0,0,1.28]]);
  for(const s of BOTH){
    teapot(b,s*.338,y+.039,.096*s,s<0?'lake':'facade');
    plate(b,s*.096,y+.039,-.351*s,.143);
    croissant(b,s*.109,y+.058,-.341*s,.318*s);
    fruit(b,s*.018,y+.058,-.288*s,s>0?'poppy':'willow',s);
    cup(b,s*.448,y+.001,s*.672,true,'facade',s);
  }
  room.batch('Saffron settees',booth(),[[0,RUG.top,0],[0,RUG.top,0,Math.PI]]);
}

function crown(b){
  // Several slender rods and a shallow opal dish leave the artwork visible
  // below. A scalloped outer pleat scatters amber light onto the table.
  b.drum(M.metal,'bronze',0,4.99,0,.278,.312,.286,24);
  b.drum(M.metal,'inlay',0,4.079,0,.031,1.822,.036,10);
  for(let i=0;i<8;i++){
    const a=TAU*i/8;
    b.pipe(M.metal,'brass',position(a,.154,4.949),position(a,.769,2.96),.009,.011,5);
    b.pipe(M.metal,'brass',position(a,.079,3.255),position(a,.772,2.973),.017,.019,6);
    b.drum(M.metal,'inlay',...position(a,.777,2.994),.031,.123,.032,8);
  }
  b.lathe(M.globe,'noon',0,0,0,[[.939,2.616],[.844,2.503],[.559,2.426],[.179,2.394],[0,2.393]],48);
  b.sheet(M.shade,glaze('pollen','flax',.589),144,6,(u,v)=>{
    const a=TAU*u,pleat=Math.cos(48*a),r=.918-.136*v+.032*pleat;
    return [...position(a,r,2.577+.395*v),Math.cos(a),.236,Math.sin(a),u,v,shade('flax',.868+.128*pleat)];
  });
  for(const [h,r] of [[2.392,.177],[2.44,.627],[2.577,.949],[2.614,.936],[2.966,.804],[3.008,.776]])
    b.loop(M.metal,'inlay',0,h,0,r,r,.013,48);
  b.drum(M.metal,'brass',0,2.367,0,.083,.072,.114,18);
}

function coffeeStation(b) {
  const y=BUFFET.top,x=0;
  b.slab(M.metal,'silver',x,y+.031,0,.995,.062,.585,.093);
  b.front(M.paint,'flag',x,y+.282,.189,.943,.527,.188,.117,.018);
  // Vent slots on the service side, with a porcelain maker's badge.
  b.front(M.metal,'bronze',x,y+.283,.286,.779,.349,.023,.077,.006);
  b.front(M.paint,'smoked',x,y+.283,.302,.744,.317,.016,.059,.005);
  for(let j=0;j<9;j++)for(const s of BOTH)
    b.box(M.metal,'tarnish',x+s*.231,y+.171+j*.028,.316,.189,.011,.014);
  b.front(M.paint,'flag',x,y+.284,.317,.161,.271,.018,.043);
  for(let i=0;i<3;i++){
    const dx=x+.033*(i-1);
    b.tube(M.metal,'inlay',points(9,t=>[dx+.009*Math.sin(t*TAU),y+.267+t*.081,.332]),.004,4);
  }
  b.tube(M.metal,'inlay',points(12,t=>[x+.053*Math.cos(Math.PI*t),y+.253-.037*Math.sin(Math.PI*t),.332]),.005,4);
  b.front(M.metal,'bronze',x,y+.461,-.036,.989,.203,.474,.064,.015);
  b.front(M.paint,'signal',x,y+.465,-.271,.941,.147,.035,.056);
  b.slab(M.metal,'tarnish',x,y+.571,.015,.929,.022,.442,.048);
  b.shadow(x,y,0,1.079,.672,.492,0,.1);
  b.pipe(M.metal,'inlay',[-.451,y+.389,-.263],[.45,y+.389,-.263],.013,.014,8);
  for(let j=0;j<17;j++)b.box(M.metal,'soot',(j-8)*.047,y+.063,-.116,.018,.005,.241);
  for(const s of BOTH){
    const dx=s*.231;
    b.drum(M.metal,'silver',dx,y+.346,-.107,.081,.079,.064,13);
    b.drum(M.metal,'brass',dx,y+.301,-.107,.056,.023,.071,12);
    b.pipe(M.wood,'hair',[dx,y+.31,-.119],[dx+s*.109,y+.326,-.333],.017,.019,8);
    b.pipe(M.metal,'silver',[dx,y+.306,-.118],[dx,y+.247,-.118],.011,.009,7);
    b.tube(M.metal,'silver',[[s*.403,y+.387,-.102],[s*.407,y+.283,-.114],[s*.349,y+.18,-.143],[s*.344,y+.12,-.143]],.01,6);
    cup(b,dx,y+.066,-.125,s>0,'quartz',s);
    b.pipe(M.metal,'silver',[s*.344,y+.468,-.292],[s*.344,y+.468,-.313],.047,.047,13);
    b.pipe(M.china,'facade',[s*.344,y+.468,-.312],[s*.344,y+.468,-.318],.037,.037,13);
    b.pipe(M.paint,'pupil',[s*.344,y+.468,-.319],[s*.326,y+.49,-.319],.002,.002,5);
    b.drum(M.metal,'bronze',dx,y+.62,0,.059,.071,.073,13);
    b.lathe(M.tea,'brow',dx,y,0,[[.064,.649],[.102,.692],[.113,.842],[.109,.873],[0,.88]],16);
    b.drum(M.wood,'hide',dx,y+.887,0,.119,.025,.122,15);
    for(let i=0;i<4;i++)b.drum(M.light,i%2?'pollen':'glint',s*.065+i*.02*s,y+.475,-.292,.007,.024,.007,6);
  }
}

function buffet(s) {
  const b=new Ware();
  const {w,d,top:y}=BUFFET;
  b.slab(M.wood,'hide',0,.466,0,w-.073,.926,d-.071,.118,.02);
  b.slab(M.metal,'inlay',0,.913,0,w-.043,.058,d-.023,.141,.013);
  b.slab(M.stone,'tag',0,y-.036,0,w,.072,d,.143,.013);
  b.welt(M.metal,'inlay',0,y-.031,0,w+.002,d+.002,.14,.006);
  b.shadow(0,FLOOR,0,w+.442,d+.506,.554,0,.076);
  for(const j of BOTH)for(let i=0;i<8;i++){
    const x=(i-3.5)*.692;
    b.front(M.wood,'cedar',x,.497,j*.413,.681,.793,.048,.065,.007);
    b.front(M.paint,'signal',x,.481,j*.44,.605,.674,.019,.075);
    b.front(M.etch,orange,x,.473,j*.457,.541,.612,.029,.069);
    pull(b,x,.697,j*.472,.193,'inlay',j>0?Math.PI:0);
  }
  if(s>0)coffeeStation(b);
  else {
    for(const sign of BOTH){
      const x=sign*.218;
      b.lathe(M.metal,sign>0?'silver':'brass',x,y,0,[[0,0],[.154,.001],[.131,.064],[.069,.103],
        [.119,.163],[.148,.217],[.149,.569],[.136,.607],[.161,.621],[.105,.659],[.035,.682],[0,.721]],20);
      b.loop(M.metal,'inlay',x,y+.594,0,.148,.148,.008,18);
      b.pipe(M.metal,'brass',[x,y+.252,0],[x,y+.252,-.223],.019,.018,7);
      b.drum(M.metal,'silver',x,y+.236,-.22,.018,.107,.019,8);
      b.drum(M.wood,'hide',x,y+.31,-.22,.029,.059,.027,9);
      cup(b,x,y,-.223,false,'facade',sign);
      b.shadow(x,y,0,.381,.356,.49,0,1);
    }
  }
  for(const side of BOTH){
    const x=side*1.329;
    runner(b,x,y,0,1.547,.692,'facade','signal');
    for(let j=0;j<4;j++)for(let k=0;k<2;k++){
      const dx=x+(j-1.5)*.252,dz=k*.247-.112;
      if(j===1&&k===0)stack(b,dx,y+.007,dz,6,.098);
      else if(j===2&&k===1)teapot(b,dx,y+.007,dz,'quartz');
      else {
        plate(b,dx,y+.007,dz,.093,'tag',15);
        cup(b,dx,y+.018,dz,false,(j+k)%2?'quartz':'lake',side);
      }
    }
    const centre=side*2.413;
    b.lathe(M.china,'facade',centre,y,0,[[0,0],[.139,0],[.075,.055],[.039,.144],[.193,.186]],16);
    plate(b,centre,y+.177,0,.236);
    for(let i=0;i<6;i++){
      const a=i*TAU/6,dx=centre+.138*Math.sin(a),dz=.14*Math.cos(a);
      if(side>0)bread(b,dx,y+.196,dz,a,.931);
      else fruit(b,dx,y+.198,dz,i%2?'willow':'poppy',i,.056);
    }
  }
  return b;
}

function radioCabinet(b) {
  b.slab(M.wood,'hide',0,.461,5.114,3.152,.896,.943,.128,.019);
  b.slab(M.metal,'brass',0,.936,5.114,3.209,.067,.997,.168,.012);
  b.shadow(0,FLOOR,5.119,3.572,1.52,.664,0,.14);
  for(let i=-3;i<=3;i++){
    b.front(M.wood,'cedar',i*.412,.481,4.628,.384,.656,.038,.098);
    b.front(M.etch,'seam',i*.412,.481,4.601,.299,.581,.031,.074);
  }
  for(const s of BOTH)b.drum(M.metal,'brass',s*.712,1.093,5.212,.044,.252,.038,9);
  b.front(M.paint,orange,0,1.997,5.231,2.358,1.719,.779,.415,.081,0,7);
  b.front(M.metal,'brass',0,1.997,4.824,2.209,1.573,.108,.374,.019,0,7);
  b.front(M.paint,'brow',0,1.997,4.758,2.119,1.507,.082,.341,.021,0,6);
  b.front(M.metal,'inlay',.143,1.997,4.707,1.683,1.316,.062,.314,.016,0,7);
  b.front(M.paint,'soot',.143,1.997,4.671,1.617,1.268,.029,.308,.012,0,7);
  const curve=(u,v)=>{
    const dy=2*v-1,w=.782-.191*Math.abs(dy)**6;
    const dx=(2*u-1)*w;
    return [.143-dx,1.997+dy*.598,4.602+.048*dx*dx+.02*dy*dy];
  };
  b.sheet(M.print+ART.train,'quartz',22,14,(u,v)=>[...curve(u,v),0,0,-1,u,v]);
  for(const h of [2.26,2.531]){
    b.pipe(M.metal,'brass',[-.845,h,4.733],[-.845,h,4.596],.113,.102,16);
    b.pipe(M.paint,'coal',[-.845,h,4.598],[-.845,h,4.57],.089,.079,14);
    b.box(M.metal,'inlay',-.842,h+.027,4.559,.011,.072,.016,0,0,h*8);
  }
  for(let i=0;i<9;i++)b.front(M.metal,'brass',-.849,1.534+i*.058,4.701,.203,.016,.022,.007,.003);
  for(const s of BOTH){
    b.pipe(M.metal,'bronze',[s*.113,2.834,5.261],[s*.69,3.697,5.297],.015,.009,7);
    b.oval(M.metal,'inlay',s*.69,3.697,5.297,.04,.04,.04,0,0,0,7);
  }
}

export function salon(room) {
  const {b}=room;
  shell(b,'salon',7.051);centre(room);crown(b);radioCabinet(b);
  const lamps=[],plants=[];
  for(const s of BOTH){
    room.batch(s>0?'Coffee station':'Tea station',buffet(s),[[s*BUFFET.axis,0,0,s*HALF]]);
    const x=s*3.699;
    medallion(b,s<0?ART.dawn:ART.evening,x,2.358,5.727,1.732,64);
    for(let i=0;i<44;i++){
      const a=i*TAU/44;
      b.box(M.metal,'bronze',x+1.917*Math.sin(a),2.358+1.917*Math.cos(a),5.763,.025,.114+.076*(i%2),.12,0,0,-a);
    }
    for(let i=-1;i<=1;i++){
      const z=i*3.215;
      lamps.push([s*4.196,0,z,0,1]);
      b.front(M.wood,'hide',s*6.841,2.13,z,2.769,2.036,.133,.419,.025,s*HALF,5);
      b.front(M.pane,'flax',s*6.752,2.142,z,2.548,1.851,.067,.389,.012,s*HALF,5);
      for(let j=-3;j<=3;j++)b.box(M.metal,'bronze',s*6.707,2.126,z+.306*j,.057,1.847,.017);
      for(const y of [1.708,2.621])b.box(M.metal,'brass',s*6.7,y,z,.062,.019,2.546);
    }
    for(const z of FLANK){
      b.lathe(M.wood,'hide',s*5.786,FLOOR,z,[[0,0],[.279,0],[.298,.049],[.218,.131],[.169,.439],[.316,.512],[0,.534]],16);
      plants.push([s*5.786,.538,z,s*.561,1.38]);
      b.shadow(s*5.786,FLOOR,z,.8,.759,.621);
      sconce(b,s*6.819,2.472,z,s);
    }
    b.front(M.wood,'hide',s*4.115,2.317,-5.939,1.484,1.443,.073,.111,.009);
    plaque(b,s>0?ART.coffee:ART.fern,s*4.115,2.317,-5.888,1.332,1.331,0);
  }
  room.batch('Copper pendants',pendant('signal',.328,2.704),lamps);
  room.batch('Morning leaves',planter(778),plants);
}
