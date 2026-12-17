import {M,BOTH,HALF,Ware,points,shade,local,runner} from './dining-craft.js';
import {ART,plaque} from './dining-print.js';
import {FLOOR,pendant,planter,shell,sconce} from './dining-rooms.js';
import {placeSetting} from './dining-dishes.js';
import {TAU} from './field.js';

const TABLE={axis:3.043,centres:[-1.963,1.038],top:.762,width:1.182,length:2.229};
const SEAT={gap:.853,bay:.716};
const PASSAGE=[-5.23,3.815];

function banks(visit,chair) {
  let k=0;
  for(const x of [-TABLE.axis,TABLE.axis])for(const z of TABLE.centres){
    visit(x,z);
    for(const s of BOTH)for(let j=-1;j<=1;j++){
      const pull=[.03,-.038,.076,-.007,.023,-.041,.115][k%7];
      const angle=-s*HALF+.081*Math.sin(2.3*k);
      chair(x+s*(SEAT.gap+pull),z+j*SEAT.bay,angle,x+s*.305,s,k++);
    }
  }
}
export function hallContacts(h) {
  banks((x,z)=>h.box('Oak',x,TABLE.top*.5,z,TABLE.width,TABLE.top,TABLE.length),
    (x,z,yaw)=>{
      h.box('Leather',x,.247,z,.492,.448,.471,yaw);
      const [a,c]=local(x,z,yaw,0,-.236);
      h.box('Leather',a,.706,c,.485,.549,.091,yaw);
    });
  for(const z of PASSAGE)h.drum('Marble',-6.394,.357,z,.314,.706,12);
  h.box('Oak',-6.831,.488,-.37,.486,.976,7.35);
}

function chair(){
  const b=new Ware();
  for(const s of BOTH)for(const j of BOTH) {
    const foot=[s*.225,.021,j*.229],knee=[s*.189,.397,j*.167];
    b.pipe(M.wood,'hide',foot,knee,.017,.026,6);
    b.pipe(M.metal,'inlay',[foot[0],.001,foot[2]],[s*.222,.057,j*.224],.018,.019,6);
    b.shadow(foot[0],0,foot[2],.091,.09,.83);
    if(j<0)b.pipe(M.wood,'seam',knee,[s*.212,.93,-.217],.023,.017,7);
    if(j<0)b.pipe(M.metal,'bronze',[s*.209,.162,-.194],[s*.209,.162,.189],.01,.01,6);
  }
  b.shadow(0,0,0,.674,.679,.34,0,.34);
  b.slab(M.wood,'hide',0,.388,0,.491,.059,.464,.134,.013);
  b.puff(M.velvet,'lake',0,.428,.013,.498,.092,.479,.485,0,0,0,14,6);
  b.welt(M.linen,'flax',0,.431,.012,.48,.441,.129,.0045,0,0,3);
  const curve=(u,v,q=0)=>{
    const a=(u-.5)*1.453,r=.378+q;
    return [r*Math.sin(a),.578+.41*v-.042*(u*2-1)**4,.141-r*Math.cos(a)-.062*v];
  };
  b.sheet(M.velvet,'lake',16,5,(u,v)=>{
    const t=(u-.5)*1.453;
    const seam=Math.sin(u*8*Math.PI)**2;
    const pos=curve(u,v,-.044-.024*Math.sin(v*Math.PI)*seam);
    return [...pos,-Math.sin(t),.1,Math.cos(t),u,v,shade('lake',.91+.185*seam)];
  });
  b.sheet(M.wood,'seam',14,2,(u,v)=>[...curve(u,v),Math.sin((u-.5)*1.453),-.13,-Math.cos((u-.5)*1.453),u,v]);
  for(const v of [0,1]){
    b.tube(M.wood,'hide',points(11,u=>curve(u,v,-.022)),.027,6);
    b.tube(M.metal,'inlay',points(11,u=>curve(u,v?.952:.052,.002)),.0046,4);
    b.tube(M.wood,'hide',points(2,t=>curve(v,t,-.022)),.026,6);
  }
  for(let i=-1;i<=1;i++)b.pipe(M.metal,'brass',[i*.046,.731,-.27],[i*.046,.827-Math.abs(i)*.026,-.282],.006,.006,5);
  return b;
}

function table() {
  const b=new Ware(),{top,width,length}=TABLE;
  for(const z of [-.717,.717]){
    b.lathe(M.wood,'hide',0,0,z,[[.206,.003],[.242,.035],[.211,.084],[.107,.117],[.077,.179],
      [.063,.422],[.097,.472],[.105,.574],[.216,.683]],16);
    for(const y of [.068,.182,.46,.577])b.drum(M.metal,'brass',0,y,z,y<.09?.228:y<.4?.089:.111,.016,undefined,16);
    b.shadow(0,0,z,.686,.58,.74);
  }
  b.shadow(0,0,0,1.255,2.482,.32,0,.35);
  b.slab(M.wood,'hide',0,top-.093,0,width-.135,.103,length-.154,.127,.012);
  b.slab(M.metal,'inlay',0,top-.056,0,width-.012,.021,length-.014,.125,.008);
  b.slab(M.wood,'cedar',0,top-.023,0,width,.046,length,.133,.009);
  b.welt(M.metal,'inlay',0,top+.001,0,width-.066,length-.066,.093,.0035);
  runner(b,0,top,0,.234,2.144,'smoked','inlay');
  const centre=top+.007;
  for(const s of BOTH) {
    b.lathe(M.china,s>0?'quartz':'smoked',0,centre,s*.587,[
      [.025,0],[.032,.031],[.028,.079],[.024,.086]],10);
    b.oval(M.metal,'silver',0,centre+.087,s*.587,.052,.032,.052,0,0,0,8);
    b.shadow(0,centre,s*.587,.091,.092,.71);
  }
  return b;
}

