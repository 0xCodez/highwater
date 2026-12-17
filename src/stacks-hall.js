import {TAU} from './field.js';
import {Bench,M,SIDES,polar} from './stacks-joinery.js';
import {pane,PANES} from './stacks-glass.js';
import {PRINT} from './stacks-print.js';
import {flight,guardContact} from './stacks-flight.js';
import {heron} from './stacks-heron.js';

const SHELL={side:7.229,start:-11.98,end:8.134,sill:.964,spring:4.51,arch:1.299};
const {side,start,end,sill,spring,arch}=SHELL;
const width=(end-start)/PANES;
const bay=j=>start+width*j;
const head=t=>[arch*Math.cos(t*Math.PI),spring+arch*Math.sin(t*Math.PI)];

export function stairContact(g) {
  guardContact(g);
  for(const s of SIDES) {
    g.box('hide',s*(side-.108),2.812,(start+end)*.5,.237,5.623,end-start);
    for(let j=0;j<=PANES;j++)g.box('hide',s*(side-.218),2.813,bay(j),.352,5.591,.333);
    for(const x of [2.16,4.455,6.815])g.box('hide',x*s,2.349,end-.184,.526,4.697,.363);
    g.box('hide',s*1.647,1.636,10.361,.174,3.272,4.241);
  }
}

function piers(g) {
  g.box('hair',0,3.05,.04,.312,6.108,.39);
  g.lathe('seam',0,0,.22,[[.184,.011],[.181,.349],[.161,.443],[.168,.502],[.109,.623],
    [.126,.733],[.091,4.66],[.136,4.78],[.127,4.99],[.156,5.18],[.217,5.319]],M.wood,15);
  for(let i=0;i<6;i++){
    const a=(i+.5)*Math.PI/6;
    g.rod('cedar',[.115*Math.cos(a),.763,.22+.115*Math.sin(a)],[.092*Math.cos(a),4.602,.22+.092*Math.sin(a)],.011,M.wood,6);
  }
  for(const [h,r] of [[.39,.168],[.528,.158],[.734,.126],[4.714,.118],[4.844,.134],[5.216,.18]])g.ring('bronze',0,h,.22,r,.016,M.gilt,16);
  for(let i=-2;i<=2;i++)g.tube('inlay',12,t=>[i*(.043+.051*t),4.899+.357*t,.311+.163*t*t],t=>.012+.024*Math.sin(t*Math.PI));
  g.box('hide',0,5.384,.266,.469,.134,.491);
  g.box('bronze',0,5.463,.267,.513,.051,.523,M.gilt);
}

