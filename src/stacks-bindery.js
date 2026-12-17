import {mulberry32,TAU} from './field.js';
import {Bench,M,SIDES,polar,inward} from './stacks-joinery.js';
import {PRINT,SPINE_COUNT,spine} from './stacks-print.js';

const TEAK=['hide','signal','smoked','pine','seam','lake','hair','flag'];
const CLEAR=.0027;
const FREE_ROWS=5,FREE_PITCH=.391,FREE_FIRST=.142;
const BAY_ANGLE=TAU/32,WALL_RADIUS=7.218;
export const FREESTANDING=[1,6,7,8,9,10,11,14,15].map(i=>{
  const a=(i+.5)*TAU/17;
  return [...polar(a,5.542),inward(a)];
});
export const DRUM=Array.from({length:32},(_,i)=>{
  const a=(i+.5)*BAY_ANGLE;
  const door=i<2||i===31||i===23||i===24;
  const desk=i>=6&&i<=9;
  return {i,a,door,desk,pose:[...polar(a,WALL_RADIUS),inward(a)]};
});
export const LOFT_CASES=[
  [-7.141,-2.19,4],[-.561,3.789,3]
];

// Only the visible edges of the individual bindings are closed. The case
// hides the bases, back edges and the fore-edges of the vertical signatures.
function standing(g,x,base,front,w,h,depth,lean,edition,shade,near) {
  const shoulder=front-.011,back=front-depth,cover=TEAK[edition%TEAK.length];
  const point=(u,v,z,dye=1)=>[x+(u-.5)*w+lean*v,base+v*h,z,dye];
  const hoof=near?3:2;
  const stamp=spine(edition);
  const bow=(u,v)=>{
    const cap=1-Math.abs(u*2-1)**2;
    const arc=shoulder+cap*Math.min(.012,w*.175);
    return point(u,v,arc,shade*(.80+.20*cap)*(v===0?.81:1.015));
  };
  g.patch('glint',M.spine,hoof,1,bow,stamp);
  for(const side of [0,1]){
    g.face(cover,M.hide,point(side,0,back,.54),point(side,0,shoulder,.68),
      point(side,1,shoulder),point(side,1,back,.68));
  }
  const inset=near?.069:0;
  g.face('tag',M.paper,point(inset,1,shoulder,shade*.79),point(1-inset,1,shoulder,shade*.79),
    point(1-inset,1,back,.48),point(inset,1,back,.48));
  if(near) {
    // The boards project past the head of the page block. A tiny exposed
    // headband bridges the rounded back to the cream deckle edge.
    for(const side of [0,1]){
      const inside=side===0?inset:1-inset;
      g.face(cover,M.hide,point(side,1,shoulder),point(inside,1,shoulder),point(inside,1,back),point(side,1,back));
    }
    g.face(cover,M.hide,point(0,1,shoulder),point(1,1,shoulder),point(.83,1,front),point(.17,1,front));
  }
}
function row(g,width,base,front,pitch,random,near,volume) {
  const room=width*.5;
  let edge=-room+.012;
  const set=Math.floor(random()*SPINE_COUNT);
  let signature=0;
  const matching=random()>.51;
  while(edge<room-.048) {
    const w=Math.min(room-edge-.006,.039+random()*.049);
    // A run from a single publisher shares a leather dye, not a title.
    const variant=matching&&random()>.31?(signature++%4)*16:Math.floor(random()*SPINE_COUNT);
    const edition=(set+variant)%SPINE_COUNT;
    const h=(.56+random()*.298)*pitch;
    const depth=Math.min(.214,h*.74),x=edge+w*.5;
    const space=room-x-w*.5;
    const lean=space>.113&&random()<.068?.032+.067*random():0;
    const z=front-.024*random();
    standing(g,x,base,z,w,h,depth,lean,edition,.84+.22*random(),near);
    volume.count++;
    edge+=w+CLEAR+lean;
    if(space>.154&&random()<.034)edge+=.07*random();
  }
}

// A bound atlas laid down on its back, with stepped signatures, raised bands
// over the spine and a double filet on the upper board.
export function folio(g,key,x,y,z,w=.34,d=.253,h=.066,yaw=0,ticket=false) {
  const board=Math.min(.007,h*.144),mid=h*.5;
  g.at(x,y,z,yaw,()=>{
    g.box('tag',0,mid,0,w-.019,h-board*2,d-.016,M.paper);
    for(const level of [board*.5,h-board*.5])g.board(key,0,level,0,w,board,d,.009,M.hide,2);
    g.patch(key,M.hide,8,1,(u,v)=>[-w*.5+.007-Math.sin(Math.PI*u)*.018,h*u,d*(v-.5)]);
    for(const p of [-.41,-.34,.32,.41])g.tube('inlay',7,t=>[-w*.5+.006-Math.sin(Math.PI*t)*.018,h*t,p*d],.0022);
    for(const k of [.27,.39,.58,.72])g.box('cord',.001,k*h,d/2-.007,w-.022,.0011,.0013,M.paper);
    for(const side of SIDES)for(const inset of [.012,.019]){
      g.box('inlay',0,h+.0007,side*(d*.5-inset),w-inset*2,.0015,.0019,M.gilt);
      g.box('inlay',side*(w*.5-inset),h+.0007,0,.0019,.0015,d-inset*2,M.gilt);
    }
    if(ticket)g.top(PRINT.ticket,0,h+.001,0,w*.71,d*.354);
    else for(const scale of [.087,.137])g.ring('brass',0,h+.0006,0,w*scale,.0018,M.gilt,22,.72);
  });
}
function arch(g,width,level,z,rise,gauge,colour) {
  g.tube(colour,26,t=>[width*.5*Math.cos(t*Math.PI),level+rise*Math.sin(t*Math.PI),z],gauge,
    colour==='brass'?M.gilt:M.wood);
}

