// Rolled mats, wall bars, weight racks, pommel horse and the equipment room.
// Coordinates and clearances agree with the compact hulls in gym.js.
import {SphereGeometry} from 'three';
import {TAU,mulberry32} from './field.js';
import {HALF,SIDES,M,TREAD,STALLS,BAR} from './gym-kit.js';

const IRON=['smoked','iron','pupil','raised'];
const HIDE=['hide','signal','lake','wax'];
const ROLLS=['inlet','honey','smoked','signal','patina','cord'];
const BOTTLE=[[0,0],[.045,0],[.05,.011],[.052,.184],[.049,.212],[.034,.244],[.027,.251],[.026,.273],[0,.273]];
const JUG=[[0,0],[.126,0],[.157,.012],[.183,.047],[.183,.073],[.174,.087],
  [.176,.191],[.184,.207],[.184,.233],[.164,.267],[.085,.336],[.057,.382],[.059,.448],[0,.453]];
const WATER=[[0,.127],[.173,.127],[.172,.203],[.153,.266],[.075,.329],[.048,.391],[0,.395]];

function bottle(b,x,y,z,ink='lake'){
  b.profile(ink,x,y,z,BOTTLE,M.lacquer,10);
  b.link('silver',[x,y+.227,z],[x,y+.247,z],.037);
  b.link('bronze',[x,y+.262,z],[x,y+.291,z],.032);
}
// A draped towel is a single folded sheet with a contrasting woven edge.
// The crease rolls over the front lip, then hangs clear of the bench.
function towel(b,point,width,overhang,depth,ink){
  const [x,y,z]=point;
  const fold=[[0,0],[depth*.27,.006],[depth*.72,.009],[depth,.001],[depth+.024,-.019],
    [depth+.029,-.087],[depth+.028,-overhang+.077],[depth+.025,-overhang+.056],[depth+.031,-overhang+.037],[depth+.026,-overhang]];
  const pos=(s,level)=>{
    const [u,h]=fold[level];
    const crease=.009*Math.sin(s*TAU*3.677+level*.193)+.005*Math.sin(s*TAU*1.23);
    return [x+u+crease*(level>3?1:0),y+h+crease*(level<5?1:.34),z+(s-.5)*width];
  };
  for(const [a,d,tint] of [[0,6,ink],[6,7,'lake'],[7,8,'inlay'],[8,9,ink]])
    b.skin(tint,M.cloth,14,d-a,(s,v,i,j)=>pos(s,a+j));
}

function stallBars({frame:b,detail}){
  const z=6.791;
  for(const [x,count] of STALLS){
    const width=1.023;
    for(let i=0;i<=count;i++){
      const dx=x+width*(i-count*.5);
      b.box('honey',dx,1.617,z,.093,3.019,.141,M.oak);
      b.box('cord',dx,1.618,z-.071,.057,2.993,.019,M.oak);
      for(const h of [.282,1.592,2.984]){
        b.box('tarnish',dx,h,z+.147,.103,.087,.387,M.metal);
        detail.link('bronze',[dx,h,z-.091],[dx,h,z-.111],.026,M.metal,6);
      }
      b.link('bronze',[dx,3.072,z],[dx,3.079,z-.23],.044,M.metal,7);
    }
    for(let i=0;i<count;i++){
      const dx=x+width*(i-count*.5);
      for(let j=0;j<12;j++){
        const h=.292+j*.234;
        b.link(j%4?'cord':'flax',[dx+.046,h,z],[dx+width-.046,h,z],.029,M.oak,8,true);
      }
      b.link('honey',[dx,3.072,z-.23],[dx+width,3.072,z-.23],.038,M.oak,8,true);
    }
  }
  for(const [x,slot] of [[-3.876,M.poster],[3.862,M.board],[7.658,M.drill]]){
    b.box('hide',x,2.057,7.053,1.151,1.414,.123,M.oak);
    b.box('brass',x,2.057,6.983,1.071,1.328,.021,M.metal);
    b.picture('tag',x,2.057,6.961,1.013,1.264,slot,Math.PI);
  }
}

