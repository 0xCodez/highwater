import {Group,Matrix4} from 'three';
import {palette as P,mulberry32,TAU} from './field.js';
import {BOTH,workshop,printShop,path} from './event-workshop.js';
import {TOKENS} from './runtime/tokens.js';
import {postOffice} from './forum-counters.js';
import {Hull} from './city-structure.js';

const ROOF=2.78,LEDGE=1.043,OFFICE_Z=6.69;

// Counter, corner mullions and sorting drawers occupy separate volumes.
// A camera ray through the service hatch can reach the clerk or back wall.
export function postHull(scenery,base) {
  const basis=new Matrix4().makeTranslation(postOffice.counter[0],base,OFFICE_Z);
  const desk=new Hull(scenery,basis,'MeridianPost');
  desk.box(0,.085,0,3.182,.169,1.852,'DarkWood');
  for(const side of BOTH) {
    desk.box(0,.547,side*.844,3.152,.776,.179,'Enamel');
    desk.box(side*1.513,.547,0,.153,.776,1.641,'Enamel');
  }
  for(const side of BOTH) {
    desk.box(0,LEDGE-.062,side*.752,3.256,.124,.555,'FineStone');
    desk.box(side*1.514,1.596,0,.172,1.124,1.52,'Enamel');
    for(const end of BOTH)
      desk.box(side*1.441,1.594,end*.81,.183,1.128,.183,'Brass');
  }
  desk.box(0,1.595,.82,2.78,1.124,.18,'DarkWood');
  desk.box(-1.004,1.257,-.752,.392,.428,.332,'Brass');
  desk.box(.97,1.214,-.746,.762,.342,.243,'Cloth');
  desk.box(.217,1.136,-.684,.1,.186,.1,'Brass');
  const soffit=ROOF-.616;
  desk.box(0,soffit+.255,0,3.325,.51,2.108,'Enamel');
  desk.box(0,ROOF-.096,0,3.626,.193,2.36,'Brass');
  desk.box(0,ROOF+.139,0,2.04,.279,1.323,'Enamel');
  desk.box(0,ROOF+.395,0,1.03,.248,.669,'Enamel');
  desk.box(0,ROOF+.654,0,.552,.29,.394,'Brass');
  desk.attach();
}
function lettering(root) {
  const {pen,mark,mount}=printShop(1024,768);
  const {display,serif}=TOKENS.font;
  pen.textAlign='center';pen.textBaseline='middle';
  function enamel(y,h,text,font,colour='lake',ink='noon'){
    pen.fillStyle=P[colour];pen.fillRect(0,y,1024,h);
    pen.strokeStyle=P[ink];pen.lineWidth=3;
    for(const inset of [7,13])pen.strokeRect(inset,y+inset,1024-2*inset,h-2*inset);
    pen.font=font;pen.fillStyle=P[ink];pen.fillText(text,512,y+h/2+4,966);
  }
  enamel(0,154,'M E R I D I A N   P O S T','bold 80px '+serif,'pupil');
  enamel(156,122,'P A R C E L S    •    T E L E G R A M S','600 52px '+display,'signal');
  enamel(282,124,'L A K E    D I S P A T C H','600 63px '+display,'smoked');
  enamel(410,102,'L A S T   C O L L E C T I O N     1 8 : 4 0','600 45px '+display,'tag','pupil');
  for(const s of BOTH){
    mark([0,1.061*s,2.438],[2.87*s,0,0],[0,0,.426],[0,0,1024,154]);
    mark([1.672*s,0,2.412],[0,-1.606*s,0],[0,0,.248],[0,156,1024,122]);
    mark([1.61*s,0,1.538],[0,-1.526*s,0],[0,0,.193],[0,282,1024,124]);
  }
  mark([-.023,-1.002,.82],[-1.077,0,0],[0,0,.113],[0,410,1024,102]);
  // One small extension of the sign atlas also carries the letter racks.
  pen.fillStyle=P.tag;pen.fillRect(0,512,1024,256);
  pen.fillStyle=P.pupil;pen.font='600 27px '+display;
  for(let j=0;j<5;j++)for(let i=0;i<12;i++){
    const sort=drawer(i,j);
    const u=(11-i)*84+6,v=513+j*39;
    pen.fillText('ABCDE'[j]+' '+(12-i),u+40,v+19,73);
    mark([sort.x,sort.front-.0165,sort.z+.016],[-.081,0,0],[0,0,.037],[u,v,80,37]);
  }
  pen.fillStyle=P.smoked;pen.fillRect(0,714,512,54);
  pen.fillStyle=P.noon;pen.font='600 34px '+serif;
  pen.fillText('F L O R A',256,741);
  mark([.356,-.908,1.087],[-.246,0,0],[0,0,.036],[60,715,392,52]);
  mount('Meridian Post · vitreous enamel',root,false);
}

