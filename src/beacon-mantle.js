import {Bench,V,angles,line,paints as m,part,polar,sides} from './beacon-craft.js';
import {clamp,mix,TAU} from './field.js';

const bays=angles(5,-.15*TAU);
const table=part('lake',.268,.285,7);
const lantern=part('wax',.319,.146,8);

// Follow the actual pressed skin on both sides of each of the five sails.
// The packed asset has two matching 21 by 24 grids and two folded edges.
// Never duplicate or alter its surfaces, walk tests, player path or supports.
function skin(shell,outside) {
  const column=21,panels=23,start=outside?548:0;
  const sign=outside?1:-1;
  return function vertex(s,t,depth=.031) {
    const u=clamp(.5+s*.5)*20,v=clamp(t)*panels;
    const i=Math.min(19,Math.floor(u)),j=Math.min(22,Math.floor(v));
    const index=(start+i+j*column)*3,stride=column*3;
    const component=k=>mix(
      mix(shell[index+k],shell[index+k+3],u-i),
      mix(shell[index+k+stride],shell[index+k+stride+3],u-i),v-j);
    return V(component(0)+sign*depth,component(1)+sign*depth*(1-t)**3,component(2));
  };
}

function relief(w,face,outside) {
  function spline(surface,edge,gauge,n=17) {
    w.tube(surface,line(n,v=>face(...edge(v))),gauge,5);
  }
  function ribbon(surface,lo,hi,mark,width,depth) {
    w.sheet(surface,2,17,(s,v)=>face(mark(v)+width(v)*(2*s-1),mix(lo,hi,v),depth));
  }
  const stops=outside?.76:.84;
  if(!w.fine){
    ribbon(m.teal,.061,.915,()=>0,v=>.136*(1-v)+.021,.045);
    spline(m.edge,v=>[0,.097+.839*v,.077],.047,12);
    for(const side of sides)spline(m.gold,v=>[side*(.779*(1-v)**2+.104),.057+stops*v,.051],.051,12);
    return;
  }
  const enamel=outside?m.teal:m.oxide;
  const point=v=>.136*(1-v)*Math.sin(Math.PI*v)**.46+.023;
  // Centre motif: a spear of bottle-green porcelain in a gold mount.
  ribbon(m.gold,.054,.979,()=>0,v=>point(v)+.027,.038);
  ribbon(enamel,.064,.953,()=>0,point,.062);
  spline(m.edge,v=>[0,.097+.839*v,.089],.027);
  for(const side of sides) {
    const tip=v=>side*(.633*(1-v)**2+.094+.168*Math.sin(Math.PI*v));
    ribbon(m.gold,.061,stops,tip,v=>.018+.038*Math.sin(Math.PI*v),.046);
    spline(m.brass,v=>[side*(.907-.044*Math.sin(v*Math.PI)),.046+.83*v,.046],.032);
    spline(m.edge,v=>[side*.986,.039+.902*v,.053],.026);
    if(!outside){
      // Fine struts continue the pattern of the twenty descending chimes.
      for(let i=0;i<3;i++)spline(i===2?m.band:m.gold,v=>[
        side*(.416+.142*i+.041*Math.sin(v*Math.PI)),
        .035+(.452+.117*i)*v,.044],.012,13);
    }
    for(let i=0;i<3;i++) {
      const base=.052+i*.032;
      const length=.181+i*.045;
      spline(i===2?m.band:m.gold,v=>[side*(.167+.748*v),base+length*v**1.82,.065],.023,9);
    }
  }
  const stud=face(0,.181,.119);
  w.oval(m.bronze,stud,.092,.251,.186,12);
  stud.x+=outside?.044:-.044;
  w.oval(m.lamp,stud,.081,.205,.128,10);
}

