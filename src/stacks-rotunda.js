import {TAU} from './field.js';
import {M,Bench,SIDES,polar,arc,inward} from './stacks-joinery.js';
import {PRINT} from './stacks-print.js';
import {DRUM,libraryCases} from './stacks-bindery.js';
import {clubChairs} from './stacks-furniture.js';
import {circulation} from './stacks-desk.js';

const VAULT={radius:7.238,drum:5.403,crown:7.591,ribs:32,eye:1.92};
const archHeight=r=>VAULT.drum+(VAULT.crown-VAULT.drum)*Math.sqrt(Math.max(0,1-((r-VAULT.eye)/(VAULT.radius-VAULT.eye))**2));
const rim=(g,r,h,width,key='inlay',kind=M.gilt)=>g.ring(key,0,h,0,r,width,kind,96);
function rotundaFloor(g) {
  g.disk(PRINT.rug,0,.0265,-.269,4.514,M.carpet,true,86);
  const sectors=64;
  for(let j=0;j<sectors;j++){
    const a=j*TAU/sectors,b=(j+1)*TAU/sectors;
    const at=(a,r)=>[Math.cos(a)*r,.0037,Math.sin(a)*r-.269];
    for(const [lo,hi,key] of [[4.483,4.745,'smoked'],[4.746,5.06,'chalk'],[5.06,5.19,'hide'],[5.19,7.051,j%2?'cork':'twine']]) {
      g.face(key,M.stone,at(a,lo),at(a,hi),at(b,hi),at(b,lo));
    }
    g.face(j%2?'bronze':'inlay',M.gilt,at2(a,4.84),at2((a+b)/2,4.759),at2(b,4.84),at2((a+b)/2,5.007));
    function at2(a,r){const p=at(a,r);p[1]+=.0015;return p}
  }
  for(const r of [4.492,4.738,5.064,5.184])g.ring('inlay',0,.008,-.269,r,.011,M.gilt,84);
}
function lantern(g,group,material) {
  const {radius,eye,ribs}=VAULT;
  // Span the drum with alternating silk panels. Each of the raised ribs,
  // deep bands and curved coffers follows the same meridian as the vault.
  for(let i=0;i<2;i++){
    const sector=new Bench(6.82);
    const angle=i*TAU/ribs;
    const rib=(t,shift=0)=>{
      const r=eye+(radius-eye)*Math.sin(t*TAU/4);
      return polar(angle+shift,r,archHeight(r));
    };
    sector.patch(i%2?'lake':'smoked',M.enamel,6,17,(u,v)=>{
      const p=rib(v,u*TAU/ribs);
      p[1]+=.057*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
      p[3]=.72+.37*Math.sin(Math.PI*u);
      return p;
    });
    for(const [offset,key,gauge,finish] of [[0,'seam',.104,M.wood],[0,'inlay',.039,M.gilt],
      [.022,'brass',.014,M.gilt],[-.022,'brass',.014,M.gilt]]) {
      sector.tube(key,19,t=>{
        const p=rib(t,offset);
        p[1]-=key==='seam'?.046:.146;
        return p;
      },gauge,finish,5);
    }
    for(const [r0,r1,key] of [[2.508,4.27,'worklight'],[4.581,5.943,'patina'],[6.144,7.017,'flax']]){
      const point=(s,t)=>{
        const r=r0+(r1-r0)*t,offset=(.5+s*.672*Math.sin(Math.PI*t)**.72)*TAU/ribs;
        return polar(angle+offset,r,archHeight(r)-.074);
      };
      for(const side of SIDES)sector.tube('inlay',14,t=>point(side*.52,t),.019,M.gilt,4);
      sector.patch(key,key==='patina'?M.stone:M.light,3,14,(u,v)=>{
        const p=point(u-.5,v);p[3]=.59+.31*Math.sin(Math.PI*v)+.063*Math.sin(7*Math.PI*u);return p;
      });
    }
    sector.bead('brass',...rib(.327),.077,.219,.077);
    const places=Array.from({length:ribs/2},(_,j)=>[0,0,0,-j*TAU/(ribs/2)]);
    sector.build(group,material,'Vault · meridian ribs',places);
  }
  for(const [r,h,key] of [[7.19,5.484,'brass'],[7.044,5.564,'hide'],[6.985,5.63,'inlay'],
    [6.074,archHeight(6.074)-.04,'brass'],[4.423,archHeight(4.423)-.081,'brass'],
    [2.317,7.46,'hide'],[2.13,7.425,'inlay'],[2.04,7.455,'brass']])
    rim(g,r,h,key==='hide'?.144:.052,key,key==='hide'?M.wood:M.gilt);
  g.lathe('noon',0,0,0,[[.001,7.586],[2.22,7.582]],M.light,64);
  for(let i=0;i<16;i++){
    const a=i*TAU/16;
    g.rod('bronze',polar(a,.43,7.552),polar(a,2.11,7.505),.034);
    for(const side of SIDES)g.tube('brass',14,t=>polar(a+side*.27*Math.sin(Math.PI*t),.53+1.5*t,7.508),.015);
  }
}

