import {Group,Matrix4} from 'three';
import {TAU,DEG} from './field.js';
import {BOTH,workshop,path,lerp} from './event-workshop.js';
import {dial} from './forum-print.js';

const RADIUS=2.835, HEIGHT=8.12, AXIS=609.7, DEPTH=.39;
const polar=(x,r,angle)=>[x,r*Math.sin(angle),r*Math.cos(angle)];
const centre=[0,0,0];

function bridge(frame) {
  const {cord,pipe,hoop,ball,cap}=frame;
  // Two springing girders anchored to the near fanlight. Tie rods link the
  // lower mechanism to the bronze transverse beam across the train hall.
  for(const hand of BOTH){
    const spring=(t,n=0)=>[6.27*t*t,hand*(2.8+t*9.54),.69+n*.45+t*(9.2-n*1.44)-t*t*2.46];
    for(const n of [0,1]){
      const branch=path(27,t=>spring(t,n));
      cord(n?'brass':'jade',branch,n?.086:.16,9);
      for(let j=3;j<branch.length;j+=5)ball('gold',branch[j],n?[.124,.134,.137]:[.192,.196,.202],9,5);
      ball('aged',branch.at(-1),[.264,.293,.262],10,6);
    }
    // Seats on the east shoulder of the casing keep the tension stays
    // outside the hands' sweep. The old ends stopped short of the rim.
    for(const [out,rise,anchor,top,gauge] of [[2.078,2.085,4.13,7.73,.067],[1.181,2.702,2.58,7.66,.046]]){
      const socket=[.419,hand*out,rise],head=[6.28,hand*anchor,top];
      cap('aged',[.261,hand*out,rise],0,.127,.309,16);
      hoop('gold',socket,0,.102,.027,15,5);
      ball('brass',socket,[.132,.09,.09],9,5);
      pipe('aged',socket,head,gauge,8);
      for(const f of [.062,.875])pipe('brass',lerp(socket,head,f),lerp(socket,head,f+.055),gauge*1.396,8);
      ball('gold',head,[.138,.157,.154],9,5);
    }
    // A single elongated light on a two-pin hanger beneath each girder.
    const stem=hand*5.7;
    const pivot=spring((5.7-2.8)/9.54);
    pipe('aged',pivot,[1.407,stem,pivot[2]],.083,9);
    for(const off of BOTH){
      const x=1.16+off*.115;
      pipe('aged',[x,stem,pivot[2]],[x,stem,-.53],.029,6);
      ball('gold',[x,stem,pivot[2]],[.112,.108,.116],8,4);
    }
    pipe('gold',[1.16,stem,-.45],[1.16,stem,-1.58],.142,14,.214);
    for(const h of [-.51,-1.48,-1.57])cap('ink',[1.16,stem,h],2,.226,.057,16);
    ball('sun',[1.16,stem,-1.66],[.21,.21,.315],13,8);
    // Strings return to a shared brace between the rail and toothed rim.
    const heel=[.079,hand*3.09,1.166],toe=[.073,hand*3.527,.322];
    const edge=[1.124,hand*4.85,2.27],upper=spring(.501,1);
    pipe('brass',heel,toe,.059,7);
    pipe('aged',edge,upper,.063,7);
    pipe('aged',edge,spring(.211),.063,7);
    for(let j=0;j<9;j++){
      const f=j/8;
      pipe('brass',lerp(heel,toe,f),lerp(edge,upper,f),.029,6);
    }
    const scroll=path(41,t=>[.12+t*1.08,hand*(4.24+Math.cos(t*TAU*.97)*(.42+1.38*t)),.44-Math.sin(t*TAU*.97)*(.42+t)]);
    cord('gold',scroll,.064,7);
    pipe('brass',scroll[0],[.31,hand*4.11,0],.073,7);
    ball('brass',scroll.at(-1),[.092,.11,.117],9,5);
    pipe('jade',[0,hand*2.74,0],[.31,hand*4.07,0],.247,14,.12);
    ball('brass',[.31,hand*4.11,0],[.219,.219,.219],13,8);
  }
  for(const [radius,size,style] of [[3.105,.124,'aged'],[3.192,.037,'gold'],[3.44,.037,'sun'],[3.57,.061,'gold']])
    hoop(style,centre,0,radius,size,100,7);
  for(let i=0;i<60;i++) {
    const angle=TAU*i/60,large=i%5===0;
    pipe(large?'gold':'brass',polar(0,3.11,angle),polar(0,large?3.71:3.548,angle),large?.077:.026,6,large?.039:.026);
    if(large)ball('gold',polar(0,3.733,angle),[.104,.092,.092],8,6);
  }
}
function casing(frame) {
  const {cap,hoop,pipe,ball}=frame;
  cap('jade',centre,0,RADIUS+.103,.56,96);
  for(const h of BOTH) {
    const hub=h*DEPTH;
    cap('brass',[h*.306,0,0],0,RADIUS+.046,.12,96);
    cap('ink',[h*.373,0,0],0,RADIUS,.028,96);
    for(const [offset,r,w,style] of [[-.057,2.922,.076,'aged'],[.038,2.833,.071,'gold'],[.02,2.534,.023,'brass'],
      [.018,1.985,.023,'brass'],[.013,1.909,.013,'gold']])
      hoop(style,[hub+h*offset,0,0],0,r,w,96,7);
    for(let i=0;i<60;i++){
      const point=polar(hub,2.712,i*TAU/60);
      cap(i%5?'aged':'gold',point,0,i%5?.021:.057,.079,7);
    }
    for(let i=0;i<12;i++){
      const angle=(i+.5)*TAU/12;
      pipe('brass',polar(h*.243,2.916,angle),polar(h*.04,3.115,angle),.06,8);
    }
    cap('aged',[h*.53,0,0],0,.166,.325,28);
    ball('gold',[h*.717,0,0],[.142,.156,.156],20,11);
    cap('jade',[h*.848,0,0],0,.071,.049,18);
  }
}
function hand(world,root,name,length,width,depth,style) {
  const {pipe,hoop,ball,build}=workshop(world);
  const z=length*.73;
  const x=-depth;
  pipe(style,[x,0,-length*.26],[x,0,z-width*.94],width*.31,9,width*.62);
  pipe(style,[x,0,z+width],[x,0,length],width*.67,9,.012);
  hoop(style,[x,0,z],0,width*1.27,width*.31,24,6);
  ball(style,[x,0,-length*.254],[width*.63,width*.74,width*1.2],9);
  pipe('ink',[x-.014,0,.23],[x-.014,0,z-width*1.6],width*.18,7,width*.24);
  const mesh=build('Meridian · '+name,root,2);
  // Half a turn about the vertical takes the west-hand assembly to the
  // opposite face. Both engraved dials now read clockwise from XII.
  const west=new Matrix4(),east=new Matrix4(),halfTurn=new Matrix4().makeRotationY(Math.PI);
  function set(angle) {
    west.makeRotationX(angle);
    mesh.setMatrixAt(0,west);
    mesh.setMatrixAt(1,east.multiplyMatrices(halfTurn,west));
    mesh.instanceMatrix.needsUpdate=true;
  }
  return {mesh,set};
}
function orbit(world,root) {
  const {ball,hoop,pipe,build}=workshop(world);
  for(const side of BOTH) {
    const z=3.388*side;
    ball(side>0?'lamp':'silver',[0,0,z],[.233,.238,.238],18,11);
    hoop(side>0?'gold':'silver',[0,0,z],0,.295,.036,27,6);
    for(let i=0;i<(side>0?16:4);i++)
      pipe('gold',polar(0,.279,TAU*i/16).map((v,j)=>v+(j===2?z:0)),
        polar(0,i%2?.382:.476,TAU*i/16).map((v,j)=>v+(j===2?z:0)),.038,6,.006);
  }
  return build('Meridian · sun and moon escapement',root);
}
export function escapement(world,parent) {
  const clock=new Group();
  clock.name='Meridian · transit clock';
  parent.add(clock);
  clock.position.set(AXIS,HEIGHT,0);
  const body=workshop(world);
  casing(body);bridge(body);
  const brass=body.build('Meridian · chased brass and iron',clock);
  brass.castShadow=true;
  brass.frustumCulled=true;
  dial(clock,RADIUS,DEPTH);
  const hours=hand(world,clock,'hours',1.76,.16,.47,'gold');
  const minutes=hand(world,clock,'minutes',2.442,.101,.584,'gold');
  const seconds=hand(world,clock,'seconds',2.58,.045,.673,'signal');
  const planets=orbit(world,clock);
  return (t,detail)=>{
    const mode=world.lighting;
    const initial=[10*60+9,18*60+37,22*60+11][mode];
    const elapsed=initial*60+t+37;
    hours.set(elapsed*TAU/43200);
    minutes.set(elapsed*TAU/3600);
    if(detail) {
      seconds.set(elapsed*TAU/60);
      planets.rotation.x=119*DEG+t*TAU/150;
    }
    seconds.mesh.visible=planets.visible=detail;
  };
}