function jamb(g) {
  // Solid spandrels and relief come forward of the luminous painted panes.
  g.patch('pine',M.stone,28,1,(u,v)=>{
    const [x,y]=head(u);
    return [x,y+(6.071-y)*v,.057];
  });
  for(const [r,z,k,size] of [[1.346,.094,'hair',.092],[1.309,.166,'honey',.049],[1.268,.138,'inlay',.016]]) {
    g.tube(k,32,t=>[r*Math.cos(Math.PI*t),spring+r*Math.sin(Math.PI*t),z],size,k==='inlay'?M.gilt:M.wood);
  }
  for(const s of SIDES) {
    g.box('hair',s*1.336,2.626,.083,.143,3.784,.17);
    g.box('honey',s*1.283,2.626,.159,.035,3.784,.049);
    g.box('brass',s*1.251,2.626,.155,.022,3.791,.022,M.gilt);
    for(const x of [.416,.888])g.rod('smoked',[s*x,sill,.056],[s*x,spring,.056],.012,M.enamel,6);
    g.tube('bronze',18,t=>[s*(.631+.611*Math.cos(Math.PI*t)),spring+.593*Math.sin(Math.PI*t),.082],.019);
    g.hoop('bronze',s*.624,spring+.227,.067,.231,.231,.016,M.gilt,20);
  }
  for(const h of [1.835,3.113,spring])g.rod('pupil',[-1.265,h,.046],[1.265,h,.046],h===spring?.024:.009,M.enamel);
  for(let j=1;j<12;j++) {
    const a=j*Math.PI/12;
    g.rod('tarnish',[.332*Math.cos(a),spring+.332*Math.sin(a),.051],
      [1.273*Math.cos(a),spring+1.273*Math.sin(a),.051],.012,M.gilt,5);
  }
  g.hoop('brass',0,5.074,.101,.413,.413,.028);
  g.hoop('hair',0,5.074,.086,.359,.359,.019);
  for(let i=0;i<8;i++){
    const a=i*TAU/8;
    g.tube('brass',12,t=>{
      const r=.194*(1+Math.cos(t*TAU)),w=.059*Math.sin(TAU*t);
      return [r*Math.cos(a)+w*Math.sin(a),5.074+r*Math.sin(a)-w*Math.cos(a),.128];
    },.009,M.gilt,4);
  }
  g.bead('worklight',0,5.074,.116,.089,.089,.042,M.light,12,7);
  g.box('hide',0,.462,.074,width,.925,.242);
  g.box('mill',0,sill-.055,.114,width,.09,.299);
  g.box('brass',0,sill,.134,width,.025,.29,M.gilt);
  for(let i=-1;i<=1;i++){
    const x=i*.819;
    g.box('cedar',x,.47,.19,.739,.664,.048);
    g.box('hair',x,.47,.211,.691,.596,.042);
    g.box('seam',x,.47,.232,.576,.491,.017);
    for(const s of SIDES)g.rod('honey',[x+s*.319,.194,.243],[x+s*.319,.745,.243],.009,M.wood);
  }
}
function glassWalls(group,mat,g) {
  const posts=new Bench(5.12),frame=new Bench(5.12),columns=[],lights=[];
  piers(posts);jamb(frame);
  for(const s of SIDES) {
    for(let j=0;j<=PANES;j++){
      const yaw=-s*Math.PI/2;
      columns.push([s*side,0,bay(j),yaw]);
      if(j===PANES)continue;
      const pose=[s*side,0,bay(j+.5),yaw];
      lights.push(pose);
      g.at(...pose,()=>{
        const height=spring+arch-sill;
        g.label(pane(j,s<0),0,sill+height*.5,.008,width,height,'glint',M.glass);
      });
    }
  }
  posts.build(group,mat,'Carved piers',columns);
  frame.build(group,mat,'Lake windows · mullions and tracery',lights);
}

function barrel(group,material,g) {
  const span=7.19,centre=7.327,drop=1.871;
  const course=(u,z,dy=0)=>[span*Math.cos(Math.PI*u),centre-drop+drop*Math.sin(Math.PI*u)+dy,z];
  const truss=new Bench(5.15),roof=new Bench(5.15);
  for(const [offset,key,rise,z] of [[.11,'hair',-.067,0],[.061,'cedar',-.172,0],[.019,'inlay',-.231,0],
    [.026,'bronze',-.107,-.113],[.026,'bronze',-.107,.113]]) {
    truss.tube(key,37,t=>course(t,z,rise),offset,key==='bronze'||key==='inlay'?M.gilt:M.wood,6);
  }
  const ribs=Array.from({length:PANES+1},(_,j)=>[0,0,bay(j)]);
  truss.build(group,material,'Curved oak hammer beams',ribs);
  const fields=14;
  for(let i=0;i<fields;i++) {
    const u0=i/fields,u1=(i+1)/fields;
    const point=(u,v,dy=0)=>course(u0+(u1-u0)*u,v*width,dy);
    const skylight=i===6||i===7;
    roof.patch(skylight?'flax':i%2?'pine':'smoked',skylight?M.light:M.stone,5,4,(u,v)=>{
      const p=point(u,v);
      p[3]=.555+.412*Math.sin(Math.PI*u)**.5*Math.sin(Math.PI*v)**.48;return p;
    });
    roof.rod('hide',point(0,0,-.051),point(0,1,-.051),.069,M.wood,7);
    for(const edge of [.105,.895]){
      roof.rod('honey',point(edge,.107,-.021),point(edge,.893,-.021),.013,M.wood,4);
      roof.tube('brass',6,t=>point(.105+.79*t,edge,-.027),.013,M.gilt,4);
    }
    roof.tube('brass',19,t=>point(.5+.303*Math.sin(t*TAU),.5+.324*Math.cos(TAU*t),-.044),.017,M.gilt,5);
    if(skylight)for(const edge of SIDES)roof.tube('bronze',20,t=>point(.5+edge*.243*Math.sin(t*TAU),t,-.048),.018);
  }
  roof.build(group,material,'Coffered barrel vault',ribs.slice(0,-1));
  for(const s of SIDES) {
    g.box('hair',s*7.151,5.601,(end+start)*.5,.116,.248,end-start);
    g.box('bronze',s*6.981,5.889,(end+start)*.5,.083,.042,end-start,M.gilt);
  }
}

