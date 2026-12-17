// Tableware dimensions are diameters measured in metres. Local -Z is the
// diner's edge of a tray. The fork is on their left, the spoon on their right.
import {M,Ware,BOTH,points,shade,glaze,runner} from './dining-craft.js';
import {mulberry32,TAU} from './field.js';

const IVORY='quartz',RIM='lake';
export function plate(b,x,y,z,r=.135,ink=IVORY,n=18,cast=true){
  b.lathe(M.china,ink,x,y,z,[[r*.476,0,.66],[r*.62,.004],[r*.846,.016],[r,.022],
    [r,.027],[r*.914,.026],[r*.67,.011],[r*.51,.009],[0,.009]],n);
  b.lathe(M.china,RIM,x,y,z,[[r*.946,.0275],[r*.924,.027]],n);
  if(cast)b.shadow(x,y,z,r*2.13,r*2.13,.66,0,1);
}

export function stack(b,x,y,z,n=6,r=.131){
  // The hidden centre of the stack is a single pressed, fluted profile.
  const profile=[[r*.61,0]];
  for(let i=0;i<n-1;i++){
    const h=i*.015;
    profile.push([r*.894,h+.009,.71],[r,h+.022],[r,h+.027]);
  }
  profile.push([r*.871,(n-1)*.015+.021,.71],[r*.585,(n-1)*.015+.003,.63]);
  b.lathe(M.china,'facade',x,y,z,profile,18);
  plate(b,x,y+(n-1)*.015,z,r,IVORY,18,false);
  b.shadow(x,y,z,r*2.11,r*2.11,.61,0,1);
}

export function cup(b,x,y,z,hot=true,ink=IVORY,hand=1){
  b.lathe(M.china,ink,x,y,z,[[.027,0,.671],[.032,.006],[.042,.026],[.048,.074],[.047,.078],
    [.044,.078],[.043,.071],[.034,.026,.8],[0,.018,.7]],16);
  b.tube(M.china,ink,points(10,t=>[x+hand*(.038+.034*Math.sin(t*Math.PI)),y+.043+.024*Math.cos(t*Math.PI),z]),.0059,5);
  b.lathe(M.china,RIM,x,y,z,[[.0475,.063],[.0479,.067]],16);
  b.shadow(x,y,z,.098,.088,.72,0,1);
  if(!hot)return;
  b.drum(M.tea,'brow',x,y+.064,z,.043,.005,.044,16);
  b.loop(M.tea,'cord',x,y+.067,z,.039,.039,.0013,14,0,0,3);
  b.steam(x,y+.068,z);
}

export function teapot(b,x,y,z,ink='facade'){
  b.lathe(M.china,ink,x,y,z,[[.062,0],[.084,.011],[.108,.065],[.103,.134],[.067,.171],
    [.069,.18],[.064,.187],[0,.191]],18);
  b.loop(M.metal,'brass',x,y+.175,z,.069,.069,.006,18,0,0,4);
  b.oval(M.china,ink,x,y+.183,z,.139,.032,.139);
  b.oval(M.metal,'brass',x,y+.209,z,.037,.029,.037);
  b.tube(M.china,ink,points(11,u=>[x+.063+.131*u,y+.061+.136*u*u+.022*Math.sin(u*TAU),z]),t=>.041-.031*t,8);
  b.tube(M.china,ink,points(12,u=>[x-.087-.075*Math.sin(Math.PI*u),y+.104+.076*Math.cos(Math.PI*u),z]),.012,6);
  b.shadow(x,y,z,.266,.246,.582,0,1);
}