function lantern(kit,x,y,z,s) {
  const {ball,hoop,cap,pipe}=kit;
  ball('sun',[x,y,z],[.104*s,.104*s,.182*s],13,8);
  for(const side of BOTH) {
    const h=z+side*.141*s;
    cap('aged',[x,y,h],2,.096*s,.056*s,15);
    hoop('gold',[x,y,h],2,.098*s,.014*s,16);
  }
  for(let i=0;i<5;i++) {
    const a=TAU*i/5,dx=.107*s*Math.cos(a),dy=.107*s*Math.sin(a);
    pipe('brass',[x+dx,y+dy,z-.153*s],[x+dx,y+dy,z+.153*s],.009*s,5);
  }
}
function canopy(kit) {
  const {surface,cap,pipe,panel,cord,ball,hoop}=kit;
  const roof=(t,v)=>{
    const a=TAU*t;
    const c=Math.cos(a),s=Math.sin(a);
    const lip=1-.902*v;
    const profile=value=>Math.sign(value)*Math.pow(Math.abs(value),.545);
    return [1.868*profile(c)*lip,1.215*profile(s)*lip,ROOF+.779*Math.pow(v,1.69)];
  };
  surface('jade',48,8,(u,v)=>{
    const a=u*TAU;
    return [roof(u,v),[Math.cos(a)*v*.64,Math.sin(a)*v*.81,1-.54*v],u*6,v];
  });
  for(let i=0;i<16;i++)cord('brass',path(8,t=>roof(i/16,t)),.026,6);
  for(const [top,radius,style] of [[0,.063,'aged'],[.064,.019,'gold'],[.81,.033,'brass']])
    cord(style,path(56,t=>roof(t,top)),radius,7);
  panel('aged',[0,0,ROOF-.097],[3.638,2.366,.19],2,.408,.039);
  panel('gold',[0,0,ROOF-.169],[3.618,2.354,.058],2,.401,.021);
  panel('jade',[0,0,ROOF-.347],[3.325,2.108,.479],2,.271,.031);
  panel('gold',[0,0,ROOF-.589],[3.382,2.151,.055],2,.291,.022);
  cap('gold',[0,0,ROOF+.751],2,.258,.081,15);
  pipe('aged',[0,0,ROOF+.751],[0,0,ROOF+1.191],.181,16,.028);
  ball('brass',[0,0,ROOF+1.134],[.097,.097,.12],13,8);
  for(const h of BOTH){
    // Winged letter crest on both approaches.
    const x=1.949*h;
    pipe('brass',[1.445*h,0,ROOF-.37],[x,0,ROOF+.15],.047);
    cap('aged',[x,0,ROOF+.089],0,.398,.091,39);
    hoop('gold',[x+.047*h,0,ROOF+.089],0,.386,.023,39,7);
    cap('ocean',[x+.051*h,0,ROOF+.089],0,.353,.029,36);
    panel('ivory',[x+.074*h,0,ROOF+.077],[.032,.432,.266],0,.017,.006);
    for(const side of BOTH)
      pipe('aged',[x+.097*h,side*.212,ROOF+.204],[x+.097*h,0,ROOF+.06],.013,6);
    ball('signal',[x+.098*h,0,ROOF+.077],[.018,.045,.045]);
  }
}

function drawer(i,j){
  const x=(i-5.5)*.222,z=1.17+j*.218;
  const open=(i*3+j*11)%17===0;
  const y=open?.603:.742;
  return {x,z,open,y,front:y-(open?.127:.066)};
}

