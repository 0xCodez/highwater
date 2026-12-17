import {M,BOTH,HALF,Ware,points,shade} from './dining-craft.js';
import {ART,plaque} from './dining-print.js';
import {TAU,mulberry32} from './field.js';

export const FLOOR=.004;
export const HEIGHT=5.17;
const LINING={
  canteen:{wall:'foam',wood:'smoked',accent:'lake',floor:'facade',pavement:M.tile,screen:ART.house},
  salon:{wall:'tag',wood:'seam',accent:'signal',floor:'cedar',pavement:M.plank,screen:ART.salon},
  suite:{wall:'chalk',wood:'hide',accent:'lake',floor:'honey',pavement:M.plank,screen:ART.suite}
};

// A shallow segmental vault wraps into a pair of spring courses. Narrow
// extruded ribs track the whole sweep, including the shoulders, with no gap.
function vault(b,width,kind,style){
  const spring=kind==='suite'?3.08:3.32;
  const z0=-6.085,z1=5.944;
  const contour=(t,z,lift=0)=>{
    const a=Math.PI*t;
    return [-(width-.061+lift)*Math.cos(a),spring+(HEIGHT-spring+lift)*Math.sin(a),z];
  };
  b.sheet(M.paint,style.wall,46,3,(u,v)=>{
    const theta=u*Math.PI;
    return [...contour(u,z0+(z1-z0)*v),.3*Math.cos(theta),-Math.sin(theta),0,u*width*2,v*12,
      shade(style.wall,.757+.169*Math.sin(theta))];
  });
  for(let i=0;i<=6;i++){
    const z=-5.946+i*1.96;
    const rib=points(34,t=>contour(t,z,-.084));
    b.tube(M.wood,style.wood,rib,.089,8);
    for(const s of BOTH)b.tube(M.metal,'inlay',points(34,t=>contour(t,z+s*.06,-.156)),.014,5);
  }
  for(const t of [.165,.318,.476,.524,.682,.835]){
    const [x,y]=contour(t,0,-.025);
    b.box(M.wood,style.wood,x,y,-.064,.128,.12,11.996);
    b.box(M.light,kind==='canteen'?'tag':'flax',x,y-.063,-.064,.063,.017,11.996);
  }
  return spring;
}

export function shell(b,kind,width) {
  const style=LINING[kind],isGalley=kind==='canteen';
  const spring=vault(b,width,kind,style);
  b.box(style.pavement,style.floor,0,FLOOR-.035,-.076,2*width+.055,.07,12.031);
  for(const end of BOTH){
    const z=end<0?-6.035:5.894;
    const gap=end<0?1.843:kind==='suite'?1.188:0;
    const wall=width-gap;
    for(const s of BOTH){
      const x=s*(gap+wall*.5);
      b.box(isGalley?M.wall:M.paint,style.wall,x,2.55,z,wall+.007,5.112,.057);
      for(const [y,h,slot,ink] of [[.54,1.08,M.wood,style.wood],[1.073,.064,M.wood,style.accent],
        [1.119,.019,M.metal,'inlay'],[.097,.162,M.wood,'hair']])
        b.box(slot,ink,x,y,z-.069*end,wall,h,.114);
    }
    if(gap){
      const h=end<0?3.61:3.264;
      b.box(M.paint,style.wall,0,(h+HEIGHT)*.5,z,gap*2,HEIGHT-h,.084);
      doorFrame(b,z-.087*end,gap,h,style.wood);
      if(end<0) {
        // The external face can be read before the player commits to a room.
        b.front(M.wood,style.wood,0,4.228,-6.482,3.267,.726,.118,.119,.016);
        b.front(M.metal,'inlay',0,4.228,-6.557,3.111,.626,.049,.066);
        plaque(b,style.screen,0,4.228,-6.584,3.032,.56);
      }
    }
  }
  for(const s of BOTH){
    b.box(isGalley?M.wall:M.paint,style.wall,s*width,spring*.5,-.063,.096,spring+.139,12.026);
    b.box(M.wood,style.wood,s*(width-.053),.564,-.068,.089,1.132,11.968);
    for(const [y,h,d,slot,ink] of [[.081,.155,.124,M.wood,'hair'],[.168,.025,.139,M.metal,'brass'],
      [1.081,.117,.161,M.wood,style.accent],[1.159,.025,.164,M.metal,'inlay'],
      [spring-.124,.3,.187,M.wood,style.wood],[spring-.157,.056,.208,M.light,'flax']])
      b.box(slot,ink,s*(width-d*.5-.046),y,-.072,d,h,11.982);
    for(let i=0;i<19;i++) {
      const z=-5.725+i*.628;
      b.box(M.wood,style.accent,s*(width-.105),.574,z,.074,.905,.059);
    }
    for(let j=0;j<=6;j++){
      const z=-5.896+j*1.951;
      b.box(M.wood,style.wood,s*(width-.099),spring*.5,z,.241,spring,.195);
      b.box(M.metal,'inlay',s*(width-.225),spring*.5,z,.023,spring-.117,.021);
      for(const y of [spring-.347,spring-.057,1.16])b.box(M.metal,'bronze',s*(width-.146),y,z,.243,.051,.286);
    }
  }
}