export function bread(b,x,y,z,yaw=0,size=1){
  const loaf=new Ware();
  loaf.sheet(M.bread,'cord',12,7,(u,v)=>{
    const a=TAU*u,b=(v-.5)*Math.PI,q=Math.cos(b);
    const dx=Math.sin(a)*q,dz=Math.cos(a)*q,dy=Math.sin(b);
    const toast=1-.158*dy+.052*Math.cos(7*a);
    return [dx*.066,.033+dy*.036,dz*.041,dx*.64,dy,dz,u,v,shade('cord',toast)];
  });
  for(let i=-1;i<2;i++){
    loaf.tube(M.bread,'flax',points(5,t=>{
      const p=(t-.5)*2,dx=i*.026+.009*p,dz=.029*p;
      return [dx,.033+.036*Math.sqrt(Math.max(.01,1-(dx/.066)**2-(dz/.041)**2)),dz];
    }),t=>.001+.0033*Math.sin(Math.PI*t),4);
  }
  loaf.shadow(0,0,0,.156,.096,.6,0,1);
  b.place(loaf,x,y,z,yaw,size);
}
export function croissant(b,x,y,z,yaw=0,size=1){
  const pastry=new Ware();
  // One curled, fluted pastry with the darker tips of each turned layer.
  pastry.sheet(M.bread,'cord',9,28,(u,t)=>{
    const a=TAU*u,arc=Math.PI*t,flute=Math.sin(arc*7)**2;
    const tip=Math.cos(arc),full=Math.sin(arc);
    const r=.004+(.024+.006*flute)*full**.76;
    const nx=.83*tip*Math.sin(a),nz=Math.sin(a)*Math.sqrt(1-.689*tip*tip);
    return [(t-.5)*.149+nx*r,.007+.026*full+Math.cos(a)*r,.026-.061*full+nz*r,
      nx,Math.cos(a),nz,u,t,shade('cord',.72+.326*flute+.068*full)];
  });
  pastry.shadow(0,0,0,.17,.119,.553,0,1);
  b.place(pastry,x,y,z,yaw,size);
}
export function fruit(b,x,y,z,ink='poppy',seed=1,r=.039){
  const stem=ink==='willow'||ink==='poppy';
  b.sheet(M.food,ink,9,6,(u,v)=>{
    const a=TAU*u,lat=(v-.5)*Math.PI,h=Math.sin(lat);
    const s=Math.sin(a),c=Math.cos(a),width=Math.cos(lat)*(1+Math.sin(a*5)*.045+h*.067);
    return [x+r*c*width,y+r*(.927+h-.151*Math.pow(h,11)),z+r*s*width,c*width,h,s*width,u,v,shade(ink,.91+.105*h+.08*c)];
  });
  if(stem){
    const dx=.012*Math.sin(seed),dz=.013*Math.cos(seed);
    b.pipe(M.wood,'brow',[x,y+r*1.68,z],[x+dx,y+r*2.22,z+dz],.0026,.0018,5);
    b.oval(M.paint,'leaf',x+.011+dx,y+r*2.07,z+dz,.035,.003,.014,seed,.31,.42,5);
  }
  b.shadow(x,y,z,2*r,2*r,.55,0,1);
}

function utensil(b,x,y,z,type){
  const metal='silver';
  b.pipe(M.metal,metal,[x,y+.006,z-.089],[x,y+.008,z+.052],.0062,.0038,5);
  b.oval(M.metal,metal,x,y+.006,z-.081,.016,.009,.031,0,0,0,6);
  if(type==='fork'){
    b.box(M.metal,metal,x,y+.009,z+.054,.022,.004,.019);
    for(let i=0;i<4;i++){
      const side=(i-1.5)*.006;
      b.pipe(M.metal,metal,[x+side,y+.01,z+.06],[x+side,y+.015,z+.093],.0018,.00074,4);
    }
  }else if(type==='knife'){
    b.slab(M.metal,metal,x,y+.011,z+.051,.02,.004,.11,.009,.001,0,-.046,0,2);
  }else {
    b.sheet(M.metal,metal,12,3,(u,v)=>{
      const dx=Math.cos(u*TAU)*v,dz=Math.sin(u*TAU)*v;
      return [x+.018*dx,y+.002+.012*v*v,z+.071+.029*dz,-dx*.711,1,-dz*.526,u,v];
    });
  }
  b.shadow(x,y,z,.026,.226,.383,0,.22);
}
function eggs(b,x,y,z){
  b.sheet(M.cream,'quartz',18,4,(u,v)=>{
    const a=u*TAU,s=Math.sin(a),c=Math.cos(a),r=v*(.95+.087*Math.sin(5*a)+.076*Math.cos(3*a));
    return [x+.058*c*r,y+.003+.011*(1-v*v),z+.049*s*r,c*.16*v,1,s*.16*v,u,v,v>.955?'inlay':'quartz'];
  });
  b.oval(M.cream,'pollen',x-.004,y+.015,z+.006,.049,.025,.047,0,0,0,11);
  b.oval(M.cream,'noon',x-.012,y+.026,z+.008,.011,.003,.006,0,0,.1,5);
  b.shadow(x,y,z,.125,.111,.4);
}

