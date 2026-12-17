import {TAU,mulberry32,mix} from './field.js';
import {Shop,V,sides,line,ink,part,pose,salon} from './broadcast-kit.js';
import {plate} from './broadcast-print.js';

const circle=(a,r,y)=>V(r*Math.cos(a),y,r*Math.sin(a));
function banquette(){
  // Upholstered channel back and six demountable cushions follow the same
  // centre line as the old loose chairs, leaving a gap at each open end.
  const body=new Shop(false);
  function sweep(surface,profile,start=-salon.arc,end=salon.arc,segments=42) {
    const traces=profile.map(([r,h])=>line(segments,t=>circle(mix(start,end,t),r,h)));
    body.strip(surface,traces,false);
    for(const i of [0,segments])body.cap(surface,traces.map(trace=>trace[i]));
  }
  sweep(ink.walnut,[[2.017,0],[1.987,.028],[1.96,.271],[2.009,.327],[2.831,.327],[2.869,.208],[2.843,0]]);
  sweep(ink.brass,[[1.981,.063],[1.971,.079],[1.971,.11],[1.985,.12]]);
  sweep(ink.gold,[[2.865,.143],[2.873,.151],[2.873,.178],[2.86,.185]]);
  sweep(ink.leather,[[2.598,.273],[2.639,.337],[2.672,.981],[2.699,1.053],[2.783,1.078],
    [2.86,1.045],[2.902,.951],[2.89,.36],[2.848,.257]]);
  const back=(u,v)=>{
    const a=salon.arc*(u*2-1);
    const roll=Math.sin(Math.PI*v)**.58;
    const welt=Math.abs(Math.sin(u*Math.PI*28))**.44;
    return circle(a,2.651+.04*v-(.107+.055*welt)*roll,.351+.69*v);
  };
  body.sheet(ink.honey,140,7,back,(u,v)=>.58+.33*Math.abs(Math.sin(u*Math.PI*28))**.38+.09*v);
  for(const [radius,y,shade] of [[2.688,1.042,ink.linen],[2.887,.963,ink.brass],[2.89,.331,ink.walnut]])
    body.tube(shade,line(53,t=>circle(salon.arc*(2*t-1),radius,y)),.013,5);
  for(let j=0;j<6;j++) {
    const a=salon.arc*(j/3-1)+.005,b=a+salon.arc/3-.01;
    sweep(ink.honey,[[2.685,.316],[2.002,.314],[1.915,.34],[1.899,.417],[1.936,.474],
      [2.138,.507],[2.398,.498],[2.593,.469],[2.677,.397]],a,b,9);
    body.tube(ink.leather,line(9,u=>circle(mix(a,b,u),1.901,.425)),.011,5);
    for(const angle of [a+.007,b-.007])body.tube(ink.walnut,
      [circle(angle,2.865,.296),circle(angle,2.896,.448),circle(angle,2.91,.921),
        circle(angle,2.875,1.018),circle(angle,2.786,1.078)],.006,5);
  }
  for(const [i,a] of [-.942,-.641,.713,.97].entries()){
    const at=circle(a,2.347,.716);
    body.place(pose(at.x,at.y,at.z,-a-Math.PI*.5,i%2?.309:.436,(i%2?1:-1)*.172),()=>{
      const fabric=[ink.teal,ink.linen,ink.garnet,ink.teal][i];
      const seam=(u,v,side)=>{
        const x=2*u-1,y=2*v-1;
        const puff=Math.max(0,(1-x**4)*(1-y**4))**.48;
        const tuft=.05*Math.exp(-13*(x*x+y*y));
        return V(.288*x*(1-.143*y**4),.258*y*(1-.15*x**4),side*(.008+.127*puff-tuft));
      };
      for(const face of sides)body.sheet(fabric,9,8,(u,v)=>seam(u,v,face));
      for(const edge of [0,1])for(const up of [true,false]){
        body.tube(fabric,line(9,t=>seam(up?edge:t,up?t:edge,0)),.009,4);
      }
      body.oval(ink.brass,V(0,0,.095),.019,.019,.011,8);
    });
  }
  return body;
}

