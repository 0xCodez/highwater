// Local workshops and the hall. The original steam valve, bell, overhead
// hoist, rolling stock and lift mechanics are all owned by the event code.
import {Matrix4,Mesh} from 'three';
import {TAU,mulberry32} from './field.js';
import {SIDES} from './village-plan.js';
import {Draft,SURFACE as S,tinted} from './village-geometry.js';
import {timepiece,turned} from './village-provisions.js';
const HALF=Math.PI/2;
const CLOTH=['ocean','flag','patina','straw','lake','lilac'];
const RATES={flywheel:.93,spindle:1.27,dye:.34};
function wheel(g,x,y,z,r,ink,count=11) {
  g.ring('Metal',ink,x,y,z,r,.081*r,0,0,28);
  g.ring('Brass','tarnish',x,y,z,r*.879,.024*r,0,0,28);
  g.pipe('BlueIron','iron',[x,y,z-.159],[x,y,z+.147],r*.233,r*.252,13);
  g.pipe('Brass','inlay',[x,y,z-.189],[x,y,z-.131],r*.107,r*.107,13);
  for(let j=0;j<count;j++) {
    const a=j*TAU/count;
    g.beam('Metal',ink,[x,y,z],[x+r*Math.cos(a),y+r*Math.sin(a),z],.104*r,.093*r);
    g.oval('Brass','brass',x+.157*r*Math.cos(a),y+.157*r*Math.sin(a),z-.162,.041,.041,.044,0,0,0,5);
  }
}
function loom(g,{w,h,d,seed}) {
  const tint=CLOTH[seed%CLOTH.length];
  const mid=w*.447;
  const roll=(y,z,r,ink,mat='Oak')=>{
    g.pipe(mat,ink,[-mid,y,z],[mid,y,z],r,r,14);
    for(const side of SIDES)g.pipe('Metal','iron',[side*mid,y,z],[side*(mid+.148),y,z],r*1.089,r*1.119,10);
  };
  for(const side of SIDES) {
    const x=side*mid;
    for(const z of [-d*.41,d*.41]) {
      g.box('Oak','cedar',x,h*.5,z,.162,h,.14);
      g.box('Metal','iron',x,.111,z,.298,.219,.245);
      g.box('Brass','tarnish',x,h-.21,z,.189,.177,.196);
    }
    g.box('Oak','hide',x,.881,0,.12,.119,d);
    g.beam('Oak','mill',[x,.184,-d*.4],[x,1.543,d*.4],.111);
    g.box('Oak','cedar',x,h-.064,0,.191,.116,d);
  }
  roll(.827,-d*.375,.155,tint,'Cloth');roll(1.037,d*.353,.141,'twine','Cloth');
  roll(h-.029,0,.067,'hide');
  for(const z of [-.437,.424])g.box('Oak','cedar',0,.29,z,w-.22,.107,.115);
  const width=w-.464;
  for(let i=0;i<36;i++) {
    const x=width*((i+.5)/36-.5);
    const u=i%4===0?'tag':tint;
    g.beam('Cloth',u,[x,.948,-.691],[x,1.19,.669],.013,.014);
    g.beam('DarkWood','flue',[x,1.041,-.123],[x,h-.079,.084],.021);
  }
  g.box('Oak','cedar',0,1.077,-.122,w-.129,.087,.112);
  g.box('Cloth',tint,0,.66,-.796,width,.369,.026,0,.206);
  for(let i=-2;i<=2;i++)
    g.box('Cloth','tag',i*width*.196,.635,-.817,.046,.302,.022,0,.206);
  g.box('Brass','brass',0,1.243,-.213,.589,.072,.107,-.247);
}
function press(g,{w,h,d,seed}) {
  const tint=seed%2?'lake':'patina';
  g.box('Concrete','granite',0,.146,0,w,.292,d);
  g.box('BlueIron',tint,0,.634,0,w-.196,.739,d-.164);
  g.box('Metal','soot',0,1.011,0,w-.051,.147,d-.115);
  for(const s of SIDES) {
    g.drum('Metal','iron',s*.858,h*.5,.063,.127,h-.094,.118,13);
    for(const y of [1.24,2.56])g.drum('Brass','tarnish',s*.858,y,.063,.198,.184);
  }
  g.box('BlueIron',tint,0,h-.201,0,w-.071,.419,d-.43);
  g.drum('Metal','iron',0,2.321,0,.476,.744,.392,19);
  g.drum('Polish','silver',0,1.832,0,.203,.511);
  g.box('Metal','iron',0,1.554,0,1.067,.146,.85);
  g.drum('Brass','bronze',0,1.174,0,.428,.187,.378,16);
  wheel(g,-.524,.665,-d*.493,.245,'signal',7);
  timepiece(g,.449,.674,-d*.488,.173);
  for(let i=0;i<7;i++)g.box('Enamel','pollen',-.911+i*.297,1.012,-d*.48,.176,.09,.048,0,0,.256);
}
function vat(g,{w,h,seed}) {
  const r=w*.5;
  const dye=CLOTH[seed%CLOTH.length];
  turned(g,'Oak','cedar',0,0,0,r,h,[[.897,0],[.904,.041],[1,.934],[1,1],[.923,1],[.882,.81],[.731,.058]],24);
  for(const y of [.168,.795,1.381]) {
    const radius=r*(.913+y*.068);
    g.drum('Metal',y>.85?'brass':'iron',0,y,0,radius,.081,radius,24);
  }
  g.drum('Enamel',dye,0,h-.054,0,r*.914,.036,r*.913,24);
  g.ring('Brass','bronze',0,h-.019,0,r*.951,.057,HALF,0,24);
  for(const hand of SIDES) {
    g.box('Oak','hide',hand*r*.949,h*.748,0,.113,h*1.496,.119);
    g.drum('Metal','soot',hand*r*.949,h*1.43,0,.122,.123);
  }
  g.pipe('Oak','hide',[-r,h*1.441,0],[r,h*1.441,0],.107,.107);
  g.sheet('Cloth',dye,9,12,(u,v)=>{
    const fold=.061*Math.sin(TAU*u*3+.57*v);
    return [(u-.5)*r+.11*v,h-.114+v*.91+.034*Math.sin(5*u),-.095-.531*(1-v)+fold,
      .247*Math.cos(TAU*u*3+.57*v),.29,-1,u,v];
  });
}
function bales(g,{w,h,d,seed}) {
  const gen=mulberry32(seed);
  const n=3;
  for(let j=0;j<2;j++)for(let i=0;i<n-j;i++) {
    const x=(i-(n-1-j)*.5)*w/n;
    const y=h*(.256+.474*j);
    const r=h*(.227+.013*gen());
    const tint=CLOTH[(seed+i+j)%CLOTH.length];
    g.pipe('Cloth',tint,[x,y,-d*.45],[x,y,d*.45],r,r*.998,13);
    for(const s of SIDES)g.pipe('Cloth','twine',[x,y,s*d*.341],[x,y,s*d*.399],r*1.029,r*1.025,13);
    g.pipe('Oak','cedar',[x,y,-d*.501],[x,y,-d*.441],.107,.106,9);
    for(const k of [.52,.858])g.ring('Cloth',tinted(tint,.735),x,y,-d*.451,r*k,.012,0,0,12);
  }
}
function station(g,{w,h,d}) {
  g.box('BlueIron','smoked',0,h*.5,0,w,h,d);
  g.box('Oak','cedar',0,h-.018,0,w+.051,.112,d+.049);
  g.box('Metal','iron',0,h+.392,.328,w+.011,.764,.219);
  for(const side of SIDES) {
    g.box('Metal','soot',side*(w*.5-.31),.584,-d*.5,.407,.702,.084);
    for(let i=0;i<7;i++)g.box('BlueIron','conduit',side*(w*.5-.31),.357+.074*i,-d*.5-.046,.319,.034,.024);
  }
  for(let i=-2;i<=2;i++) {
    const x=i*.544;
    timepiece(g,x,h+.443,.163,.21,i%2?'bronze':'iron',true);
    g.box('Metal','soot',x,h+.057,-.173,.173,.081,.322);
    const point=[x,h+.412,-.397+.107*(i%3)];
    g.pipe('Polish','silver',[x,h+.081,-.154],point,.026,.019,8);
    g.oval('Enamel',i%2?'signal':'coal',...point,.113,.129,.119);
    g.oval('Lamp',i===1?'poppy':'worklight',x,h+.15,.198,.049,.044,.056);
  }
  g.drum('Oak','hide',0,.781,-.622,.045,.227);
  wheel(g,0,.712,-.611,.238,'signal',6);
}
function locker(g,{w,h,d}) {
  for(const sign of SIDES) {
    const x=sign*w*.25;
    g.box('BlueIron','conduit',x,h*.5,0,w*.49,h,d);
    g.box('Metal','iron',x,h*.5,-d*.5,w*.451,h*.935,.032);
    g.box('BlueIron','patina',x,h*.5,-d*.5-.026,w*.419,h*.916,.021);
    for(let i=0;i<6;i++)g.box('Metal','soot',x,h-.217-i*.046,-d*.5-.041,w*.306,.024,.014);
    g.box('Brass','tarnish',x+w*.141,1.084,-d*.5-.061,.05,.186,.042);
  }
}
function lectern(g,{w,h,d}) {
  g.box('Oak','hide',0,h*.5,0,w-.16,h,d-.094);
  g.box('DarkWood','cedar',0,h-.036,0,w,.072,d);
  g.box('Brass','brass',0,.711,-d*.5,.439,.376,.074);
  g.box('Oak','hide',0,.073,0,w+.052,.146,d);
}
function standard(g,{h}) {
  g.drum('Metal','soot',0,.11,0,.473,.22,.341);
  g.drum('Brass','bronze',0,h*.5,0,.041,h);
  g.oval('Brass','inlay',0,h,0,.167,.314,.169);
  g.box('Brass','brass',0,h-.247,0,1.666,.047,.053);
  g.sheet('Cloth','flag',23,10,(u,v)=>{
    const fold=Math.sin(u*TAU*3.17+.19*v);
    return [(u-.5)*1.428,1.184+v*(h-1.402)-.591*Math.min(u,1-u)*(1-v),
      -.097+.052*fold,.419*Math.cos(u*TAU*3.17),0,-1,u,v,u<.071||u>.929?'inlay':'flag'];
  });
  wheel(g,0,h-.978,-.196,.373,'brass',8);
}
export function machine(work,g,item) {
  switch(item.type) {
    case 'loom':loom(g,item);break;
    case 'press':press(g,item);break;
    case 'vat':vat(g,item);break;
    case 'bales':bales(g,item);break;
    case 'controls':station(g,item);break;
    case 'locker':locker(g,item);break;
    case 'lectern':lectern(g,item);break;
    case 'standard':standard(g,item);break;
    case 'flywheel':{
      g.box('Concrete','granite',0,.221,0,item.w,.442,item.d);
      g.box('BlueIron','patina',0,1.022,0,1.795,1.602,1.2);
      g.pipe('Metal','iron',[0,1.862,-1.07],[0,1.862,1.07],.182);
      break;
    }
  }
}
export function rafters(work,g) {
  const {site}=work;
  const {w,d,roof,kind,style}=site;
  if(kind==='hall') {
    for(const side of SIDES) {
      for(const x of [-8.423,-5.182,-2.164,2.164,5.182,8.423]) {
        const z=side<0?.527:d-.527;
        g.box('Pale','pavement',x,5.634,z,.286,11.418,.431);
        for(const y of [.424,3.715,7.798])g.box('Brass','brass',x,y,z,.511,.149,.57);
        g.beam('Oak','hide',[x,6.692,z],[x,8.573,d*.5],.184);
      }
      g.box('Oak','hide',0,7.707,side<0?.479:d-.479,w-.151,.279,.548);
    }
    for(let i=-3;i<=3;i++)g.box('Oak','cedar',i*2.733,10.988,d*.5,.26,.371,d-.113);
    return;
  }
  if(kind!=='mill')return;
  const n=Math.round(w/4.2);
  for(let j=1;j<n;j++) {
    const x=(j/n-.5)*w;
    const y=roof-.464;
    for(const h of [y,y-1.217])g.box('Metal','iron',x,h,d*.5,.181,.157,d+.01);
    for(let i=0;i<9;i++)g.beam('Metal','soot',[x,y-(i%2)*1.217,i*d/9],[x,y-(1-i%2)*1.217,(i+1)*d/9],.112);
    if(j%2===0) {
      for(const z of [d*.258,d*.754])g.beam('Metal','iron',[x,y-1.321,z],[x,y-3.127,z],.057);
    }
  }
  for(const hand of SIDES) {
    const z=hand<0?d*.258:d*.754;
    g.pipe('Metal','iron',[-w*.5,roof-3.111,z],[w*.5,roof-3.111,z],.155,.156,12);
    for(let j=1;j<n;j++) {
      const x=(j/n-.5)*w;
      g.pipe('Brass','tarnish',[x-.096,roof-3.111,z],[x+.096,roof-3.111,z],.206);
    }
  }
  for(const item of work.furniture) {
    if(item.type!=='loom'&&item.type!=='press'&&item.type!=='vat')continue;
    if(item.type==='vat'&&item.z>7)continue;
    const x=item.x+item.w*.387;
    const z=item.z;
    const y=item.y+item.h+.232;
    const top=roof-1.62;
    g.pipe('Metal','iron',[x,y,z],[x,top,z],.044);
    g.pipe('Metal','tarnish',[x,top,z],[x,top,d*.746],.064);
    for(const sign of SIDES)g.beam('Leather','hide',[x,y-.27,z+sign*.227],[x,top+.086,z+sign*.216],.053,.089);
    g.pipe('Metal','iron',[x-.12,top,z],[x+.12,top,z],.246);
    if(style===2) {
      g.drum('Brass','bronze',x,y+.337,z,.102,.481);
      g.drum('Brass','tarnish',x,y+.809,z,.127,.136);
    }
  }
}

// Wheels use a single local axle per works. No mechanism writes to a bank
// placement used by a quest. The transform is an explicit function of time.
export function drive(work,material) {
  const {site}=work;
  if(site.kind!=='mill')return null;
  const g=new Draft(work.slots);
  const options=[[-14.46,1.862,2.056,1.053,RATES.flywheel],
    [0,3.247,6.821,.734,RATES.spindle],[-5.854,2.153,5.265,.519,RATES.dye]];
  const [x,y,z,r,speed]=options[site.style];
  wheel(g,0,0,0,r,site.style===1?'brass':'signal',14);
  const node=new Mesh(g.geometry(),material);
  node.name='Village · '+site.name+' · drive';
  node.matrixAutoUpdate=false;
  const axis=new Matrix4().copy(site.basis).multiply(new Matrix4().makeTranslation(x,y,z));
  const rotation=new Matrix4();
  return {node,update(t) {
    node.matrix.multiplyMatrices(axis,rotation.makeRotationZ(t*speed));
    node.matrixWorldNeedsUpdate=true;
  }};
}
