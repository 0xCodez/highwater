// A clockwork heron in the original circular garden. The two wings have a
// common cam phase at separate shoulder bearings. Feathers are curved vanes
// with raised shafts, decreasing overlap from the wrist to the primaries.
import {Group} from 'three';
import {TAU,mulberry32} from './field.js';
import {M,Bench,polar,SIDES} from './stacks-joinery.js';

const BIRD={turn:-.817,cam:5.42,lift:.123,shoulder:2.129};
const metals=['bronze','inlay','honey','brass'];
const verdigris=['patina','smoked','lake','enamel'];

function feather(g,from,to,width,key,camber,twist=0) {
  const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2];
  const len=Math.hypot(dy,dz)||1;
  const point=(u,v)=>{
    const arch=Math.sin(Math.PI*v),s=(u-.5)*width*arch**.61*(1-.466*v);
    const rib=.019*(1-Math.abs(2*u-1))*arch;
    return [from[0]+dx*v+s+camber*arch,from[1]+dy*v+twist*s*dz/len+rib,from[2]+dz*v-twist*s*dy/len,
      .61+.36*v+.15*Math.sin(u*Math.PI)];
  };
  g.patch(key,M.gilt,4,9,point);
  g.tube(key==='bronze'?'inlay':'brass',8,t=>point(.5,t*.927),t=>(1-t)*.012+.003,M.gilt,4);
}
function pinion(side,material,group) {
  const g=new Bench();
  const wrist=t=>[-.313*Math.sin(t*Math.PI)+.239*t,.494*t+.748*Math.sin(t*1.922),side*(t*1.271)];
  g.tube('bronze',22,wrist,t=>.123-.081*t,M.gilt,9);
  // The broad secondaries grow along the forearm, with the underwing
  // coverts above them. The last eight vanes fan from the wrist.
  for(let j=0;j<12;j++) {
    const t=.067+j*.071,root=wrist(t);
    feather(g,root,[root[0]+.88-.328*t,root[1]-.175+.191*t,root[2]+side*(.129+.455*t)],
      .423,verdigris[j%4],.122,.51*side);
  }
  for(let j=0;j<9;j++) {
    const phase=(j/8)*1.83-.57;
    const end=wrist(.915+j*.01);
    const length=.801+.219*Math.sin(Math.PI*j/8);
    feather(g,end,[end[0]+length*Math.sin(phase),end[1]+length*(.12+.539*Math.cos(phase))-.18*j/8,
      end[2]+side*(.14+length*.544*Math.cos(phase))],.394,metals[j%4],-.129,.73*side);
  }
  for(let j=0;j<12;j++) {
    const t=j/12,root=wrist(t);root[1]+=.038;
    feather(g,root,[root[0]+.433,root[1]+.055,root[2]+side*.334],.336,j%2?'inlay':'bronze',.013,.691*side);
  }
  g.bead('inlay',0,0,0,.169,.169,.119,M.gilt,16,9);
  const mesh=g.build(group,material,'Heron · articulated pinion');
  mesh.position.set(.031,BIRD.shoulder,side*.163);mesh.userData.sweep=.364;
  return mesh;
}
function body(g) {
  // A bent hock and three long toes standing on the cast lotus boss.
  for(const s of SIDES) {
    const feet=[.17*s,.944,s*.104],heel=[.217+.16*s,1.383,s*.081],hip=[.091*s,1.907,s*.071];
    g.rod('bronze',hip,heel,t=>.063-.038*t,M.gilt,9);
    g.rod('inlay',heel,feet,.023,M.gilt,10);
    g.bead('tarnish',...heel,.047,.069,.041);
    for(let j=-1;j<=1;j++)g.rod('brass',feet,[feet[0]-.17,.932,feet[2]+.084*j],t=>.025-.021*t);
    for(let k=0;k<4;k++)g.ring('honey',feet[0]+.013*k,.98+.03*k,feet[2],.027,.006,M.gilt,8);
  }
  g.bead('patina',.022,2.019,0,.617,.293,.287,M.gilt,29,16);
  g.bead('brass',-.329,2.047,0,.322,.27,.252,M.gilt,19,12);
  for(let j=-3;j<=3;j++)
    feather(g,[.233,2.056,.064*j],[.964-Math.abs(j)*.071,1.852+.007*j,.084*j],.281,j%2?'smoked':'bronze',.023,.76);
  // Cubic Hermite interpolation keeps the throat smooth at the two bends.
  const knots=[[-.334,2.001,.201],[-.61,2.241,.164],[-.477,2.542,.113],[-.487,2.862,.084],
    [-.702,3.061,.076],[-.894,3.061,.069]];
  const neck=(t,i)=>{
    const at=t*(knots.length-1),k=Math.min(knots.length-2,Math.floor(at)),v=at-k;
    const a=knots[Math.max(k-1,0)][i],b=knots[k][i],c=knots[k+1][i],d=knots[Math.min(k+2,knots.length-1)][i];
    return b+.5*v*((c-a)+v*((2*a-5*b+4*c-d)+v*(3*(b-c)+d-a)));
  };
  g.tube('inlay',39,t=>[neck(t,0),neck(t,1),0],t=>neck(t,2),M.gilt,14);
  for(const s of SIDES)g.tube('bronze',31,t=>[neck(t,0)+.013,neck(t,1),s*neck(t,2)],.009);
  g.bead('inlay',-.923,3.067,0,.203,.123,.117,M.gilt,23,13);
  g.bead('smoked',-.878,3.147,0,.173,.058,.103,M.gilt,19,8);
  for(const s of SIDES) {
    g.tube('lake',15,t=>[-.904+.564*t,3.159+.127*Math.sin(t*2.679)-.051*t,.053*s],t=>.027*(1-t)+.002,M.gilt);
    g.bead('hair',-.991,3.117,s*.094,.063,.045,.021);
    g.bead('pollen',-.991,3.117,s*.119,.026,.025,.012,M.light);
    g.bead('pupil',-.993,3.117,s*.13,.012,.014,.008,M.enamel);
  }
  for(const side of SIDES) {
    g.rod(side<0?'bronze':'inlay',[-1.053,3.062+side*.034,0],[-1.636,2.964,0],t=>.043*(1-t)+.001,M.gilt,6);
  }
  g.rod('hair',[-1.141,3.044,-.031],[-1.637,2.964,0],t=>.006*(1-t),M.wood,5);
}
function basin(g) {
  const random=mulberry32(33863);
  g.lathe('smoked',0,0,0,[[2.312,.004],[2.346,.083],[2.337,.147],[2.281,.204],[2.29,.355],
    [2.361,.419],[2.353,.522],[2.286,.581],[2.186,.581],[2.183,.509]],M.stone,67);
  g.lathe('lake',0,0,0,[[2.186,.537],[.0001,.537]],M.pool,67);
  for(const [r,y] of [[2.341,.098],[2.317,.178],[2.319,.382],[2.353,.498],[2.201,.585]])g.ring('bronze',0,y,0,r,.018,M.gilt,68);
  for(let i=0;i<48;i++) {
    const a=TAU*i/48;
    g.tube('brass',9,t=>polar(a+t*TAU/48,2.318,.277+.062*Math.sin(t*TAU)),.008,M.gilt,4);
    g.bead('inlay',...polar(a,2.316,.277),.017,.031,.017,M.gilt,7,4);
  }
  g.lathe('bronze',0,0,0,[[.465,.541],[.441,.639],[.24,.696],[.32,.791],[.384,.867],
    [.366,.94],[.001,.94]],M.gilt,29);
  for(const r of [.641,.701,.961])g.ring('riverEye',0,.542,0,r,.006,M.enamel,42,.954);
  for(let i=0;i<31;i++){
    const a=i*2.3999,r=1.273+.576*random();
    const [x,,z]=polar(a,r);
    const width=.135+random()*.109;
    g.patch(i%2?'lake':'larch',M.enamel,13,2,(u,v)=>[
      x+width*v*Math.cos(u*5.79+a),.545+.016*v*v+.012*Math.sin(11*u)*v,z+width*v*Math.sin(u*5.79+a)]);
    if(i%3!==0)continue;
    for(let k=0;k<11;k++) {
      const theta=a+TAU*k/11;
      g.patch(k%2?'noon':'jewel',M.porcelain,3,5,(u,v)=>{
        const s=(u-.5)*.077*Math.sin(v*Math.PI),len=.125*v;
        return [x+len*Math.cos(theta)+s*Math.sin(theta),.552+.122*v*v+Math.abs(s),
          z+len*Math.sin(theta)-s*Math.cos(theta)];
      });
    }
    g.bead('pollen',x,.603,z,.049,.063,.049,M.light);
  }
  for(let j=0;j<19;j++){
    const theta=(j+.329)*TAU/19;
    const [x,,z]=polar(theta,1.978);
    for(let i=0;i<7;i++){
      const a=i*2.4,reach=.164+.294*random(),height=.276+.466*random();
      g.patch(['pine','willow','larch','moss'][i%4],M.linen,2,7,(u,v)=>{
        const w=(u-.5)*.111*Math.sin(v*Math.PI)**.568,t=reach*v*v;
        return [x+t*Math.cos(a)+w*Math.sin(a),.51+height*(.68*v+.39*Math.sin(v*3.409))+Math.abs(w),
          z+t*Math.sin(a)-w*Math.cos(a),.63+.39*v+.12*Math.sin(Math.PI*u)];
      });
    }
  }
}
export function heron(group,material) {
  const sculpture=new Group();sculpture.name='The Alder heron';sculpture.rotation.y=BIRD.turn;group.add(sculpture);
  const fountain=new Bench(4.86),bird=new Bench(8.33);
  basin(fountain);body(bird);
  fountain.build(group,material,'Lily basin');
  bird.build(sculpture,material,'Heron · chased bronze and enamel');
  const wings=SIDES.map(side=>pinion(side,material,sculpture));
  return t=>{
    const angle=TAU*t/BIRD.cam;
    const spread=BIRD.lift*(Math.sin(angle)+.109*Math.sin(2*angle+.46));
    wings[0].rotation.x=spread;wings[1].rotation.x=-spread;
  };
}
