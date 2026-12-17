import {TAU,mulberry32} from './field.js';
import {LOFT,SIDES} from './village-plan.js';
import {Draft,SURFACE as S,glaze,tinted} from './village-geometry.js';
import {timepiece,turned} from './village-provisions.js';

const HALF=Math.PI*.5;
const SKIRT=.174;
const WALL=.145;
const WAINSCOT=.817;
const POST=[[.74,0],[.76,.074],[.52,.106],[.47,.373],[.72,.453],[.84,.511],[.646,.579],[.41,.657],[.65,.864],[.749,1]];
function lined(work,g) {
  const {site,style}=work;
  const home=site.kind==='house';
  const hall=site.kind==='hall';
  const wall=home?(style.paper?S.wallpaper:'Cured'):hall?'Cured':S.bricks;
  const colour=home?style.wall:hall?'twine':site.kind==='hoist'?'conduit':'mill';
  for(const {face,x0,x1,y0,y1} of work.panels) {
    const mid=(x0+x1)*.5,w=x1-x0;
    const add=(surface,ink,a,b,high,depth)=>{
      if(b<=a+.007)return;
      g.box(surface,ink,...face.pos(mid,(a+b)*.5,-high),...face.size(w,b-a,depth));
    };
    add(wall,colour,y0,y1,WALL,.029);
    const baseline=site.levels===2&&y0>=LOFT.rise?LOFT.rise:0;
    if(Math.abs(y0-baseline)>.01)continue;
    const level=home?WAINSCOT:hall?1.158:site.kind==='hoist'?.97:1.313;
    const top=Math.min(baseline+level,y1-.019);
    add(home||hall?'DarkWood':'Flaking',home?style.oak:hall?'seam':'smoked',baseline,top,.171,.036);
    add('Oak',home?'hide':'flue',baseline,baseline+SKIRT,.187,.067);
    add('Oak',home?'cedar':'iron',top-.055,top+.017,.186,.087);
    if(w>.6&&home) {
      const count=Math.max(1,Math.floor(w/.439));
      for(let i=1;i<count;i++)
        g.box('Oak','tarnish',...face.pos(x0+w*i/count,(top+baseline)*.5,-.195),...face.size(.029,top-baseline-.05,.019));
    }
  }
  for(const {face,u,sill,w,h,mid,head} of work.windows) {
    for(const hand of SIDES)
      g.box('Oak',home?'chalk':'iron',...face.pos(u+hand*(w*.5+.028),mid,-.161),...face.size(.099,h+.137,.11));
    g.box('Oak',home?'cedar':'iron',...face.pos(u,sill-.032,-.177),...face.size(w+.267,.089,.26));
    g.box('Oak','hide',...face.pos(u,head+.057,-.178),...face.size(w+.231,.117,.11));
  }
}
function floors(work,g) {
  const {site,style}=work;
  const {w,d,roof,levels}=site;
  if(site.kind==='mill') {
    for(const [x,y,z,width,h,depth] of work.decks)
      g.box(S.stone,'granite',x,y+h*.5+.003,z,width-.025,.006,depth-.006);
    return;
  }
  const hall=site.kind==='hall',cabin=site.kind==='hoist';
  const timber=['cedar','tarnish','seam','cork','wax'][style.seed%5];
  g.box(cabin?S.iron:S.parquet,hall?'mill':cabin?'slate':timber,0,.001,d*.5,w-.253,.004,d-.264);
  g.box('Cured',cabin?'smoked':hall?'flue':glaze('tag',style.wall,.327),0,roof-.053,d*.5,w-.141,.092,d-.11);
  for(const [x,y,z,width,h,depth] of work.decks) {
    g.box(S.parquet,glaze(timber,'twine',.146),x,y+h*.5+.001,z,width,.004,depth);
    g.box('Cured','twine',x,y-h*.5-.012,z,width,.024,depth);
  }
  if(hall)return;
  for(let i=0;i<levels;i++) {
    const ceiling=i===levels-1?roof:LOFT.rise-LOFT.slab;
    const left=site.stair?.hand<0&&i===0?-site.stair.edge:-w*.5;
    const right=site.stair?.hand>0&&i===0?site.stair.edge:w*.5;
    const beams=Math.max(4,Math.round(d/1.274));
    for(let j=0;j<=beams;j++)
      g.box('DarkWood',style.oak,(left+right)*.5,ceiling-.109,.245+(d-.49)*j/beams,right-left,.209,.152);
    for(const hand of SIDES) {
      const x=(hand<0?left+.199:right-.199);
      g.box('DarkWood','hide',x,ceiling-.092,d*.5,.164,.242,d-.283);
    }
  }
}
function staircase(work,g) {
  const {site:{stair,d},style}=work;
  if(!stair)return;
  const {start,end,tread,step,u,hand,edge}=stair;
  const {rise,width,flight}=LOFT;
  const rail=hand*(edge+.023),head=rise+.874;
  for(let i=0;i<flight;i++) {
    const y=(i+1)*step,z=start+tread*(i+.5);
    g.box('Oak',i%3===1?'cork':'cedar',u,y-.017,z-.018,width+.043,.05,tread+.048);
    g.box('Brass',style.brass,u,y+.004,z-tread*.5+.017,width-.021,.015,.037);
    g.box('Oak','mill',rail,y+.457,z,.047,.97,.048);
  }
  for(const z of [start+.056,end-.084]) {
    const y=z<d*.5?0:rise;
    g.box('Oak','hide',rail,y+.554,z,.113,1.116,.117);
    g.oval('Brass','brass',rail,y+1.107,z,.139,.142,.143);
  }
  for(const offset of [.013,.985])
    g.beam('DarkWood','hide',[rail,step*.5+offset,start],[rail,rise+.119+offset,end],.087);
  const front=start+.27;
  g.box('Oak',style.oak,rail,head,(front+end)*.5,.097,.097,end-front);
  g.box('Oak',style.oak,u,head,front,width,.081,.091);
  for(let i=0;i<=13;i++)
    g.box('Oak','cedar',rail,rise+.42,front+(end-front)*i/13,.047,.883,.046);
  for(let i=0;i<=5;i++)g.box('Oak','cedar',u+width*(i/5-.5),rise+.42,front,.046,.886,.046);
}

