import {M,BOTH,Ware,points,shade} from './dining-craft.js';
import {TAU} from './field.js';

// The hook crest is the origin. The body hangs from sloped shoulders. Each
// sleeve has a curved elbow and a rolled cuff independent of the skirt.
export function garment(ink='tag',robe=false,accent='flax',seed=0){
  const b=new Ware(),hem=robe?1.443:.924;
  b.tube(M.metal,'brass',points(12,u=>[.032*Math.cos(u*4.72-.44),-.034+.034*Math.sin(u*4.72-.44),0]),.004,5);
  b.pipe(M.metal,'brass',[0,-.046,0],[0,-.123,0],.004,.004,5);
  b.tube(M.wood,'cedar',[[-.223,-.192,0],[-.066,-.111,0],[.066,-.111,0],[.223,-.192,0]],.014,6);
  const edge=(u,v)=>{
    const a=u*TAU,neck=Math.max(0,1-6*v),belt=Math.exp(-((v-.387)**2)*182);
    const rumple=Math.sin(a*9+1.62*v+seed)+.55*Math.sin(a*5-v*2.141+seed);
    const rx=.225+.066*v*v-.133*neck-.032*belt;
    const rz=.083+.04*v-.033*neck-.036*belt;
    return [Math.sin(a)*(rx+.013*rumple),-.117-(hem-.117)*v+.016*Math.sin(4*a+seed)*v,-Math.cos(a)*(rz+.016*rumple)];
  };
  b.sheet(M.linen,ink,36,14,(u,v)=>{
    const a=u*TAU,fold=Math.sin(9*a+1.62*v+seed);
    return [...edge(u,v),Math.sin(a)-.23*fold,.28*(1-v)**8,-Math.cos(a)-.26*fold,u,v,
      shade(ink,.849+.14*fold+.064*Math.sin(a+seed))];
  });
  b.tube(M.linen,accent,points(36,t=>edge(t,1)),.007,4);
  for(const s of BOTH){
    const arm=t=>[s*(.164+.148*Math.sin(t*1.833)+.014*Math.cos(t*TAU)), -.198-.641*t, -.063*t+.038*Math.sin(Math.PI*t+seed)];
    b.tube(M.linen,ink,points(13,arm),t=>.109-.057*t+.011*Math.sin(t*15.3+seed),10);
    b.tube(M.linen,accent,points(4,u=>arm(.902+.085*u)),.061,10);
    b.tube(M.linen,accent,points(11,t=>[s*.074*(1-t),-.125-.283*t,-.048-.061*Math.sin(t*2.111)]),t=>.017+.009*Math.sin(t*Math.PI),6);
    if(!robe){
      b.box(M.linen,ink,s*.113,-.529,-.104,.114,.099,.018,0,0,-s*.056);
      b.box(M.linen,accent,s*.113,-.484,-.119,.114,.008,.008,0,0,-s*.056);
    }
  }
  if(robe){
    b.loop(M.linen,accent,0,-.628,-.002,.231,.107,.024,22);
    b.puff(M.linen,ink,.023,-.623,-.113,.099,.071,.059,.61,.24,0,.39,8,5);
    for(const s of BOTH)b.tube(M.linen,accent,points(9,t=>[.023+s*.044*t,-.642-(.334+s*.074)*t,-.124-.019*Math.sin(7*t)]),.017,5);
  }else{
    for(let j=0;j<5;j++){
      const y=-.413-.096*j;
      b.oval(M.metal,'brass',0,y,-.115,.017,.017,.012,0,0,0,6);
    }
  }
  return b;
}

// The valance gathers at the rail and relaxes in deeper folds near the hem.
export function curtain(b,x,y,z,w,h,ink,seed=0){
  function cloth(u,v){
    const swing=.031*Math.sin(u*TAU*4.6+v*.39+seed)+.013*Math.sin(u*TAU*8.7-v*.64);
    return [x+w*(u-.5)*(1+.21*v),y-h*v+.017*Math.sin(u*9.358+seed)*v,z+swing*(1+.19*v)];
  }
  b.sheet(M.linen,ink,32,9,(u,v)=>{
    const depth=Math.cos(u*TAU*4.6+v*.39+seed);
    return [...cloth(u,v),depth,.01,-.646,u,v,shade(ink,.891+.169*depth)];
  });
  b.tube(M.linen,'inlay',points(34,u=>cloth(u,.942)),.006,4);
  b.tube(M.linen,'flax',points(34,u=>cloth(u,.967)),.004,4);
}
export function folded(b,x,y,z,ink,n=2){
  for(let j=0;j<n;j++){
    const h=y+j*.057+.029,a=.032*Math.cos(j*4.16);
    b.puff(M.linen,j%2?'tag':ink,x,h,z,.471,.062,.323,.419,a,0,0,12,6);
    b.pipe(M.linen,'brass',[x-.206,h,z-.163+a*.19],[x+.206,h,z-.163-a*.19],.004,.004,6);
  }
  b.shadow(x,y,z,.577,.347,.52,0,.22);
}
export function luggage(b,x,y,z,ink='seam',yaw=0){
  const bag=new Ware();
  bag.slab(M.velvet,ink,0,.097,0,.674,.187,.383,.073,.021);
  bag.slab(M.velvet,ink,0,.213,0,.677,.054,.381,.071,.017);
  bag.welt(M.linen,'cord',0,.189,0,.686,.392,.067,.006);
  for(const s of BOTH) {
    bag.box(M.wood,'hair',s*.211,.244,0,.041,.009,.374);
    bag.box(M.wood,'hair',s*.211,.138,-.196,.041,.204,.011);
    bag.front(M.metal,'brass',s*.211,.151,-.206,.057,.068,.013,.008,.003);
    bag.box(M.paint,'pupil',s*.211,.15,-.216,.01,.025,.006);
    for(const j of BOTH)bag.oval(M.metal,'brass',s*.304,.214,j*.156,.084,.046,.088,0,0,0,7);
  }
  bag.tube(M.velvet,'hide',[[-.086,.133,-.184],[-.079,.133,-.234],[-.042,.143,-.251],[.057,.143,-.251],[.079,.133,-.234],[.084,.133,-.184]],.014,7);
  bag.shadow(0,0,0,.76,.446,.693,0,.18);
  b.place(bag,x,y,z,yaw);
}