function pavement(g) {
  const rows=16,cols=12,span=14.248;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const z=start+(end-start)*j/rows,x=(i/cols-.5)*span;
    const dx=span/cols,dz=(end-start)/rows;
    const mark=(u,v,h=.004)=>[x+u*dx,h,z+v*dz];
    g.face((j+i)%2?'enamel':'slate',M.stone,mark(0,0),mark(1,0),mark(1,1),mark(0,1));
    g.face('smoked',M.stone,mark(.926,1,.005),mark(1,.932,.005),mark(1.074,1,.005),mark(1,1.068,.005));
    if(!i)g.rod('smoked',mark(0,0),[span*.5,.004,z],.005,M.stone,4);
    if(!j)g.rod('smoked',mark(0,0),[x,.004,end],.005,M.stone,4);
  }
  for(const s of SIDES)for(const [dx,h] of [[5.96,.095],[6.056,.018],[6.196,.034]]){
    g.box('inlay',dx*s,.008,(end+start)/2,h,.007,end-start,M.gilt);
  }
  for(const r of [2.365,2.446,2.885,2.928,4.631,4.811,5.34,5.406])g.ring('inlay',0,.012,0,r,.012,M.gilt,82);
  for(let j=0;j<52;j++) {
    const step=TAU/52,t=j*step;
    g.face(j%2?'bronze':'tag',M.stone,polar(t,2.518,.011),polar(t+step*.487,2.79,.011),
      polar(t+step,2.518,.011),polar(t+step*.49,2.708,.011));
  }
  runner(g,start,-5.619);runner(g,5.718,end);
}
function runner(g,from,to) {
    const z=(from+to)/2,l=to-from;
    g.box('hair',0,.008,z,2.727,.009,l,M.wool);
    g.box('signal',0,.013,z,2.437,.009,l,M.wool);
    for(const s of SIDES)for(const [x,w] of [[1.126,.012],[1.18,.027],[1.279,.039],[1.341,.023]])
      g.box('flax',x*s,.018,z,w,.005,l,M.wool);
    for(let j=0;j<12;j++)for(const s of SIDES){
      const a=from+l*j/12,b=from+l*(j+1)/12;
      g.face('mill',M.wool,[s*.983,.02,a],[s*1.08,.02,(a+b)/2],[s*.983,.02,b],[s*.889,.02,(a+b)/2]);
    }
}
function sconce(g,x,y,z) {
  g.at(x,y,z,0,()=>{
    g.bead('bronze',0,0,0,.119,.297,.049);
    g.tube('inlay',19,t=>[0,-.14-.183*Math.sin(Math.PI*t),.286*t],.023);
    g.lathe('inlay',0,0,.288,[[.022,-.244],[.047,-.187],[.036,-.088],[.121,-.07],[.128,-.035]],M.gilt,12);
    g.lathe('noon',0,0,.288,[[.127,-.04],[.148,.068],[.123,.353],[.073,.401],[.001,.413]],M.light,13);
    g.ring('bronze',0,.36,.288,.117,.012,M.gilt,13);
    g.bead('brass',0,.421,.288,.037,.08,.037);
    for(let i=0;i<5;i++){
      const a=TAU*i/5;
      g.rod('bronze',[.133*Math.cos(a),-.05,.288+.133*Math.sin(a)],
        [.131*Math.cos(a),.35,.288+.131*Math.sin(a)],.009);
    }
  });
}