function medicineRack({frame:b,detail,print}){
  const [x,,z,width]=TREAD.balls;
  const shell=new SphereGeometry(1,22,13),random=mulberry32(1678);
  for(const side of SIDES){
    const dx=x+side*(width*.5-.057);
    b.link('smoked',[dx,.113,z-.269],[dx,1.28,z+.024],.046);
    b.link('iron',[dx,.113,z+.259],[dx,1.28,z+.024],.042);
    b.link('brass',[dx,1.249,z+.022],[dx,1.342,z+.022],.053);
    b.box('smoked',dx,.083,z,.132,.109,.691,M.metal);
    for(const end of SIDES){
      b.box('pupil',dx,.035,z+end*.289,.162,.062,.14,M.grip);
      detail.link('inlay',[dx-.068,.083,z+end*.209],[dx+.068,.083,z+end*.209],.024,M.metal,6);
    }
    b.link('tarnish',[dx,.157,z+.229],[x,1.016,z+.195],.022);
  }
  for(let level=0;level<2;level++){
    const y=.294+level*.573,depth=z+(level?.036:-.05);
    for(const end of SIDES) {
      const back=depth+end*.163;
      b.link('enamel',[x-2.573,y,back],[x+2.573,y,back],.042,M.lacquer,8);
      b.link('bronze',[x-2.573,y-.012,back-.031],[x+2.573,y-.012,back-.031],.014,M.metal,6,true);
    }
    b.box('smoked',x,y-.049,depth-.172,5.143,.089,.067,M.lacquer);
    for(let j=0;j<=5;j++) {
      const dx=x+(j-2.5)*1.024;
      b.link('iron',[dx,y-.026,depth-.225],[dx,y-.026,depth+.212],.029);
    }
    const count=level?10:9;
    for(let i=0;i<count;i++){
      if(level&&i===2)continue;
      const radius=(level?.206:.246)+random()*.011;
      const px=x+(i-(count-1)*.5)*5.011/count;
      const h=y+Math.sqrt((radius+.042)**2-.163**2);
      const id=(Math.floor(i*.458)+level)%4;
      const yaw=(random()-.5)*.463,roll=(random()-.5)*.869;
      b.form(shell,HIDE[id],px,h,depth,radius,radius*.991,radius,M.ball,yaw,.078,roll);
      // A curved, stamped patch sits flush on the front leather panel.
      const pitch=.58;
      detail.skin('tag',M.kg+id,6,5,(u,v)=>{
        const phi=(u-.5)*pitch+yaw,theta=(v-.5)*pitch+.067;
        const rad=(radius+.003)*Math.cos(theta);
        return [px-rad*Math.sin(phi),h+(radius+.003)*Math.sin(theta),depth-rad*Math.cos(phi)];
      });
      print.shade(px,depth,.412,.373,.33);
    }
  }
  bottle(detail,-1.269,.91,z,'flag');
  detail.link('chalk',[-1.086,.91,z],[-1.086,1.059,z],.081,M.cloth,10);
  detail.box('iron',-1.187,.877,z,.48,.053,.374,M.metal);
}

