import {M,Ware,BOTH,HALF,points,shade,pull} from './dining-craft.js';
import {ART,plaque} from './dining-print.js';
import {FLOOR,pendant,planter,shell} from './dining-rooms.js';
import {curtain,folded,garment,luggage} from './dining-linen.js';
import {cup,plate} from './dining-dishes.js';
import {TAU} from './field.js';

const BED={head:4.859,axis:3.694,pitch:2.512,z:-4.104};
const LOCKER={x:3.462,z:5.351,w:3.471,d:.821};
const VELVET=['lake','flag','cornflower'];
const aisle=(i)=>BED.z+i*BED.pitch;
export function suiteContacts(h){
  for(const s of BOTH) {
    for(let i=0;i<4;i++) {
      const z=aisle(i);
      h.box('Cloth',s*BED.axis,.318,z,2.191,.623,1.242);
      h.box('DarkWood',s*BED.head,1.614,z,.432,3.218,1.864);
      if(i===3)continue;
      h.box('Oak',s*4.263,.341,aisle(i+.5),.713,.682,.621);
      h.box('Brass',s*4.332,.931,aisle(i+.5),.241,.51,.269);
    }
    h.box('DarkWood',s*LOCKER.x,1.39,LOCKER.z,LOCKER.w,2.782,LOCKER.d);
    h.box('DarkWood',s*5.101,1.66,-.167,.532,3.31,11.641);
  }
  h.box('Leather',-3.183,.386,-5.523,.687,.77,.415,.065);
  h.box('Leather',3.139,.262,2.151,.776,.524,.434);
}

