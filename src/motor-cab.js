// The hand targets and steering column use a common axle. The dial is
// recessed in the scuttle so its live pointer stays clear of the rim.
import {Euler} from 'three';
import {DEG,TAU} from './field.js';
import {V,Stamp,sides,line,finish as F} from './motor-shapes.js';

export const CAB={
  hip:V(.475,-.033,-.427),eye:V(.61,1.632,-.427),
  hub:V(1.042,1.228,-.427),rake:-31*DEG,radius:.201,
  dial:V(1.236,1.21,-.427),lean:-23*DEG,limit:80
};
const {dial,hub,rake,radius}=CAB;
const seatTilt=new Euler(0,0,.134);
function seat(cab,x,z,bench=false) {
  const width=bench?1.362:.567;
  const back=V(x-.296,1.101,z);
  cab.press(F.black,V(x,.606,z),'y',.409,width-.087,.259,.039,.02);
  cab.press(F.hide,V(x,.78,z),'y',.619,width,.143,.091,.059);
  cab.press(F.seat,V(x+.01,.825,z),'y',.549,width-.088,.077,.072,.033);
  cab.press(F.hide,back,'x',width,.685,.146,.091,.056,seatTilt);
  cab.press(F.seat,V(x-.248,1.127,z),'x',width-.092,.602,.116,.078,.048,seatTilt);
  for(const side of sides) {
    const bar=z+side*(width*.5-.036);
    cab.tube(F.piping,[V(x-.194,.843,bar),V(x+.22,.843,bar),V(x+.285,.815,bar),V(x+.303,.769,bar)],.005,5);
    cab.pipe(F.tin,V(x-.21,.735,bar),V(x-.263,.934,bar),.019,6);
    if(!bench)cab.pipe(F.brushed,V(x-.351,1.371,z+side*.125),V(x-.366,1.524,z+side*.125),.011,6);
  }
  if(!bench)cab.press(F.seat,V(x-.374,1.517,z),'x',.338,.15,.124,.066,.035,seatTilt);
  if(!cab.fine)return;
  const count=bench?13:5;
  for(let i=0;i<count;i++){
    const seam=z+((i+.5)/count-.5)*(width-.122);
    cab.tube(F.hide,line(6,u=>V(x-.145-.073*u,.883+.47*u,seam)),.005,4);
    cab.pipe(F.hide,V(x-.169,.863,seam),V(x+.241,.863,seam),.004,4);
  }
}
function dashboard(cab) {
  cab.press(F.lining,V(1.38,.828,0),'x',1.66,.553,.305,.12,.064);
  cab.press(F.lower,V(1.337,1.056,0),'x',1.613,.227,.283,.083,.053);
  cab.press(F.black,V(1.326,1.152,0),'y',.294,1.532,.085,.115,.035);
  cab.press(F.brushed,V(1.188,1.064,0),'x',1.597,.022,.026,.01,.005);
  if(!cab.fine){
    const rim=line(14,u=>V(0,radius*Math.cos(TAU*u),radius*Math.sin(TAU*u))
      .applyEuler(new Euler(0,0,rake)).add(hub));
    rim.pop();
    cab.tube(F.seal,rim,.019,4,true);
    return;
  }
  cab.press(F.lining,V(1.331,1.21,-.427),'x',.501,.231,.197,.099,.039);
  cab.pipe(F.black,V(1.256,1.115,-.427),hub,.044,12);
  cab.pipe(F.chrome,V(1.124,1.214,-.427),hub,.036,12);
  const incline=new Euler(0,0,CAB.lean);
  const gaugePoint=(x,y,z)=>V(x,y,z).applyEuler(incline).add(dial);
  cab.press(F.black,gaugePoint(-.022,0,0),'x',.446,.198,.054,.089,.021,incline);
  const n=cab.count(31,14);
  for(const [z,r,face] of [[0,.086,F.dial],[-.148,.045,F.fuel],[.147,.045,F.temperature]]){
    const p=gaugePoint(-.062,0,z);
    const torus=line(n,u=>V(0,Math.cos(u*TAU)*r,Math.sin(u*TAU)*r).applyEuler(incline).add(p));
    torus.pop();
    cab.tube(F.chrome,torus,.006,6,true);
    const pin=cab.put(face,p,.5,.5);
    for(let i=0;i<n;i++){
      const a=i*TAU/n;
      cab.put(face,torus[i],.5+.5*Math.sin(a),.5+.5*Math.cos(a));
      cab.index.push(pin,pin+1+(i+1)%n,pin+1+i);
    }
    if(z)cab.pipe(F.needle,gaugePoint(-.067,0,z),gaugePoint(-.067,.028,z+Math.sign(z)*.017),.002,5);
  }
  cab.oval(F.brass,gaugePoint(-.071,0,0),.007,.009,.009,10);
  // Pull knobs, heater grille, glove-box catch and gear lever.
  for(const side of sides) {
    const z=.752*side;
    cab.hoop(F.chrome,V(1.187,1.097,z),'x',.05,.007,21,5);
    cab.disc(F.dark,V(1.184,1.097,z),'x',.047,.012,18);
    for(let j=-2;j<=2;j++){
      const y=1.097+.015*j;
      cab.pipe(F.tin,V(1.172,y,z-.037),V(1.172,y,z+.037),.004,5);
    }
  }
  for(let i=0;i<5;i++){
    const z=-.139+i*.062;
    cab.disc(F.brushed,V(1.182,1.01,z),'x',.018,.042,10);
    cab.disc(F.seal,V(1.152,1.01,z),'x',.022,.033,10);
  }
  cab.press(F.black,V(1.218,1.104,0),'x',.264,.059,.12,.016,.005);
  for(let j=-1;j<=1;j++)cab.pipe(F.brushed,V(1.155,1.104+.014*j,-.119),V(1.155,1.104+.014*j,.119),.0021,5);
  cab.press(F.seal,V(1.19,1.023,.402),'x',.424,.152,.017,.026,.006);
  cab.press(F.lower,V(1.18,1.023,.402),'x',.413,.142,.014,.026,.006);
  cab.press(F.chrome,V(1.163,1.028,.402),'x',.101,.019,.034,.009,.004);
  cab.pipe(F.chrome,V(.959,.545,-.018),V(.739,.972,-.021),.012,7);
  cab.oval(F.black,V(.739,.972,-.021),.044,.049,.044,12);
  cab.press(F.black,V(.904,.574,-.018),'y',.15,.143,.094,.036,.014);
  for(const z of [-.625,-.453,-.314]) {
    cab.pipe(F.iron,V(1.188,.721,z),V(1.093,.617,z),.012,6);
    cab.press(F.black,V(1.085,.617,z),'x',.092,.109,.026,.012,.008,incline);
  }
  // Rear-view mirror and padded sun visors.
  cab.pipe(F.tin,V(1.071,1.956,0),V(1.012,1.829,0),.012,7);
  cab.press(F.black,V(1.011,1.815,0),'x',.242,.073,.038,.027,.015);
  cab.press(F.tin,V(.992,1.815,0),'x',.224,.061,.011,.022,.003);
  for(const side of sides)cab.press(F.felt,V(.929,1.962,.453*side),'y',.149,.483,.038,.047,.012);
}
export function interior(cab,bus) {
  for(const side of sides)seat(cab,.471,side*.427);
  if(bus) {
    seat(cab,-.574,0,true);seat(cab,-1.507,0,true);
    cab.pipe(F.brass,V(-.647,.502,.758),V(-.647,1.946,.758),.022,9);
  } else {
    cab.press(F.iron,V(-.193,.872,0),'x',1.709,.652,.053,.036,.012);
    for(let i=0;i<11;i++){
      const z=(i-5)*.149;
      cab.pipe(F.lining,V(-.194,1.137,z),V(-.194,1.941,z),.011,5);
    }
    cab.pipe(F.lining,V(-.194,1.189,-.829),V(-.194,1.189,.829),.023,6);
    cab.press(F.wood,V(-1.388,.8,.226),'y',.921,.764,.446,.039,.019);
    cab.press(F.strap,V(-1.388,.8,.226),'x',.778,.463,.078,.029,.009);
  }
  cab.press(F.dark,V(-.343,.468,0),'y',3.482,1.589,.052,.073,.015);
  dashboard(cab);
}
export function steeringWheel() {
  const ring=new Stamp(true);
  const cap=V();
  ring.hoop(F.seal,cap,'x',radius,.0178,52,8);
  ring.hoop(F.piping,V(-.015,0,0),'x',radius,.002,48,4);
  for(let i=0;i<3;i++){
    const angle=i*TAU/3;
    const rim=(x,r,da)=>V(x,-r*Math.cos(angle+da),r*Math.sin(angle+da));
    for(const da of [-.052,.052])ring.pipe(F.chrome,rim(-.012,.033,da),rim(0,radius-.007,da),.0052,6);
    ring.tube(F.seal,[rim(-.023,.04,0),rim(-.021,.084,0),rim(-.002,.176,0)],[.022,.015,.012],8);
  }
  ring.turn(F.chrome,cap,'x',[[.056,.019],[.065,-.017],[.061,-.034],[.052,-.043],[0,-.043]],26);
  ring.disc(F.badge,V(-.043,0,0),'x',.048,.01,24);
  ring.hoop(F.brass,V(-.048,0,0),'x',.039,.002,24,6);
  for(let i=-1;i<=1;i++)ring.pipe(F.ivory,V(-.049,.006*i,-.022),V(-.049,.006*i,.022),.0017,5);
  return ring.build();
}
export function speedNeedle() {
  const pointer=new Stamp();
  pointer.pipe(F.needle,V(0,-.011,0),V(0,.069,0),.0039,6,.0016);
  return pointer.build();
}
