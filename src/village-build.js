import {LOFT,SIDES,STOOP,replacesVillage} from './village-plan.js';
import {retain,tinted} from './village-geometry.js';

const WIDTH=.258,HALF=WIDTH*.5;
const HOMES=[
  ['Fired','mill','Flaking','foam','lake','inlay','slate'],
  ['Flaking','patina','Oak','enamel','flag','tag','iron'],
  ['Fired','seam','Cured','chalk','ocean','cord','smoked'],
  ['Cured','twine','Oak','cedar','patina','foam','iron'],
  ['Fired','signal','Flaking','mill','enamel','inlay','smoked'],
  ['Oak','cedar','Cured','facade','signal','twine','flue'],
  ['Fired','mill','Fired','hide','pine','cord','iron'],
  ['Flaking','conduit','Oak','cork','flag','chalk','slate']
];
const TINTS=['lake','pine','enamel','cornflower','signal','patina','smoked','weave'];
const EAVES=[1.84,2.17,2.31,1.66,1.72,2.03,1.69,2.23];
const doorHead=site=>site.kind==='mill'?4.19:site.kind==='hall'?3.02:2.386;
export function colours(site) {
  const {index=0,style=0}=site;
  const [base,facing,upper,paint,lacquer,trim,tin]=HOMES[style];
  return {base,facing:tinted(facing,.9+((index*7+style*3)%8)*.033),
    upper,paint:tinted(paint,.859+.038*((index+style)%7)),
    door:index%3===0?lacquer:TINTS[(style+index)%8],
    trim,roof:index%3===2?'tarnish':tin};
}