function frame(){
  const b=new Ware();
  b.shadow(0,FLOOR,0,1.686,2.679,.675,0,.173);
  b.slab(M.wood,'hair',0,.176,0,1.058,.302,2.067,.066,.019);
  b.slab(M.wood,'cedar',0,.372,0,1.238,.144,2.182,.061,.016);
  b.welt(M.metal,'brass',0,.341,0,1.239,2.188,.059,.005);
  b.puff(M.linen,'quartz',0,.497,0,1.207,.183,2.143,.319,0,0,0,20,10);
  b.welt(M.linen,'chalk',0,.526,0,1.194,2.127,.071,.008);
  b.front(M.wood,'hide',0,1.601,1.198,1.869,3.231,.384,.319,.031,0,6);
  b.front(M.wood,'cedar',0,1.63,.983,1.768,3.041,.078,.27,.019,0,6);
  b.front(M.velvet,'smoked',0,.969,.916,1.434,.907,.112,.152,.037);
  b.welt(M.linen,'flax',0,.953,.854,1.338,.782,.122,.007,HALF);
  for(let i=-4;i<=4;i++){
    b.front(M.velvet,'lake',i*.139,1.004,.841,.141,.646,.082,.054,.019);
    b.oval(M.metal,'inlay',i*.139,1.109,.794,.022,.022,.014,0,0,0,5);
  }
  b.front(M.metal,'bronze',0,2.274,.911,1.374,1.315,.091,.251,.032,0,5);
  b.front(M.pane,'mist',0,2.273,.859,1.237,1.207,.041,.211,.014,0,5);
  for(let i=-4;i<=4;i++){
    b.box(M.wood,'honey',0,2.279+i*.116,.821,1.216,.032,.059,.33);
  }
  b.pipe(M.metal,'brass',[-.862,2.968,.738],[.862,2.968,.738],.018,.018,7);
  for(const s of BOTH){
    curtain(b,s*.646,2.955,.707,.348,1.586,'patina',s);
    b.box(M.metal,'bronze',s*.781,1.386,.852,.044,2.562,.091);
    b.drum(M.metal,'brass',s*.811,2.958,.741,.034,.074,.037,8);
  }
  return b;
}
function linens(seed){
  const b=new Ware(),ink=VELVET[seed];
  // A seam-normal displacement follows a sagging fabric sheet. A turned
  // hem rolls down both sides and over the foot, all the way to the valance.
  const surface=(u,v)=>{
    const depth=2*u-1,edge=Math.abs(depth);
    const swell=Math.sin(v*Math.PI);
    const fold=Math.sin(8*u+17*v+seed)*Math.cos(18*u-6*v+seed);
    const rumple=.009*Math.sin(v*49+u*4)*edge+.018*fold+.012*Math.cos(16*v+9*u+seed);
    const x=.658*depth+.005*Math.sin(v*19+seed);
    const z=-1.136+1.592*v+.026*Math.cos(u*11.6+seed)*v;
    const y=.631+.031*swell+rumple-.301*edge**24-.234*(1-v)**26;
    return [x,y,z];
  };
  b.sheet(M.quilt,ink,30,25,(u,v)=>{
    const [x,y,z]=surface(u,v);
    const eps=.001;
    const a=surface(u+eps,v),c=surface(u,v+eps);
    const nx=-(a[1]-y)/(a[0]-x),nz=-(c[1]-y)/(c[2]-z);
    const k=1/Math.hypot(nx,1,nz);
    return [x,y,z,nx*k,k,nz*k,u,v,shade(ink,.905+.083*Math.sin(12*v+seed))];
  });
  for(const v of [.012,.985])b.tube(M.linen,'flax',points(30,u=>surface(u,v)),.008,5);
  for(const u of [.003,.997])b.tube(M.linen,'flax',points(27,v=>surface(u,v)),.008,5);
  // Turn-back of the sheet and two pillows nested against the bolster.
  b.sheet(M.linen,'facade',26,4,(u,v)=>{
    const [x,y,z]=surface(u,.883+.113*v);
    return [x,y+.021+.015*Math.sin(v*Math.PI),z,(u*2-1)**13,.73,0,u,v];
  });
  b.tube(M.linen,ink,points(24,u=>{
    const [x,y,z]=surface(u,.89);return [x,y+.027,z];
  }),.006,4);
  b.puff(M.linen,'tag',.009,.671,.621,.977,.216,.414,.539,(seed-1)*.061,-.196);
  b.puff(M.linen,'quartz',-.062,.793,.614,.739,.174,.381,.573,.093*(seed-1),-.213,-.031);
  b.welt(M.linen,'chalk',-.062,.794,.617,.687,.333,.111,.004,-.213,.092*(seed-1));
  b.puff(M.velvet,ink,.23,.863,.396,.289,.286,.135,.575,-.177,-.233,.21,11,7);
  return b;
}

function nightstand(){
  const b=new Ware();
  b.shadow(0,FLOOR,0,.871,.836,.69,0,.216);
  b.slab(M.wood,'seam',0,.342,0,.606,.644,.701,.058,.012);
  b.slab(M.stone,'tag',0,.666,0,.644,.049,.744,.059,.009);
  for(let i=0;i<3;i++){
    const y=.158+i*.192;
    b.front(M.wood,'cedar',0,y,-.355,.541,.169,.049,.028);
    pull(b,0,y,-.382,.158);
  }
  const x=.008,z=.115;
  b.lathe(M.metal,'bronze',x,.691,z,[[0,0],[.119,.004],[.102,.023],[.042,.049],[.014,.081],[.013,.289],[.059,.301]],14);
  b.lathe(M.shade,'flax',x,.691,z,[[.151,.227],[.144,.259],[.101,.454],[.089,.472]],32);
  b.oval(M.globe,'noon',x,.937,z,.249,.081,.249);
  for(const [h,r] of [[.228,.151],[.465,.094]])b.loop(M.metal,'brass',x,.691+h,z,r,r,.007,19);
  b.shadow(x,.691,z,.302,.302,.484);
  return b;
}
function nightReading(b,s,i,z){
  const desk=new Ware();
  if((i+s+2)%3===0){
    plate(desk,0,.691,-.17,.09);
    cup(desk,0,.703,-.171,false,'lake');
  }else if(i===0){
    desk.drum(M.metal,'brass',.014,.746,-.182,.053,.108,.059,12);
    desk.tube(M.metal,'inlay',points(12,t=>[.088+.044*Math.sin(t*TAU),.698,-.201+.058*Math.cos(t*TAU)]),.002,4);
  }else {
    desk.slab(M.velvet,'signal',-.018,.711,-.153,.276,.039,.204,.013,.004,.091);
    desk.slab(M.linen,'tag',-.018,.717,-.153,.271,.018,.196,.011,.004,.091);
    desk.shadow(-.018,.691,-.153,.314,.223,.604,.091,.19);
    for(const j of BOTH)desk.loop(M.metal,'brass',j*.029,.736,-.148,.024,.021,.0024,13,.036,0,4);
    desk.pipe(M.metal,'brass',[-.048,.739,-.148],[.043,.743,-.117],.002,.002,5);
  }
  b.place(desk,s*4.263,0,z,s*HALF);
}

