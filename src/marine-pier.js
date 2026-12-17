import {Group} from 'three';
import {TOKENS} from './runtime/tokens.js';
import {mix,mulberry32,palette,range,TAU} from './field.js';
import {BOTH,path,printShop,vehicleContact,workshop} from './event-workshop.js';

// Metres in the field grid. The bridge abutments block a direct walk south.
// Climb over the low parapet to a common level, then turn above the scree.
const HEAD={width:2.46,top:8.46,start:3.58,brow:8.08,run:4.62,turn:14};
const FLIGHTS={upper:12,middle:17,lower:16,half:1.24,rest:7.35,second:9.32,foot:15.16};
export const PIER={level:.61,edge:15.6,end:25.34,centre:20.31,water:17.04,land:14};
export const JOB={coins:15,title:'Lake mail'};
const RISE=(HEAD.top-PIER.level)/(FLIGHTS.upper+FLIGHTS.middle+FLIGHTS.lower);
const TURN_HEIGHT=HEAD.top-FLIGHTS.upper*RISE;
const MID_HEIGHT=TURN_HEIGHT-FLIGHTS.middle*RISE;
const DISTANT=265,DETAIL=80;
const wood=['oak','oak','oak','walnut'];

export const docks=[5,6].map((id,index)=>{
  const dir=index?-1:1,gate=index?468:256;
  const name=index?'East Landing':'West Landing';
  const x=gate+dir*PIER.centre;
  return {id,name,gate,dir,x,z:PIER.water,yaw:index?Math.PI:0,
    at:[x,PIER.land+.57,90,PIER.level]};
});

function signs(parent,dock,point) {
  const {pen,mark,mount}=printShop(1024,768);
  const {name,id,dir}=dock;
  const text=(str,x,y,size,ink='quartz',width=950,serif=false)=>{
    pen.fillStyle=palette[ink];
    pen.font='bold '+size+'px '+TOKENS.font[serif?'serif':'display'];
    pen.fillText(str,x,y,width);
  };
  pen.textAlign='center';pen.textBaseline='middle';
  for(const y of [0,256,512]) {
    pen.fillStyle=palette.smoked;pen.fillRect(0,y,1024,256);
    pen.strokeStyle=palette.inlay;pen.lineWidth=7;
    pen.strokeRect(10,y+10,1004,236);
    pen.lineWidth=2;pen.strokeRect(21,y+21,982,214);
    for(const x of [42,982])for(const z of [42,214]){
      pen.fillStyle=palette.brass;pen.beginPath();pen.arc(x,y+z,7,0,TAU);pen.fill();
    }
  }
  // Enamel route boards. Match the same service mark on the launch transom.
  text('LAKE FERRY',512,97,105,'quartz',860);
  text('P I E R   '+id+'     /     B O A R D I N G   B E L O W',512,186,32,'noon');
  text(name.toUpperCase(),512,360,97,'quartz',875,true);
  text('H I G H W A T E R      •      P I E R    0'+id,512,448,34,'noon');
  text((id===5?'EASTBOUND':'WESTBOUND')+'   •   LAKE MAIL',512,596,61,'noon',910);
  text('Deliver the mail  /  '+JOB.coins+' coins',512,686,70,'quartz',892,true);
  const board=(u,z,y,w,sign,slot)=>{
    mark(point(u,z,y),[w*sign,0,0],[0,0,w*.25],[0,slot*256,1024,256]);
  };
  board(0,4.914,11.04,2.58,-1,0);
  board(0,5.086,11.04,2.58,1,1);
  board(20.25,12.629,2.22,3.32,1,1);
  board(20.25,12.491,2.22,3.32,-1,1);
  board(20.25,12.632,1.48,2.16,1,2);
  // A double-sided flag sign faces both directions of approach on the lake.
  for(const side of BOTH)mark(point(24.57+side*.066,13.96,3.09),
    [0,-side*dir*2.4,0],[0,0,.6],[0,256,1024,256]);
  return mount('Ferry · '+name+' lettering',parent,false);
}

export function lifeRing(parts,centre,axis,radius) {
  const [x,z,y]=centre;
  const point=(a,r=radius,offset=0)=>axis===0?
    [x+offset,z+r*Math.cos(a),y+r*Math.sin(a)]:[x+r*Math.cos(a),z+offset,y+r*Math.sin(a)];
  parts.hoop('signal',centre,axis,radius,radius*.267,32,8);
  for(let i=0;i<4;i++){
    const angle=TAU*(i+.5)/4;
    parts.cord('ivory',path(5,t=>point(angle+.34*(t-.5))),radius*.28,8);
    parts.cord('linen',path(9,t=>point(angle+TAU*t/4,radius*(1.145+.21*Math.sin(t*Math.PI)))),radius*.045,5);
  }
}