// Shelf-bound horizontal books show the fore-edge, both boards and the
// rounded end. Only the books on tables need to reveal the underside.
function laidFlat(g,key,x,y,z,h,yaw) {
  g.at(x,y,z,yaw,()=>{
    g.box('twine',0,h/2,0,.281,h-.011,.195,M.paper);
    for(const level of [.003,h-.003])g.box(key,0,level,0,.295,.006,.205,M.hide);
    g.patch(key,M.hide,5,1,(u,v)=>[-.147-.011*Math.sin(Math.PI*u),h*u,(v-.5)*.205]);
    g.box('cord',0,h*.43,.098,.274,.0011,.0015,M.paper);
  });
}
function rack(g,width,first,pitch,rows,front,seed,near,volume) {
  const r=mulberry32(seed),thick=near?.046:.032;
  const bay=width-.12;
  for(let j=0;j<rows;j++) {
    const y=first+j*pitch;
    const pile=near&&(j+seed)%3===0;
    const gap=pile?.346:0;
    g.at(-gap/2,0,0,0,()=>row(g,bay-gap,y,front,pitch,r,near,volume));
    if(pile) {
      let high=y;
      const n=3+Math.round(r());
      for(let k=0;k<n;k++){
        const h=.048+r()*.017;
        laidFlat(g,TEAK[(j*3+k+seed)%TEAK.length],bay/2-.163,high,front-.106,h,.15*(r()-.5));
        high+=h+.001;volume.count++;
      }
    }
  }
  const top=first+pitch*rows;
  for(let i=0;i<=rows;i++) {
    const height=first+i*pitch-thick*.5;
    g.box('hair',0,height,front-.086,width,thick,.228);
    g.box('mill',0,height,front+.023,width,.027,.031);
    if(near)g.box('brass',0,height+.006,front+.04,width-.076,.0038,.004,M.gilt);
  }
  for(const side of SIDES) {
    const x=side*(width*.5-.027);
    g.box('hide',x,(top+first)/2,front-.062,.073,top-first+.054,.221);
    g.box('cedar',x,(top+first)/2,front+.051,.042,top-first+.056,.021);
    if(near)for(const s of SIDES)g.rod('brass',[x+s*.016,first,front+.062],[x+s*.016,top,front+.062],.0038);
  }
  return top;
}

function brassPlate(g,title,x,y,z,w,h) {
  g.box('hair',x,y,z,w+.086,h+.061,.058);
  g.box('brass',x,y,z+.027,w+.039,h+.026,.016,M.gilt);
  g.label(PRINT.title(title),x,y,z+.041,w,h);
  for(const side of SIDES)g.bead('inlay',x+side*(w/2+.026),y,z+.038,.009,.009,.005,M.gilt,6,4);
}
function closedPress(g,w,mid,depth,base,top) {
  const y=(base+top)*.5,h=top-base;
  g.box('hair',0,y,mid,w,h,depth);
  for(const side of SIDES) {
    const x=side*(w*.249),front=mid+depth*.5;
    g.box('seam',x,y,front,w*.466,h-.073,.038);
    g.box('hide',x,y,front+.021,w*.415,h-.122,.037);
    for(const edge of SIDES){
      g.box('honey',x,y+edge*(h/2-.076),front+.042,w*.397,.013,.012);
      g.box('honey',x+edge*w*.196,y,front+.042,.013,h-.152,.012);
    }
    g.bead('brass',side*.09,y+.026,front+.055,.021,.021,.028);
  }
}
function caseFace(g,i,volume) {
  const w=1.876;
  const top=rack(g,w,FREE_FIRST,FREE_PITCH,FREE_ROWS,.326,61135+i,true,volume);
  g.box('hide',0,.052,.171,w,.106,.345);
  g.box('mill',0,.087,.343,w+.019,.036,.064);
  for(const s of SIDES){
    const x=s*.913;
    g.box('hair',x,1.069,.192,.081,2.066,.392);
    g.at(s*.955,0,.19,s*Math.PI*.5,()=>{
      g.box('seam',0,1.099,0,.313,1.953,.025);
      g.box('hide',0,1.102,.014,.252,1.867,.023);
      for(const side of SIDES)g.rod('honey',[side*.127,.177,.029],[side*.127,2.029,.029],.008,M.wood);
      for(const height of [.45,1.741]){
        g.tube('bronze',20,t=>[.085*Math.sin(t*TAU),height+.194*Math.cos(t*TAU),.03],.006);
        g.rod('brass',[0,height-.193,.029],[0,height+.193,.029],.006);
        g.bead('brass',0,height,.033,.047,.068,.016);
      }
    });
    g.box('mill',x,1.066,.403,.048,1.942,.033);
    for(const y of [.159,1.993,2.048])g.box('bronze',x,y,.4,.095,.018,.059,M.gilt);
    for(const sign of SIDES)g.rod('honey',[x+sign*.027,.18,.412],[x+sign*.027,1.976,.412],.006,M.wood);
  }
  for(const [key,y,d,h] of [['hair',.018,.384,.079],['cedar',.068,.409,.051],['brass',.096,.414,.012],['hide',.124,.418,.048]]){
    g.box(key,0,top+y,d*.5,w+.069,h,d,key==='brass'?M.gilt:M.wood);
  }
  for(const side of SIDES){
    g.lathe('brass',side*.867,top+.14,.331,[[.042,0],[.071,.018],[.039,.042],[.021,.073],[.028,.118]],M.gilt,9);
    g.bead('inlay',side*.867,top+.286,.331,.042,.058,.042,M.gilt,9,6);
  }
  g.patch('hide',M.wood,24,1,(u,v)=>[(u-.5)*1.73,top+.14+v*(.038+.253*Math.sin(Math.PI*u)),.359]);
  arch(g,1.74,top+.14,.379,.252,.027,'cedar');
  arch(g,1.62,top+.14,.396,.212,.009,'brass');
  brassPlate(g,2+i,0,top+.214,.393,1.011,.152);
}