function cabinetry(k) {
  const {panel,box,cap,pipe,hoop,ball,cord}=k;
  panel('walnut',[0,0,.085],[3.194,1.868,.172],2,.164,.017);
  panel('brass',[0,0,.15],[3.231,1.909,.048],2,.2,.015);
  // Build around the staff well instead of slicing the clerk at the waist.
  for(const s of BOTH) {
    panel('jade',[0,s*.844,.551],[3.16,.17,.765],2,.079,.019);
    box('jade',[s*1.51,0,.551],[.137,1.628,.765]);
    for(const z of [.24,.835,.91]) {
      box('brass',[0,s*.934,z],[3.187,.058,.04]);
      box('brass',[s*1.583,0,z],[.049,1.827,.04]);
    }
  }
  for(const side of BOTH) {
    for(const h of BOTH) {
      const x=1.441*side,y=.81*h;
      pipe('jade',[x,y,.12],[x,y,2.248],.115,16,.089);
      for(const z of [.23,.859,1.173,1.968,2.083,2.168])cap('gold',[x,y,z],2,.121,.043,13);
      pipe('aged',[x,y,2.158],[x-side*.15,y,2.024],.04);
      cord('brass',path(9,t=>[x-side*(.124+.379*t*t),y,1.74+.473*(t*2-t*t)]),.035,6);
      pipe('aged',[x,y,1.967],[x+side*.152,y+h*.162,1.967],.029);
      lantern(k,x+side*.152,y+h*.162,1.787,.88);
    }
    panel('jade',[1.513*side,0,1.617],[.174,1.524,1.147],0,.188,.012);
    for(let i=-3;i<=3;i++) {
      panel('walnut',[1.605*side,i*.187,1.827],[.013,.165,.301],0,.069,.005);
      panel('brass',[1.616*side,i*.187,1.797],[.017,.103,.058],0,.025,.004);
    }
    for(let i=-2;i<=2;i++) {
      const x=i*.54;
      panel('aged',[x,side*.93,.527],[.484,.085,.529],1,.068,.024);
      panel('ocean',[x,side*.974,.527],[.434,.043,.464],1,.06,.015);
      hoop('gold',[x,side*1.003,.527],1,.124,.013,24);
      ball('brass',[x,side*1.011,.521],[.057,.024,.057]);
    }
  }
  for(const side of BOTH) {
    const z=LEDGE;
    panel('aged',[0,side*.766,z-.076],[3.249,.53,.112],2,.104,.025);
    panel('cream',[0,side*.75,z-.033],[3.26,.561,.066],2,.105,.019);
  }
  // Behind the clerk a wall of narrow sorting drawers with brass pulls.
  box('walnut',[0,.837,1.63],[2.776,.147,1.236]);
  for(let j=0;j<5;j++)for(let i=0;i<12;i++) {
    const {x,z,open,y,front}=drawer(i,j);
    box('ink',[x,.76,z],[.212,.125,.208]);
    box((i+j)%2?'oak':'walnut',[x,y,z],[.208,open?.242:.116,.189]);
    box('brass',[x,front,z+.016],[.107,.018,.061]);
    box('linen',[x,front-.011,z+.016],[.082,.009,.038]);
    cap('aged',[x,front-.02,z-.049],1,.017,.035,7);
  }
  // A narrow, framed brass slot on the street face.
  panel('brass',[0,.981,1.568],[1.295,.075,.31],1,.09,.013);
  panel('ink',[0,1.022,1.568],[1.184,.032,.152],1,.057,.009);
  pipe('gold',[-.57,1.052,1.687],[.57,1.052,1.687],.023);
}

function parcels(k) {
  const {panel,box,cap,pipe,ball,hoop}=k;
  const rand=mulberry32(3061);
  for(let i=0;i<6;i++) {
    const x=i<3?.773:1.169,y=-.746;
    const z=LEDGE+.057+(i%3)*.114;
    const w=.339+rand()*.041,d=.214+rand()*.086;
    panel(['tan','linen','leather','oak','linen','tan'][i],[x,y,z],[w,d,.112],2,.018,.006,1);
    for(const side of BOTH) {
      box('cream',[x,y+side*d*.5,z],[.013,.006,.112]);
      box('linen',[x+side*w*.5,y,z],[.007,.014,.113]);
    }
    box('linen',[x,y,z+.058],[w,.013,.005]);
    box('cream',[x,y,z+.059],[.013,d,.006]);
    ball('signal',[x,y-d*.5-.002,z],[.024,.006,.024],10);
  }
  for(let i=0;i<3;i++){
    const x=-.228+.02*i,y=-.785-.021*i,z=LEDGE+.006+i*.008;
    panel('cream',[x,y,z],[.33,.192,.006],2,.009,.002,1);
    for(let j=0;j<4;j++)box('ink',[x-.059,y+j*.016,z+.004],[.11-.012*j,.004,.002]);
    box('signal',[x+.125,y-.061,z+.005],[.043,.043,.002]);
  }
  // Spring balance with a shallow weighing pan and a needle against the dial.
  const x=-1.004,y=-.752,axis=1.261;
  panel('jade',[x,y,1.079],[.414,.34,.072],2,.052,.016);
  cap('aged',[x,y,axis],1,.148,.16,28);
  cap('ivory',[x,y-.085,axis],1,.132,.012,28);
  hoop('gold',[x,y-.103,axis],1,.139,.012,32);
  for(let j=0;j<21;j++) {
    const a=TAU*(j/25-.4);
    const tick=r=>[x+r*Math.sin(a),y-.095,axis+r*Math.cos(a)];
    pipe('ink',tick(.119),tick(j%5?.101:.084),.0026,4);
  }
  pipe('signal',[x,y-.099,axis],[x-.048,y-.1,axis+.083],.005,6,.0025);
  pipe('gold',[x,y,axis+.126],[x,y,axis+.194],.041,12,.189);
  hoop('gold',[x,y,axis+.192],2,.196,.012,27);
}