function tracery(g,x,y,z,w,h) {
  g.at(x,y,z,0,()=>{
    g.box('hair',0,0,0,w,h,.044);
    g.box('pine',0,0,.023,w-.094,h-.119,.028,M.stone);
    const rise=h*.377;
    for(const side of SIDES) {
      g.rod('brass',[side*w*.424,-h*.449,.053],[side*w*.424,h*.449,.053],.009);
      for(const end of SIDES) {
        g.tube('bronze',12,t=>[w*.341*side*Math.sin(Math.PI*t),end*rise*t,.049],.014,M.gilt,5);
        g.tube('cedar',13,t=>[w*.229*side*Math.sin(Math.PI*t),end*rise*t,.056],.011,M.wood,5);
      }
    }
    g.hoop('inlay',0,0,.061,w*.169,w*.169,.012,M.gilt,21);
    g.bead('bronze',0,0,.066,w*.086,w*.086,.032);
  });
}
function portal(g,near) {
  const half=near?2.361:1.694,lintel=near?4.49:3.604;
  const positions=[half+.426,(half+7.138)*.5,6.841];
  g.box('smoked',0,(lintel+7.357)*.5,.007,14.459,7.357-lintel,.098,M.stone);
  for(const s of SIDES){
    g.box('smoked',s*(half+7.25)*.5,lintel*.5,.018,7.25-half,lintel,.113,M.stone);
    for(const x of positions) {
      g.box('hair',x*s,2.477,.097,.47,4.961,.324);
      g.box('seam',x*s,2.541,.243,.303,4.89,.104);
      for(const shift of [-.083,0,.083])g.rod('cedar',[x*s+shift,.35,.299],[x*s+shift,4.728,.299],.024,M.wood);
      for(const y of [.143,.351,4.722,4.886])g.box('honey',x*s,y,.186,.529,.087,.327);
      sconce(g,x*s,2.391,.305);
    }
    for(let j=0;j<2;j++) {
      const x=(positions[j]+positions[j+1])*.5*s,w=positions[j+1]-positions[j]-.514;
      g.box('hide',x,2.408,.09,w,4.649,.105);
      g.box('lake',x,2.583,.163,w-.181,3.876,.049,M.enamel);
      if(!near&&j===0) {
        g.box('bronze',x,2.711,.209,w-.274,2.183,.032,M.gilt);
        g.box('pupil',x,2.711,.223,w-.323,2.111,.049);
        g.label(s<0?PRINT.plate:PRINT.map,x,2.711,.251,w-.407,2.03);
      } else tracery(g,x,2.58,.207,w-.305,3.667);
      for(const side of SIDES)g.rod('inlay',[x+side*(w/2-.113),.658,.192],[x+side*(w/2-.113),4.478,.192],.012);
    }
    g.box('hair',s*(half+.073),lintel*.5,.123,.197,lintel,.291);
    g.box('inlay',s*half,lintel*.5,.246,.052,lintel,.051,M.gilt);
  }
  const spring=lintel-.546;
  const head=(u,dy=0,z=.247)=>[half*Math.cos(u*Math.PI),spring+Math.sin(u*Math.PI)*1.56+dy,z];
  g.patch('patina',M.stone,28,1,(u,v)=>{
    const [x,y]=head(u);
    return [x,Math.min(y,lintel)+(y-lintel)*v,.133];
  });
  for(const [key,y,r,z] of [['hide',.029,.189,.142],['cedar',.01,.087,.314],['bronze',-.047,.027,.389]])
    g.tube(key,30,t=>head(t,y,z),r,key==='bronze'?M.gilt:M.wood);
  g.box('hair',0,lintel+.063,.103,half*2+.283,.176,.271);
  for(let j=1;j<=15;j++){
    const a=j/16;
    g.rod('inlay',[0,lintel,.186],head(a,-.09,.193),.012);
  }
  g.box('bronze',0,lintel+.174,.234,half*1.76,.513,.118,M.gilt);
  g.label(PRINT.title(near?7:0),0,lintel+.174,.298,half*1.707,.453);
  for(const r of [.319,.391,.496])g.hoop('inlay',0,lintel+1.57,.126,r,r,.019);
  for(let i=0;i<18;i++)g.rod('bronze',[0,lintel+1.57,.133],[.373*Math.cos(i*TAU/18),lintel+1.57+.373*Math.sin(i*TAU/18),.143],.011);
  g.bead('brass',0,lintel+1.57,.133,.139,.138,.081);
}

