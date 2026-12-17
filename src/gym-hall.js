import {TAU} from './field.js';
import {HALL,TREAD,RIG,SIGN,HALF,SIDES,M,DRIVE,Joinery} from './gym-kit.js';

function court({floor}){
  // Match the existing walkable deck, track and 74 mm raised canvas exactly.
  // The packed hall row stays in the contact grid and supplies footsteps.
  floor.box('cord',...TREAD.deck,M.oak);
  floor.box('lake',0,HALL.track*.5,0,16.897,HALL.track,12.828,M.tile);
  const lip=[[.004,.021],[.004,.069],[.009,.087],[.019,.095],[.066,.095],[3.536,.095]];
  const radius=HALL.radius;
  // The two long tangents are explicit rather than a jump in a parametric
  // semicircle. Both ends meet at the same height without any coplanar faces.
  const half=46;
  floor.skin('poppy',M.mat,(half+1)*2,lip.length-1,(u,v,i,j)=>{
    const side=i>half&&i<=2*half+1?-1:1;
    const a=((i%(half+1))/half-.5)*Math.PI;
    const [inset,y]=lip[j];
    return [side*(HALL.run+(radius-inset)*Math.cos(a)),y,side*(radius-inset)*Math.sin(a)];
  },true);
  floor.box('poppy',0,HALL.mat-.005,0,HALL.run*2,.01,.02,M.mat);
}

// Real standing ribs, cross ties and short diagonals under a timber soffit.
// The spring of the arches sits well above the traveller's camera sweep.
function trusses({frame:b,detail}){
  const span=9.44,base=4.412,rise=1.549;
  b.box('cedar',.04,HALL.height+.034,-.047,19,.068,14.41,M.slats);
  for(let i=-5;i<=5;i++) {
    const x=i*1.614;
    b.box('hide',x,6.289,-.04,.114,.19,14.33,M.oak);
    b.box('cord',x,6.193,-.04,.061,.021,14.33,M.oak);
  }
  for(const z of [-6.86,-3.226,RIG.z,4.038,6.91]) {
    const arc=x=>base+rise*(1-(x/span)**4);
    b.box('smoked',0,6.216,z,2*span,.192,.139,M.metal);
    b.box('iron',0,6.112,z,2*span,.039,.226,M.metal);
    for(let j=0;j<22;j++){
      const x0=span*(j/11-1),x1=span*((j+1)/11-1);
      const y0=arc(x0),y1=arc(x1);
      b.beam('smoked',[x0,y0,z],[x1,y1,z],.134,.166);
      b.beam('patina',[x0,y0-.091,z],[x1,y1-.091,z],.246,.043);
      b.beam('bronze',[x0,y0-.122,z],[x1,y1-.122,z],.201,.014);
      if(Math.abs(x0)>.14)b.beam('iron',[x0,y0,z],[x0,6.13,z],.073,.08);
      if(j<6||j>=16) {
        const a=j%2?x1:x0,other=j%2?x0:x1;
        b.beam('smoked',[a,arc(a),z],[other,6.137,z],.057,.051);
        for(const sign of SIDES) {
          detail.box('bronze',a,arc(a)+.117,z+.086*sign,.141,.23,.034,M.metal);
          detail.link('inlay',[a,arc(a)+.147,z+.092*sign],[a,arc(a)+.147,z+.114*sign],.029,M.metal,6);
        }
      }
    }
    for(const side of SIDES){
      const x=side*9.258;
      // The west portal has a taller lintel than the glazed bays. Carry
      // these two ribs back to its header rather than down into open air.
      const portal=side<0&&z>-4&&z<1.2;
      const sill=portal?4.891:3.476;
      const shelf=portal?sill+.128:4.16;
      b.box('smoked',x,(6.137+sill)*.5,z,.243,6.137-sill,.38,M.metal);
      b.box('bronze',x-side*.074,shelf,z,.407,.149,.582,M.metal);
      b.box('patina',x-side*.088,shelf-.114,z,.365,.114,.54,M.metal);
      if(portal)b.beam('smoked',[x,5.12,z],[x+.79,arc(x+.79),z],.135,.139);
      else if(side<0) {
        b.box('smoked',x,1.785,z,.187,3.565,.222,M.lacquer);
        b.box('inlay',x+.105,1.971,z,.032,3.235,.037,M.metal);
        b.box('bronze',x,.167,z,.207,.312,.28,M.metal);
      }
    }
  }
  // A paired steam pipe and small conduit run along the top of each side.
  for(const side of SIDES)for(let j=0;j<2;j++){
    const x=side*(7.968-.187*j);
    b.link(j?'bronze':'tarnish',[x,5.254,-7.089],[x,5.254,7.078],j?.039:.068,M.metal,10);
    for(let i=0;i<5;i++)detail.link('inlay',[x,5.254,-6.671+3.299*i],[x,5.254,-6.611+3.299*i],j?.052:.081);
  }
}
const SHADE=[[.001,.184],[.103,.184],[.128,.155],[.136,.111],[.257,.024],
  [.346,-.049],[.351,-.074],[.339,-.094],[.326,-.081],[.241,.001],[.089,.091],[.001,.091]];