function gallery(g,group,material) {
  const baluster=new Bench(6.82),posts=[];
  baluster.lathe('bronze',0,0,0,[[.038,0],[.041,.044],[.014,.061],[.014,.192],[.033,.218],
    [.019,.284],[.019,.377],[.034,.429],[.018,.467],[.017,.562],[.033,.59]],M.gilt,6);
  const from=10*TAU/32,span=TAU*28/32;
  for(const [r,y,d,key] of [[6.47,3.666,.037,'inlay'],[6.463,4.287,.046,'hide'],[6.474,4.24,.025,'inlay']])
    g.tube(key,100,arc(r,y,from,span),d,key==='hide'?M.wood:M.gilt);
  for(const {i,desk} of DRUM) {
    if(desk)continue;
    const a=i*TAU/32;
    g.patch('hair',M.wood,4,1,(u,v)=>polar(a+TAU/32*u,6.472+v*.98,3.554));
    g.patch('seam',M.wood,4,1,(u,v)=>polar(a+TAU/32*u,6.461,3.428+v*.236));
    for(let j=0;j<5;j++)posts.push(polar(a+TAU/32*j/5,6.472,3.663));
    g.at(...polar(a,6.46,3.652),inward(a),()=>{
      g.lathe('hide',0,0,0,[[.078,0],[.082,.072],[.054,.091],[.053,.511],[.076,.534],[.071,.661]],M.wood,10);
      g.bead('brass',0,.683,0,.059,.08,.059);
      g.tube('mill',12,t=>[0,-.216-.428*t*t,-.538*t],.054,M.wood,6);
    });
  }
  baluster.build(group,material,'Gilded gallery · turned spindles',posts);
  for(const y of [3.436,3.602,3.655])g.tube('bronze',103,arc(6.45,y,from,span),.019);
}

