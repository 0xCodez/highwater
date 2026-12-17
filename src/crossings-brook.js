import {mix,TAU} from './field.js';
import {SIDES,UP,EAST,SOUTH,add,path,glaze,tinted,stream,bevel,section} from './crossings-craft.js';

const BROOK={x:-17,z:-86,spring:34.836,opening:2.72,outer:3.358,half:1.835,coping:3.821,end:7.5};
const {x:axis,z:centre,spring,opening,outer,half,coping,end}=BROOK;
const circle=(a,r)=>[axis+Math.cos(a)*r,spring+Math.sin(a)*r];
const faceOf=(side,offset=0)=>centre+side*(half+offset);
const JAMB=opening-.038;
const JOINT=.019;
const THICKNESS=.642;
const STRETCHERS=11;
const HEADERS=6;
const LIME=['slate','granite','pavement','iron'];
const TOP=spring+coping+.3215;

function stone(skin,side,left,right,low,high,z,ink,cut) {
  const points=[[left,low],[right,low],[right,high],[left,high]];
  skin.facing('Granite',ink,points,faceOf(side,-.024),faceOf(side,z),cut);
}

// The north face receives less sun. Both wing walls have staggered headers,
// broken joints, a course of skewbacks, then wedges cut back against the arch.
function wing(skin,side,direction,rng) {
  const edge=(x,y)=>[axis+direction*x,spring+y];
  for(let row=-STRETCHERS;row<HEADERS;row++) {
    const lo=row*THICKNESS,hi=Math.min(coping,lo+THICKNESS);
    const cut=y=>y<0?JAMB:Math.sqrt(Math.max(.008,outer**2-y*y));
    const near=row<0?JAMB:cut(lo);
    const top=row<0?JAMB:cut(hi);
    let start=near;
    let index=0;
    while(start<end-.02){
      const header=index===0&&row%2===0;
      let width=header?rng(.65,.87):rng(.93,1.362);
      if(end-start-width<.559)width=end-start;
      const limit=start+width;
      const front=rng(.117,.199);
      const hue=glaze(LIME[(row+STRETCHERS+index)%4],'granite',rng(.19,.79));
      const tint=tinted(hue,rng(.86,1.15)*(side<0?.93:1));
      const bottom=lo+JOINT*.48,upper=hi-JOINT*.48;
      const inner=index===0?top:start;
      const points=[edge(start+JOINT*.5,bottom),edge(limit-JOINT*.5,bottom),
        edge(limit-JOINT*.5,upper),edge(inner+JOINT*.5,upper)];
      skin.facing('Granite',tint,direction>0?points:points.reverse(),faceOf(side,-.028),
        faceOf(side,front),rng(.023,.048));
      start=limit;
      index++;
    }
  }
  // The spring is a continuous block, not a decorative stone over the void.
  const seat=axis+direction*(opening+.469);
  stone(skin,side,seat-.51,seat+.51,spring-.23,spring+.045,.262,'pavement',.036);
  stone(skin,side,seat-.453,seat+.453,spring-.32,spring-.229,.219,'slate',.012);
  for(let j=0;j<4;j++) {
    const x=axis+direction*(8.11+1.084*j),y=spring+coping+.241-1.354*j;
    stone(skin,side,x-.555,x+.555,y-1.36,y-.074,.137,'slate',.032);
    if(side===1)skin.member('Weathered','granite',[x,y,centre-2.019],[x,y,centre+2.019],1.15,.155,.028,EAST);
  }
}

function voussoirs(skin,side,rng) {
  const count=23;
  // Continuous lime bed behind the individual wedges. Without it the sky
  // shows through their radial joints when looking up from the stream.
  const bed=opening-.024;
  const ring=path(count,t=>[...circle(t*Math.PI,(bed+outer)*.5),faceOf(side,.09)]);
  skin.roll('Slate','iron',ring,SOUTH,section(.27,outer-bed),false);
  for(let i=0;i<count;i++) {
    const key=i===Math.floor(count/2);
    const a=Math.PI*i/count+.003,b=Math.PI*(i+1)/count-.003;
    const radius=key?outer+.261:outer+rng(-.014,.014);
    const inner=key?opening-.057:opening-.041;
    const outline=[circle(a,inner),circle(a,radius),circle(b,radius),circle(b,inner)];
    const shade=key?'chalk':glaze('pavement','chalk',rng(.07,.65));
    skin.facing('Weathered',shade,outline,faceOf(side,-.055),faceOf(side,key?.408:rng(.245,.293)),key?.039:.024);
    if(!key)skin.facing('Slate','granite',[circle(a,outer),circle(a,outer+.093),
      circle(b,outer+.093),circle(b,outer)],faceOf(side,.049),faceOf(side,.204),.014);
  }
  // The foundry sun from the Works gate, sunk into the key above two bars.
  const pin=[axis,spring+3.194,faceOf(side,.405)];
  const along=d=>add(pin,SOUTH,d*side);
  skin.turn('Metal','smoked',pin,[[0,.185],[side*.028,.172],[side*.028,0]],18,2);
  skin.turn('Brass','tarnish',pin,[[side*.024,.182],[side*.044,.175],[side*.044,.155]],18,2);
  skin.turn('Brass','inlay',add(along(.026),UP,.039),[[0,.064],[side*.024,.061],[side*.024,0]],15,2);
  for(const h of [-.051,-.087])skin.box('Brass','bronze',axis,pin[1]+h,along(.04)[2],h<-.06?.15:.226,.018,.023);
}

