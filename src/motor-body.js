// The lower shell, scuttle, pillars and roof share the same section table.
// Openings in the stamping are actual holes. Glass, seals and steel returns
// use the same curved coordinates on each side of those holes.
import {Euler} from 'three';
import {clamp,mix,smooth,TAU} from './field.js';
import {V,Stamp,finish as F,line,sides} from './motor-shapes.js';

export const CHASSIS={axle:1.34,track:.808,wheel:.346,arch:.431,hinge:1.287,
  stile:.074,waist:1.182,cantrail:1.931,sill:.29,roof:2.132,halfLength:2.224};
const {axle,wheel,arch,hinge,stile,waist,cantrail,sill}=CHASSIS;
// A continuous, wraparound screen. The centre section bows slightly and
// the last portion sweeps around the A-pillars on the same radius as the nose.
const SCREEN_FLAT=.736,SCREEN_WRAP=.756;
const CROWN=.043,TURN=.218,BACK=.187,REAR_BOW=.028;
const bottom=[sill,.341,.392,.507,.716,.851,.932,.992,1.039,1.078,1.116,1.149,waist];
const upper=[waist,1.231,1.365,1.557,1.748,1.861,cantrail];
const shoulder=1.116;
const contour=[
  [sill,1.98,.891],[.341,2.021,.918],[.392,2.042,.932],[.507,2.073,.941],
  [.716,2.084,.948],[.851,2.071,.946],[.932,2.045,.94],[.992,2.008,.936],
  [1.039,1.936,.932],[1.078,1.822,.929],[1.116,1.655,.926],[1.149,1.581,.924],
  [waist,hinge+CROWN+TURN,.922],[1.231,1.529,.919],[1.365,1.469,.907],
  [1.557,1.376,.889],[1.748,1.275,.863],[1.861,1.212,.847],[cantrail,1.167,.833]
];
function section(y) {
  let n=1;
  while(n<contour.length-1&&contour[n][0]<y)n++;
  const a=contour[n-1],b=contour[n],u=clamp((y-a[0])/(b[0]-a[0]));
  const nose=mix(a[1],b[1],u),width=mix(a[2],b[2],u);
  const rear=-2.115+.046*smooth(1-y,.38,.72)+.074*smooth(y,1.18,2.02);
  return {nose,rear,width,fore:nose-CROWN-TURN,aft:rear+REAR_BOW+BACK};
}
function flank(x,y,side,depth=0) {
  const p=section(y);
  const stretch=clamp((x-p.aft)/(p.fore-p.aft));
  const billow=.012*Math.sin(Math.PI*stretch);
  return V(x,y,side*(p.width+billow+depth));
}
function endPoint(sign,y,u,offset=0) {
  const {width,nose,rear}=section(y);
  const x=sign>0?nose-CROWN*u*u:rear+REAR_BOW*u*u;
  return V(x+sign*offset,y,u*(width-(sign>0?TURN:BACK)));
}
function corner(sign,side,y,t,offset=0) {
  const {fore,aft,width}=section(y);
  const a=t*TAU*.25,r=sign>0?TURN:BACK;
  return V((sign>0?fore:aft)+sign*(r+offset)*Math.cos(a),y,side*(width-r+(r+offset)*Math.sin(a)));
}
function perimeter(y,n,offset=0) {
  const points=[];
  for(const sign of [1,-1]) {
    for(let j=0;j<n*2;j++)points.push(endPoint(sign,y,sign*(j/n-1),offset));
    for(let j=0;j<n;j++)points.push(corner(sign,sign,y,j/n,offset));
    const {fore,aft}=section(y);
    for(let j=0;j<n;j++)points.push(flank(mix(fore,aft,sign>0?j/n:1-j/n),y,sign,offset));
    for(let j=0;j<n;j++)points.push(corner(-sign,sign,y,1-j/n,offset));
  }
  return points;
}
function roof(shell,cargo) {
  const n=shell.count(9,4);
  const rim=perimeter(cantrail,n);
  const middle=-.435;
  const loft=[[0,0,0],[.046,.012,.012],[.092,.047,.047],[.135,.109,.119],
    [.161,.216,.226],[.188,.472,.481],[.201,.734,.74],[.205,.919,.912]];
  const ribs=loft.map(([rise,long,short])=>rim.map(p=>V(mix(p.x,middle,long),p.y+rise,p.z*(1-short))));
  shell.strip(F.upper,ribs);shell.cap(F.upper,ribs.at(-1));
  const eaves=perimeter(cantrail-.013,n,.014);
  shell.tube(F.seal,eaves,.015,n>5?6:4,true,V(0,1,0));
  shell.tube(F.chrome,perimeter(cantrail,n,.022),.012,6,true,V(0,1,0));
  if(!shell.fine)return;
  for(const side of sides) {
    // Pressed longitudinal stiffeners follow the crown of the roof.
    for(const j of [1,2]){
      const z=side*(.225*j);
      shell.tube(F.upper,line(15,u=>{
        const x=mix(-1.662,.771,u);
        return V(x,2.133-.095*z*z-.017*Math.pow(Math.abs(x+.44)/1.22,3),z);
      }),.013,5);
    }
    if(cargo) {
      for(const x of [-1.575,-.757,.012]) {
        shell.pipe(F.tin,V(x,1.202,.821*side),V(x,1.892,.785*side),.024);
      }
    }
  }
}