function dumbbell(b,x,y,z,size,tint) {
  b.link('silver',[x,y,z-size],[x,y,z+size],.023,M.metal,8);
  b.link('iron',[x,y,z-.052],[x,y,z+.052],.028,M.grip,8);
  for(const side of SIDES){
    b.link(tint,[x,y,z+side*.068],[x,y,z+side*(size+.012)],size*.619,M.grip,10);
    b.link('tarnish',[x,y,z+side*(size+.012)],[x,y,z+side*(size+.023)],size*.436,M.metal,10);
    b.link('silver',[x,y,z+side*(size+.023)],[x,y,z+side*(size+.032)],size*.234,M.metal,7);
  }
}
function weightStation({frame:b,detail,print}){
  const [x,,z,w]=TREAD.weights;
  for(const side of SIDES){
    const u=x+side*BAR.bracket;
    b.box('smoked',u,.713,z+.132,.089,1.363,.102,M.metal);
    b.box('bronze',u,.421,z+.177,.092,.502,.021,M.metal);
    b.box('iron',u,.081,z,.161,.115,.712,M.metal);
    b.beam('iron',[u,.1,z-.3],[u,.642,z+.122],.085,.056);
    b.box('tarnish',u,1.117,z+.036,.114,.357,.17,M.metal);
    b.box('smoked',u,1.242,z-.077,.098,.132,.084,M.metal);
    for(let i=0;i<5;i++)detail.link('pupil',[u,.441+i*.141,z+.082],[u,.441+i*.141,z+.066],.016);
    for(const end of SIDES)b.box('pupil',u,.043,z+end*.307,.178,.083,.128,M.grip);
    print.shade(u,z,.196,.745,.72);
    const end=x+side*(w*.5-.232);
    b.beam('smoked',[end,.068,z-.221],[end,.682,z+.026],.086,.072);
    b.beam('smoked',[end,.068,z+.226],[end,.682,z+.026],.086,.072);
    b.box('iron',end,.062,z,.129,.099,.671,M.metal);
    print.shade(end,z,.165,.557,.76);
  }
  for(let j=0;j<2;j++){
    const y=.264+j*.396,back=z-.161+j*.114;
    for(const hand of SIDES){
      b.box('enamel',x,y,back+hand*.119,3.567,.092,.092,M.lacquer);
      b.box('bronze',x,y-.031,back+hand*.119-.049,3.558,.015,.017,M.metal);
    }
    for(let i=0;i<10;i++){
      if(i===1&&j)continue;
      const size=.136-.014*j+.0067*i;
      dumbbell(b,x+(i-4.5)*.345,y+size*.611+.043,back,size,IRON[Math.floor(i*.5)%4]);
    }
  }
  const cy=BAR.height,cz=z-.008;
  b.link('silver',[x-BAR.half,cy,cz],[x+BAR.half,cy,cz],.016,M.metal,10);
  // Knurled grip zones, collars, deep-dish plates and the spring clips.
  for(const hand of SIDES){
    const spindle=(a,d,r,ink,kind=M.metal,sides=12)=>b.link(ink,[x+hand*a,cy,cz],[x+hand*d,cy,cz],r,kind,sides);
    spindle(.147,.398,.018,'iron',M.grip);spindle(.421,.436,.017,'pupil');
    spindle(.651,BAR.half,.026,'silver');spindle(.647,BAR.sleeve,.069,'brass');
    for(let i=0;i<3;i++){
      const start=BAR.sleeve+i*BAR.plate,end=start+BAR.plate,r=[BAR.radius,.212,.171][i];
      spindle(start,end-.009,r,i===1?'flag':'pupil',M.grip,22);
      spindle(end-.009,end-.003,r*.839,'iron',M.metal,20);
      spindle(end-.003,end,r*.618,'smoked',M.grip,18);
    }
    spindle(.89,.944,.047,'inlay');
    spindle(1.077,BAR.half,.031,'iron');
    detail.link('silver',[x+hand*.91,cy,cz],[x+hand*.923,cy+.095,cz+.032],.008);
  }
}