function zodiac(group,material) {
  const frame=new Bench(6.82),arms=new Bench(6.82),ring=new Bench(6.82),globe=new Bench(6.82);
  frame.lathe('brass',0,0,0,[[.026,3.785],[.098,3.899],[.042,4.063],[.051,4.327],[.163,4.733],
    [.067,5.1],[.063,6.903],[.118,6.99],[.136,7.24],[.39,7.41],[.496,7.59]],M.gilt,21);
  for(const r of [1.738,2.135]){
    frame.lathe('bronze',0,0,0,[[r-.058,4.908],[r-.063,4.971],[r+.012,5.103],[r+.025,5.227],[r-.07,5.281]],M.gilt,65);
    for(const dy of [0,.237])rim(frame,r,5.017+dy,.036);
  }
  const lamps=[];
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    lamps.push([...polar(a,2.102,5.17),inward(a)]);
    frame.rod('tarnish',polar(a,.127,7.153),polar(a,2.098,5.121),.014);
    frame.tube('brass',15,t=>polar(a,.108+t*1.992,4.488+.639*t-.314*Math.sin(Math.PI*t)),.026);
  }
  arms.tube('bronze',16,t=>[0,-.093-.381*Math.sin(t*3.61),-.386*t],.032);
  arms.bead('bronze',0,-.315,-.224,.076,.076,.076);
  arms.lathe('noon',0,.006,-.391,[[.059,0],[.127,.059],[.164,.184],[.151,.295],[.068,.381],[.001,.406]],M.light,15);
  arms.lathe('inlay',0,0,-.391,[[.111,-.036],[.087,.004],[.148,.081],[.142,.101]],M.gilt,16);
  arms.ring('brass',0,.302,-.391,.142,.009);
  for(let i=0;i<5;i++) {
    const a=i*TAU/5;
    arms.tube('bronze',10,t=>[.165*Math.cos(a)*Math.sin(t*2.871),.379*t,-.391+.165*Math.sin(a)*Math.sin(t*2.871)],.007);
  }
  arms.bead('inlay',0,.413,-.391,.039,.068,.039);
  arms.bead('noon',0,-.551,-.208,.033,.119,.033,M.light,7,4);
  arms.build(group,material,'Opaline petal lanterns',lamps);
  frame.build(group,material,'Celestial reading light');
  // Sidereal carrier above the reading table. Its vertical axis turns a
  // tilted ecliptic and a single faceted moon around the enamelled globe.
  const orbit=(t,r)=>[r*Math.cos(TAU*t),.483*r*Math.sin(TAU*t),.875*r*Math.sin(TAU*t)];
  for(const radius of [1.161,1.236])ring.tube('inlay',68,t=>orbit(t,radius),.023);
  for(let i=0;i<72;i++){
    ring.rod('bronze',orbit(i/72,1.16),orbit(i/72,1.218+(i%6===0?.105:0)),.01,M.gilt,4);
  }
  ring.bead('tag',...orbit(.382,1.188),.129,.129,.129,M.light,18,11);
  globe.bead('lake',0,0,0,.591,.591,.591,M.enamel,36,24);
  for(let i=0;i<8;i++) {
    const a=i*TAU/8;
    globe.tube('inlay',24,t=>polar(a,.603*Math.sin(t*Math.PI),.603*Math.cos(t*Math.PI)),.011);
  }
  for(const h of [-.387,-.21,0,.21,.387])globe.ring('brass',0,h,0,Math.sqrt(.603**2-h*h),.012);
  const carrier=ring.build(group,material,'Inclined ecliptic');
  const sphere=globe.build(group,material,'Enamelled meridians');
  carrier.position.y=sphere.position.y=5.5;
  carrier.userData.sweep=1.59;sphere.userData.sweep=.22;
  return t=>{
    carrier.rotation.y=t*.113+.63;
    sphere.rotation.y=-.073*t;
  };
}

function surround(g) {
  // Both doors stay aligned with the bank's lintel and swing leaves.
  for(const [x,z,yaw,w] of [[0,-7.145,0,3.035],[7.038,.944,-Math.PI/2,4.082]]) {
    g.at(x,0,z,yaw,()=>{
      for(const s of SIDES) {
        const x=s*w*.5;
        g.box('hide',x,1.692,0,.193,3.391,.236);
        g.box('cedar',x,1.698,.11,.107,3.276,.075);
        for(const side of SIDES)g.rod('inlay',[x+side*.064,.094,.139],[x+side*.064,3.268,.139],.018);
        for(const h of [.094,2.722,2.814])g.box('brass',x,h,.026,.277,.059,.304,M.gilt);
      }
      for(const [dy,key,r] of [[0,'hair',.148],[-.03,'brass',.026]]) {
        g.tube(key,24,t=>[Math.cos(Math.PI*t)*w*.5,2.747+dy+.609*Math.sin(Math.PI*t),key==='hair'?0:.146],r,key==='hair'?M.wood:M.gilt);
      }
    });
  }
}

export function rotunda(group,material,stats) {
  const floor=new Bench(6.82),vault=new Bench(6.82);
  rotundaFloor(floor);surround(floor);
  floor.build(group,material,'Marquetry · receiving hall');
  gallery(vault,group,material);lantern(vault,group,material);
  vault.build(group,material,'Radial coffers and gallery');
  libraryCases(group,material,stats);clubChairs(group,material);
  const turn=zodiac(group,material),dial=circulation(group,material);
  return t=>{turn(t);dial(t)};
}