// Roll each corner through 90 degrees. Horizontal rows let the scuttle bow
// in the middle and the window narrow towards the roof without planar quads.
function windowOpening(shell,glass,point,settings={}) {
  const {margin=.052,radius=.084,base=.066,top=.914,cols=10,trim=true}=settings;
  const n=shell.count(cols,4),steps=shell.count(6,3),height=top-base;
  const sequence=[];
  for(let j=0;j<=steps;j++){
    const theta=j/steps*Math.PI*.5;
    sequence.push([margin+radius*(1-Math.sin(theta)),base+.122*(1-Math.cos(theta))]);
  }
  for(let j=1;j<=3;j++)sequence.push([margin,base+.122+(height-.244)*j/4]);
  for(let j=steps;j>=0;j--){
    const theta=j/steps*Math.PI*.5;
    sequence.push([margin+radius*(1-Math.sin(theta)),top-.122*(1-Math.cos(theta))]);
  }
  const bottomEdge=sequence[0][0];
  for(const end of [false,true]) {
    const border=v=>end?mix(top,1,v):v*base;
    shell.sheet(F.upper,n+2,2,(u,v,i)=>point(i===0?0:i===n+2?1:mix(bottomEdge,1-bottomEdge,(i-1)/n),border(v),0));
  }
  const left=[],right=[];
  for(const [start,v] of sequence){
    left.push([start,v]);right.push([1-start,v]);
  }
  for(const edge of [left,right]){
    shell.sheet(F.upper,1,edge.length-1,(u,v,i,j)=>point(mix(edge===left?0:1,edge[j][0],u),edge[j][1],0));
  }
  const outline=[...left];
  for(let i=1;i<n;i++)outline.push([mix(bottomEdge,1-bottomEdge,i/n),top]);
  outline.push(...right.reverse());
  for(let i=n-1;i>0;i--)outline.push([mix(bottomEdge,1-bottomEdge,i/n),base]);
  const ring=d=>outline.map(([x,y])=>point(x,y,d));
  shell.strip(F.seal,[ring(.003),ring(-.032)]);
  shell.tube(F.black,ring(.001),.018,shell.fine?7:4,true);
  if(shell.fine&&trim)shell.tube(F.chrome,ring(.017),.005,5,true);
  glass.sheet(F.glass,n,sequence.length-1,(u,v,i,j)=>{
    const [edge,h]=sequence[j];
    return point(mix(edge,1-edge,u),h,-.012);
  });
}
function windscreen(shell,glass) {
  const screen=(u,v,d)=>{
    const y=mix(waist,cantrail,v),q=2*u-1;
    if(Math.abs(q)<=SCREEN_FLAT)return endPoint(1,y,q/SCREEN_FLAT,d);
    const turn=SCREEN_WRAP*(Math.abs(q)-SCREEN_FLAT)/(1-SCREEN_FLAT);
    return corner(1,Math.sign(q),y,turn,d);
  };
  windowOpening(shell,glass,screen,{margin:.014,radius:.081,base:.066,top:.947,cols:30});
  if(!shell.fine)return;
  for(const side of sides){
    const center=.5+side*.229;
    const anchor=screen(center-.057,.042,.031),pivot=screen(center+.044,.123,.032);
    shell.disc(F.chrome,anchor,'x',.025,.036,12);
    shell.pipe(F.iron,anchor,pivot,.009,6);
    shell.tube(F.black,line(7,u=>screen(center-.112+u*.247,.112+.069*u,.007)),.011,5);
    shell.tube(F.brushed,line(6,u=>screen(center-.061+.152*u,.123+.041*u,.021)),.006,5);
  }
  // Chassis number plaque at the foot of the passenger-side glass.
  shell.press(F.brass,screen(.863,.113,-.021),'x',.127,.039,.004,.006,0,new Euler(0,0,.477));
}