function soffit(skin,rng) {
  // The nineteen existing collision facets are also the beds of the vault.
  // Reveal mortar along the staggered joints and below the two impost bands.
  const segments=19;
  for(let i=0;i<segments;i++) {
    const a=i*Math.PI/segments+.0025,b=(i+1)*Math.PI/segments-.0025;
    const spans=i%2?6:5;
    for(let j=0;j<spans;j++) {
      const stone=tinted(glaze('slate','pavement',rng(.11,.83)),rng(.836,1.129));
      const low=mix(-half,half,j/spans)+.009,high=mix(-half,half,(j+1)/spans)-.009;
      const radius=opening-rng(.022,.043);
      const p=(angle,z,r=radius)=>[...circle(angle,r),centre+z];
      skin.face('Granite',stone,[p(a,low),p(a,high),p(b,high),p(b,low)]);
      for(const angle of [a,b])skin.face('Slate','iron',[p(angle,low),p(angle,high),
        p(angle,high,opening+.012),p(angle,low,opening+.012)]);
      for(const edge of [low,high])skin.face('Slate','iron',[p(a,edge),p(b,edge),p(b,edge,opening),p(a,edge,opening)]);
    }
  }
  for(const dir of SIDES) {
    const x=axis+dir*opening;
    for(let j=0;j<STRETCHERS;j++) {
      const low=spring-(j+1)*THICKNESS+.01,high=low+THICKNESS-.021;
      const edges=j%2?[-half,-1.22,-.17,.82,half]:[-half,-.74,.351,1.39,half];
      for(let k=1;k<edges.length;k++) {
        const a=centre+edges[k-1]+.009,b=centre+edges[k]-.009;
        skin.facing('Granite',glaze('iron','granite',rng(.196,.94)),
          [[a,low],[b,low],[b,high],[a,high]],x+dir*.02,x-dir*rng(.024,.054),.015,0);
      }
    }
    skin.roll('Weathered','pavement',[[x,spring-.146,centre-half],[x,spring-.146,centre+half]],EAST,
      bevel(.173,.174,.029));
  }
}

export function brook(skin) {
  const rng=stream(58029);
  for(const side of SIDES) {
    for(const dir of SIDES)wing(skin,side,dir,rng);
    voussoirs(skin,side,rng);
    // The gutter throws the drip clear of the masonry. Individual capstones
    // let the stepped approach meet the original fence without a raised wall.
    const top=spring+coping;
    const gutter=faceOf(side,.203);
    skin.member('Slate','iron',[axis-7.58,top-.014,gutter],[axis+7.58,top-.014,gutter],.182,.113,.019);
    for(let i=0;i<13;i++) {
      const start=axis-7.66+i*15.32/13;
      stone(skin,side,start+.009,start+15.32/13-.009,top+.039,top+.329,.274,
        glaze('pavement','slate',rng(.24,.79)),.027);
    }
  }
  soffit(skin,rng);
}