// A face maps the along-wall coordinate to local X or Z. Its offset points
// outwards. Side lights have real apertures, with a solid, transparent pane
// so the optical boom and player cannot pass through the muntins.
export function faceOf(site,side) {
  const front=side<2;
  const line=front?(side===0?0:site.d):side===2?-site.w*.5:site.w*.5;
  const sign=side%2?1:-1,span=front?site.w:site.d;
  const lo=front?-span*.5:0;
  const pos=(u,y,r=0)=>front?[u,y,line+sign*r]:[line+sign*r,y,u];
  const size=(w,h,d)=>front?[w,h,d]:[d,h,w];
  const yaw=front?side===1?0:Math.PI:sign*Math.PI*.5;
  return {side,sign,line,front,span,lo,pos,size,yaw};
}
function solidWall(work,face,surface,ink,lo,hi,y0,y1,depth=WIDTH) {
  const h=y1-y0,w=hi-lo;
  if(w<.001||h<.001)return;
  const params=[...face.pos((hi+lo)*.5,(y1+y0)*.5),...face.size(w,h,depth)];
  work.shell.box(surface,ink,...params);
}
function wall(work,face,lo,hi,bottom,top,openings,material,ink) {
  const {hull,shell,glazing}=work;
  let left=lo;
  function block(x0,x1,y0,y1) {
    if(x1<=x0||y1<=y0)return;
    solidWall(work,face,material,ink,x0,x1,y0,y1);
    work.panels.push({face,x0,x1,y0,y1});
  }
  // The facade is built around real voids. A single collision strip covers
  // adjacent masonry and fixed panes, split only at a pedestrian opening.
  let closed=lo;
  function barrier(a,b,floor=bottom) {
    if(b-a<.001||top-floor<.001)return;
    hull.box(material,...face.pos((a+b)*.5,(floor+top)*.5),...face.size(b-a,top-floor,WIDTH));
  }
  for(const opening of openings.sort((a,b)=>a.u-b.u)) {
    const {u,w,sill,head,entry}=opening;
    const a=u-w*.5,b=u+w*.5;
    if(a<left-.002||b>hi+.002||head>top+.002)throw Error('Overlapping village openings at '+work.site.id+' / '+face.side);
    block(left,a,bottom,top);
    block(a,b,bottom,sill);block(a,b,head,top);
    left=b;
    if(entry) {
      barrier(closed,a);barrier(a,b,head);
      if(sill>bottom)hull.box(material,...face.pos(u,(sill+bottom)*.5),...face.size(w,sill-bottom,WIDTH));
      closed=b;
    } else {
      const mid=(sill+head)*.5,h=head-sill;
      work.windows.push({face,u,sill,head,w,h,mid});
      glazing.panel('Glass',work.site.kind==='mill'?'conduit':'summer',...face.pos(u,mid,.004),w,h,face.yaw);
      const trim=work.colours.trim;
      for(const hand of SIDES) {
        shell.box('Oak',trim,...face.pos(u+hand*(w*.5+.038),mid,.056),...face.size(.09,h+.22,.248));
        shell.box('Oak',trim,...face.pos(u,mid+hand*(h*.5+.045),.059),...face.size(w+.09,.105,.243));
      }
      shell.box('Oak','hide',...face.pos(u,mid,.038),...face.size(.055,h,.081));
      shell.box('Oak','hide',...face.pos(u,mid,.038),...face.size(w,.055,.08));
    }
  }
  block(left,hi,bottom,top);
  barrier(closed,hi);
}
function windowRow(out,lo,hi,sill,head,maxWidth=1.43,n=Math.max(1,Math.round((hi-lo)/2.38))) {
  const bay=(hi-lo)/n;
  if(bay<.83)return;
  const w=Math.min(maxWidth,bay-.205);
  for(let i=0;i<n;i++)out.push({u:lo+(i+.5)*bay,w,sill,head});
}
function houseWalls(work) {
  const {site,colours:paint}=work;
  const {w,d,levels,roof,doors}=site;
  const door=doors[0];
  for(let storey=0;storey<levels;storey++) {
    const bottom=storey*LOFT.rise,top=storey===levels-1?roof:bottom+LOFT.rise;
    const surface=storey?paint.upper:paint.base,tone=storey?paint.paint:paint.facing;
    for(let side=0;side<4;side++) {
      const face=faceOf(site,side);
      const lo=face.lo,hi=lo+face.span;
      const holes=[];
      if(side===0&&!storey) {
        const sill=site.trade?.73:.927,head=site.trade?2.42:2.31;
        const max=site.trade?2.31:1.464;
        windowRow(holes,lo+.32,door.u-door.width*.5-.28,sill,head,max);
        holes.push({u:door.u,w:door.width,entry:true,sill:0,head:doorHead(site)});
        windowRow(holes,door.u+door.width*.5+.28,hi-.32,sill,head,max);
      } else if(side===1) {
        // A solid central pier carries a flue behind the kitchen range.
        for(const hand of SIDES)holes.push({u:hand*(w*.294),w:1.33,sill:bottom+1.04,head:bottom+2.39});
      } else if(!side)windowRow(holes,lo+.235,hi-.235,bottom+.861,bottom+2.37,1.29,w>8.37?4:3);
      else {
        const stair=levels===2&&face.sign===-Math.sign(door.u);
        for(const v of [.264,.72])holes.push({u:v*d,w:1.103,sill:bottom+(stair?1.238:1.075),head:bottom+2.35});
      }
      wall(work,face,lo,hi,bottom,top,holes,surface,tone);
    }
  }
}
function base(work) {
  const {shell,hull,site}=work;
  const {w,d,plinth}=site;
  const h=plinth??.48;
  const slab=[0,-h*.5,d*.5,w+.172,h,d+.278];
  shell.box('Concrete','granite',...slab);
  hull.box('Concrete',...slab);
  shell.box('Pale','pavement',0,-.129,d*.5,w+.286,.227,d+.334);
  if(h>2.9) {
    for(let i=1;i<4;i++) {
      const x=(i-2)*w*.331;
      shell.box('Fired','flue',x,-h*.51,d+.167,.447,h*.94,.331);
      shell.box('Pale','granite',x,-.373,d+.183,.502,.176,.372);
    }
    for(let i=1;i*1.741<h;i++)shell.box('Pale','slate',0,-1.741*i,d*.5,w+.227,.111,d+.33);
  }
  if(site.kind==='house') {
    // The continuous oak walking surface is a separate finish in the room.
    shell.box('DarkWood','cedar',0,-.04,d*.5,w-.11,.08,d-.11);
    if(site.levels>1)loft(work);
    const beam=[0,site.roof+.023,d*.5,w+.11,.102,d+.09];
    shell.box('DarkWood','hide',...beam);hull.box('Oak',...beam);
  }
}

