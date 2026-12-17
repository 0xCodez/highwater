import {TOKENS} from './runtime/tokens.js';
import {palette as P,mulberry32,TAU} from './field.js';
import {printShop} from './event-workshop.js';

// West and east shore surveys at 6 m intervals from south -270 to 270.
// Cut from the same level curves as the Reach. The dial is a glass chart,
// seen from both rail platforms, with the bridge at the spindle.
const BANKS=[[-99,-96,-97,-101,-105,-108,-105,-102,-98,-95,-92,-90,-89,-90,-91,-94,-98,-103,-108,-113,-114,-113,-111,-111,-113,-114,-114,-113,-113,-114,-117,-119,-118,-115,-111,-105,-101,-100,-100,-101,-103,-103,-101,-98,-96,-98,-102,-107,-111,-114,-118,-123,-128,-132,-132,-127,-120,-112,-107,-105,-107,-110,-111,-110,-108,-107,-107,-107,-106,-104,-102,-102,-106,-113,-121,-128,-132,-131,-127,-122,-119,-117,-114,-110,-107,-103,-99,-95,-91,-87,-85],[94,94,91,86,82,78,78,83,91,100,107,110,110,109,108,107,109,110,110,111,111,114,120,126,132,134,132,129,126,122,118,113,106,99,94,90,90,91,93,96,98,100,103,107,111,114,117,121,125,128,131,131,127,123,118,116,116,117,118,119,117,114,112,109,106,103,99,93,87,82,79,76,73,72,73,76,82,91,100,108,114,122,129,134,138,138,135,131,127,123,118]];
const NUMERALS=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
function engraving(ctx) {
  const circle=(r,colour,width,fill=false,x=0,y=0)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);
    if(fill){ctx.fillStyle=P[colour];ctx.fill()}
    else{ctx.strokeStyle=P[colour];ctx.lineWidth=width;ctx.stroke()}
  };
  const line=(a,b,c,d,colour,width=1)=>{
    ctx.strokeStyle=P[colour];ctx.lineWidth=width;ctx.beginPath();
    ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke();
  };
  const text=(s,x,y,size,colour,face='serif',maximum=180)=>{
    ctx.font='600 '+size+'px '+TOKENS.font[face];
    ctx.fillStyle=P[colour];ctx.fillText(s,x,y,maximum);
  };
  ctx.textAlign='center';ctx.textBaseline='middle';
  circle(511,'undershirt',0,true);circle(499,'noon',0,true);circle(481,'quartz',0,true);
  circle(351,'pupil',0,true);
  for(const [r,col,w] of [[501,'brass',4],[489,'tarnish',3],[453,'bronze',1.5],[447,'smoked',3],[362,'bronze',3],[344,'noon',4],[333,'inlay',2]])circle(r,col,w);
  const rand=mulberry32(210654);
  for(let i=0;i<120;i++){
    ctx.save();ctx.rotate(i*TAU/120);
    const hour=i%10===0;
    line(0,-484,0,hour?-453:i%2?-474:-463,'pupil',hour?7:i%2?1.7:3);
    if(hour) {
      if(i>30&&i<90){ctx.translate(0,-403);ctx.rotate(Math.PI)}
      text(NUMERALS[i/10],0,i>30&&i<90?0:-401,75,'pupil','serif',152);
    } else if(i%10===5) {
      for(let j=0;j<4;j++){
        ctx.save();ctx.translate(0,-402);ctx.rotate(Math.PI*j/2);
        line(0,0,0,-10,'bronze',3);ctx.restore();
      }
    }
    ctx.restore();
  }
  ctx.save();ctx.beginPath();ctx.arc(0,0,329,0,TAU);ctx.clip();
  const shade=ctx.createLinearGradient(-128,-330,129,290);
  for(const [at,col] of [[0,'smoked'],[.6,'pupil'],[1,'undershirt']])shade.addColorStop(at,P[col]);
  ctx.fillStyle=shade;ctx.fillRect(-335,-335,670,670);
  for(let i=-6;i<=6;i++) {
    ctx.globalAlpha=.27;
    line(-335,52*i,335,52*i,'inlay',1.4);
    line(52*i,-335,52*i,335,'inlay',1.4);
  }
  ctx.globalAlpha=.58;
  for(let i=0;i<40;i++){
    const x=rand()*594-297,y=rand()*594-297;
    circle(.87+rand()*2,'noon',0,true,x,y);
  }
  for(let ring=4;ring>=0;ring--) {
    ctx.beginPath();
    for(const s of [0,1])for(let j=0;j<=90;j++){
      const i=s?90-j:j;
      const x=BANKS[s][i]*(.94+ring*.105),y=(i-45)*(5.65+.21*ring);
      if(!s&&!j)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.closePath();
    if(!ring){
      ctx.globalAlpha=1;
      const water=ctx.createLinearGradient(-108,20,116,-60);
      water.addColorStop(0,P.lake);water.addColorStop(.54,P.inlet);water.addColorStop(1,P.lake);
      ctx.fillStyle=water;ctx.fill();
    }
    ctx.globalAlpha=ring?.51/ring:1;
    ctx.lineWidth=ring?1.7:4;ctx.strokeStyle=P.noon;ctx.stroke();
  }
  for(let i=0;i<82;i++) {
    const x=rand()*142-71,y=rand()*473-236;
    line(x,y,x+12*rand()+5,y,'foam',1.28);
  }
  for(const sign of [-1,1]){
    for(let j=0;j<7;j++){
      const x=sign*(rand()*113+151),y=rand()*149+27;
      ctx.beginPath();ctx.moveTo(x-15,y+9);ctx.lineTo(x,y-11);ctx.lineTo(x+17,y+10);
      ctx.strokeStyle=P.brass;ctx.lineWidth=1.7;ctx.stroke();
      line(x-11,y+8,x-1,y-6,'inlay',1.6);
    }
    line(-311,sign*4,311,sign*4,'inlay',3);
    circle(10,'noon',0,true,sign*100,0);circle(6,'smoked',0,true,sign*100,0);
    text(sign<0?'WEST':'EAST',sign*200,25,18,'noon','display');
  }
  ctx.rotate(-.135);
  text('M E R I D I A N',0,-132,27,'quartz','serif',266);
  text('T H E   R E A C H',0,142,20,'noon','display',231);
  ctx.restore();
  for(let i=0;i<1800;i++){
    const phi=rand()*TAU,r=Math.sqrt(rand())*500;
    ctx.globalAlpha=.095;
    circle(rand()*1.9+.3,i%2?'chalk':'soot',0,true,r*Math.cos(phi),r*Math.sin(phi));
  }
  ctx.globalAlpha=1;
}

export function dial(parent,radius,depth){
  const {pen,mark,mount}=printShop(1024,1024);
  pen.translate(512,512);
  engraving(pen);
  for(const side of [-1,1])
    mark([side*depth,0,0],[0,-side*2*radius,0],[0,0,2*radius],[0,0,1024,1024]);
  return mount('Meridian · lake chart under enamel',parent);
}