function horse({frame:b,detail,print}){
  const [x,,z,w]=TREAD.saddle;
  for(const side of SIDES) {
    const u=x+side*.532;
    b.box('iron',u,.079,z,.112,.104,.695,M.metal);
    for(const edge of SIDES){
      b.link('enamel',[u,.091,z+edge*.281],[x+side*.447,.916,z+edge*.113],.052,M.lacquer,8);
      detail.link('bronze',[u,.123,z+edge*.271],[u,.176,z+edge*.258],.058,M.metal,8);
      b.box('pupil',u,.046,z+edge*.292,.15,.093,.123,M.grip);
    }
    print.shade(u,z,.197,.556,.77);
    const mid=x+side*.223;
    const bar=[[-.137,1.202],[-.123,1.284],[-.067,1.317],[.064,1.317],[.127,1.284],[.14,1.202]]
      .map(([offset,y])=>[mid,y,z+offset]);
    b.curve('chalk',bar,.032,M.grip,8);
    for(const edge of SIDES)b.link('brass',[mid,1.133,z+edge*.135],[mid,1.231,z+edge*.135],.049);
  }
  // Squared superellipse, rolled shoulder and end welts.
  const curve=(value)=>Math.sign(value)*Math.abs(value)**.69;
  const seams=[[-.5,.63],[-.487,.881],[-.454,.987],[-.39,1],[-.01,1.019],[.39,1],[.454,.987],[.487,.881],[.5,.63]];
  b.skin('wax',M.leather,20,seams.length-1,(u,v,i,j)=>{
    const [offset,r]=seams[j];
    return [x+offset*w,.997+.193*r*curve(Math.cos(u*TAU)),z+.252*r*curve(Math.sin(u*TAU))];
  });
  for(const side of SIDES) {
    b.link('hide',[x+side*.488*w,.997,z],[x+side*.502*w,.997,z],.179,M.leather,16);
    const loop=Array.from({length:21},(_,i)=>{
      const a=TAU*i/20;
      return [x+side*.456*w,.997+.193*curve(Math.cos(a)),z+.252*curve(Math.sin(a))];
    });
    b.curve('hide',loop,.014,M.leather,5);
  }
  b.picture('tag',x,1.047,z-.26,.181,.161,M.label,Math.PI);
}

function gloves(b,x,y,z){
  for(const sign of SIDES){
    const u=z+sign*.103;
    b.curve('cord',[[x-.069,y+.314,z],[x,y+.201,u],[x,y+.122,u]],.007,M.rope,4);
    b.link('flag',[x,y+.071,u],[x,y+.199,u],.084,M.leather,10);
    b.link('quartz',[x,y+.132,u],[x,y+.178,u],.086,M.cloth,10);
    b.globe('flag',x,y+.03,u,.222,.269,.189,M.leather,0,sign*.16,.179);
    b.globe('signal',x-.055,y+.017,u+sign*.07,.083,.139,.081,M.leather);
    b.link('hide',[x,y+.091,u],[x,y+.109,u],.093,M.leather,10);
  }
}
function lockers({frame:b,detail,print}){
  const [x,,z,w,h,d]=TREAD.lockers;
  const front=x+w*.5;
  b.box('smoked',x,h*.5,z,w,h,d,M.lacquer);
  b.box('iron',x,h+.046,z,w+.046,.086,d+.058,M.metal);
  const n=8,span=d/n;
  for(let j=0;j<n;j++){
    const mid=z+(j-(n-1)*.5)*span;
    b.box(j%3?'enamel':'riverEye',front+.017,1.149,mid,.055,2.032,span-.022,M.lacquer);
    b.box('smoked',front+.047,1.548,mid,.025,.127,.194,M.metal);
    const left=j%4*.25,top=(188+Math.floor(j/4)*34)/256;
    b.transfer(front+.061,1.546,mid,.151,.083,HALF,left+.013,top+.01,left+.237,top+.126);
    for(const y of [.324,1.816])for(let k=0;k<5;k++)
      detail.box('pupil',front+.051,y+k*.048,mid,.021,.017,.278,M.metal,0,0,-.322);
    for(const y of [.393,1.116,1.97])
      detail.box('bronze',front+.053,y,mid-span*.458,.032,.095,.023,M.metal);
    b.box('tarnish',front+.069,.981,mid+.152,.037,.241,.076,M.metal);
    b.link('brass',[front+.118,.916,mid+.152],[front+.118,1.065,mid+.152],.017);
    for(const y of [.921,1.059])detail.link('brass',[front+.072,y,mid+.152],[front+.121,y,mid+.152],.014);
    if(j===4||j===6)gloves(b,front+.158,1.29,mid);
    if(j===2)b.picture('quartz',front+.065,1.253,mid,.289,.377,M.poster,HALF);
  }
  const [px,,pz,pw,,pd]=TREAD.bench;
  for(let j=-2;j<=2;j++)b.box(j%2?'honey':'cedar',px+j*.096,.492,pz,.087,.061,pd,M.oak);
  for(const end of SIDES){
    const uz=pz+end*pd*.387;
    b.box('smoked',px,.421,uz,pw,.079,.117,M.metal);
    for(const sign of SIDES){
      b.link('iron',[px+sign*.189,.056,uz],[px+sign*.121,.451,uz],.042);
      b.box('pupil',px+sign*.189,.044,uz,.106,.068,.109,M.grip);
    }
    print.shade(px,uz,pw,.184,.811);
  }
  towel(b,[px-.181,.537,pz-.546],.554,.317,.432,'quartz');
  bottle(b,px+.019,.521,pz-.997);
  for(let j=0;j<3;j++)b.round(j?'tag':'quartz',px,.551+j*.071,pz+.791,.334,.071,.522,M.cloth);
  b.globe('hide',px,.682,pz+.097,.372,.351,.68,M.leather);
  for(const end of SIDES) {
    b.link('seam',[px,.682,pz+end*.204],[px,.682,pz+end*.231],.158,M.leather,12);
    b.curve('honey',[[px+.154,.671,pz+.154*end],[px+.073,.871,pz+.233*end],
      [px,.946,pz+.163*end],[px-.066,.883,pz+.096*end],[px-.135,.702,pz+.138*end]],.019,M.leather);
  }
}