function lighting(work,g) {
  const {style,site}=work;
  for(const {x,y,z,kind,ceiling} of work.lamps) {
    if(kind==='fire')continue;
    if(kind==='reading') {
      g.drum('Brass','tarnish',x,y-.311,z,.118,.044,.081);
      g.drum('Brass','brass',x,y-.161,z,.017,.31);
      g.drum('Cloth',style.textile,x,y+.06,z,.184,.226,.105,14);
      g.drum('Brass','inlay',x,y-.054,z,.193,.018);
      g.oval(S.pendant,'noon',x,y-.063,z,.181,.116,.178);
      continue;
    }
    const big=kind==='works';
    const r=big?.419:kind==='opal'?.146:.247;
    g.drum('Metal','soot',x,ceiling-.081,z,r*.606,.157,r*.783,10);
    g.drum('Metal','iron',x,(ceiling+y)*.5,z,big?.023:.015,ceiling-y);
    if(kind!=='opal') {
      const finish=kind==='shade'?'patina':big?'smoked':style.textile;
      g.drum('Enamel',finish,x,y+r*.672,z,r,r*.711,r*.31,18);
      g.drum('Brass','inlay',x,y+r*.313,z,r*1.012,r*.091,r*.986,18);
      g.drum(S.pendant,'worklight',x,y+r*.264,z,r*.951,.019,r*.936,18);
    }
    g.oval(S.pendant,'noon',x,y,z,r*1.066,r*1.074,r*1.066,0,0,0,13);
    if(big)for(const side of SIDES)
      g.beam('Metal','soot',[x+side*r,y+.156,z],[x+side*r*.171,y-.267,z],.032);
  }
}

