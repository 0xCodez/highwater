// Same half-turn as the surveyed solid in gallery.js. Indices 14–16 face
// the side landing, where the outer guard must have a real, walkable opening.
import {TAU} from './field.js';
import {Bench,M,SIDES,polar} from './stacks-joinery.js';
import {PRINT} from './stacks-print.js';

const FLIGHT={inner:2.729,outer:5.204,rise:.18,steps:31,risers:14,rail:.976};
const {inner,outer,rise,steps,risers,rail}=FLIGHT;
const level=i=>rise*Math.min(i,risers,steps-i);
const angle=i=>Math.PI*(i/steps-.5);
const landing=(r,i)=>r===outer&&i>=risers&&i<steps-risers;
const along=(r,i,h=0)=>polar(angle(i),r,level(i)+h);

export function guardContact(g) {
  for(const r of [inner,outer])for(let i=0;i<steps;i++) {
    if(landing(r,i))continue;
    g.face('brass',M.gilt,along(r,i,-.09),along(r,i+1,-.09),along(r,i+1,1.036),along(r,i,1.036));
  }
  for(const i of [0,steps])for(const r of [inner,outer]) {
    const [x,,z]=along(r,i);
    g.box('hide',x,.707,z,.219,1.394,.219);
  }
}

function stepsAndRunner(g) {
  const start=3.179,end=4.757;
  for(let j=0;j<steps;j++) {
    const y=level(j+.5),rising=j<risers,descending=j>=steps-risers;
    const nose=rising?j:j+1;
    const theta=angle(nose)+(rising?-1:1)*.00095;
    const a=angle(j),b=angle(j+1);
    const low=level(rising?j-.5:j+1.5);
    const strip=(key,mat,r0,r1,h=.009)=>{
      g.face(key,mat,polar(a,r0,y+h),polar(a,r1,y+h),polar(b,r1,y+h),polar(b,r0,y+h));
      if(rising||descending)g.face(key,mat,polar(theta,r0,Math.max(.003,low)),polar(theta,r1,Math.max(.003,low)),
        polar(theta,r1,y+h),polar(theta,r0,y+h));
    };
    strip('signal',M.wool,start,end);
    for(const r of [start,end-.148]) {
      strip('hair',M.wool,r,r+.148,.011);
      for(const edge of [.012,.122])strip('inlay',M.wool,r+edge,r+edge+.013,.013);
      strip('flag',M.wool,r+.042,r+.105,.013);
    }
    if(rising||descending) {
      // Worn brass noses run all the way across each tread. A thin second
      // rod holds the wool into the foot of every vertical return.
      for(const [key,r0,r1,radius] of [['bronze',inner,outer,.017],['inlay',3.61,4.314,.018]]){
        g.rod(key,polar(theta,r0,y+.004),polar(theta,r1,y+.004),radius,M.gilt,8);
      }
      const rod=Math.max(low,0)+.026;
      const shift=theta+(rising?-1:1)*.004;
      g.rod('bronze',polar(shift,start-.097,rod),polar(shift,end+.097,rod),.013);
      for(const r of [start-.094,end+.094])g.bead('inlay',...polar(shift,r,rod),.025,.025,.025,M.gilt,8,5);
    }
    if(y>.21)for(const r of [inner-.006,outer+.006]){
      const h=y-.055;
      g.face('hide',M.wood,polar(a,r,.009),polar(b,r,.009),polar(b,r,h),polar(a,r,h));
      g.rod('brass',polar(a,r,.061),polar(b,r,.061),.014);
      g.rod('honey',polar(a,r,h),polar(b,r,h),.012,M.wood);
      if(y>.51) {
        const c=angle(j+.5),w=(b-a)*.31;
        for(const edge of [c-w,c+w])g.rod('cedar',polar(edge,r,.114),polar(edge,r,y-.194),.013,M.wood);
        for(const level of [.113,y-.193])g.rod('cedar',polar(c-w,r,level),polar(c+w,r,level),.013,M.wood);
        g.bead('brass',...polar(c,r,y*.46),.046,.067,.046,M.gilt,7,4);
      }
    }
  }
  const top=level(risers);
  g.box('smoked',6.146,top+.006,0,1.719,.012,2.309,M.stone);
  for(const side of SIDES){
    g.box('inlay',6.154,top+.014,side*1.108,1.676,.006,.027,M.gilt);
    g.box('inlay',6.154+side*.824,top+.014,0,.027,.006,2.217,M.gilt);
    g.box('hide',6.104,top+rail-.02,side*1.296,1.909,.084,.092);
  }
  g.disk(PRINT.rug,6.138,top+.017,0,.759,M.carpet,true,34);
  landingPanels(g,top);
}