// Broad flat covers over the existing supply compartments. Narrow
// pinstriping, rolled front lips and inset sun fans wrap the corners.
function lids(w) {
  const top=1.819; // The original lid stands 91 mm above its concrete base.
  for(const side of sides) {
    const mid=1.683*side;
    w.block(m.teal,8.193,top,mid,2.397,.011,2.695);
    if(!w.fine){
      const medallion=V(8.197,top+.023,mid);
      w.hoop(m.brass,medallion,'y',.928,.031,20,4);
      w.disc(m.gold,medallion,'y',.316,.019,12);
      continue;
    }
    w.rim(m.gold,8.193,top+.015,mid,2.341,2.633,.093,.024,'y',3);
    w.block(m.ink,9.427,1.612,mid,.051,.176,2.713);
    for(const height of [1.55,1.699])w.block(m.band,9.459,height,mid,.029,.028,2.692);
    for(const offset of [-1.241,-.606,0,.606,1.241]) {
      w.block(m.brass,9.445,.98,mid+offset,.033,.859,.056);
      w.disc(m.band,V(9.481,1.629,mid+offset),'x',.044,.026,8);
    }
    const axis=V(8.197,top+.014,mid);
    for(const radius of [.318,.406,.894,.974])w.hoop(m.brass,axis,'y',radius,.014,32,4);
    w.disc(m.bronze,axis,'y',.278,.014,20);
    w.disc(m.gold,V(8.197,top+.027,mid),'y',.217,.013,20);
    for(const angle of angles(16)){
      const end=polar(.856,angle,.005).add(axis);
      w.cap(m.lattice,[polar(.417,angle-.117,.003).add(axis),end,polar(.417,angle+.117,.003).add(axis)]);
    }
    for(const shift of [-1.03,1.03]) {
      w.pipe(m.band,V(8.941,top+.016,mid+shift),V(8.941,top+.068,mid+shift),.031,7);
      w.pipe(m.band,V(8.601,top+.016,mid+shift),V(8.601,top+.068,mid+shift),.031,7);
      w.pipe(m.brass,V(8.601,top+.067,mid+shift),V(8.941,top+.067,mid+shift),.029,7);
    }
  }
}

function nave(w) {
  // Above the hanging bells, work stays outside the visitor's headroom.
  for(const [radius,altitude,thickness,finish] of [
    [1.403,4.578,.093,m.teal],[1.46,4.51,.025,m.gold],
    [1.466,4.616,.023,m.edge],[1.375,4.845,.044,m.brass],
    [1.25,5.133,.041,m.band],[.948,5.621,.037,m.brass],
    [.634,5.928,.046,m.edge]
  ])if(w.fine||thickness>.039)w.hoop(finish,V(0,altitude,0),'y',radius,thickness,w.fine?56:26,w.fine?6:3);
  for(const theta of angles(w.fine?20:10)){
    w.tube(m.gold,line(w.fine?8:4,u=>polar(1.446-.8*u*u,theta+.309*u,4.578+1.351*u)),.024,5);
    if(w.fine)w.oval(m.lamp,polar(1.466,theta,4.568),.034,.056,.034,6);
  }
  w.turn(m.teal,V(),'y',[[.7,5.948],[.463,6.348],[.367,6.408],[.326,6.538]],30);
  w.oval(lantern,V(0,5.541,0),.49,.738,.49,18);
  // Concentric arcades stand over the central wheel like a watch bridge.
  for(const theta of bays){
    w.tube(m.brass,line(w.fine?14:7,u=>polar(.348+2.913*u,theta,6.21+5.888*u**1.72)),.068,6);
    if(w.fine)w.tube(m.edge,line(14,u=>polar(.332+2.851*u,theta,6.225+5.961*u**1.66)),.029,5);
  }
  w.disc(table,V(0,1.35,0),'y',3.237,.012,w.fine?76:40);
  for(const radius of [1.09,2.662,3.166,3.29,5.662,5.74])
    if(w.fine||radius===3.29||radius===5.74)w.hoop(m.lattice,V(0,1.354,0),'y',radius,.013,w.fine?100:43,w.fine?4:3);
  for(const phase of angles(40)){
    const major=Math.abs(Math.sin(phase*5))<.02;
    w.cap(major?m.teal:m.brass,[
      polar(3.338,phase-.041,1.361),polar(major?5.618:4.745,phase,1.361),
      polar(3.338,phase+.041,1.361)
    ]);
  }
}

export function mantle(world,shop) {
  const row=world.scenery.rows.find(mesh=>mesh.key==='Petal');
  const shell=row?.models[0].geometry.attributes.position;
  if(!shell)return false;
  if(shell.count===1096){
    shop.batch('gilded returns',fine=>{
      const bay=new Bench(fine);
      relief(bay,skin(shell.array,true),true);
      relief(bay,skin(shell.array,false),false);
      return bay;
    },bays,103);
  }
  shop.batch('engraved covers',fine=>{
    const trim=new Bench(fine);
    lids(trim);
    return trim;
  },bays,106,57);
  shop.batch('observatory chimes and rose',fine=>{
    const floor=new Bench(fine);
    nave(floor);
    return floor;
  },[0],95,42);
  return true;
}