// An actual opening in the upper slab. The stair flight runs between two
// clear landings. The cut extends beyond the second tread for head clearance.
function loft(work) {
  const {site,shell,hull}=work;
  const {w,d}=site;
  const hand=-Math.sign(site.doors[0].u);
  const {rise,slab,width,landing,flight}=LOFT;
  const end=d-landing,start=Math.max(1.48,end-4.11);
  const length=end-start,tread=length/flight,step=rise/flight;
  const outer=w*.5-.182,inner=outer-width,edge=inner-.071;
  const lane=(outer+inner)*.5*hand;
  const gap=w*.5-edge;
  site.stair={u:lane,start,end,step,tread,hand,edge};
  function deck(x,z,width,depth) {
    const slabBox=[x,rise-slab*.5,z,width,slab,depth];
    shell.box('Oak','cedar',...slabBox);hull.box('Oak',...slabBox);
    work.decks.push(slabBox);
  }
  deck(-hand*gap*.5,d*.5,w-gap,d);
  const front=start+.27;
  deck(hand*(w-gap)*.5,front*.5,gap,front);
  deck(hand*(w-gap)*.5,(end+d)*.5,gap,landing);
  for(let i=0;i<flight;i++) {
    const z=start+(i+.5)*tread,top=(i+1)*step;
    const box=[lane,.5*top,z,width,top,tread+.0007];
    shell.box('DarkWood','hide',...box);hull.box('Oak',...box);
  }
  // Keep the banister continuous for an ascending body and camera, including
  // the end post by the ceiling void. The low outside stringer catches shoes.
  const railX=hand*(edge+.018);
  hull.rail('Oak',railX,start,.587,end,rise+.587,.097,1.084);
  hull.box('Oak',railX,rise+.407,(end+front)*.5,.084,.928,end-front);
  hull.box('Oak',lane,rise+.41,front,width,.952,.095);
}
function houseRoof(work) {
  const {site,shell,hull,colours:paint}=work;
  const {w,d,style,index,roof:h}=site;
  const rise=EAVES[style]+.097*((index*3)%5);
  const half=d*.5;
  const slope=Math.atan2(rise,half);
  const over=.323,span=half+over;
  const length=span/Math.cos(slope);
  const peak=h+rise;
  const low=h-rise*over/half;
  for(const hand of SIDES) {
    const x=hand*w*.5;
    shell.triangle(paint.upper,paint.paint,[x,h-.062,0],[x,h-.062,d],[x,peak,half]);
    const roof=[0,(peak+low)*.5,half+hand*span*.5,w+.517,.157,length,0,hand*slope];
    shell.box('Tin',paint.roof,...roof);hull.box('Tin',...roof);
    shell.box('Oak','flue',0,low-.086,half+hand*span,w+.634,.21,.129);
    shell.box('Oak','hide',x,0.5*h,d*.5,.127,h,.119);
    for(const z of [0,d])shell.box('DarkWood','flue',x,h*.5,z,.201,h,.279);
  }
  shell.box('Tin','iron',0,peak+.067,half,w+.562,.153,.242);
  // The string course follows the facade only. A full solid plate here
  // would visually block the stair well even though the deck has a cutout.
  if(site.levels>1)for(const hand of SIDES) {
    shell.box('DarkWood','hide',0,LOFT.rise-.07,half+hand*(half+.151),w+.411,.196,.115);
    shell.box('DarkWood','hide',hand*(w*.5+.148),LOFT.rise-.07,half,.115,.196,d+.19);
  }
  const z=d-1.064,top=peak+.728+.18*((style+index)%4);
  const chimneyX=.34*((index%3)-1);
  const mount=h+rise*.73/half;
  shell.box('Fired','mill',chimneyX,(mount+top)*.5,z,.767,top-mount,.711);
  shell.box('Concrete','pavement',chimneyX,top-.06,z,.892,.19,.87);
  for(const hand of SIDES)shell.drum('Fired','seam',chimneyX+hand*.195,top+.224,z,.162,.413,.123,8);
  work.roof={span,length,slope,peak,low,rise};
}
function approach(work,entry) {
  const {hull,shell,site}=work;
  if(site.kind==='hall')return;
  const industrial=site.kind==='mill',hoist=site.kind==='hoist';
  const {width,height,steps,u,back,landing}=entry;
  const w=width+(industrial?.53:.218);
  const direction=back?1:-1;
  const at=s=>(back?site.d:0)+s*direction;
  const {tread,rise}=STOOP;
  const foot=depth=>height-depth-rise*steps-.55;
  const start=hoist?landing:0;
  for(let i=hoist?1:0;i<=steps;i++) {
    const stepCentre=i?landing+(i-.5)*tread:landing*.5;
    const z=at(stepCentre);
    const depth=i?tread:landing;
    const y=height-i*rise;
    // Stone retaining wall and an oak or fluted iron nosing. The top of the
    // actual tread coincides with the contact, including the landing edge.
    const bottom=foot(.28);
    const surface=industrial?'Metal':'Oak';
    const deck=[u,(y+bottom)*.5,z,w,y-bottom,depth+.0005];
    if(hoist) {
      shell.box('Metal','iron',u,y-.07,z,w,.136,depth);
      hull.box('Metal',u,y-.07,z,w,.14,depth);
    } else {
      shell.box('Concrete',i%2?'granite':'pavement',u,deck[1]-.021,z,w,deck[4]-.042,depth);
      hull.box(surface,...deck);
    }
    shell.box(surface,industrial?'iron':'cedar',u,y-.023,z,w+.052,.046,depth-.005);
  }
  if(steps>=6)for(const hand of SIDES) {
    const x=u+hand*(w*.5-.045);
    const z0=at(Math.max(start,.275)),z1=at(landing+(steps-.27)*tread);
    const y1=height-steps*rise;
    hull.rail('Metal',x,z0,height+.532,z1,y1+.532,.064,.89);
    for(const top of [.44,.979])shell.beam('Metal','iron',[x,height+top,z0],[x,y1+top,z1],.054);
    if(hoist)shell.beam('Metal','flue',[x,height-.146,z0],[x,y1-.146,z1],.142);
    const posts=Math.ceil(steps/3);
    for(let i=0;i<=posts;i++) {
      const t=i/posts;
      shell.box('Metal','iron',x,height+.455-t*steps*rise,z0+t*(z1-z0),.064,1.11,.064);
    }
  }
}
function entrance(work,entry) {
  const {site,hull,shell,colours:paint}=work;
  const {u,back,width:w,height:y}=entry;
  const face=faceOf(site,back?1:0);
  const h=doorHead(site);
  const large=site.kind==='mill'||site.kind==='hall';
  const skin=large?'BlueIron':'Oak';
  const casing=large?'smoked':paint.door;
  for(const hand of SIDES) {
    const jamb=[...face.pos(u+hand*(w*.5+.023),y+h*.5),.127,h+.072,.414];
    shell.box(skin,casing,...jamb);
    hull.box(skin,...jamb);
  }
  shell.box(skin,casing,...face.pos(u,y+h+.075),w+.307,.165,.44);
  shell.box('Brass','inlay',...face.pos(u,y+.012,.031),w+.091,.028,.318);
  if(!large) {
    // A latched-open leaf retains physical thickness and catches the camera.
    // Hinge on the wide side for doors near an end wall.
    const hand=site.kind==='hoist'?-1:Math.sign(u);
    const angle=.106+.033*(site.index%4);
    const span=w-.093;
    const x=u+hand*(w*.5-.041+.5*span*Math.sin(angle));
    const z=.177+span*Math.cos(angle)*.5;
    const yaw=-Math.PI*.5+hand*angle;
    const args=[x,h*.5,z,span,h-.034,.081,yaw];
    shell.box('Flaking',paint.door,...args);hull.box('Oak',...args);
    work.leaf={x,z,yaw,hand,span,h};
  }
  approach(work,entry);
}

