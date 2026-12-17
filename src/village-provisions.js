// Small objects are assembled in actual metres on the furniture surface.
// This batch is built only for a visitor close enough to see the contents.
import {TAU,mulberry32} from './field.js';
import {SIDES} from './village-plan.js';
import {Draft,tinted,glaze,SURFACE as S} from './village-geometry.js';

const PAINTS=['smoked','patina','flag','lilac','cedar','ocean','jewel','lake','cork','enamel'];
const GLAZES=['foam','tag','lake','cornflower','twine','conduit','jewel'];
const LEAVES=['larch','clover','willow','moss'];
const BLOOMS=['poppy','cloud','pollen','thistle'];
const pick=(list,gen)=>list[Math.floor(list.length*gen())];
const CUP=[[.44,.004],[.61,.032],[.82,.181],[1,.942],[.976,1],[.863,.992],[.844,.795],[.642,.124]];
const URN=[[.59,0],[.73,.054],[.91,.217],[1,.518],[.942,.688],[.533,.801],[.437,.934],[.591,.974],[.591,1],[.397,1],[.362,.848]];
const BOTTLE=[[.762,0],[.956,.026],[1,.152],[1,.626],[.893,.696],[.404,.797],[.371,.929],[.476,.939],[.476,.987],[.357,1]];
const DISH=[[.32,.04],[.587,.08],[.861,.39],[1,.953],[.964,1],[.92,.907],[.814,.485],[.549,.203],[.037,.166]];
const KETTLE=[[.791,.017],[.97,.111],[1,.528],[.825,.883],[.429,.944],[.424,1],[.233,1.003]];