function lockerNumber(b,x,number){
  // Brass stamp on the cabinet's cream ticket, read from the door side.
  const segments=[[0,2],[1,1],[1,-1],[0,-2],[-1,-1],[-1,1],[0,0]];
  const digits=['012345','12','01346','01236','1256'];
  for(const [j,digit] of [0,number].entries()){
    for(const mark of digits[digit]){
      const [dx,dy]=segments[Number(mark)];
      b.box(M.paint,'hair',x+(1-2*j)*.028-.013*dx,2.141+.013*dy,4.808,
        dx?.005:.029,dx?.029:.005,.004);
    }
  }
}

function wardrobe(room,s) {
  const b=new Ware();
  const {w,d,x,z}=LOCKER,centre=x*s;
  b.shadow(centre,FLOOR,z,w+.428,d+.531,.672,0,.032);
  b.front(M.wood,'hide',centre,1.39,5.738,w,2.771,.132,.099,.016);
  b.front(M.linen,'smoked',centre,1.379,5.645,w-.174,2.582,.077,.063,.014);
  for(let i=0;i<=3;i++){
    const dx=centre+(i-1.5)*1.109;
    b.slab(M.wood,'cedar',dx,1.357,z,.09,2.636,d,.012,.007);
  }
  for(const y of [.107,.583,2.238,2.688]){
    b.slab(M.wood,'cedar',centre,y,z,w,.099,d,.038,.008);
    b.box(M.metal,'inlay',centre,y,z-.416,w-.106,.012,.013);
  }
  const open=s>0?-1:0;
  const clothes=['lake','flag','cornflower','tag'];
  for(let i=-1;i<=1;i++){
    const dx=centre+i*1.109;
    if(i!==open) {
      b.front(M.wood,'seam',dx,1.384,4.936,.991,2.428,.082,.056,.018);
      b.front(M.paint,'smoked',dx,1.437,4.891,.891,2.178,.041,.088);
      b.front(M.etch,'lake',dx,1.436,4.857,.789,2.071,.037,.092);
      b.front(M.metal,'brass',dx,2.141,4.834,.258,.112,.019,.024);
      b.front(M.linen,'tag',dx,2.141,4.819,.213,.081,.017,.024);
      lockerNumber(b,dx,(s>0?1:3)+(i>0?0:1));
      const sx=dx+(i>open?-.314:.314);
      b.drum(M.metal,'inlay',sx,1.257,4.749,.018,.381,.018,8);
      for(const y of [1.093,1.426])b.pipe(M.metal,'brass',[sx,y,4.746],[sx,y,4.839],.019,.016,7);
      continue;
    }
    b.pipe(M.metal,'bronze',[dx-.534,2.074,5.307],[dx+.534,2.074,5.307],.018,.018,9);
    b.box(M.light,'noon',dx,2.166,5.053,.978,.023,.041);
    for(let j=0;j<4;j++){
      const coat=garment(clothes[(j+s+2)%4],false,j%2?'flax':'silver',j);
      b.place(coat,dx+(j-1.5)*.209,2.093,5.306,1.061,.953);
    }
    folded(b,dx-.193,.635,5.282,s<0?'lake':'flag',4);
    folded(b,dx+.222,.635,5.286,'quartz',3);
    luggage(b,dx,.162,5.314,'seam');
    luggage(b,dx,2.286,5.247,'hide');
  }
  room.batch('Linen cabinet '+s,b,[[0,0,0]]);
}
function sideScreen(b,s) {
  b.box(M.wood,'hide',s*5.104,1.617,-.057,.513,3.231,11.745);
  b.box(M.metal,'bronze',s*4.831,3.181,-.067,.075,.038,11.73);
  for(let i=0;i<3;i++){
    const z=aisle(i+.5);
    b.front(M.metal,'brass',s*4.823,1.945,z,.524,.756,.066,.094,.007,-s*HALF);
    plaque(b,ART.fern,s*4.786,1.945,z,.459,.642,-s*HALF);
  }
  const wallX=s*3.709;
  b.front(M.wood,'hide',wallX,2.112,-5.94,1.671,1.391,.051,.13);
  plaque(b,s>0?ART.fern:ART.news,wallX,2.105,-5.898,1.497,1.24,0);
}
function clock(b) {
  b.front(M.wood,'hide',0,3.381,5.728,3.441,.416,.216,.09);
  b.front(M.paint,'lake',0,3.349,5.612,3.269,.251,.039,.087);
  b.pipe(M.metal,'brass',[0,3.554,5.711],[0,3.554,5.56],.458,.449,32);
  b.sheet(M.print+ART.clock,'facade',36,1,(u,v)=>{
    const x=Math.cos(u*TAU)*v,y=Math.sin(u*TAU)*v;
    return [-.404*x,3.554+.404*y,5.553,0,0,-1,.5+.5*x,.5+.5*y];
  });
  for(const s of BOTH)for(let i=0;i<3;i++){
    b.box(M.metal,'brass',s*.966,3.413-.064*i,5.581,.857-.071*i,.017,.012);
  }
}
export function suite(room) {
  const {b}=room;
  shell(b,'suite',5.379);
  // Inlaid runner, flat enough to preserve the surveyed floor for feet.
  b.slab(M.linen,'signal',0,.008,-.084,2.351,.007,11.412,.083,.003);
  b.sheet(M.runner,'lake',1,1,(u,v)=>[(u-.5)*2.24,.013,-5.713+11.247*v,0,1,0,u,v]);
  for(const s of BOTH)for(const x of [1.089,1.126])b.box(M.linen,'flax',s*x,.014,-.093,.013,.003,11.325);
  const beds=[],blankets=[[],[],[]],stands=[];
  for(const s of BOTH){
    sideScreen(b,s);wardrobe(room,s);
    for(let i=0;i<4;i++){
      const z=aisle(i);
      const pose=[s*BED.axis,0,z,s*HALF];
      beds.push(pose);blankets[(i+s+2)%3].push(pose);
      if(i<3) {
        const mid=aisle(i+.5);
        stands.push([s*4.263,0,mid,s*HALF]);
        nightReading(b,s,i,mid);
      }
    }
  }
  room.batch('Cabin alcoves',frame(),beds);
  room.batch('Reading tables',nightstand(),stands);
  for(const [seed,placements] of blankets.entries())room.batch('Coverlets '+seed,linens(seed),placements);
  room.batch('Suspended lamps',pendant('seam',.328,3.032),[-3.923,.132,3.932].map(z=>[0,0,z]));
  clock(b);
  const hand=new Ware();
  hand.box(M.second,'flag',0,.147,0,.011,.416,.017);
  room.batch('Suite clock',hand,[[0,3.554,5.544]]);
  for(const [x,z,yaw] of [[-3.183,-5.523,.065],[3.139,2.151,.085]]){
    luggage(b,x,FLOOR,z,'hide',yaw);luggage(b,x,.244,z,'seam',yaw);
  }
  folded(b,-3.183,.484,-5.522,'patina',3);
  const casePlant=planter(113,true);
  b.place(casePlant,-3.183,.657,-5.523,.318);
}