function panel(g,ink,x,y,z,w,h) {
  g.box('DarkWood','hide',x,y,z,w,h,.041);
  g.box('Oak',ink,x,y,z-.023,w-.069,h-.069,.036);
  if(w>.31&&h>.28)g.box('Oak',glaze(ink,'tarnish',.237),x,y,z-.047,w-.183,h-.148,.021);
}
function cabinet(g,style,{type,w,h,d,variant}) {
  const front=-d*.5,wood=style.oak;
  const trade=type==='counter';
  const shelves=type==='stock';
  const tall=type==='cupboard';
  const tone=trade?style.textile:tall?'cedar':wood;
  g.box('DarkWood','hide',0,.081,0,w-.037,.162,d-.074);
  g.box('Oak',wood,0,h-.047,0,w+.094,.096,d+.084);
  g.box('Oak','cedar',0,h-.123,0,w+.031,.061,d+.033);
  if(shelves) {
    g.box('DarkWood','hide',0,h*.496,d*.5-.032,w,h-.043,.064);
    for(const side of SIDES)g.box('Oak',wood,side*(w*.5-.048),h*.5,0,.096,h,d);
    for(let i=0;i<4;i++) {
      const top=.57+i*(h-.812)/4;
      g.box('Oak','cedar',0,top-.026,0,w-.049,.052,d+.032);
      g.box('Brass','tarnish',0,top-.034,front-.021,w-.038,.026,.026);
    }
    panel(g,tone,0,.327,front,w-.171,.387);
  } else {
    g.box(tall?'Oak':'DarkWood',wood,0,h*.5,.034,w-.053,h-.089,d-.069);
    if(type==='chest') {
      for(let i=0;i<3;i++) {
        const mid=.118+(i+.5)*(h-.201)/3;
        g.box('Oak',i===1?'mill':'cedar',0,mid,front,w-.067,(h-.201)/3-.014,.076);
        for(const side of SIDES)
          g.oval('Brass','inlay',side*w*.236,mid,front-.051,.053,.051,.057,0,0,0,7);
      }
    } else {
      const count=trade?Math.max(3,Math.round(w/.686)):2;
      for(let i=0;i<count;i++) {
        const px=(i+.5)*w/count-w*.5;
        panel(g,tone,px,h*.5,front,w/count-.023,h-.296);
        if(tall) {
          const k=i===0?-.057:.057;
          g.box('Brass','tarnish',k,1.09,front-.073,.079,.253,.037);
          g.oval('Brass','brass',k,1.071,front-.134,.069,.069,.086);
        }
      }
    }
  }
  if(tall||trade) {
    g.box('Brass',style.brass,0,h-.084,front-.04,w+.071,.026,.041);
    for(const hand of SIDES)g.box('Oak','hide',hand*(w*.5-.016),h*.5,front,.075,h-.122,.093);
  }
}
function table(g,style,{type,w,h,d}) {
  const bench=type==='bench',desk=type==='desk';
  const foot=bench?'Metal':'Oak';
  const ink=bench?'iron':style.oak;
  for(const sign of SIDES) {
    const x=(w*.5-.118)*sign;
    for(const edge of SIDES) {
      const z=edge*(d*.5-.114);
      if(bench)g.box(foot,ink,x,h*.5,z,.102,h,.102);
      else turned(g,foot,ink,x,0,z,.085,h-.045,POST,8);
      g.drum('Brass','tarnish',x,.052,z,.064,.079,.06,8);
    }
    g.box('Oak',style.oak,x,h-.154,0,.102,.156,d-.132);
    g.box('Oak',style.oak,0,h-.144,sign*(d*.5-.117),w-.126,.141,.101);
  }
  const boards=desk?1:bench?4:3;
  for(let i=0;i<boards;i++)
    g.box('Oak',tinted('cedar',.961+.055*i),0,h-.046,((i+.5)/boards-.5)*d,w,.092,d/boards-.004);
  if(desk)for(const sign of SIDES){
    g.box('Oak','seam',sign*w*.229,h-.173,-d*.5+.045,w*.437,.153,.081);
    g.oval('Brass','inlay',sign*w*.229,h-.156,-d*.5-.02,.069,.057,.064);
  }
  if(bench)g.box('Oak','hide',0,.178,0,w-.236,.071,d-.191);
}
function seat(g,style,{type,w,h,d}) {
  const bench=type==='pew',stool=type==='stool';
  const y=stool?h-.031:.457;
  for(const sign of SIDES)for(const rear of SIDES) {
    const x=sign*(w*.5-.069),z=rear*(d*.5-.059);
    const top=rear===1&&!stool?h:y;
    g.box('Oak',style.oak,x,top*.5,z,bench?.081:.052,top,bench?.081:.052);
  }
  g.box('Oak','cedar',0,y-.024,0,w,.064,d);
  if(!bench&&!stool)g.box('Leather',style.textile,0,y+.019,0,w-.031,.047,d-.044);
  if(stool)return;
  g.box('Oak',style.oak,0,h-.055,d*.5-.056,w,.127,.067);
  if(bench) {
    g.box('Oak','cedar',0,h-.303,d*.5-.063,w,.224,.048);
    g.box('Brass','tarnish',0,h-.023,d*.5-.104,w,.029,.026);
  } else for(let i=-1;i<=1;i++)g.box('Oak',style.oak,i*.094,.688,d*.5-.056,.032,.422,.04);
}