function crest(skin,rng) {
  // Running bond across the old maintenance path, flush with the original
  // cap. Original posts, crossing wires and the camera fence remain intact.
  const across=2*half/5;
  for(let row=0;row<5;row++) {
    const z=centre-half+across*row;
    let x=axis-7.645;
    for(let i=0;x<axis+7.64;i++) {
      const width=i===0&&row%2?.527:rng(.83,1.167);
      let next=x+width;
      if(axis+7.645-next<.477)next=axis+7.645;
      const border=[[x+.009,z+.009],[next-.009,z+.009],[next-.009,z+across-.009],[x+.009,z+across-.009]];
      skin.facing('Granite',glaze('slate','pavement',rng(.21,.78)),border,TOP-.062,TOP+.009,.019,1);
      x=next;
    }
  }
  for(let i=0;i<=6;i++) {
    const x=mix(-24.165,-9.834,i/6),z=centre+.9;
    const seat=[x,TOP,z];
    skin.member('Metal','iron',seat,add(seat,UP,.053),.261,.287,.021,EAST);
    skin.turn('Metal','smoked',seat,[[.049,.116],[.081,.107],[.143,.072],[.293,.064]],9);
    for(const dx of SIDES)for(const dz of SIDES)skin.stud([x+.091*dx,TOP+.054,z+.105*dz],.021,1,1,'tarnish');
    for(const strand of [1,3,5,7]) {
      const knot=add(seat,UP,.1575+strand*.389);
      skin.turn('Brass','tarnish',knot,[[-.039,.068],[-.032,.076],[.031,.076],[.039,.064]],9);
      skin.stud(add(knot,SOUTH,-.069),.024,2,-1,'iron');
    }
  }
}

function fern(skin,base,side,length,seed,rng) {
  const lift=rng(.089,.206),dx=rng(-.38,.38);
  const stem=t=>add(base,[dx*t+.05*Math.sin(t*4+seed),lift*Math.sin(t*Math.PI)-length*t*t,side*(.17*t+.018)]);
  skin.cable('Bark','larch',path(6,stem),.0062,4);
  for(let i=1;i<=8;i++) {
    const t=i/9.2,leaf=stem(t);
    const spread=length*rng(.12,.223)*Math.sin(Math.PI*t)**.64;
    for(const hand of SIDES) {
      const tip=add(leaf,[hand*spread,-.076*t,side*rng(.017,.059)]);
      const keel=add(leaf,[hand*spread*.534,-.021*t,side*.049]);
      const shoulder=add(keel,[0,spread*.18,-side*.029]);
      const heel=add(keel,[0,-spread*.161,-side*.022]);
      const tint=glaze('larch','willow',rng(.08,.85));
      const first=skin.ids.length;
      skin.face('Petals',tint,[leaf,shoulder,tip,keel]);
      skin.face('Petals',tinted(tint,.684),[leaf,keel,tip,heel]);
      // Wind weight follows the folded blade from its fixed stem to the tip.
      for(let k=0;k<8;k++)skin.dyes[(first+k)*4+3]=[0,56,118,56][k%4];
    }
  }
}

export function brookDetail(skin) {
  const rng=stream(477029);
  crest(skin,stream(477030));
  for(const side of SIDES)for(const dir of SIDES) {
    const z=faceOf(side,.183);
    // An old socket and a rust trail under each outfall, well clear of the
    // stone floor. Water collects under both wing walls and at the spring.
    const drain=[axis+dir*3.94,spring+2.133,z];
    const barrel=(offset,radius)=>[side*offset,radius];
    skin.turn('Metal','tarnish',drain,[barrel(-.143,.147),barrel(.096,.144),barrel(.096,.163),
      barrel(.137,.162),barrel(.137,.109)],12,2);
    skin.turn('Metal','coal',drain,[barrel(.137,.109),barrel(.037,.102),barrel(.037,0)],12,2);
    const plate=[axis+dir*3.51,spring-.996,z];
    for(let i=0;i<4;i++) {
      const a=(i+.5)*TAU/4;
      skin.beam('Metal','soot',plate,add(plate,[Math.cos(a)*.371,Math.sin(a)*.371,0]),.078,.061);
    }
    skin.turn('Metal','iron',plate,[barrel(-.071,.128),barrel(.061,.122),barrel(.061,0)],10,2);
    skin.stud(add(plate,SOUTH,side*.062),.078,2,side,'tarnish');
    for(const [dx,h] of [[3.79,3.83],[5.19,3.19],[6.49,2.58],[3.91,1.94],[2.97,-.264],
      [3.01,-2.56],[3.52,-3.21],[5.08,-4.45]]) {
      const root=[axis+dir*dx,spring+h,z];
      const count=rng(3,6);
      for(let j=0;j<count;j++) {
        const base=add(root,[rng(-.265,.272),rng(-.018,.022),side*.008]);
        skin.oval('Meadow',glaze('larch','clover',rng()),...base,rng(.172,.439),rng(.048,.131),.109,0,0,0,6);
        if(j<2)fern(skin,base,side,rng(.291,.724),j,rng);
      }
    }
  }
}