function lowerSide(sheet,side,x0,x1) {
  const xs=[x0,x1];
  for(const cx of [-axle,axle]){
    const half=sheet.count(26,12);
    for(let k=0;k<=half;k++){
      const x=cx-arch*Math.cos(Math.PI*k/half);
      if(x>x0&&x<x1)xs.push(x);
    }
  }
  for(const x of [-1.79,-.763,-.47,-.167,.396,.686,.852,1.827])
    if(x>x0&&x<x1)xs.push(x);
  xs.sort((a,b)=>a-b);
  // Several rows below the belt, all terminating on the wheel openings.
  const ys=[.81,.85,.932,.992,1.039,1.078,shoulder,1.149,waist];
  const rows=sheet.fine?4:2;
  const at=(i,j)=>{
    const x=xs[i],distance=Math.abs(Math.abs(x)-axle);
    const bottom=distance>arch?sill:sill+Math.sqrt(Math.max(0,arch*arch-distance*distance))*(wheel+arch-sill)/arch;
    const height=j<rows?mix(bottom,ys[0],j/rows):ys[j-rows];
    const p=section(height);
    const dx=x0< -1.87?Math.max(0,(-1.79-x)/(-1.79-x0))*(p.aft-x0):0;
    const end=x1>1.7?smooth(x,hinge,x1)*(p.fore-x1):0;
    const flare=.021*(1-smooth(Math.hypot(distance,(height-sill)*arch/(wheel+arch-sill)),arch,arch+.097));
    return flank(x+dx+end,height,side,flare);
  };
  for(const [first,last,material] of [[0,rows+4,F.lower],[rows+4,rows+6,F.band],[rows+6,rows+8,F.upper]]) {
    sheet.sheet(material,xs.length-1,last-first,(u,v,i,j)=>at(i,j+first),
      (u,v,p)=>.71+.29*smooth(p.y,sill,.695));
  }
  if(x1<1.7) {
    for(const [y,gauge,material] of [[1.041,.009,F.brass],[shoulder,.012,F.chrome]]) {
      const start=x0< -1.87?section(y).aft:x0;
      sheet.tube(material,line(7,u=>flank(mix(start,x1,u),y,side,.009)),gauge,5);
    }
  }
}
function wing(sheet,side,cx,start,end) {
  // Rear faces of the fenders fold into a dark, deep wheel tub. The rolled
  // outer lip continues across the moving door on the front arch.
  const intervals=sheet.count(Math.ceil((end-start)*10),7);
  const rim=(r,offset)=>line(intervals,u=>{
    const phi=mix(start,end,u);
    return flank(cx+r*Math.cos(phi),sill+(r+wheel-sill)*Math.sin(phi),side,offset);
  });
  sheet.strip(F.lower,[rim(arch+.078,0),rim(arch+.044,.026),rim(arch+.018,.041),rim(arch,.029)],false);
  sheet.tube(F.brushed,rim(arch+.006,.044),.009,5);
  sheet.strip(F.dark,[rim(arch,.029),rim(arch-.004,-.04)],false);
}
function archTub(body,side,cx) {
  const n=body.count(24,11);
  const edge=depth=>line(n,u=>V(cx+arch*Math.cos(Math.PI*u),sill+(arch+wheel-sill)*Math.sin(Math.PI*u),side*depth));
  const inside=edge(.655);
  body.strip(F.dark,[edge(.903),inside],false);
  body.cap(F.dark,inside);
  body.press(F.black,V(cx-.388,.277,side*.817),'z',.039,.312,.239,.013,.006,new Euler(0,0,-.16));
}
function handle(sheet,origin,side) {
  const p=(x,y,z)=>V(x,y,z*side).add(origin);
  sheet.oval(F.seal,p(.037,0,-.006),.096,.036,.014,12);
  sheet.tube(F.chrome,[p(-.041,0,.002),p(-.031,.006,.038),p(-.012,.009,.05),p(.109,.009,.05),p(.127,.006,.032),p(.128,0,.005)],.011,7);
  sheet.disc(F.chrome,p(-.035,-.048,.003),'z',.014,.012,10);
}
function cabDoor(sheet,glass,side) {
  lowerSide(sheet,side,stile,hinge);
  const edge=Math.acos((hinge-axle)/arch);
  wing(sheet,side,axle,edge,Math.PI);
  const opening=(u,v,depth)=>{
    const y=mix(waist,cantrail,v);
    return flank(mix(stile,section(y).fore,u),y,side,depth);
  };
  windowOpening(sheet,glass,opening,{margin:.069,radius:.091,cols:10,base:.079,top:.934});
  const shut=line(11,u=>flank(stile,mix(sill,cantrail,u),side,.003));
  sheet.tube(F.dark,shut,.009,5);
  sheet.tube(F.black,line(7,u=>opening(.751,mix(.077,.934,u),-.004)),.014,5);
  if(sheet.fine) {
    sheet.tube(F.chrome,line(6,u=>opening(.751,mix(.083,.928,u),.009)),.005,5);
    sheet.sheet(F.lining,8,4,(u,v)=>flank(mix(stile,hinge,u),mix(.824,waist,v),side,-.043));
    sheet.sheet(F.lining,5,2,(u,v)=>flank(mix(stile,.906,u),mix(.417,.829,v),side,-.043));
    sheet.strip(F.seal,[shut,shut.map(p=>p.clone().add(V(0,0,-side*.052)))],false);
    sheet.press(F.seat,V(.494,.99,side*.854),'z',.727,.259,.04,.047,.009);
    sheet.press(F.black,V(.613,.974,side*.813),'z',.367,.065,.08,.026,.018);
    handle(sheet,flank(.373,1.106,side,-.058),-side);
    sheet.sheet(F.crest,8,5,(u,v)=>flank(.31+.359*(side>0?u:1-u),.557+v*.358,side,.003));
  }
  handle(sheet,flank(.223,.974,side,.008),side);
  sheet.tube(F.dark,line(8,u=>flank(hinge,mix(.777,waist,u),side,.004)),.007,5);
  // Dual stalks and an oval mirror on its own ball socket.
  const bracket=V(1.207,1.362,side*1.114);
  for(const [x,y] of [[1.165,1.144],[1.014,1.147]]){
    const foot=flank(x,y,side,.013);
    sheet.oval(F.tin,foot,.038,.023,.026,9);
    sheet.pipe(F.chrome,foot,bracket,.011,6);
  }
  sheet.oval(F.chrome,bracket,.028,.03,.028,8);
  const mirror=bracket.clone().add(V(.013,.066,0));
  const facing=new Euler(0,side*.238,.065);
  sheet.press(F.tin,mirror,'x',.147,.207,.047,.059,.017,facing);
  sheet.press(F.mirror,mirror.clone().add(V(-.025,0,.007*side)),'x',.125,.181,.009,.049,.003,facing);
  sheet.oval(F.chrome,mirror.clone().add(V(.019,0,0)),.024,.073,.052,11);
}
function sidePanels(body,glass,side,bus) {
  lowerSide(body,side,section(.79).aft,stile);
  lowerSide(body,side,hinge,section(.79).fore);
  for(const cx of [-axle,axle])archTub(body,side,cx);
  wing(body,side,-axle,0,Math.PI);
  wing(body,side,axle,0,Math.acos((hinge-axle)/arch));
  const panel=(u,v,d=0)=>{
    const y=mix(waist,cantrail,v);
    return flank(mix(section(y).aft,stile,u),y,side,d);
  };
  if(bus) {
    for(const i of [0,1]) {
      const pane=(u,v,d)=>panel((i+u)/2,v,d);
      windowOpening(body,glass,pane,{base:.107,top:.936,margin:.064,cols:8});
      body.tube(F.chrome,line(6,u=>pane(u*.865+.068,.723,.004)),.01,5);
    }
  } else {
    body.sheet(F.letter,14,8,(u,v)=>panel(u,v),
      (u,v)=>.827+.173*smooth(Math.min(u,v,1-u,1-v),0,.156),
      (u,v)=>[side===1?u:1-u,v]);
    if(body.fine){
      // Narrow return around the inset advertising panel.
      for(const v of [.055,.94])body.tube(F.upper,line(14,u=>panel(.039+.921*u,v,.002)),.009,5);
      for(const u of [.038,.962])body.tube(F.upper,line(7,v=>panel(u,.059+.877*v,.002)),.009,5);
      for(let n=0;n<5;n++){
        const y=.798-n*.058;
        body.tube(F.seal,line(7,u=>flank(-.781+.443*u,y,side,.006)),.011,6);
        body.tube(F.lower,line(7,u=>flank(-.781+.443*u,y+.012,side,.013)),.014,6);
      }
    }
  }
  body.tube(F.dark,line(8,u=>flank(-.086,mix(.35,cantrail,u),side,.001)),.005,5);
  body.tube(F.chrome,line(7,u=>flank(mix(-.904,.869,u),.347,side,.015)),.018,6);
  body.press(F.black,V(.486,.257,side*.932),'y',.789,.184,.052,.061,.011);
  body.press(F.brushed,V(.488,.246,side*1.014),'z',.765,.039,.023,.016,.005);
  if(body.fine) {
    const lid=flank(-1.558,.905,side,.01);
    body.disc(F.seal,lid,'z',.073,.021,19);
    body.disc(F.chrome,lid.add(V(0,0,side*.014)),'z',.064,.021,19);
    body.hoop(F.lower,lid.add(V(0,0,side*.01)),'z',.054,.005,19,5);
    for(const y of [.983,1.556])body.press(F.tin,flank(stile+.016,y,side,-.012),'z',.029,.08,.031,.008,.004);
  }
}
function ends(body,glass) {
  const count=body.count(9,4);
  for(const sign of sides) {
    for(const [levels,material] of [[bottom.slice(0,9),F.lower],[bottom.slice(8,11),F.band],
      [bottom.slice(10),F.upper],[upper,F.upper]]) {
      if(levels!==upper) {
        body.sheet(material,count*2,levels.length-1,(u,v,i,j)=>endPoint(sign,levels[j],u*2-1));
      }
      const start=levels===upper&&sign>0?SCREEN_WRAP:0;
      for(const side of sides)body.sheet(material,start?3:count,levels.length-1,
        (u,v,i,j)=>corner(sign,side,levels[j],mix(start,1,u)));
    }
    for(const [y,gauge,material] of [[1.041,.009,F.brass],[shoulder,.012,F.chrome]]){
      const p=section(y);
      const path=line(count,t=>corner(sign,-1,y,1-t,.007));
      for(let j=1;j<count*2;j++)path.push(endPoint(sign,y,j/count-1,.007));
      path.push(...line(count,t=>corner(sign,1,y,t,.007)));
      body.tube(material,path,gauge,6);
      if(sign>0)for(const side of sides)body.tube(material,line(6,t=>flank(mix(hinge,p.fore,t),y,side,.009)),gauge,5);
    }
  }
  windscreen(body,glass);
  for(const side of sides) {
    const door=(u,v,d)=>endPoint(-1,mix(waist,cantrail,v),side*u,d);
    windowOpening(body,glass,door,{margin:.095,radius:.103,base:.104,top:.889,cols:8});
    for(const y of [.697,1.646]){
      const q=endPoint(-1,y,.983*side,.024);
      body.press(F.tin,q,'x',.127,.04,.028,.01,.007);
      body.disc(F.chrome,q.add(V(-.012,0,.012*side)),'y',.017,.087,9);
    }
  }
  body.tube(F.dark,line(12,u=>endPoint(-1,mix(.43,cantrail,u),0,.003)),.009,5);
}
export function coachwork(fine,bus) {
  const body=new Stamp(fine),glass=new Stamp(fine);
  const doors=sides.map(side=>{
    sidePanels(body,glass,side,bus);
    // Beyond the inspection distance all doors are closed. Bake their
    // returns into the side panels and their glass into the other windows.
    if(!fine){cabDoor(body,glass,side);return null}
    const door=new Stamp(),pane=new Stamp();
    cabDoor(door,pane,side);
    return {door:door.build(),pane:pane.build()};
  });
  roof(body,!bus);ends(body,glass);
  return {body,glass,doors};
}