function bed(g,style,{w,h,d,variant}) {
  const half=w*.5,end=d*.5;
  g.box('DarkWood',style.oak,0,.33,0,w,.269,d);
  g.box('Cloth','tag',0,h-.109,0,w-.081,.221,d-.096);
  for(const hand of SIDES) {
    const x=hand*(half-.076);
    for(const side of SIDES) {
      const top=side>0?1.22:.768;
      const z=(end-.083)*side;
      g.box('Oak',style.oak,x,top*.5,z,.103,top,.103);
      g.oval('Brass',style.brass,x,top,z,.141,.154,.144);
    }
    g.box('Oak','hide',hand*(half-.023),.35,0,.083,.193,d);
  }
  panel(g,'cedar',0,.847,end-.057,w-.099,.653);
  g.box('Oak','seam',0,.618,-end+.073,w-.117,.132,.071);
  const pillows=w>1.5?2:1;
  for(let i=0;i<pillows;i++) {
    const u=((i+.5)/pillows-.5)*(w-.062);
    g.oval('Cloth',i?'foam':'quartz',u,h+.086,end-.454,Math.min(.892,w/pillows-.06),.274,.644,i?.075:-.073,-.206,0,14);
  }
  const cloth=style.textile;
  // Quilted surface drops over the rolled mattress on both sides. The
  // stitched seams, folds and turned-down edge follow the cloth in 3D.
  const quilt=(u,v,lip=false)=>{
    const cross=(u-.5)*2;
    const hang=Math.max(0,(Math.abs(cross)-.826)/.174);
    const sag=-.327*hang*hang;
    const wrinkle=.014*Math.cos(19.21*u+1.36*v)+.006*Math.sin(67*u-6*v);
    const tuck=lip?.163:.063;
    const finish=(v-.5)*(lip?.243:d-.787)+(lip?end-.924:-.245);
    const px=(half-.025)*cross*(1.179-.101*hang);
    const py=h+tuck+sag+wrinkle+.019*Math.sin(9*v)+.017*Math.sin(11*u+v);
    const pz=finish+.027*Math.cos(17*u)+.014*Math.sin(27*u);
    return [px,py,pz,Math.sign(cross)*hang,1-.883*hang,.059*Math.sin(17*v),u,v];
  };
  g.sheet(variant==='stripe'?'Cloth':S.cover,cloth,24,13,(u,v)=>quilt(u,v));
  g.sheet('Cloth',glaze(cloth,'twine',.676),24,4,(u,v)=>{const p=quilt(u,v,true);p[1]-=.054+.055*(1-Math.sin(Math.PI*v));return p});
}
function hearth(g,style,{type,w,h,d},ceiling) {
  const open=type==='hearth',factory=type==='furnace';
  const scaled=factory?1.934:1;
  const back=-d*.5;
  if(open||factory) {
    const arch=w*.6;
    g.box('Fired','flue',0,h*.5,d*.5-.11,w,h,.237);
    for(const hand of SIDES) {
      const edge=(w-arch)*.5;
      g.box(S.bricks,factory?'mill':'seam',hand*(w+arch)*.25,h*.497,0,edge,h*.994,d);
      g.box('Pale','pavement',hand*(w+arch)*.25,.089*scaled,back,w*.237,.181*scaled,.079);
    }
    g.box(S.bricks,'mill',0,(h+1.113*scaled)*.5,0,arch,h-1.113*scaled,d);
    g.box('Pale','granite',0,.079*scaled,back*.45,w+.071,.161*scaled,d*.68);
    g.box('Oak',factory?'iron':'hide',0,1.345*scaled,-.034,w+.107,.126*scaled,d+.092);
    g.box('Metal','pupil',0,.588*scaled,0,arch,.997*scaled,.079);
    // Taper the stone throat. Each wedge follows the arch rather than a
    // square brick outline around an emissive patch.
    const course=11;
    const radius=arch*.501;
    const sill=.732*scaled;
    for(let j=0;j<course;j++) {
      const a=Math.PI*(j+.5)/course;
      const px=radius*Math.cos(a),py=sill+.481*scaled*Math.sin(a);
      g.box('Fired',j%2?'seam':'mill',px,py,back-.028,arch*.149,.223*scaled,.146*scaled,0,0,a-HALF);
    }
    g.box('Pale','granite',0,.071*scaled,back-.142*scaled,w*1.029,.143*scaled,.48*scaled);
    g.box('Metal','soot',0,.427*scaled,back-.076*scaled,arch,.046*scaled,.057*scaled);
    for(let i=0;i<7;i++)g.box('Fired',i%2?'mill':'seam',0,1.117*scaled+.179*i*scaled,back-.013,arch*.961,.166*scaled,.052);
    for(let i=-3;i<=3;i++)
      g.box('Metal','soot',i*arch*.147,.324*scaled,back-.026,.035*scaled,.42*scaled,.041);
  } else {
    for(const a of SIDES)for(const b of SIDES)g.box('Metal','soot',a*w*.408,.13,b*d*.373,.127,.252,.136);
    g.box('Enamel',style.textile,0,.708,0,w,1.031,d);
    g.box('Metal','iron',0,h-.037,0,w+.051,.111,d+.061);
    g.box('Metal','soot',0,.7,back,.764,.611,.149);
    g.box('Brass','tarnish',0,.718,back-.083,.652,.49,.048);
    g.box('Metal','pupil',0,.726,back-.117,.591,.433,.027);
    g.drum('Pipe','iron',.335,(ceiling+h)*.5,.262,.103,ceiling-h+.043);
    for(let i=0;i<3;i++)g.drum('Pipe','soot',.335,h+.112+i*.563,.262,.126,.059);
    for(const hand of SIDES)g.oval('Brass','brass',hand*.477,1.056,back-.071,.085,.085,.099);
  }
  const fire=open||factory;
  const width=fire?w*.46:.512;
  const z=fire?back+.107:back-.141;
  const y=fire?.262*scaled:.574;
  if(!fire) {
    for(const x of [-.267,.267])g.drum('Metal','soot',x,h+.026,-.099,.166,.034,.17,14);
    g.box('Brass','bronze',-.398,.702,back-.171,.046,.298,.047);
    g.box('Brass','brass',-.315,.719,back-.204,.197,.042,.059);
    g.box('Metal','soot',0,.355,back-.043,.688,.093,.08);
    for(let j=-2;j<=2;j++)g.box('Metal','iron',j*.122,.354,back-.094,.02,.075,.029);
  }
  if(fire)for(let j=0;j<3;j++) {
    const thick=.071*scaled;
    g.pipe('Bark','hair',[-width*.476,y+j*.063,z+.133*j],[width*.476,y+.043,z+.026],thick,thick,8);
  }
  for(let i=-4;i<=4;i++) {
    const x=width*i/9;
    const h=(fire?.41*scaled:.182)*(1.006+.307*Math.cos(i*2.739)+.119*Math.sin(i*1.156));
    const r=width*(.083+.012*Math.cos(i*2.35));
    g.oval(S.ember,i%2?'poppy':'wax',x,y+h*.5,z,r*1.816,h,fire?r*1.41:.032,0,0,.237*Math.sin(i),7);
    g.oval(S.ember,'worklight',x,y+h*.303,z-r*.53,r*1.036,h*.477,fire?r*.891:.021,0,0,-.131,6);
  }
}
function screen(g,style,{w,h,d}) {
  for(const sign of SIDES)g.box('DarkWood','hide',0,h*.5,sign*d*.483,.097,h,.089);
  g.box('DarkWood','hide',0,h,0,.087,.092,d);
  g.sheet('Cloth',style.textile,19,4,(u,v)=>[.045*Math.sin(TAU*4*u),.131+(h-.139)*v,(u-.5)*d,1,0,.48*Math.cos(4*TAU*u),u,v]);
}