export function doorFrame(b,z,gap,h,wood='hide'){
  const bend=.48;
  for(const s of BOTH){
    b.box(M.wood,wood,s*(gap+.032),(h-bend)*.5,z,.181,h-bend,.159);
    b.box(M.metal,'inlay',s*(gap-.031),(h-bend)*.5,z,.053,h-bend,.183);
    const shoulder=points(12,u=>[s*(gap-bend+bend*Math.cos(u*HALF)),h-bend+bend*Math.sin(u*HALF),z]);
    b.tube(M.wood,wood,shoulder,.09,9);
    b.tube(M.metal,'inlay',shoulder.map(([x,y,z])=>[x,y,z-.083]),.019,6);
    b.sheet(M.wood,wood,12,1,(u,v,i)=>[shoulder[i][0],v?h+.03:shoulder[i][1],z,0,0,1,u,v]);
  }
  b.box(M.wood,wood,0,h,z,(gap-bend)*2+.11,.178,.158);
  b.box(M.metal,'inlay',0,h,z-.083,(gap-bend)*2+.03,.03,.028);
}

// The globe and brass meridians are shaped in section. The stem begins
// inside the roof and ends in a pressed cap at the top of the diffuser.
export function pendant(ink='lake',r=.362,h=2.43,ceiling=HEIGHT){
  const b=new Ware();
  b.drum(M.metal,'brass',0,(h+ceiling)*.5,0,.014,ceiling-h,.015,8);
  b.drum(M.wood,'hair',0,ceiling-.045,0,.117,.094,.15,12);
  b.lathe(M.metal,'inlay',0,h,0,[[.013,.126],[.059,.111],[.064,.019],[.107,.009],[.109,-.023]],20);
  b.lathe(M.paint,ink,0,h,0,[[.011,.02],[r*.38,.017],[.68*r,-.026],[r*.94,-.117],[r,-.167],[r,-.177],[0,-.18]],26);
  b.lathe(M.globe,'noon',0,h,0,[[r*.934,-.177],[r*.918,-.216],[r*.81,-.269],[r*.64,-.311],
    [r*.38,-.338],[r*.14,-.351],[0,-.354]],28);
  for(const [y,radius] of [[-.171,r],[-.226,r*.918],[-.335,r*.421]])
    b.loop(M.metal,'inlay',0,h+y,0,radius,radius,.008,28);
  b.drum(M.metal,'brass',0,h-.357,0,.038,.042,.049,12);
  return b;
}