const OPAL=[[.001,-.176],[.145,-.159],[.22,-.133],[.265,-.084],[.284,-.034],[.229,.02],[.001,.02]];
function pendants({frame:b,detail}){
  for(const x of [-6.104,0,6.104])for(const z of [-4.89,-1.479,2.142,5.386]){
    const y=Math.abs(x)>4?4.703:5.048;
    b.link('smoked',[x,y+.167,z],[x,6.367,z],.022,M.metal,7);
    b.link('brass',[x,y+.147,z],[x,y+.316,z],.063,M.metal,10);
    b.profile('smoked',x,y,z,SHADE,M.lacquer,20);
    b.link('inlay',[x,y-.077,z],[x,y-.052,z],.358,M.metal,20,true);
    b.profile('noon',x,y-.018,z,OPAL,M.light,16);
    detail.link('brass',[x,y-.203,z],[x,y-.183,z],.051,M.metal,9);
    for(let j=0;j<4;j++){
      const a=j*HALF,ca=Math.cos(a),sa=Math.sin(a);
      detail.link('bronze',[x+.318*ca,y-.082,z+.318*sa],[x+.098*ca,y-.203,z+.098*sa],.006);
    }
  }
}

// Traditional steel casements. Side and rear frames share a local front (+Z)
// and are set into different openings. The solid part above each arch stays
// in front of the frosted pane, so no light leaks around its haunches.
function casement(cache,width,height,arch) {
  const b=new Joinery(cache),r=width*.5-.109;
  const spring=height-arch-.112;
  const pane=(ink,x,y,z,w,h,d,kind=M.metal)=>b.box(ink,x,y,z,w,h,d,kind);
  pane('smoked',0,height*.5,0,width,height,.098);
  b.picture('summer',0,spring*.5+.053,.055,2*r,spring-.099,M.window);
  b.skin('summer',M.window,18,1,(u,v)=>{
    const a=(u-.5)*Math.PI;
    return [r*Math.sin(a),spring+arch*Math.cos(a)*v,.055];
  });
  for(const sign of SIDES){
    pane('bronze',sign*(r+.013),spring*.5,.114,.042,spring,.123);
    pane('tarnish',sign*(r+.062),height*.5,.057,.075,height,.119);
  }
  pane('brass',0,.058,.107,width+.11,.117,.193);
  pane('smoked',0,spring,.092,width,.063,.125);
  pane('iron',0,spring*.53,.088,2*r,.036,.072);
  for(let i=-2;i<=2;i++) {
    const x=i*r/3;
    pane(i?'smoked':'bronze',x,spring*.5,.091,i?.026:.052,spring,i?.075:.117);
  }
  const ridge=[];
  for(let i=0;i<=18;i++) {
    const a=(i/18-.5)*Math.PI;
    const point=[r*Math.sin(a),spring+arch*Math.cos(a),.116];
    ridge.push(point);
    if(i>0&&i<18&&i%3===0)b.link('smoked',[0,spring,.082],point,.02,M.metal,6,true);
  }
  b.curve('brass',ridge,.042,M.metal);
  b.link('bronze',[0,spring,.091],[0,spring,.158],.107,M.metal,10);
  return b;
}