function matCart({frame:b,detail}){
  const [x,,z,w,,d]=TREAD.mats;
  b.box('cedar',x,.161,z,w,.117,d,M.oak);
  for(const end of SIDES){
    const u=x+end*(w*.5-.057);
    for(const side of SIDES){
      const v=z+side*(d*.5-.059);
      b.link('iron',[u,.131,v],[u,.763,v],.028);
      b.link('pupil',[u,.08,v-.039],[u,.08,v+.039],.076,M.grip,8);
      b.link('tarnish',[u,.08,v-.05],[u,.08,v+.05],.031);
    }
    for(const y of [.31,.761]){
      b.link('bronze',[u,y,z-.251],[u,y,z+.251],.027);
      b.link('bronze',[x-1.12,y,z+end*.251],[x+1.12,y,z+end*.251],.026);
    }
  }
  for(let j=0;j<6;j++) {
    const px=x+(j-2.5)*.363,pz=z+(j%2?.043:-.046),y=1.423+.052*(j%3);
    b.link(ROLLS[j],[px,.221,pz],[px,y,pz],.168,M.cloth,16);
    b.link('pupil',[px,y,pz],[px,y+.004,pz],.091,M.grip,16);
    for(const h of [.591,1.176]) {
      b.link('hide',[px,h,pz],[px,h+.067,pz],.171,M.leather,14,true);
      detail.box('brass',px,h+.029,pz+.167,.083,.049,.017,M.metal);
    }
    const spiral=Array.from({length:37},(_,k)=>{
      const a=TAU*k/12,r=.078+k*.00239;
      return [px+r*Math.sin(a),y+.006,pz+r*Math.cos(a)];
    });
    detail.curve('twine',spiral,.004,M.cloth,4);
  }
}