export function connector(group,material) {
  const g=new Bench(5.14);runner(g,end,12.37);
  for(const s of SIDES){
    for(let j=0;j<3;j++){
      const z=8.859+j*1.371;
      g.at(s*1.672,0,z,-s*Math.PI/2,()=>{
        g.box('seam',0,1.819,.002,1.337,3.57,.083);
        g.box('hair',0,1.929,.051,1.249,2.794,.029);
        g.box('smoked',0,1.929,.066,1.108,2.605,.018,M.stone);
        if(j===1) {
          g.box('bronze',0,1.894,.09,.797,1.894,.022,M.gilt);
          g.box('pupil',0,1.894,.108,.742,1.846,.019,M.enamel);
          for(let i=-5;i<=5;i++)g.rod('bronze',[i*.062,1.036,.142],[i*.062,2.756,.142],.011,M.gilt,5);
          for(const y of [1.031,1.179,2.606,2.751])g.box('brass',0,y,.143,.754,.017,.023,M.gilt);
          g.hoop('bronze',0,1.895,.154,.305,.554,.022);
          g.bead('inlay',0,1.895,.177,.071,.109,.036);
        } else tracery(g,0,1.927,.098,.944,2.394);
        for(const y of [.148,.269,3.351])g.box('inlay',0,y,.079,1.377,.027,.032,M.gilt);
        if(j!==2)g.rod('honey',[.671,.01,.047],[.671,3.592,.047],.061,M.wood);
      });
    }
    // The surveyed stone swing doors stand open. Hold the inner pulls
    // clear of the shoulder line through the middle of the passage.
    for(const y of [1.078,1.829]) {
      g.rod('bronze',[s*1.351,y,11.343],[s*1.235,y,11.343],.031);
      g.bead('brass',s*1.351,y,11.343,.033,.087,.071);
    }
    g.rod('brass',[s*1.235,1.015,11.343],[s*1.235,1.892,11.343],.027);
    g.rod('hide',[s*1.235,1.147,11.343],[s*1.235,1.767,11.343],.032,M.wood);
  }
  for(const z of [8.376,9.747,11.117,12.39]) {
    g.tube('hide',17,t=>[1.663*Math.cos(t*Math.PI),2.835+.681*Math.sin(t*Math.PI),z],.101,M.wood);
    g.tube('brass',17,t=>[1.663*Math.cos(t*Math.PI),2.793+.626*Math.sin(t*Math.PI),z],.016);
  }
  for(const z of [9.05,10.51,11.865]) {
    g.bead('noon',0,3.435,z,.269,.126,.269,M.light,16,7);
    g.ring('brass',0,3.44,z,.27,.019);
  }
  g.build(group,material,'Library passage · arch ribs and swing doors');
  return ()=>{};
}

export function hall(group,material) {
  const shell=new Bench(8.15);
  glassWalls(group,material,shell);
  barrel(group,material,shell);
  pavement(shell);
  shell.at(0,0,end,Math.PI,()=>portal(shell,false));
  shell.at(0,0,start,0,()=>portal(shell,true));
  shell.build(group,material,'The stair hall · stone, glass and panelling');
  flight(group,material);
  return heron(group,material);
}