function washstand(g,style,item) {
  const {w,h,d}=item;
  table(g,style,item);
  const edge=d*.5-.076;
  g.box('Oak',style.oak,0,h+.087,edge,w,.173,.073);
  for(const side of SIDES)g.box('Oak',style.oak,side*(w*.5-.057),h+.392,edge,.072,.931,.072);
  g.box('Oak','hide',0,h+.763,edge,w-.114,.979,.058);
  g.box('Brass',style.brass,0,h+.763,edge-.044,w-.157,.934,.024);
  g.box('Polish','riverEye',0,h+.767,edge-.062,w-.214,.881,.027);
  g.box('Oak',style.oak,0,h+1.281,edge,w+.026,.092,.158);
  g.box('Oak','cedar',0,.201,0,w-.201,.071,d-.137);
  for(let i=0;i<3;i++)g.box('Cloth',i===1?style.textile:'twine',.042,.277+i*.06,-.019,.442,.058,.353,i*.036);
  g.pipe('Brass','tarnish',[-.369,h-.141,-d*.555],[.369,h-.141,-d*.555],.016,.016,8);
  for(const side of SIDES)g.box('Brass','bronze',side*.334,h-.141,-.251,.039,.039,.176);
  g.sheet('Cloth','quartz',12,6,(u,v)=>{
    const phase=u*TAU*3.24;
    return [.169+(u-.5)*.217,h-.547+.418*v+.018*Math.sin(17*u)*(1-v),
      -.346+.019*Math.sin(phase),.31*Math.cos(phase),0,-1,u,v,v<.168?style.textile:'quartz'];
  });
}
function fixture(work,g,item) {
  const {type}=item,style=work.style;
  if(type==='runner'||type==='mat') {
    const {w,d}=item;
    const ink=type==='mat'?'straw':style.textile;
    g.sheet(S.runner,ink,1,1,(u,v)=>[(u-.5)*w,item.h,(v-.5)*d,0,1,0,u,v]);
  } else if(['cupboard','stock','chest','counter'].includes(type))cabinet(g,style,item);
  else if(['table','desk','bench'].includes(type))table(g,style,item);
  else if(['chair','stool','pew'].includes(type))seat(g,style,item);
  else if(type==='bed')bed(g,style,item);
  else if(type==='wash')washstand(g,style,item);
  else if(['hearth','furnace','range'].includes(type))hearth(g,style,item,work.site.stair?LOFT.rise-LOFT.slab:work.site.roof);
  else if(type==='stand') {
    g.drum('Oak','hide',0,item.h*.5,0,.232,item.h,.191,12);
    g.drum('Oak','cedar',0,item.h-.034,0,.281,.068);
    g.oval('Enamel',style.textile,0,item.h+.213,0,.347,.436,.342);
    g.drum('Brass','inlay',0,item.h+.437,0,.076,.119);
  } else if(type==='screen')screen(g,style,item);
}
export function room(work,g,additional) {
  lined(work,g);floors(work,g);staircase(work,g);lighting(work,g);
  for(const item of work.furniture) {
    const local=new Draft(g.slots);
    fixture(work,local,item);
    if(!local.ids.length)additional?.(work,local,item);
    if(local.ids.length)g.put(local,item.x,item.y,item.z,item.yaw);
  }
}