export function turned(g,surface,ink,x,y,z,r,h,profile,sides=13) {
  g.sheet(surface,ink,sides,profile.length-1,(u,v,i,j)=>{
    const angle=TAU*u;
    const [arc,level]=profile[j];
    const previous=profile[Math.max(0,j-1)],next=profile[Math.min(profile.length-1,j+1)];
    const up=(previous[0]-next[0])*r,out=(next[1]-previous[1])*h;
    const length=Math.max(.000001,Math.hypot(up,out));
    const a=Math.cos(angle),b=Math.sin(angle);
    return [x+r*arc*a,y+level*h,z+r*arc*b,a*out/length,up/length,b*out/length,u,v];
  });
}
export function cup(g,x,y,z,ink='tag',size=1) {
  const r=.065*size;
  turned(g,'Enamel',ink,x,y,z,r,.112*size,CUP,13);
  g.drum('DarkWood','hair',x,y+.093*size,z,.052*size,.003*size);
  g.ring('Enamel',ink,x+r*.975,y+.059*size,z,.034*size,.008*size);
  g.ring('Brass','inlay',x,y+.106*size,z,.063*size,.0026*size,Math.PI*.5,0,13);
}
export function kettle(g,x,y,z,ink='patina',size=1) {
  const r=.153*size;
  turned(g,'Enamel',ink,x,y,z,r,.23*size,KETTLE,17);
  g.drum('Metal','iron',x,y+.234*size,z,r*.56,.018*size);
  g.oval('Brass','tarnish',x,y+.262*size,z,.056*size,.051*size,.056*size);
  const spout=[[.092,.061],[.18,.137],[.211,.204],[.245,.227]];
  for(let i=0;i<3;i++)g.pipe('Enamel',ink,
    [x+spout[i][0]*size,y+spout[i][1]*size,z],[x+spout[i+1][0]*size,y+spout[i+1][1]*size,z],
    (.06-i*.012)*size,(.048-i*.012)*size);
  let last;
  for(let i=0;i<=10;i++) {
    const phase=i*Math.PI/10;
    const p=[x+.142*size*Math.cos(phase),y+(.178+.191*Math.sin(phase))*size,z];
    if(last)g.pipe(i>=4&&i<=7?'DarkWood':'Metal',i>=4&&i<=7?'cedar':'iron',last,p,.013*size);
    last=p;
  }
}
function bottled(g,x,y,z,gen,scale) {
  const ink=pick(['pine','lake','patina','seam','smoked','conduit'],gen);
  const r=(.064+.019*gen())*scale,h=(.249+.143*gen())*scale;
  turned(g,'Enamel',ink,x,y,z,r,h,BOTTLE,10);
  g.drum('Oak','cork',x,y+h,z,r*.364,.033*scale,r*.36,8);
  g.drum('Cloth',gen()>.5?'tag':'twine',x,y+h*.386,z,r*1.017,h*.29,r*1.017,12);
  g.oval('Enamel',pick(PAINTS,gen),x,y+h*.384,z-r*1.001,r*.86,h*.166,.009,0,0,0,7);
}
function loaf(g,x,y,z,gen,k=1,counter=false) {
  const w=(.129+.067*gen())*k,h=(.098+.044*gen())*k,d=(.243+.097*gen())*k;
  const ink=glaze('wax','straw',.21+.56*gen());
  const skew=(gen()-.5)*.35;
  g.oval('Cloth',ink,x,y+h*.421,z,w,h,d,skew,0,.068,10);
  for(let i=-1;i<=1;i++) {
    const offset=z+d*.214*i;
    g.oval('Cloth','flax',x,y+h*(.919-.067*Math.abs(i)),offset,w*.653,.011,.021,.406,0,0,6);
    if(counter)g.oval('Cloth','wax',x,y+h*(.943-.067*Math.abs(i)),offset,w*.509,.008,.01,.406,0,0,6);
  }
  if(counter)for(let i=0;i<8;i++) {
    const dx=(gen()-.5)*.611,dz=(gen()-.5)*.691;
    const top=.421+.5*Math.sqrt(Math.max(.028,1-4*(dx*dx+dz*dz)));
    g.box('Cloth',i%3?'tag':'seam',x+w*dx,y+h*top,z+d*dz,.006,.004,.013,gen()*TAU);
  }
}
function flowers(g,x,y,z,gen,k) {
  const pot=pick(GLAZES,gen),petal=pick(BLOOMS,gen);
  const h=(.237+.143*gen())*k,r=.137*k;
  turned(g,'Enamel',pot,x,y,z,r,h,URN,11);
  for(let i=0;i<6;i++) {
    const theta=i*TAU/5.76;
    const u=x+.157*k*Math.cos(theta),v=z+.111*k*Math.sin(theta),top=y+h+k*(.177+.24*gen());
    g.beam('Oak','clover',[x,y+h*.78,z],[u,top,v],.011);
    const base=[(u+x)*.5,y+h+.084*k,(v+z)*.5];
    const leaf=pick(LEAVES,gen);
    const end=[u+.086*Math.sin(theta),top-.069*k,v+.091*Math.cos(theta)];
    g.triangle('Cloth',leaf,base,[u-.058,top-.132,v],end);
    g.triangle('Cloth',leaf,base,[u+.058,top-.136,v],end);
    g.oval('Cloth',petal,u,top,v,.089*k,.083*k,.093*k,theta,.41,0,6);
    if(i%2===0)g.oval('Cloth','pollen',u,top+.017,v-.037*k,.038*k,.033*k,.037*k,0,0,0,5);
  }
}
function boot(g,x,y,z,gen,k) {
  const ink=pick(['hide','mill','hair','seam'],gen);
  for(const hand of SIDES) {
    const u=x+hand*.082*k;
    g.oval('Leather',ink,u,y+.078*k,z-.036*k,.129*k,.144*k,.334*k,0,.112,0,9);
    g.oval('Leather','coal',u,y+.023*k,z-.036*k,.138*k,.055*k,.352*k,0,0,0,8);
    g.drum('Leather',ink,u,y+.172*k,z+.046*k,.069*k,.205*k,.074*k,9);
    g.drum('DarkWood','pupil',u,y+.278*k,z+.046*k,.064*k,.012*k,.065*k,9);
    for(let i=0;i<4;i++)g.box('Cloth','cord',u,y+(.127+.028*i)*k,z-.019*k,.077*k,.009*k,.031*k);
  }
}
export function timepiece(g,x,y,z,r,ink='tarnish',full=false,phase=0) {
  g.pipe('Brass',ink,[x,y,z+.04],[x,y,z-.041],r,r,full?26:13);
  g.pipe('Enamel','tag',[x,y,z-.041],[x,y,z-.052],r*.838,r*.838,full?24:12);
  for(let i=0;i<12;i++) {
    const t=i*TAU/12;
    g.box('Metal','coal',x+r*.713*Math.sin(t),y+r*.713*Math.cos(t),z-.055,
      r*(i%3?.041:.071),r*(i%3?.119:.179),.011,0,0,-t);
  }
  const minute=-.364+phase,hour=1.234+phase/12;
  g.beam('Metal','hair',[x,y,z-.062],[x+r*.484*Math.sin(hour),y+r*.484*Math.cos(hour),z-.062],r*.051);
  g.beam('Metal','hair',[x,y,z-.064],[x+r*.669*Math.sin(minute),y+r*.669*Math.cos(minute),z-.064],r*.044);
  g.pipe('Brass','inlay',[x,y,z-.067],[x,y,z-.074],r*.055,r*.047,7);
  if(full)g.ring('Brass','brass',x,y,z-.055,r*.861,r*.041,0,0,24);
}
function clock(g,x,y,z,gen,k) {
  const w=.313*k,h=.34*k;
  const ink=pick(['mill','hide','seam','smoked'],gen);
  g.box('Oak',ink,x,y+.128*k,z,w,.216*k,.157*k);
  g.pipe('Oak',ink,[x,y+h*.583,z-.078*k],[x,y+h*.583,z+.078*k],w*.5);
  g.box('DarkWood','flue',x,y+.026*k,z,w+.051*k,.051*k,.214*k);
  timepiece(g,x,y+h*.581,z-.081*k,.128*k,'tarnish',false,gen()*TAU);
}
export function books(g,x,y,z,w,gen,scale=1) {
  let start=x-w*.5;
  const end=x+w*.5;
  let i=0;
  while(end-start>.051*scale&&i++<32) {
    const width=Math.min(end-start,(.046+.051*gen())*scale);
    const u=start+width*.5;
    const h=(.227+.149*gen())*scale,d=(.143+.059*gen())*scale;
    const colour=pick(PAINTS,gen);
    g.box('Leather',colour,u,y+h*.5,z,width-.002,h,d);
    g.box('Pale','tag',u,y+h-.001,z+.006,width*.823,.005,d-.024);
    for(const t of [.146,.799])
      g.box('Brass','inlay',u,y+h*t,z-d*.5-.002,width*.91,.009*scale,.007);
    if(i%2===0)g.box('Cloth','tag',u,y+.52*h,z-d*.5-.004,width*.637,h*.218,.006);
    start+=width+.001;
  }
}
export function writing(g,x,y,z,gen) {
  for(let i=0;i<3;i++) {
    const yaw=(gen()-.5)*.245;
    const u=x+gen()*.072,v=z+(gen()-.5)*.044,h=y+i*.004;
    g.box('Cloth',i===2?'facade':'tag',u,h+.006,v,.336,.006,.427,yaw);
    if(i!==2)continue;
    for(let j=0;j<12;j++){
      const length=(j%5===3?.087:.192)+gen()*.068;
      const dx=length*.5-.133,dz=(j-5)*.026;
      g.box('Cloth','granite',u+dx*Math.cos(yaw)+dz*Math.sin(yaw),h+.0094,v+dz*Math.cos(yaw)-dx*Math.sin(yaw),length,.0017,.0037,yaw);
    }
  }
  g.pipe('Metal','soot',[x-.037,y+.041,z-.121],[x+.187,y+.045,z+.106],.0081);
  g.drum('Enamel','smoked',x-.269,y+.037,z+.114,.05,.074,.037);
  g.drum('Brass','inlay',x-.269,y+.079,z+.114,.044,.019);
}
export function provisions(g,kind,x,y,z,w,gen,scale=1) {
  const pitch={bread:.218,loom:.245,clock:.433,bottles:.223,flowers:.486,boots:.392,paint:.196,pots:.328,tools:.37}[kind]??.44;
  const n=Math.max(1,Math.floor(w/(pitch*scale)));
  if(kind==='books') {
    books(g,x,y,z,w,gen,scale);
    return;
  }
  for(let j=0;j<n;j++) {
    const u=x+((j+.5)/n-.5)*w,v=z+(gen()-.5)*.056;
    const k=scale*(.853+.147*gen());
    if(kind==='bread')loaf(g,u,y,v,gen,k);
    else if(kind==='loom') {
      const h=k*(.183+gen()*.173),r=.092*k;
      const ink=pick(PAINTS,gen);
      g.drum('Cloth',ink,u,y+h*.5,v,r,h,r*.974,10);
      for(const t of [.11,.9])g.drum('Cloth','cord',u,y+h*t,v,r*1.01,.016,r*1.02,10);
      g.drum('Oak','cedar',u,y+h+.013,v,r*.434,.031,r*.434,8);
    } else if(kind==='clock')clock(g,u,y,v,gen,k);
    else if(kind==='flowers')flowers(g,u,y,v,gen,k);
    else if(kind==='boots')boot(g,u,y,v,gen,k);
    else if(kind==='bottles')bottled(g,u,y,v,gen,k);
    else if(kind==='paint') {
      const r=.079*k,h=.137*k;
      g.drum('Metal','silver',u,y+h*.5,v,r,h,r,10);
      g.drum('Enamel',pick(PAINTS,gen),u,y+h,v,r*.903,.007,r*.926,10);
      g.box('Cloth','tag',u,y+h*.52,v-r,.098*k,h*.541,.015);
      if(j%3===0)g.beam('Oak','cord',[u,y,v],[u+.052,y+.235,v+.035],.016);
    } else if(kind==='pots') {
      if(j%2)turned(g,'Enamel',pick(GLAZES,gen),u,y,v,.135*k,.29*k,URN,12);
      else {
        for(let i=0;i<3;i++)turned(g,'Enamel',pick(GLAZES,gen),u,y+i*.031,v,.138*k,.09*k,DISH,11);
      }
    } else if(kind==='tools') {
      const edge=(gen()-.5)*.076;
      g.pipe('Oak','cedar',[u-edge,y+.032,v-.224],[u+edge,y+.041,v+.163],.021);
      g.box('Metal','iron',u+edge,y+.059,v+.134,.242,.099,.089);
    }
  }
}
// Detail at arm's length. Wares are set out differently from the stock
// behind the clerk. Leave an open patch for the account book and change.
function folded(g,x,y,z,gen) {
  for(let j=0;j<4;j++) {
    const top=y+.033+j*.057;
    const ink=pick(['ocean','flag','clover','patina','twine'],gen);
    const offset=(gen()-.5)*.051;
    g.box('Cloth',ink,x+offset,top,z,.416,.053,.307);
    g.pipe('Cloth',ink,[x-.208+offset,top,z-.153],[x+.208+offset,top,z-.153],.027,.027,8);
    for(const k of [.071,.104])g.box('Cloth','tag',x+k+offset,top,z-.177,.017,.043,.01);
  }
}
function fabric(g,x,y,z,w,gen) {
  folded(g,x-w*.344,y,z,gen);
  for(let j=0;j<3;j++) {
    const u=x+.237*(j-1);
    const colour=['ocean','flag','clover'][j];
    const h=.221+.093*gen();
    for(const level of [y+.016,y+h-.012])g.drum('Oak','cedar',u,level,z,.101,.029,.101,13);
    g.drum('Cloth',colour,u,y+h*.5,z,.088,h-.041,.087,13);
    for(let i=0;i<7;i++)g.drum('Cloth',tinted(colour,i%2?.877:1.06),u,y+.034+i*(h-.069)/6,z,.09,.009,.089,12);
    g.drum('Oak','cord',u,y+h,z,.048,.094,.047,11);
    g.drum('DarkWood','hair',u,y+h+.047,z,.027,.003,.027,11);
  }
  for(let i=0;i<2;i++) {
    const u=x+w*.349,v=z+(i-.5)*.186;
    g.pipe('Cloth',i?'twine':'patina',[u-.224,y+.092,v],[u+.224,y+.092,v],.088,.089,12);
    for(const hand of SIDES)g.pipe('Oak','cork',[u+hand*.215,y+.092,v],[u+hand*.252,y+.092,v],.033,.032,9);
    g.pipe('Cloth','tag',[u-.025,y+.092,v],[u+.031,y+.092,v],.092,.092,12);
  }
}
function ledger(g,x,y,z,gen) {
  const angle=.183*(gen()-.5);
  const local=new Draft(g.slots);
  for(const hand of SIDES) {
    local.box('Leather','pine',hand*.142,.041,0,.294,.045,.387,0,0,hand*.112);
    local.box('Pale','twine',hand*.143,.082,0,.281,.045,.37,0,0,hand*.112);
    local.sheet('Cloth','tag',9,2,(u,v)=>[hand*u*.289,.073+.058*Math.sin(u*2.134),(v-.5)*.372,-hand*.36*Math.cos(u*2.134),1,0,u,v]);
    for(let line=0;line<10;line++) {
      const start=.042,end=.192+gen()*.073;
      for(let i=0;i<4;i++) {
        const a=start+(end-start)*i/4,b=start+(end-start)*(i+1)/4;
        const page=u=>[hand*u,.076+.058*Math.sin(u/.289*2.134),-.131+line*.028];
        local.beam('Cloth',line===0?'flag':'slate',page(a),page(b),line===0?.006:.003);
      }
    }
  }
  local.box('Linen','flag',.017,.106,-.014,.014,.006,.467);
  g.put(local,x,y,z,angle);
}
function bakery(g,x,y,z,w,gen) {
  for(let i=0;i<3;i++) {
    const u=x+w*(i-1)*.33;
    const width=w*.31;
    g.box('Oak','cork',u,y+.019,z,width,.043,.424);
    for(const side of SIDES)g.box('Oak','cedar',u+side*(width-.023)*.5,y+.041,z,.024,.073,.424);
    if(i===0)for(const s of SIDES)loaf(g,u+s*width*.229,y+.049,z,gen,1.235,true);
    if(i===1)for(let j=0;j<4;j++) {
      const px=u+width*(j%2-.5)*.435,pz=z+(Math.floor(j/2)-.5)*.199;
      g.oval('Cloth',j%2?'wax':'cork',px,y+.098,pz,width*.391,.103,.169,.121*gen(),0,0,9);
      let previous;
      for(let k=0;k<=19;k++) {
        const a=TAU*k/11,t=k/19;
        const point=[px+.081*t*Math.cos(a),y+.149-.014*t*t,pz+.065*t*Math.sin(a)];
        if(previous)g.beam('Cloth','flax',previous,point,.012);
        previous=point;
      }
    }
    if(i===2) {
      const pastries=Math.max(2,Math.floor(width/.176));
      for(let j=0;j<pastries;j++) {
        const px=u+width*((j+.5)/pastries-.5);
        for(const s of SIDES) {
          const pz=z+s*.094;
          g.oval('Cloth',s<0?'straw':'flax',px,y+.083,pz,.158,.089,.153,.13,0,0,9);
          g.drum('Cloth','signal',px,y+.122,pz,.043,.009,.033,8);
          for(const v of SIDES)g.box('Cloth','tag',px+.024*v,y+.126,pz,.014,.008,.088,.431);
        }
      }
    }
  }
}
function ceramics(g,x,y,z,w,gen) {
  const n=Math.floor(w/.391);
  for(let i=0;i<n;i++) {
    const u=x+w*((i+.5)/n-.5);
    const ink=pick(GLAZES,gen);
    if(i%3===1) {
      turned(g,'Enamel',ink,u,y,z,.164,.397,URN,16);
      g.ring('Brass','tarnish',u,y+.315,z,.093,.014,Math.PI*.5,0,14);
    } else if(i%3===0) {
      kettle(g,u-.044,y,z,ink,.88);
    } else {
      turned(g,'Enamel','tag',u,y,z,.156,.041,DISH);
      cup(g,u,y+.018,z,ink,1.26);
    }
  }
}
function showcase(g,type,x,y,z,w,gen) {
  if(type==='bread')bakery(g,x,y,z,w,gen);
  else if(type==='loom')fabric(g,x,y,z,w,gen);
  else if(type==='books') {
    books(g,x-w*.319,y,z,w*.297,gen,1.17);
    ledger(g,x,y,z,gen);
    for(let j=0;j<3;j++) {
      const u=x+w*.302;
      const yaw=(gen()-.5)*.319;
      g.box('Leather',pick(PAINTS,gen),u,y+.041+j*.076,z,.436,.077,.354,yaw);
      g.box('Pale','tag',u,y+.041+j*.076,z-.014,.413,.054,.342,yaw);
    }
  } else if(type==='pots')ceramics(g,x,y,z,w,gen);
  else if(type==='flowers') {
    // Keep the florist visible behind the smaller arrangement by the till.
    for(let j=0;j<3;j++)flowers(g,x+(j-1)*w*.343,y,z,gen,[1.04,.79,.517][j]);
  } else if(type==='paint') {
    provisions(g,type,x-w*.182,y,z,w*.584,gen,1.31);
    for(let i=0;i<3;i++) {
      const u=x+w*(.223+.096*i);
      const ink=['ocean','flag','moss'][i];
      for(let j=0;j<3;j++)g.box('Cloth',tinted(ink,.761+j*.123),u,y+.017+j*.027,z,.169,.024,.339,(gen()-.5)*.17);
    }
  } else provisions(g,type,x,y,z,w,gen,1.141);
}
function till(g,x,y,z,gen) {
  g.box('DarkWood','hide',x,y+.062,z,.311,.124,.298);
  g.box('Metal','smoked',x,y+.161,z+.037,.281,.148,.21);
  g.box('Brass','brass',x,y+.224,z-.062,.291,.052,.043);
  g.box('Cloth','tag',x,y+.163,z-.071,.151,.061,.012);
  for(let i=0;i<4;i++)g.oval('Brass','inlay',x+(i-1.5)*.057,y+.121,z-.096,.038,.028,.038,0,0,0,6);
  for(let j=0;j<5;j++) {
    const px=x-.161-gen()*.12,pz=z-.128+gen()*.133;
    g.drum('Brass',j===2?'silver':'inlay',px,y+.008,pz,.026,.011,.026,9);
  }
}
function supper(g,kind,x,y,z,w,gen) {
  if(kind==='books') {
    writing(g,x-.147,y,z,gen);
    for(let i=0;i<3;i++)g.box('Leather',pick(PAINTS,gen),x+.412,y+.034+i*.052,z+.136,.326,.049,.431,gen()*.34);
    cup(g,x-.497,y,z-.248,'foam');
    return;
  }
  if(kind==='tea') {
    kettle(g,x-.066,y,z,'lake');
    for(const hand of SIDES) {
      turned(g,'Enamel','tag',x+hand*.431,y,z-.128,.151,.038,DISH);
      cup(g,x+hand*.431,y+.016,z-.128,hand>0?'tag':'foam');
    }
    return;
  }
  if(kind==='fruit') {
    turned(g,'Enamel','patina',x,y,z,.256,.162,DISH,18);
    for(let i=0;i<8;i++) {
      const a=i*TAU/7;
      const p=i===7?0:.123;
      g.oval('Enamel',i%2?'poppy':'pollen',x+p*Math.sin(a),y+(i===7?.177:.112),z+p*Math.cos(a),.116,.109,.108,0,0,0,8);
    }
    billed();
    return;
  }
  function billed(){bottled(g,x-w*.322,y,z+.139,gen,1.07)}
  for(const hand of SIDES) {
    const u=x+hand*w*.29;
    turned(g,'Enamel','tag',u,y,z,.182,.04,DISH,16);
    g.pipe('Metal','silver',[u-.036,y+.017,z-.211],[u+.101,y+.017,z-.208],.008);
    cup(g,u-.043,y,z+.274,'twine');
  }
  g.box('Oak','cedar',x,y+.015,z,.302,.03,.414,.157);
  loaf(g,x,y+.03,z,gen,1.19);
}
export function goods(work,g) {
  const {site}=work;
  for(const item of work.furniture) {
    const {x,y,z,w,h,d,yaw,type,variant,seed}=item;
    const gen=mulberry32(seed+736);
    const local=new Draft(g.slots);
    if(type==='stock') {
      for(let i=0;i<4;i++) {
        const level=.57+i*(h-.812)/4;
        const which=variant==='flowers'?(i%2?'pots':'bottles'):variant;
        const gap=(h-.812)/4;
        const scale=Math.min(1.021,gap/(which==='bottles'?.449:.421));
        const scarce=gen()<.327&&which!=='books';
        const span=(w-.162)*(scarce?.763:1);
        provisions(local,which,scarce?.091*w:0,level,-.013,span,gen,scale);
      }
    } else if(type==='counter') {
      const length=w*.583;
      local.box('DarkWood','seam',-.143*w,h+.031,0,length,.062,.477);
      local.box('Cloth','tag',-.143*w,h+.064,0,length-.019,.008,.459);
      showcase(local,variant,-.143*w,h+.069,0,length-.051,gen);
      writing(local,w*.264,h,.008,gen);
      till(local,w*.429,h,.041,gen);
    } else if(type==='bench') {
      provisions(local,variant,0,h,-.041,w-.105,gen,1.19);
    } else if(type==='table')supper(local,variant,0,h,0,w,gen);
    else if(type==='desk') {
      if(variant==='letters')writing(local,0,h,-.057,gen);
      else ledger(local,-.047,h,-.097,gen);
      books(local,-.627,h,.141,.398,gen,1.09);
    } else if(type==='wash') {
      const left=variant==='pitcher'?-1:1;
      const enamel=variant==='pitcher'?'foam':'quartz';
      turned(local,'Enamel',enamel,-left*.157,h,-.077,.238,.138,DISH,18);
      local.drum('Enamel','inlet',-left*.157,h+.087,-.077,.201,.012,.203,16);
      turned(local,'Enamel','tag',left*.261,h,-.063,.112,.311,URN,14);
      local.ring('Enamel','twine',left*.376,h+.183,-.063,.061,.012);
      local.ring('Brass','tarnish',left*.261,h+.305,-.063,.068,.007,Math.PI*.5);
    } else if(type==='bed') {
      if(gen()>.417)boot(local,.016,.013,-d*.5-.241,gen,.857);
    } else if(type==='chest'&&!variant) {
      if(gen()>.44)flowers(local,-.185,h,.011,gen,1.17);
      else books(local,.134,h,0,.502,gen,1.24);
    } else if(type==='mantel') {
      if(variant==='range')kettle(local,-.193,1.286,-.109,'patina',1.183);
      else {
        clock(local,0,1.409,-.261,gen,1.174);
        for(const hand of SIDES)turned(local,'Enamel','tag',hand*.566,1.41,-.312,.105,.234,URN,10);
      }
    } else if(type==='lectern')writing(local,0,h,.028,gen);
    if(local.ids.length)g.put(local,x,y,z,yaw);
  }
}