function finishing(kit) {
  const {box,panel,pipe,cap,hoop,ball}=kit;
  // A sheltered fanlight above the stamp desk, set into the old eaves.
  const soffit=ROOF-.629;
  panel('walnut',[0,-.027,soffit],[2.816,1.641,.029],2,.084,.004,2);
  panel('jade',[0,-.027,soffit-.015],[2.62,1.49,.019],2,.079,.003,2);
  const recess=soffit-.036;
  cap('aged',[0,0,recess],2,.407,.028,36);
  cap('sun',[0,0,recess-.017],2,.378,.017,36);
  hoop('gold',[0,0,recess-.029],2,.366,.019,36,5);
  for(let j=0;j<12;j++){
    const a=TAU*j/12;
    pipe('aged',[0,0,recess-.04],[.368*Math.cos(a),.368*Math.sin(a),recess-.04],.006,5);
  }
  cap('jade',[0,0,recess-.049],2,.082,.019,14);
  for(const side of BOTH){
    for(const s of BOTH){
      box('brass',[side*.844,s*.638,recess],[.847,.023,.019]);
      box('brass',[side*(.836+s*.327),0,recess],[.029,1.29,.018]);
      box('aged',[side*1.416,s*.506,1.53],[.026,.035,.878]);
      box('gold',[side*1.39,s*.506,1.53],[.017,.023,.842]);
    }
    for(const h of [1.118,1.952])box('brass',[side*1.403,0,h],[.027,1.066,.034]);
    hoop('brass',[side*1.407,0,1.573],0,.237,.014,25);
    cap('aged',[side*1.407,0,1.573],0,.076,.034,12);
    for(let j=0;j<8;j++){
      const a=j*TAU/8;
      pipe('brass',[side*1.407,0,1.573],[side*1.407,.237*Math.cos(a),1.573+.237*Math.sin(a)],.008,5);
    }
  }
  // A brass date stamp, red ink tray, turned seal handle, and pen.
  const x=.217,y=-.684;
  panel('leather',[x,y,LEDGE+.012],[.236,.191,.024],2,.031,.004,2);
  panel('plum',[x,y,LEDGE+.027],[.212,.171,.008],2,.026,.003,2);
  cap('brass',[x,y,LEDGE+.039],2,.058,.019,13);
  pipe('walnut',[x,y,LEDGE+.048],[x,y,LEDGE+.141],.041,10,.016);
  ball('oak',[x,y,LEDGE+.139],[.039,.039,.047],12,8);
  for(const level of [.051,.108])cap('gold',[x,y,LEDGE+level],2,level===.051?.041:.024,.009,12);
  pipe('ink',[-.64,-.692,1.052],[-.52,-.949,1.052],.0094,7);
  pipe('brass',[-.524,-.941,1.052],[-.511,-.967,1.052],.0098,7,.002);
  pipe('gold',[-.621,-.731,1.061],[-.59,-.797,1.061],.0038,6);
  box('aged',[.356,-.887,1.052],[.276,.065,.018]);
  panel('gold',[.356,-.898,1.086],[.27,.017,.049],1,.005,.002,1);
  for(const dx of [.232,.478])ball('brass',[dx,-.906,1.087],[.006,.005,.006],6,4);
}

export function postDesk(world,parent) {
  const group=new Group();
  group.name='Meridian Post · sorting office';
  group.position.set(postOffice.counter[0],0,OFFICE_Z);
  parent.add(group);
  const fittings=workshop(world);
  canopy(fittings);cabinetry(fittings);parcels(fittings);finishing(fittings);
  const body=fittings.build('Dispatch · cabinet, letters and roof',group);
  body.castShadow=true;
  body.frustumCulled=true;
  lettering(group);
  return group;
}