function rear({frame:b,detail,glass}){
  const back=HALL.back;
  b.box('tag',0,3.194,back+.032,18.96,6.388,.064,M.tile);
  const glassBay=casement(b.cache,2.954,2.355,.82);
  for(const hand of SIDES){
    for(const mid of [4.67,7.797]){
      const x=mid*hand;
      b.put(glassBay,x,3.35,back-.048,Math.PI);
      b.box('chalk',x,3.303,back-.079,3.13,.113,.243,M.plaster);
      b.box('inlay',x,3.251,back-.196,3.16,.046,.057,M.metal);
    }
    for(const dx of [3.107,6.22,9.334]) {
      const x=dx*hand;
      b.box('smoked',x,3.143,back-.088,.162,6.286,.208,M.lacquer);
      for(const y of [.268,3.132,5.795])b.box('bronze',x,y,back-.101,.244,.093,.274,M.metal);
    }
    b.box('smoked',hand*6.238,.621,back-.058,6.217,1.242,.114,M.lacquer);
    b.box('brass',hand*6.238,1.277,back-.102,6.217,.079,.124,M.metal);
    b.box('flag',hand*6.238,2.754,back-.013,6.217,.184,.024,M.paint);
    b.box('brass',hand*6.238,2.913,back-.023,6.217,.052,.044,M.metal);
  }
  // The clock rests on a fluted oak pier between the glazed bays. Spot lamps
  // illuminate the painted fascia without washing out the fighter in front.
  b.box('hide',0,3.116,back-.04,6.07,6.232,.16,M.slats);
  for(const sign of SIDES){
    const x=sign*2.983;
    b.box('seam',x,3.137,back-.141,.152,6.274,.159,M.oak);
    b.box('inlay',x,3.137,back-.232,.034,6.19,.024,M.metal);
    b.box('brass',x,3.235,back-.194,.251,.129,.282,M.metal);
    for(let i=0;i<3;i++)b.box('bronze',sign*(1.784+.057*i),4.182+.131*i,back-.146,1.434-.115*i,.026,.038,M.metal);
    // Two long club pennants with a weighted, forked hem.
    const u=sign*2.187;
    b.link('inlay',[u-.51,5.727,6.87],[u+.51,5.727,6.87],.031,M.metal,8);
    b.skin('flag',M.flag,12,6,(s,v)=>{
      const hem=.297*(1-Math.abs(2*s-1));
      return [u+(.5-s)*.863,3.121+(2.614-hem)*v+hem,6.835+.032*Math.sin(s*14+v*.681)];
    });
    for(const side of SIDES)detail.link('bronze',[u+side*.394,5.742,6.861],[u+side*.394,5.947,7.129],.018);
  }
  b.box('brass',0,SIGN.y,6.91,SIGN.width,SIGN.height,.107,M.metal);
  b.picture('lake',0,SIGN.y,6.852,SIGN.width-.059,SIGN.height-.054,M.title,Math.PI);
  for(let i=0;i<3;i++){
    const x=(i-1)*1.766;
    b.curve('bronze',[[x,3.184,7.037],[x,3.309,6.938],[x,3.324,6.721],[x,3.25,6.661]],.021);
    b.shade('brass',x,3.212,6.661,.146,.104,M.metal);
    b.link('noon',[x,3.149,6.661],[x,3.17,6.661],.112,M.light,10);
  }
  for(const sign of SIDES){
    const x=sign*1.236;
    b.link('bronze',[x,4.148,7.046],[x,4.148,6.914],.136,M.metal,16);
    b.globe('poppy',x,4.148,6.903,.174,.174,.127,M.signal);
  }
  const cy=HALL.clock;
  const disc=(ink,z,r,d,material)=>b.link(ink,[0,cy,z],[0,cy,z-d],r,material,48);
  disc('smoked',7.081,.984,.193,M.lacquer);
  disc('bronze',6.903,.942,.066,M.metal);
  disc('pupil',6.84,.882,.098,M.metal);
  disc('inlay',6.756,.848,.054,M.metal);
  disc('quartz',6.71,.797,.042,M.paint);
  b.picture('tag',0,cy,6.664,1.594,1.594,M.dial,Math.PI);
  for(const [drive,len,w,z,ink] of [[DRIVE.hour,.412,.061,6.637,'pupil'],
    [DRIVE.minute,.623,.038,6.62,'pupil'],[DRIVE.second,.706,.018,6.599,'flag']]) {
    b.moving(drive,()=>b.box(ink,0,cy+len*.358,z,w,len*1.248,.015,M.paint));
  }
  b.link('brass',[0,cy,6.646],[0,cy,6.571],.059,M.metal,12);
  glass.picture('quartz',0,cy,6.559,1.621,1.621,M.dial,Math.PI);
}