export function pier(world,dock) {
  const parent=new Group();
  parent.name='Ferry · '+dock.name;
  world.scene.add(parent);
  const {dir,gate}=dock;
  const point=(u,z,y)=>[gate+dir*u,z,y];
  const deck=workshop(world),trim=workshop(world);
  const rng=mulberry32(1739+dock.id);
  const plank=(u,z,y,w,d,h=.17,shade='oak')=>deck.box(shade,point(u,z,y-h*.5),[w,d,h]);
  const pipe=(style,a,b,r,parts=trim,n=7)=>parts.pipe(style,point(...a),point(...b),r,n);
  const post=(u,z,y,bottom,r=.155)=>{
    pipe('walnut',[u,z,bottom],[u,z,y+.052],r,deck,10);
    for(const level of [y-.48,y-.13])trim.cap('blued',point(u,z,level),2,r+.008,.071,10);
    if(bottom<0)trim.cap('dark',point(u,z,.054),2,r+.006,.21,10);
  };
  function rail(a,b,count) {
    const line=(t,h=0)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)+h];
    pipe('blued',line(0,.532),line(1,.532),.025,deck);
    pipe('enamel',line(0,.92),line(1,.92),.04,deck);
    pipe('gold',line(0,.964),line(1,.964),.021);
    for(let k=0;k<=count;k++) {
      const t=k/count;
      pipe('jade',line(t,-.162),line(t,.948),.041,deck);
      const p=line(t,.87);
      trim.cap('brass',point(...p),2,.052,.085,8);
    }
  }
  function flight(a,b,count,width) {
    const alongX=a[1]===b[1];
    const span=Math.hypot(a[1]-b[1],a[0]-b[0])/count;
    const at=(t,d=0,h=0)=>[mix(a[0],b[0],t)+(alongX?0:d),
      mix(a[1],b[1],t)+(alongX?d:0),mix(a[2],b[2],t)+h];
    const dims=(w,d,h)=>alongX?[d,w,h]:[w,d,h];
    for(let i=0;i<count;i++){
      const [x,z]=at((i+.5)/count),level=mix(a[2],b[2],(i+.5)/count);
      deck.box('oak',point(x,z,level-.103),dims(width,span+.002,.206));
      const [edgeX,edgeZ]=at((i+(b[2]>a[2]?.075:.925))/count);
      trim.box('brass',point(edgeX,edgeZ,level+.003),dims(width-.12,.027,.007));
      for(const sign of BOTH) {
        const pos=at((i+.5)/count,sign*(width*.5-.167));
        trim.cap('aged',point(pos[0],pos[1],level+.006),2,.016,.011,6);
      }
    }
    for(const sign of BOTH) {
      const side=(width*.5-.077)*sign;
      rail(at(0,side),at(1,side),Math.max(1,Math.ceil(count/4)));
      pipe('blued',at(0,side,-.215),at(1,side,-.215),.123,deck,6);
      pipe('walnut',at(0,side,-.06),at(1,side,-.06),.071);
    }
  }
  const {width,top,start,brow,run,turn}=HEAD;
  const {upper,middle,lower,rest,second,foot,half}=FLIGHTS;
  const platform=(x0,x1,z0,z1,y)=>{
    plank((x0+x1)*.5,(z0+z1)*.5,y,x1-x0,z1-z0,.293,'walnut');
    const n=Math.round((x1-x0)/.26);
    for(let j=0;j<n;j++){
      const u=mix(x0,x1,(j+.5)/n);
      trim.box(wood[Math.floor(rng()*wood.length)],point(u,(z0+z1)*.5,y+.005),
        [(x1-x0)/n-.009,z1-z0,.02]);
    }
    for(const z of [z0+.082,z1-.082]) {
      trim.box('blued',point((x0+x1)*.5,z,y-.216),[x1-x0+.025,.18,.241]);
    }
  };
  flight([0,start,dock.id===5?7.718:7.826],[0,5.18,top],4,width);
  platform(-width/2,width/2,5.18,brow,top);
  for(const sign of BOTH) {
    const u=(width/2-.077)*sign;
    rail([u,5.18,top],[u,brow,top],3);
    post(u,brow,top-.15,6.31);
    pipe('jade',[u,5,7.67],[u,5,11.398],.092,deck,10);
    trim.cap('brass',point(u,5,10.497),2,.115,.128);
    trim.ball('gold',point(u,5,11.505),[.097,.097,.114]);
  }
  deck.panel('jade',point(0,5,11.04),[2.72,.152,.727],1,.095,.017);
  flight([0,brow,top],[0,brow+run,TURN_HEIGHT],upper,width);
  platform(-half,half,brow+run,turn+half,TURN_HEIGHT);
  rail([-1.153,brow+run,TURN_HEIGHT],[-1.153,turn+1.153,TURN_HEIGHT],2);
  rail([-1.153,turn+1.153,TURN_HEIGHT],[half,turn+1.153,TURN_HEIGHT],2);
  for(const s of BOTH)post(s*1.082,turn+1.067,TURN_HEIGHT-.129,.14);
  const across=(x,y)=>[x,turn,y];
  flight(across(half,TURN_HEIGHT),across(rest,MID_HEIGHT),middle,width);
  platform(rest,second,turn-half,turn+half,MID_HEIGHT);
  flight(across(second,MID_HEIGHT),across(foot,PIER.level),lower,width);
  for(const side of BOTH) {
    const z=turn+1.153*side;
    rail([rest,z,MID_HEIGHT],[second,z,MID_HEIGHT],2);
    for(const u of [rest+.17,second-.17])post(u,z,MID_HEIGHT-.13,-4.5);
    pipe('walnut',[rest+.17,z,.124],[second-.17,z,MID_HEIGHT-.314],.085);
  }
  for(const u of [rest+.17,second-.17]){
    pipe('walnut',[u,turn-1.153,.136],[u,turn+1.153,MID_HEIGHT-.346],.084);
  }
  platform(foot,PIER.end,12.4,PIER.edge,PIER.level);
  for(const u of [15.42,17.85,22.66,25.05]) {
    for(const z of [12.595,15.44])post(u,z,.919,-7.65,.171);
    for(const z of [12.595,15.44]) {
      trim.cap('ivory',point(u,z,.867),2,.174,.182,10);
      trim.cap('brass',point(u,z,.986),2,.177,.05,10);
    }
    trim.box('walnut',point(u,turn,.336),[.24,3.13,.2]);
  }
  rail([foot,12.63,.61],[18.33,12.63,.61],3);
  rail([22.18,12.63,.61],[24.97,12.63,.61],3);
  rail([25,12.63,.61],[25,15.43,.61],3);
  for(const u of [18.12,22.39]){
    trim.panel('blued',point(u,15.21,.665),[.45,.186,.068],2,.065,.016,2);
    for(const sign of BOTH)trim.cap('gold',point(u+sign*.102,15.21,.738),2,.042,.145);
    pipe('brass',[u-.26,15.21,.821],[u+.26,15.21,.821],.04);
  }
  for(const u of [18.723,21.78,24.57]) {
    const z=u>24?13.96:12.56;
    pipe('jade',[u,z,.534],[u,z,3.591],.082,deck,10);
    trim.cap('brass',point(u,z,3.524),2,.155,.094);
    trim.pipe('lamp',point(u,z,3.57),point(u,z,3.878),.117,8,.143);
    trim.pipe('jade',point(u,z,3.87),point(u,z,4.018),.224,10,.057);
    trim.ball('brass',point(u,z,4.04),[.042,.042,.083],8,4);
  }
  deck.panel('jade',point(20.25,12.56,2.22),[3.39,.122,.903],1,.071,.01,2);
  deck.panel('jade',point(20.25,12.56,1.48),[2.21,.12,.584],1,.053,.01,2);
  for(const side of BOTH)pipe('brass',[20.25+side*.823,12.56,1.728],[20.25+side*.823,12.56,1.886],.018);
  deck.panel('jade',point(24.57,13.96,3.09),[.119,2.48,.656],0,.066,.012,2);
  lifeRing(trim,point(16.89,12.707,1.238),1,.294);
  for(let k=0;k<4;k++)trim.hoop('tan',point(23.38,13,.644+.03*k),2,.231-.014*k,.023,22);
  const solid=deck.build('Ferry · '+dock.name+' steps',parent);
  vehicleContact(world,solid,'FerryPier'+dock.id);
  const details=trim.build('Ferry · '+dock.name+' fittings',parent);
  const lettering=signs(parent,dock,point);
  for(const mesh of [solid,details])mesh.frustumCulled=true;
  return pos=>{
    const distance=range(pos,gate+dir*12,11);
    parent.visible=distance<DISTANT;
    details.visible=distance<DETAIL;
    solid.castShadow=details.castShadow=distance<40;
    lettering.visible=distance<145;
  };
}