export function sconce(b,x,y,z,hand=1){
  b.front(M.wood,'hide',x,y,z,.279,.636,.088,.135,.012,hand*HALF);
  b.front(M.metal,'brass',x-hand*.042,y,z,.212,.557,.054,.101,.009,hand*HALF);
  for(const s of BOTH) {
    b.pipe(M.metal,'bronze',[x,y+s*.198,z],[x-hand*.185,y+s*.198,z],.034,.029,8);
    b.drum(M.metal,'inlay',x-hand*.184,y+s*.218,z,.081,.054,.081,14);
  }
  b.lathe(M.light,'noon',x-hand*.184,y,z,[[.061,-.193],[.081,-.169],[.084,.158],[.061,.196]],15);
  b.drum(M.metal,'inlay',x-hand*.269,y,z,.007,.4,.007,5);
}

export function medallion(b,id,x,y,z,r,n=50){
  b.pipe(M.wood,'hair',[x,y,z+.094],[x,y,z],r+.094,r+.078,n);
  b.loop(M.metal,'inlay',x,y,z,r+.023,r+.023,.047,n,HALF);
  b.loop(M.metal,'bronze',x,y,z-.009,r-.036,r-.036,.018,n,HALF);
  b.sheet(M.print+id,'tag',n,1,(u,v)=>{
    const du=-Math.cos(u*TAU)*v,dv=Math.sin(u*TAU)*v;
    return [x+r*du,y+r*dv,z-.007,0,0,-1,.5-.5*du,.5+.5*dv];
  });
}

export function planter(seed=93,flowers=false){
  const b=new Ware(),random=mulberry32(seed);
  const r=flowers?.078:.238,h=flowers?.181:.428;
  b.lathe(M.china,flowers?'inlet':'lake',0,0,0,[[0,0],[.67*r,.003],[.773*r,h*.09],[r,h*.71],
    [.858*r,h*.89],[.87*r,h],[.771*r,h],[.69*r,h*.71]],flowers?13:16);
  b.drum(M.food,'hair',0,h*.875,0,r*.824,.018,r*.8,14);
  for(const y of [.123,.94])b.loop(M.metal,'inlay',0,h*y,0,r*(y<.5?.8:.871),r*(y<.5?.8:.871),.006,flowers?13:16,0,0,4);
  b.shadow(0,0,0,r*2.3,r*2.3,.7,0,1);
  for(let i=0;i<(flowers?9:16);i++){
    const a=2.39996*i,s=Math.sin(a),c=Math.cos(a),dx=r*(.72+random()*1.35);
    const reach=r*(1.16+random()*(flowers?1.92:3.61));
    const sprout=t=>[dx*c*t,h*.83+reach*t-.612*dx*t*t*t,dx*s*t];
    b.tube(M.paint,'larch',points(4,sprout),flowers?.0023:.006,3);
    const green=['willow','clover','leaf','pine','moss'][i%5];
    b.sheet(M.paint,green,2,6,(u,v)=>{
      const [x,y,z]=sprout(.254+.746*v);
      const w=(u-.5)*r*.814*Math.pow(Math.sin(v*Math.PI),.78);
      return [x+w*s,y+Math.abs(w)*.71,z-w*c,c*v,.5,s*v,u,v,shade(green,.63+.47*v)];
    });
    if(!flowers)continue;
    const [x,y,z]=sprout(1),colour=['poppy','noon','pollen','quartz'][i%4];
    for(let j=0;j<5;j++){
      const q=j*TAU/5,c=Math.cos(q),s=Math.sin(q);
      b.sheet(M.linen,colour,2,2,(u,v)=>{
        const across=(u-.5)*(.016-.011*(1-v)**2),out=.003+.021*v;
        return [x+out*s+across*c,y+.009*v*v+.004*Math.abs(u-.5),z+out*c-across*s,-s*v,1,-c*v,u,v];
      });
    }
    b.drum(M.food,'pollen',x,y+.003,z,.007,.009,.008,5);
  }
  return b;
}