function teaTable(batch) {
  batch.hoop(ink.brass,V(0,.462,0),'y',1.099,.018,48,5);
  // Two programme copies, a loose pressing and coffee for the engineer.
  for(let j=0;j<2;j++){
    const y=.497+j*.025;
    batch.place(pose(.234,y,-.176,-.137-.26*j),()=>{
      batch.press(ink.teal,V(),'y',.417,.491,.017,.013);
      batch.print(ink.instrument,plate.albums[j],V(0,.009,0),.41,.485,Math.PI,-Math.PI*.5);
    });
  }
  batch.disc(ink.void,V(.439,.533,.012),'y',.184,.008,30);
  batch.disc(ink.red,V(.439,.539,.012),'y',.054,.006,24);
  const cup=V(-.408,.489,-.184);
  batch.turn(ink.cream,cup,'y',[[0,.002],[.117,.002],[.15,.024],[.107,.016],[.05,.018],
    [.036,.032],[.083,.069],[.09,.142],[.081,.143],[.073,.066]],24);
  batch.hoop(ink.gold,cup.clone().add(V(0,.139,0)),'y',.085,.004,21,5);
  batch.disc(ink.darkWood,cup.clone().add(V(0,.121,0)),'y',.081,.004,24);
  batch.tube(ink.cream,line(10,t=>cup.clone().add(V(-.076-.063*Math.sin(Math.PI*t),
    .095+.036*Math.cos(Math.PI*t),0))),.01,6);
  // A cut-glass carafe, modelled with real shoulders and a stopper.
  const pot=V(-.169,.489,.287);
  batch.turn(ink.blue,pot,'y',[[.091,.001],[.146,.016],[.166,.081],[.166,.192],
    [.153,.236],[.068,.321],[.062,.453],[.082,.477],[.077,.496],[0,.496]],24);
  batch.disc(ink.brass,pot.clone().add(V(0,.453,0)),'y',.077,.022,19);
  batch.oval(ink.gold,pot.clone().add(V(0,.53,0)),.051,.041,.051,12);
}

function library(batch,side,rand){
  const mid=side*7.241;
  const colours=['cord','jewel','flag','bronze','chalk','smoked','poppy','slate','honey','hair','inlet','lilac'].map(k=>part(k));
  const pick=()=>colours[Math.floor(rand()*colours.length)];
  for(let row=0;row<5;row++){
    const y=.344+.697*row;
    for(let bay=-1;bay<=1;bay++){
      const x=mid+bay*.866;
      if((row+bay+side)%3===0) {
        batch.press(ink.walnut,V(x,y+.261,11.585),'z',.789,.52,.295,.014);
        batch.print(ink.instrument,plate.albums[(2*row+bay+6)%3],V(x,y+.279,11.426),.419,.53);
        for(const hand of sides)batch.pipe(ink.brass,V(x+.354*hand,y+.062,11.42),V(x+.354*hand,y+.454,11.42),.012,5);
        continue;
      }
      let left=-.408;
      while(left<.384){
        const width=.024+rand()*.051;
        const height=.383+.121*rand(),z=11.409+rand()*.092;
        const slope=left<-.24?.046:0;
        const point=(u,v)=>V(x+left+(width-.004)*u+slope*v,y+v*height,z);
        const shade=pick();
        batch.sheet(shade,1,1,point);
        batch.strip(shade,[[point(1,0),point(1,1)],[point(1,0).add(V(0,0,.178)),point(1,1).add(V(0,0,.178))]],false);
        batch.sheet(rand()<.31?ink.red:ink.cream,1,1,(u,v)=>point(u*.813+.093,.127+.061*v).add(V(0,0,-.002)));
        left+=width;
      }
    }
  }
}

function soundWall(batch) {
  const rand=mulberry32(16540);
  for(const side of sides)library(batch,side,rand);
  for(let i=0;i<3;i++){
    const x=(i-1)*2.183;
    batch.press(ink.walnut,V(x,3.541,12.329),'z',1.936,2.551,.172,.032,.012);
    batch.press(ink.gold,V(x,3.541,12.239),'z',1.847,2.452,.028,.014);
    batch.print(ink.instrument,plate.albums[i],V(x,3.541,12.221),1.79,2.387);
    batch.pipe(ink.aged,V(x,4.988,12.446),V(x,4.988,11.941),.026,6);
    batch.pipe(ink.brass,V(x-.551,4.937,11.932),V(x+.551,4.937,11.932),.061,10);
    batch.pipe(ink.pearl,V(x-.493,4.878,11.932),V(x+.493,4.878,11.932),.021,7);
  }
  for(const side of sides)for(let i=0;i<11;i++){
    const x=side*(3.61+.179*i);
    const height=3.732+.389*Math.sin(.49*i);
    batch.pipe(ink.walnut,V(x,1.051,12.329),V(x,1.051+height,12.329),.056,7);
    if(i%2===0)batch.pipe(ink.brass,V(x,1.08,12.268),V(x,1.016+height,12.268),.011,5);
  }
}

export function listeningRoom(set) {
  const {x,z,rug}=salon;
  const room=new Shop(false);
  const group=set.salon;
  const benches=[];
  for(const side of sides){
    benches.push(pose(x,rug,z,side<0?Math.PI:0));
    for(let j=0;j<10;j++) {
      const a=salon.arc*(j/4.5-1);
      const foot=circle(a,2.377,0);
      set.shadow(x+side*foot.x,.033,z+foot.z,.849,.756,.54);
    }
  }
  set.shadow(x,.034,z,1.493,1.554,.47);
  room.face(ink.rug,V(x,.031,z),'y',3.916,0,108);
  room.place(pose(x,0,z),()=>teaTable(room));
  room.place(pose(x,0,0),()=>soundWall(room));
  set.copies('Saddle leather · listening bays',banquette(),benches,41,group);
  set.mesh('Record library and parlour',room,46,group);
}