export function house(work) {
  base(work);houseWalls(work);houseRoof(work);
  entrance(work,work.site.doors[0]);
}
export function floorAt(site,depth) {
  if(!site.terraces)return 0;
  let h=0;
  for(const [z,height] of site.terraces)if(depth>=z)h=height;
  return h;
}
function millDeck(work) {
  const {shell,hull,site}=work;
  const {w,d,terraces}=site;
  const plinth=4.3;
  for(let i=0;i<terraces.length;i++) {
    const [z,top]=terraces[i];
    const end=terraces[i+1]?.[0]??d;
    const floor=[0,(top-plinth)*.5,(z+end)*.5,w+.101,plinth+top,end-z];
    shell.box('Concrete','granite',...floor);hull.box('Concrete',...floor);
    work.decks.push(floor);
    if(!i)continue;
    const bottom=terraces[i-1][1],rise=top-bottom;
    const count=Math.ceil(rise/.198),step=rise/count,tread=.346;
    const first=z-tread*(count-1);
    for(let j=0;j<count-1;j++) {
      const h=(j+1)*step;
      const t=first+(j+.5)*tread;
      const flight=[0,bottom+h*.5,t,w-.273,h,tread+.0006];
      shell.box('Concrete','granite',...flight);hull.box('Concrete',...flight);
      shell.box('Metal','iron',0,bottom+h+.005,t-tread*.5+.041,w-.26,.015,.084);
      work.decks.push(flight);
    }
  }
}
function millWalls(work) {
  const {site,shell,hull}=work;
  const {w,d,roof:h,style}=site;
  const paint=['mill','seam','flue'][style];
  const middle=5.13;
  for(let side=0;side<4;side++) {
    const face=faceOf(site,side),lo=face.lo,hi=lo+face.span;
    const gates=side<2?site.doors.filter(door=>door.back===(side===1)):[];
    const holes=[];
    for(const gate of gates)holes.push({u:gate.u,w:gate.width,sill:gate.height,entry:true,head:gate.height+doorHead(site)});
    const band=Math.max(middle,...holes.map(entry=>entry.head+.47));
    const count=Math.round(face.span/4.2);
    const upper=[];
    for(let i=0;i<count;i++) {
      const bay=face.span/count,u=lo+bay*(i+.5);
      const sill=1.68+(face.front?side===1?floorAt(site,d):0:floorAt(site,u+bay*.5));
      if(!gates.some(g=>Math.abs(g.u-u)<bay*.388+g.width*.5+.33)&&sill<band-1.54)
        holes.push({u,w:bay*.667,sill,head:band-.662});
      upper.push({u,w:bay*.71,sill:band+.377,head:h-.833});
    }
    wall(work,face,lo,hi,0,band,holes,'Fired',paint);
    wall(work,face,lo,hi,band,h,upper,'Fired',paint);
    for(let i=0;i<=count;i++) {
      const u=lo+face.span*i/count;
      if(gates.some(g=>Math.abs(g.u-u)<g.width*.5+.303))continue;
      const column=[...face.pos(u,(h-1.73)*.5,.189),...face.size(.443,h+1.77,.39)];
      shell.box('Fired',paint,...column);hull.box('Fired',...column);
    }
    for(const y of [band-.09,h-.31,h+.04])shell.box('Pale','pavement',...face.pos((lo+hi)*.5,y,.106),...face.size(hi-lo+.517,.191,.47));
  }
  const sawCount=Math.round(w/8.4),bay=w/sawCount,rise=2.59;
  const slope=Math.atan2(rise,bay);
  for(let i=0;i<sawCount;i++) {
    const x=-w*.5+i*bay;
    const roof=[x+bay*.5,h+rise*.5,d*.5,Math.hypot(bay,rise)+.105,.157,d+.477,0,0,slope];
    shell.box('Tin','slate',...roof);hull.box('Tin',...roof);
    const frame=[x+bay,h+rise*.5,d*.5,.096,rise,d+.158];
    hull.box('Glass',...frame);
    work.glazing.panel('Glass','mist',x+bay,h+rise*.5,d*.5,d+.158,rise,Math.PI*.5);
    for(const z of [0,d])shell.triangle('Tin','iron',[x,h-.06,z],[x+bay,h-.06,z],[x+bay,h+rise,z]);
    for(let j=0;j<=12;j++)shell.box('Metal','iron',x+bay,h+rise*.5,d*j/12,.14,rise,.095);
    shell.box('Metal','iron',x+bay,h+rise,d*.5,.176,.182,d+.392);
  }
}
export function industry(work) {
  if(work.site.kind==='mill'){millDeck(work);millWalls(work)}
  else {
    base(work);
    const {site,shell,hull}=work;
    const hall=site.kind==='hall';
    const {w,d,roof}=site;
    for(let i=0;i<4;i++) {
      const face=faceOf(site,i);
      const lo=face.lo,hi=lo+face.span;
      const windows=[];
      if(i===0||hall&&i===1)windows.push({u:0,w:site.doors[0].width,entry:true,sill:0,head:doorHead(site)});
      if(hall) {
        if(i<2)for(let n=-2;n<=2;n++)windows.push({u:n*3.411,w:1.832,sill:8.04,head:10.28});
        else windowRow(windows,.47,d-.47,3.41,8.58,1.494,2);
        // The upper sash occupies a separate wall course above the entry.
        const head=6.91;
        wall(work,face,lo,hi,0,head,windows.filter(hole=>hole.entry),'Fired','mill');
        wall(work,face,lo,hi,head,roof,windows.filter(hole=>!hole.entry).map(hole=>({...hole,sill:Math.max(hole.sill,head+.15)})),'Fired','mill');
      } else {
        if(i===1||i===3)windowRow(windows,lo+.213,hi-.213,1.181,2.614,1.618,2);
        wall(work,face,lo,hi,0,roof,windows,'Flaking','iron');
      }
    }
    const top=[0,roof-.054,d*.5,w+.303,.149,d+.404];
    shell.box(hall?'DarkWood':'Tin','flue',...top);hull.box('Oak',...top);
  }
  for(const entry of work.site.doors)entrance(work,entry);
}