export function libraryCases(group,material,stats) {
  for(let i=0;i<3;i++) {
    const poses=FREESTANDING.filter((_,j)=>j%3===i);
    const face=new Bench(),volumes={count:0};
    caseFace(face,i,volumes);
    const pairs=poses.flatMap(([x,y,z,a])=>[[x,y,z,a],[x,y,z,a+Math.PI]]);
    face.build(group,material,'Double-sided press '+(i+1),pairs);
    stats.books+=volumes.count*pairs.length;
  }
  // Retain every opening from the survey. The four bays behind the gold
  // counter are occupied by the card index and its tall central clock.
  for(let signature=0;signature<3;signature++)for(const upper of [false,true]){
    const poses=DRUM.filter(({i,door,desk})=>i%3===signature&&!desk&&(upper||!door)).map(bay=>bay.pose);
    if(!poses.length)continue;
    const g=new Bench(),volumes={count:0};
    const top=upper?5.648:3.405,bottom=upper?3.694:.02;
    const height=top-bottom;
    g.box('hair',0,bottom+height/2,-.118,1.459,height,.204);
    if(!upper)closedPress(g,1.398,.061,.294,.036,.79);
    const first=upper?3.971:.854,rows=upper?4:6;
    rack(g,1.36,first,(top-first-.091)/rows,rows,.218,19512+signature*8+(upper?1:0),false,volumes);
    g.box('mill',0,top-.046,.093,1.42,.064,.381);
    for(const side of SIDES) {
      g.box('seam',side*.683,bottom+height/2,.169,.083,height,.154);
      g.rod('inlay',[side*.683,bottom,.248],[side*.683,top,.248],.007);
    }
    if(!upper) {
      brassPlate(g,2+signature,0,.774,.294,.693,.111);
      for(const [h,w,d,colour] of [[.096,1.42,.461,'hide'],[3.326,1.415,.467,'cedar'],[3.394,1.428,.52,'hair']])
        g.box(colour,0,h,.095,w,.083,d);
    }
    g.build(group,material,upper?'Clerestory folios':'Wall presses',poses);
    stats.books+=volumes.count*poses.length;
  }
}

export function westCases(group,material,stats) {
  const poses=LOFT_CASES.flatMap(([x,z,count])=>
    Array.from({length:count},(_,i)=>[x,.013,z+((count-1)*.5-i)*1.259,Math.PI/2]));
  for(let i=0;i<3;i++) {
    const shelf=new Bench(),volumes={count:0};
    const loc=poses.filter((_,k)=>k%3===i);
    rack(shelf,1.26,.113,.409,5,.448,7284+i,true,volumes);
    shelf.box('hide',0,.049,.272,1.265,.106,.445);
    for(const side of SIDES){
      shelf.box('cedar',side*.599,1.131,.35,.043,2.234,.27);
      shelf.rod('inlay',[side*.603,.117,.492],[side*.603,2.145,.492],.005);
    }
    const top=2.207;
    shelf.box('hair',0,top,.189,1.256,.105,.587);
    shelf.box('cedar',0,top+.059,.199,1.256,.027,.608);
    shelf.box('brass',0,top-.043,.479,1.249,.009,.017,M.gilt);
    brassPlate(shelf,2+i,0,top,.493,.596,.094);
    shelf.build(group,material,'West loft · bound volumes',loc);
    stats.books+=loc.length*volumes.count;
  }
}