function water({frame:b,glass,detail}){
  const [x,,z,w,,d]=TREAD.water;
  const face=x+w*.5;
  b.round('enamel',x,.497,z,w,.947,d,M.lacquer);
  b.box('smoked',x,.071,z,w+.014,.117,d+.016,M.metal);
  b.box('chalk',x,1.013,z,w+.067,.098,d+.071,M.plaster);
  b.box('brass',x,1.056,z,w+.077,.028,d+.082,M.metal);
  b.box('smoked',face,.546,z,.036,.558,1.341,M.metal);
  b.picture('tag',face+.029,.556,z,.677,.441,M.water,HALF);
  // Inverted ribbed carboy with a visible meniscus and its own hollow lip.
  glass.profile('summer',x,2.134,z-.269,JUG,M.window,20,0,0,Math.PI);
  b.profile('inlet',x,2.134,z-.269,WATER,M.lacquer,20,0,0,Math.PI);
  b.link('silver',[x,1.995,z-.269],[x,2.009,z-.269],.173,M.lacquer,18,true);
  b.link('smoked',[x,1.687,z-.269],[x,1.761,z-.269],.096,M.lacquer,12);
  b.link('chalk',[x,1.074,z-.269],[x,1.696,z-.269],.22,M.lacquer,20);
  for(const h of [1.139,1.591,1.686])b.link('brass',[x,h,z-.269],[x,h+.036,z-.269],.232);
  b.link('bronze',[x+.187,1.364,z-.269],[x+.335,1.364,z-.269],.032);
  b.link('bronze',[x+.326,1.364,z-.269],[x+.326,1.277,z-.269],.031);
  detail.link('lake',[x+.323,1.402,z-.295],[x+.321,1.401,z-.225],.023);
  detail.box('iron',x+.289,1.089,z-.269,.198,.041,.256,M.metal);
  for(let j=-3;j<=3;j++)detail.box('silver',x+.29,1.112,z-.269+.031*j,.181,.011,.013,M.metal);
  for(let i=0;i<2;i++)for(let j=0;j<4-i;j++){
    const u=x-.178+.191*i;
    detail.taper('quartz',u,1.116+j*.031,z+.337,.067,.142,M.lacquer);
  }
  bottle(detail,x+.191,1.067,z+.608,'flag');
  b.picture('tag',-9.262,2.178,-5.213,.69,.879,M.drill,HALF);
}

// Folded leather skipping ropes on the two end pegs. The cords pass over
// a real spool, separate under their own weight, then meet in a low bight.
function ropes({detail:b}){
  for(const hand of SIDES){
    const z=hand*4.714,x=9.054,y=2.326;
    b.box('hide',9.163,y-.022,z,.087,.236,.413,M.oak);
    for(const sign of SIDES)b.link('inlay',[9.127,y,z+sign*.164],[9.104,y,z+sign*.164],.017);
    b.link('bronze',[9.149,y,z],[x-.055,y,z],.051);
    b.link('iron',[x-.056,y,z],[x-.073,y,z],.081);
    for(let j=0;j<2;j++){
      const drop=.551+.109*j,mid=y-drop+.058,u=x+.033*j;
      const loop=Array.from({length:23},(_,i)=>{
        const a=i*TAU/22,s=Math.sin(a);
        const taper=.076+.019*j-.016*s;
        return [u+.014*s,mid+drop*Math.sign(s)*Math.abs(s)**.47,z+taper*Math.cos(a)];
      });
      b.curve(j?'cord':'twine',loop,.012,M.rope,5);
    }
    for(const side of SIDES){
      const endZ=z+side*.157,low=y-.788+side*.072;
      b.curve('twine',[[x,y+.061,z],[x,y-.018,z+.123*side],[x-.049,low,endZ]],.011,M.rope,5);
      b.link('hide',[x-.049,low,endZ],[x-.049,low-.171,endZ],.029,M.leather,7);
      b.link('inlay',[x-.049,low,endZ],[x-.049,low-.032,endZ],.031);
    }
  }
}
export function outfit(room){
  const {print}=room;
  for(const [name,[x,,z,w,,d]] of Object.entries(TREAD))if(name!=='deck')print.mark(x,z,w,d);
  stallBars(room);medicineRack(room);weightStation(room);horse(room);
  lockers(room);matCart(room);water(room);ropes(room);
}