function gallery({frame:b,glass,detail}){
  const east=HALL.east;
  b.box('foam',east+.03,3.183,0,.06,6.36,14.351,M.tile);
  for(const [ink,y,h] of [['smoked',.583,1.164],['bronze',1.162,.071],['flag',2.563,.211],['lake',3.137,.92]])
    b.box(ink,east-.042,y,0,.079,h,14.351,M.lacquer);
  // Full-depth balcony over the bag line. Wired glass, lower toe boards and
  // the curved front rail are separate from the lit panes behind them.
  b.box('smoked',8.491,3.559,.035,1.923,.213,14.185,M.metal);
  b.box('cedar',8.491,3.424,.035,1.923,.089,14.185,M.slats);
  b.box('patina',7.53,3.572,.035,.184,.419,14.221,M.lacquer);
  for(const y of [3.386,3.744])b.box('inlay',7.425,y,.035,.04,.044,14.245,M.metal);
  b.link('bronze',[7.547,4.697,-7.049],[7.547,4.697,7.089],.054,M.metal,10);
  const bay=casement(b.cache,2.592,2.274,.613);
  for(let i=0;i<5;i++){
    const z=(i-2)*2.761;
    b.put(bay,east-.08,3.664,z,-HALF);
    b.box('smoked',east-.202,2.127,z,.096,2.402,2.32,M.paint);
    b.picture('lake',east-.257,2.123,z,2.213,2.297,M.tile,-HALF);
    for(const y of [1.137,2.671])b.box('brass',east-.278,y,z,.04,.046,2.234,M.metal);
    if(i===0||i===4) {
      if(i)b.picture('tag',east-.292,2.019,z,.882,1.133,M.poster,-HALF);
      else b.transfer(east-.292,2.019,z,.882,1.133,-HALF,0,0,1,.718);
      b.box('tarnish',east-.276,2.019,z,.024,1.194,.95,M.oak);
    }
  }
  for(let i=0;i<=10;i++) {
    const z=-7.013+i*1.407;
    b.link('smoked',[7.548,3.687,z],[7.548,4.712,z],.034,M.metal,7);
    detail.link('brass',[7.549,3.707,z],[7.549,3.878,z],.057,M.metal,8);
    if(i!==10){
      glass.picture('summer',7.568,4.176,z+.703,1.365,.823,M.window,-HALF);
      b.link('brass',[7.553,3.756,z],[7.553,3.807,z],.052);
      b.link('noon',[7.981,3.348,z+.671],[7.981,3.385,z+.671],.081,M.light,9);
    }
    if(i%2===0) {
      b.box('smoked',9.173,1.715,z,.213,3.432,.186,M.metal);
      b.box('inlay',9.052,1.615,z,.028,3.151,.038,M.metal);
      b.beam('bronze',[9.196,2.341,z],[7.641,3.416,z],.078,.089);
      b.beam('smoked',[9.195,2.583,z],[8.12,3.421,z],.124,.097);
      detail.box('brass',9.129,2.338,z,.287,.216,.197,M.metal);
    }
  }
}

function west({frame:b}){
  const wall=HALL.west;
  // Leave the old jambs and the full 4.12 m aisle to the broadcast studio.
  for(const [z,span] of [[-5.58,3.099],[4.217,5.925]]){
    b.box('chalk',wall-.042,3.113,z,.085,6.226,span,M.plaster);
    b.box('lake',wall+.032,.574,z,.071,1.147,span,M.lacquer);
    b.box('brass',wall+.051,1.148,z,.119,.061,span,M.metal);
    b.box('flag',wall+.018,2.724,z,.037,.19,span,M.paint);
    b.box('brass',wall+.024,2.899,z,.051,.061,span,M.metal);
    for(const sign of SIDES)b.box('tarnish',wall+.034,3.112,z+sign*(span*.5-.066),.128,6.223,.131,M.metal);
  }
  b.box('smoked',wall+.021,5.613,-1.48,.148,1.449,5.394,M.slats);
  b.box('bronze',wall+.116,5.516,-1.48,.128,.871,2.931,M.metal);
  b.picture('tag',wall+.186,5.516,-1.48,2.813,.765,M.studio,HALF);
  const arch=casement(b.cache,2.668,2.557,.822);
  for(const z of [-5.517,2.754,5.624])b.put(arch,wall+.035,3.099,z,HALF);
}
export function dressHall(room){
  court(room);trusses(room);pendants(room);rear(room);gallery(room);west(room);
}