function drapes(g,style,window,gen) {
  const {face,u,sill,w,h,mid,head}=window;
  const cloth=gen()>.49?style.textile:glaze(style.textile,'tag',.625);
  const clearance=gen()>.72?.38:.203;
  g.pipe('Brass',style.brass,face.pos(u-w*.5-.223,head+.166,-.289),face.pos(u+w*.5+.223,head+.166,-.289),.019);
  for(const hand of SIDES) {
    g.oval('Brass','brass',...face.pos(u+hand*(w*.5+.221),head+.166,-.289),.082,.082,.082);
    g.sheet(S.drape,cloth,16,9,(s,t)=>{
      const wave=TAU*(s*3.18+t*.113+gen()*.004);
      const tie=Math.exp(-Math.pow((t-.383)*5.2,2));
      const width=(clearance+.127*t-.108*tie)*w;
      const along=u+hand*(w*.5+.128-width*(1-s));
      const level=sill-.076+t*(h+.193)+.021*Math.sin(14.34*s)*(1-t);
      const drape=.331+.067*Math.cos(wave)*(1-.71*tie)+.017*Math.cos(6.2*t);
      const normal=face.front?[.49*Math.sin(wave),0,-face.sign]:[-face.sign,0,.49*Math.sin(wave)];
      return [...face.pos(along,level,-drape),...normal,s*.44,t*1.381];
    });
    for(let i=0;i<5;i++) {
      const t=u+hand*(w*.5+.122-i*.053);
      const p=face.pos(t,head+.137,-.295);
      g.ring('Brass',style.brass,...p,.043,.007,0,face.front?HALF:0,8);
    }
  }
}
export function hangings(work,g,press) {
  const {site,style}=work;
  if(site.kind!=='house')return;
  const gen=mulberry32(style.seed^281397);
  for(const window of work.windows) {
    if(window.face.side===0&&window.sill<2&&site.trade)continue;
    if(window.face.side>1&&gen()<.67)continue;
    if(site.stair&&window.face.side>1&&window.face.sign===site.stair.hand)continue;
    drapes(g,style,window,gen);
  }
  for(let i=0;i<site.levels;i++) {
    const y=1.93+i*LOFT.rise;
    if(!i&&site.trade)continue;
    const frame=new Draft(g.slots);
    frame.box('Oak','hide',0,0,0,1.712,.816,.103);
    frame.box('Brass','brass',0,0,-.06,1.589,.714,.031);
    const first=frame.ids.length;
    press.stamp(frame,site,0,0,-.079,1.531,.665,Math.PI,style.seed+i);
    for(let k=first;k<frame.ids.length;k++)frame.ids[k]=S.print;
    if(i)g.put(frame,0,y,site.d-.244);
    else {
      // A stove flue rises in the centre of the back wall.
      const side=Math.sign(site.doors[0].u);
      g.put(frame,side*(site.w*.5-.244),y,site.d*.488,side*HALF,.81);
    }
  }
  const hand=Math.sign(site.doors[0].u);
  const u=hand*(site.w*.5-.262);
  const clock=new Draft(g.slots);
  timepiece(clock,0,0,0,.233,'brass',true);
  g.put(clock,u,site.trade?2.181:2.574,site.d*.51,hand*HALF);
}