export function stew(b,x,y,z,n=20,r=.105,seed=51){
  const rng=mulberry32(seed);
  const h=.84*r,rim=h*.893;
  b.lathe(M.china,'quartz',x,y,z,[[.48*r,0,.6],[r*.56,.013],[r*.74,h*.287],[.96*r,h*.74],
    [r,h],[r*.957,h+.003],[r*.887,h*.82],[r*.549,h*.223,.695],[0,.016,.52]],n);
  b.lathe(M.china,RIM,x,y,z,[[r*.979,h*.828],[r*.994,h*.914]],n);
  b.drum(M.broth,glaze('wax','cord',.331),x,y+rim,z,r*.946,.004,r*.94,n);
  for(let i=0;i<13;i++){
    const a=i*2.3999,q=r*(.095+.61*Math.sqrt(i/13)),width=r*(.12+.152*rng());
    const colour=['tag','willow','poppy','flax','quartz','leaf','wax'][i%7];
    const flake=i%7===4;
    b.puff(M.food,colour,x+Math.cos(a)*q,y+rim+.004,z+Math.sin(a)*q,width*(flake?1.46:1),.012,width*.692,flake?.337:.582,a,.33,.171,6,4);
  }
  for(let i=0;i<5;i++){
    const a=i*1.257;
    b.oval(M.food,'clover',x+.008*Math.cos(a),y+rim+.016,z+.008*Math.sin(a),.012,.004,.025,a,.27,0,5);
  }
  for(const s of BOTH){
    b.tube(M.food,'leaf',points(5,u=>[x+.003+u*.042*s,y+rim+.013-.008*u,z-.02*u+.004*Math.sin(u*5)]),.0012,3);
    for(let j=0;j<5;j++)b.oval(M.food,j%2?'clover':'pine',x+.003+.008*s*j,y+rim+.013-.0011*j,z-.004*j,.006,.002,.012,j*2,.31,.42,5);
  }
  b.steam(x,y+h,z);
  b.shadow(x,y,z,r*1.91,r*1.91,.72,0,1);
}

export function placeSetting(recipe,tray=false){
  const b=new Ware(),hot=recipe===0;
  const accent=recipe%2?'lake':'poppy';
  if(tray){
    b.slab(M.wood,'seam',0,.009,0,.54,.018,.369,.031,.006);
    b.welt(M.metal,'brass',0,.021,0,.535,.36,.031,.007);
    b.shadow(0,0,0,.558,.406,.43,0,.08);
  }
  const surface=tray?.018:0;
  runner(b,0,surface,0,.491,.328,recipe===1?'foam':'facade',accent);
  const y=surface+.007;
  if(hot) {
    plate(b,0,y,-.014,.122);
    stew(b,0,y+.01,-.014);
    utensil(b,-.152,y,-.031,'spoon');
    bread(b,.169,y,.083,.43,.77);
  }else{
    plate(b,0,y,-.021);
    const top=y+.01;
    if(recipe===1){
      eggs(b,-.027,top,-.049);
      bread(b,.031,top,.026,-.21,.813);
      for(let i=0;i<3;i++)fruit(b,.041+i*.012,top,-.076+.019*i,'poppy',i,.012);
    }else if(recipe===2){
      croissant(b,.004,top,-.034,.21,.88);
      b.drum(M.china,'quartz',-.038,top+.011,.045,.033,.022,.037,12);
      b.drum(M.tea,'flag',-.038,top+.022,.045,.03,.004,.031,12);
    }else{
      b.puff(M.food,'wax',-.032,top+.016,-.019,.097,.042,.154,.54,-.28);
      for(let i=-2;i<=2;i++)b.oval(M.food,'brow',-.031+i*.007,top+.037,-.021+.022*i,.076,.004,.005,.39,0,0,6);
      for(let i=0;i<7;i++){
        const dx=.042+.028*Math.sin(i*3.14*.49),dz=-.07+i*.018;
        b.oval(M.food,i%2?'willow':'flax',dx,top+.013,dz,.03,.022,.023,i*.74,0,0,6);
      }
    }
    utensil(b,-.147,y,-.042,'knife');
  }
  b.slab(M.linen,accent,.167,y+.005,-.043,.083,.011,.188,.009,.004,0,0,0,1);
  for(const k of BOTH)b.box(M.linen,'flax',.167,y+.011,-.043+k*.072,.079,.001,.006);
  utensil(b,.165,y+.011,-.041,'fork');
  if(recipe===1){
    b.drum(M.tea,'pollen',-.178,y+.058,.083,.032,.116,.041,14);
    b.loop(M.china,'facade',-.178,y+.117,.083,.041,.041,.002,14);
    b.shadow(-.178,y,.083,.101,.1,.65);
  }else cup(b,-.176,y,.086,recipe!==3,recipe===2?'tag':'quartz',-1);
  return b;
}