function roomLamps(room) {
  const lamps=[];
  for(const x of BOTH)for(const z of [-4.29,-1.966,1.038])
    lamps.push([x*TABLE.axis,0,z]);
  room.batch('Scalloped reading lamps',pendant('lake',.418,2.654,5.156),lamps);
  const b=room.b;
  // Curved ivory light trough, echoed in the brass foot rails of the pass.
  const rail=(u,x,z)=>[x+.573*Math.sin(u*TAU),3.912,z+3.293*Math.cos(u*TAU)];
  b.tube(M.metal,'bronze',points(42,u=>rail(u,0,-1.404)),.063,8);
  b.tube(M.light,'noon',points(42,u=>{
    const [x,y,z]=rail(u,0,-1.404);return [x,y-.065,z];
  }),.037,8);
  for(const j of [-1.17,-.71,.71,1.17]){
    const t=.25+j*.152;
    for(const sign of BOTH){
      const [x,y,z]=rail(t,0,-1.404);
      b.drum(M.metal,'brass',sign*x,(5.147+y)*.5,z,.013,5.147-y,.013,6);
    }
  }
}

// Western wall, a glazed tile frieze above a continuous plate rail.
function viaduct(room) {
  const b=room.b;
  b.front(M.wood,'hide',-6.908,2.221,-.37,7.848,1.972,.161,.193,.026,HALF);
  b.front(M.metal,'inlay',-6.812,2.221,-.37,7.694,1.84,.059,.121,.012,HALF);
  plaque(b,ART.train,-6.771,2.221,-.37,7.576,1.739,HALF);
  for(let i=-2;i<=2;i++)b.box(M.metal,'tarnish',-6.768,2.221,-.37+1.39*i,.012,1.766,.012);
  b.slab(M.wood,'seam',-6.831,.478,-.37,.49,.941,7.351,.126,.016);
  b.slab(M.stone,'facade',-6.807,.957,-.37,.592,.062,7.41,.121,.013);
  for(let i=0;i<11;i++){
    const z=-3.676+i*.656;
    b.front(M.paint,'lake',-6.567,.512,z,.614,.739,.049,.044,.007,HALF);
    b.pipe(M.metal,'inlay',[-6.544,.792,z],[-6.498,.792,z],.028,.019,8);
  }
  for(const z of PASSAGE) {
    b.lathe(M.stone,'chalk',-6.394,FLOOR,z,[[.297,0],[.304,.064],[.246,.101],[.182,.51],[.27,.62],[.294,.7]],16);
    b.shadow(-6.394,FLOOR,z,.84,.831,.64);
    sconce(b,-6.937,2.305,z,-1);
  }
  room.batch('Bay leaves',planter(),PASSAGE.map(z=>[-6.394,FLOOR+.7,z]));
  room.batch('Wall bouquets',planter(612,true),[-3.225,-1.328,1.199,2.387].map(z=>[-6.793,.988,z]));
}

export function hall(room){
  const {b}=room;
  shell(b,'canteen',7.114);
  for(const side of BOTH){
    for(const [x,w,ink] of [[1.13,.04,'bronze'],[1.197,.055,'smoked'],[1.258,.016,'brass']])
      b.box(M.metal,ink,x*side,FLOOR+.001,-1.391,w,.002,9.285);
    sconce(b,side*6.896,2.4,-5.486,side);
  }
  const boards=[],seats=[],courses=[[],[],[],[]];
  banks((x,z)=>boards.push([x,FLOOR,z]),(x,z,yaw,plate,s,k)=>{
    seats.push([x,FLOOR,z,yaw]);
    if([1,6,11,13,17,22].includes(k))return;
    const selection=[2,1,0,2,3,1,3,0,1,1,3,2,0][k%13];
    courses[selection].push([plate,TABLE.top+FLOOR,z,yaw+.031*Math.sin(k*5.13)]);
  });
  room.batch('Polished tables',table(),boards);
  room.batch('Bentwood chairs',chair(),seats);
  room.batch('Flowers in cut glass',planter(287,true),boards.map(([x,y,z])=>[x,y+TABLE.top+.007,z]));
  for(const [i,set] of courses.entries())room.batch('Table service '+i,placeSetting(i),set);
  roomLamps(room);
  viaduct(room);
}