// The landing is a masonry block in the survey. Its paired oak cheeks,
// fluted pilasters and pierced sunburst follow the faces of that same solid.
function landingPanels(g,top) {
  for(const sign of SIDES) {
    g.at(6.064,0,sign*1.314,sign>0?0:Math.PI,()=>{
      g.box('hair',0,top*.5,0,1.982,top,.025);
      g.box('seam',0,1.261,.018,1.612,2.005,.027);
      g.box('hide',0,1.261,.036,1.488,1.831,.027);
      for(const x of [-.881,.881]){
        g.box('cedar',x,1.28,.044,.173,2.399,.07);
        for(const shift of [-.047,0,.047])g.rod('hide',[x+shift,.21,.081],[x+shift,2.323,.081],.017,M.wood);
        for(const y of [.203,.297,2.205,2.309])g.box('honey',x,y,.061,.204,.052,.126);
      }
      for(const y of [.102,.17,2.344,2.445]) {
        g.box('cedar',0,y,.046,1.974,.103,.071);
        g.box('bronze',0,y+.025,.086,1.988,.021,.028,M.gilt);
      }
      for(const [r,colour] of [[.59,'hair'],[.548,'brass'],[.312,'bronze']])g.hoop(colour,0,1.298,.067,r,r,.019);
      for(let j=0;j<16;j++){
        const a=j*TAU/16;
        const point=(angle,r)=>[Math.cos(angle)*r,1.298+Math.sin(angle)*r,.073];
        g.face('bronze',M.gilt,point(a,.211),point(a+.11,.33),point(a,.491),point(a-.11,.33));
      }
      g.bead('inlay',0,1.298,.063,.195,.195,.073,M.gilt,19,8);
      // The original low bronze parapet is solid on both sides.
      const x=.064*sign;
      g.box('hair',x,top+.467,-.019,1.844,.946,.082);
      for(const side of SIDES) {
        const z=.045*side-.018;
        for(let i=-1;i<=1;i++){
          const cx=x+i*.575;
          g.box('hide',cx,top+.469,z,.512,.724,.026);
          g.hoop('bronze',cx,top+.471,z+side*.019,.193,.292,.012,M.gilt,18);
          g.bead('brass',cx,top+.471,z+side*.026,.046,.094,.027);
        }
        for(const y of [.072,.862])g.box('cedar',x,top+y,z,1.872,.054,.053);
      }
    });
  }
}

function post(g,lit) {
  g.lathe('hide',0,0,0,[[.112,0],[.114,.073],[.091,.104],[.091,.198],[.108,.238],[.076,.311],
    [.069,.717],[.085,.798],[.117,.866],[.089,.937],[.113,1.07],[.127,1.09],[.113,1.15]],M.wood,12);
  for(const [h,r] of [[.084,.108],[.176,.093],[.284,.093],[.856,.108],[1.082,.114],[1.147,.116]])g.ring('bronze',0,h,0,r,.012,M.gilt,13);
  for(let i=0;i<8;i++)g.rod('honey',polar(i*TAU/8,.072,.342),polar(i*TAU/8,.07,.744),.012,M.wood,5);
  g.bead(lit?'noon':'brass',0,1.281,0,.123,.156,.123,lit?M.light:M.gilt,15,10);
  if(lit) {
    g.ring('brass',0,1.279,0,.125,.009,M.gilt,16);
    g.bead('bronze',0,1.439,0,.032,.052,.032);
  }
}

function spindle(g) {
  g.lathe('pupil',0,0,0,[[.027,0],[.03,.047],[.017,.079],[.013,.29],[.026,.336],[.011,.377],
    [.012,.576],[.028,.614],[.014,.669],[.013,.818],[.03,.87]],M.enamel,7);
  for(const y of [.053,.329,.616,.847])g.bead('brass',0,y,0,.027,.037,.027,M.gilt,7,5);
  g.bead('bronze',0,.483,0,.033,.078,.033,M.gilt,8,4);
}

export function flight(group,material) {
  const g=new Bench(4.72),balusters=[],posts=[];
  stepsAndRunner(g);
  for(const r of [inner,outer]) {
    for(let i=0;i<steps;i++) {
      if(landing(r,i))continue;
      if(i%2===0||i===steps-risers)g.rod('bronze',along(r,i,-.108),along(r,i,rail),.034,M.gilt,8);
      // A continuous moulding across the surveyed metal rail.
      for(const [key,h,size] of [['hide',1.009,.069],['inlay',.948,.017],['bronze',.121,.021],['pupil',.859,.022]])
        g.rod(key,along(r,i,h),along(r,i+1,h),size,key==='hide'?M.wood:M.gilt,8);
      if(i!==0&&i!==steps-1)balusters.push(along(r,i+.5,.049));
      const sweep=(u,h)=>along(r,i+u,h);
      for(const side of SIDES) {
        g.tube('pupil',11,t=>sweep(.5+side*.357*Math.sin(Math.PI*t),.192+.609*t),.011,M.enamel,5);
        g.tube('brass',12,t=>{
          const a=t*TAU*1.21;
          return sweep(.5+side*(.202+.174*(1-t)*Math.cos(a)),.479+.111*(1-t)*Math.sin(a));
        },.0085,M.gilt,4);
      }
    }
    for(const i of [0,steps])posts.push(along(r,i));
    if(r===outer)for(const i of [risers,steps-risers])posts.push(along(r,i));
  }
  const tall=new Bench(6.55),short=new Bench(6.55),spindles=new Bench(4.61);
  post(tall,true);post(short,false);spindle(spindles);
  tall.build(group,material,'Opal newels',posts.slice(0,4));
  short.build(group,material,'Landing posts',posts.slice(4));
  spindles.build(group,material,'Wrought balusters',balusters);
  g.build(group,material,'Grand stair · runner and fretwork');
}