export function prepareBank(scenery) {
  let count=0;
  for(const row of scenery.rows) {
    if(!replacesVillage(row.key))continue;
    if(row.key.startsWith('Rowhouse_')||row.key.startsWith('Mill_'))row.disabled=true;
  }
  // Retain both monumental aprons, their side piers and rostrum. Cut through
  // the sheet metal and low vertical grilles beneath the radial brass badge.
  for(const prefix of ['Ballot','Afterworks']) {
    count+=retain(scenery,prefix+'Arch',slot=>slot!=='Metal');
    retain(scenery,prefix+'Frieze',(slot,x,y,z)=>{
      if(slot==='BlueIron'&&Math.abs(x)<1.5&&y<3.51)return false;
      // Both 4.067 m sheet leaves extend to the centre. Remove their complete
      // triangles, including the outer half of the diagonal, then fit cut
      // panels in worksFront. The higher window frames remain unchanged.
      if(slot==='Tin'&&y<7.4)return false;
      if(Math.abs(x)>2.22||y>7.17||z<-.78)return true;
      if(slot==='Metal'&&Math.abs(x)<1.55&&z>-.44&&z<-.331)return false;
      if(slot==='Brass'&&y<3.385&&z<-.495)return false;
      return true;
    },false);
  }
  count+=retain(scenery,'WorksAssembly',slot=>slot!=='Fired');
  count+=retain(scenery,'CuttingHoist',(slot,x,y,z)=>!(slot==='Flaking'&&Math.abs(x)<2.316&&Math.abs(z)<2.2&&y<4.17));
  return count;
}
