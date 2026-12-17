// Street fittings are a second, shorter-range batch. The silhouette, real
// window holes, ground contacts and latched doors stay present at all ranges.
import {TAU,mulberry32} from './field.js';
import {SIDES,LOFT} from './village-plan.js';
import {tinted} from './village-geometry.js';
const PI=Math.PI;
const PETALS=['poppy','thistle','pollen','foam','jewel','cornflower'];
const CANVAS=['signal','ocean','patina','enamel','pine','lake','mill','lilac'];

function lantern(draft,x,y,z,side=-1,scale=1) {
  const p=z+side*.301*scale;
  draft.box('Metal','iron',x,y+.166*scale,z,.127*scale,.327*scale,.103);
  draft.beam('Metal','soot',[x,y+.223*scale,z],[x,y+.31*scale,p],.048);
  draft.drum('Metal','soot',x,y+.177*scale,p,.206*scale,.156*scale,.081*scale,9);
  draft.drum('Brass','inlay',x,y+.089*scale,p,.201*scale,.043*scale,.19*scale,9);
  draft.oval('Lamp','worklight',x,y,p,.238*scale,.276*scale,.238*scale,0,0,0,9);
  draft.drum('Brass','tarnish',x,y-.148*scale,p,.077*scale,.046*scale,.096*scale,8);
  for(const hand of SIDES)draft.beam('Metal','soot',[x+hand*.149*scale,y+.083*scale,p],[x+hand*.071*scale,y-.145*scale,p],.017);
}
function awning(draft,x,y,z,width,depth,ink,gen) {
  const stripes=2*Math.round(width/.668)+1;
  const pitch=width/stripes;
  const drop=.264+gen()*.111;
  for(let i=0;i<stripes;i++) {
    const start=x-width*.5+i*pitch;
    const cloth=tinted(i%2?'tag':ink,.923+gen()*.115);
    function point(u,v) {
      const fold=Math.sin(PI*u);
      const slope=-drop*v-.061*Math.sin(PI*v)-.023*fold;
      return [start+u*pitch,y+slope,z-depth*v,0,.953,-.301,u*.42,v*.94];
    }
    draft.sheet('Cloth',cloth,4,4,point);
    draft.sheet('Linen',cloth,5,2,(u,v)=>{
      const p=point(u,1),fringe=.108+.084*Math.sin(u*PI);
      return [p[0],p[1]-v*fringe,p[2]-.014*v,0,0,-1,u*.41,v*.27];
    });
  }
  draft.box('Oak','hide',x,y,z,width+.128,.113,.112);
  draft.box('Metal','iron',x,y-drop-.039,z-depth+.044,width+.035,.072,.066);
  for(const hand of SIDES) {
    const u=x+hand*(width*.5-.069);
    draft.pipe('Metal','tarnish',[u,y-.852,z],[u,y-drop-.031,z-depth+.073],.035,.036,7);
    draft.pipe('Metal','iron',[u,y-.023,z],[u,y-drop-.031,z-depth+.073],.038,.038,7);
    draft.oval('Brass','inlay',u,y-drop,z-depth,.101,.104,.098);
  }
}
function boxFlowers(draft,x,y,z,w,gen,ink) {
  const n=Math.max(3,Math.round(w*3.58));
  draft.box('Flaking',ink,x,y-.092,z,w,.201,.246);
  draft.box('DarkWood','hair',x,y+.018,z,w-.048,.041,.182);
  for(const hand of SIDES)draft.box('Metal','tarnish',x+hand*w*.344,y-.147,z,.052,.273,.277);
  const bloom=PETALS[Math.floor(gen()*PETALS.length)];
  for(let j=0;j<n;j++) {
    const u=x+w*((j+.5)/n-.5),h=.119+gen()*.224;
    for(let k=0;k<4;k++) {
      const a=TAU*gen();
      const point=[u+.123*Math.sin(a),y+h*(.3+.43*gen()),z+.147*Math.cos(a)];
      draft.triangle('Cloth',k%2?'clover':'leaf',[u,y,z],[point[0]-.073,point[1],point[2]],point);
    }
    draft.beam('Oak','clover',[u,y,z],[u+.053,y+h,z-.072],.014);
    draft.oval('Cloth',bloom,u+.053,y+h,z-.072,.133,.103,.11,0,0,0,6);
  }
}
function windows(work,draft,gen) {
  const {site,colours:paint}=work;
  const factory=site.kind==='mill'||site.kind==='hall';
  for(const {face,u,sill,head,w,h,mid} of work.windows) {
    const plinth=factory?.225:.144;
    draft.box('Concrete','pavement',...face.pos(u,sill-plinth*.51,.089),...face.size(w+.31,plinth,.428));
    draft.box('Tin',paint.roof,...face.pos(u,head+.17,.137),...face.size(w+.285,.059,.341));
    const n=factory?5:w>1.664?3:2;
    for(let j=1;j<n;j++) {
      if(j*2===n)continue;
      draft.box(factory?'Metal':'Oak',paint.trim,...face.pos(u+w*(j/n-.5),mid,.073),...face.size(.044,h,.057));
    }
    const rows=factory?Math.max(4,Math.round(h/.66)):3;
    for(let i=1;i<rows;i++) {
      if(i*2===rows)continue;
      draft.box(factory?'Metal':'Oak',paint.trim,...face.pos(u,sill+h*i/rows,.076),...face.size(w,.042,.057));
    }
    if(factory||site.kind==='hoist')continue;
    if(face.side===0&&sill<1.25&&w>1.03&&gen()<.46)
      boxFlowers(draft,u,sill-.047,-.399,w+.029,gen,paint.door);
    const fit=face.side===1||face.side===0&&sill>3;
    if(fit&&gen()>.48)for(const sign of SIDES) {
      const offset=sign*(w*.5+.262),open=gen()>.25;
      const tilt=sign*face.sign*(open?.123:.861);
      const p=face.pos(u+offset,mid,.278);
      draft.box('Flaking',paint.door,...p,.312,h+.116,.063,tilt);
      for(let i=0;i<7;i++)draft.box('Oak',tinted(paint.door,.69),p[0],sill+.111+i*(h-.194)/6,p[2]+face.sign*.045,.269,.063,.053,tilt);
    }
  }
}
function door(work,draft) {
  const {leaf,site,colours:paint}=work;
  if(!leaf)return;
  const {x,z,yaw,span,h}=leaf;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const local=(a,y,d)=>[x+c*a+s*d,y,z-s*a+c*d];
  for(const edge of SIDES) {
    const trim=local(edge*(span*.5-.065),h*.5,0);
    draft.box('DarkWood','hide',...trim,.109,h,.132,yaw);
    for(const height of [.54,1.702]) {
      const raised=local(0,height,edge*.042);
      draft.box('Oak',paint.trim,...raised,span-.302,height>1?.986:.751,.045,yaw);
      draft.box('Flaking',paint.door,...local(0,height,edge*.068),span-.393,height>1?.905:.672,.029,yaw);
    }
    draft.box('Brass','brass',...local(span*.5-.149,1.071,edge*.071),.113,.269,.081,yaw);
    draft.oval('Brass','inlay',...local(span*.5-.149,1.107,edge*.138),.112,.112,.122,yaw);
  }
  for(const y of [.339,1.936])draft.drum('Metal','iron',...local(-span*.5,y,.017),.046,.21);
  const u=site.doors[0].u;
  for(const hand of SIDES) {
    const px=u+hand*.826;
    draft.box('Oak',paint.trim,px,1.203,-.224,.073,2.401,.067);
    draft.box('Concrete','granite',px,.145,-.225,.25,.286,.231);
  }
  draft.box('Oak',paint.trim,u,2.47,-.226,1.929,.136,.125);
}
function cottage(work,draft,signs,press,gen) {
  const {site,colours:paint,roof}=work;
  const {w,d,levels,style,index}=site;
  const u=site.doors[0].u,hand=Math.sign(u);
  const {span,length,slope,peak,low}=roof;
  const pitches=Math.max(7,Math.round(w/.717));
  for(const edge of SIDES) {
    const line=d*.5+edge*span;
    const mid=d*.5+edge*span*.5;
    for(let i=0;i<=pitches;i++) {
      const x=(i/pitches-.5)*(w+.326);
      draft.box('Metal',tinted(paint.roof,.751),x,(peak+low)*.5+.089,mid,.037,.046,length,0,edge*slope);
    }
    for(const side of SIDES)draft.box('DarkWood','cedar',side*(w*.5+.226),(peak+low)*.5-.037,mid,.138,.227,length+.148,0,edge*slope);
    draft.pipe('Tin','iron',[-w*.5-.325,low-.051,line],[w*.5+.325,low-.051,line],.095,.095,8);
    const x=edge*(w*.5-.233);
    draft.pipe('Metal','iron',[x,-.331,-.284],[x,low-.098,-.284],.056,.064,8);
    for(let i=.31;i<low;i+=1.171)draft.drum('Metal','soot',x,i,-.284,.08,.077,.08,7);
    draft.box('Oak','flue',x,site.roof-.13,d*.5,.118,.153,d+.152);
    const px=edge*(w*.5+.181);
    for(let i=-2;i<=2;i++)draft.box('Metal','soot',px,site.roof+.639,d*.5+i*.117,.112,.486-.11*Math.abs(i),.071);
    // Stepped brick corner quoins.
    if(paint.base==='Fired'||paint.base==='Cured')for(let i=0;i<8;i++)
      draft.box('Pale',i%2?'pavement':'granite',edge*(w*.5-.105),.242+.373*i,-.127,i%2?.369:.223,.324,.107);
  }
  if((style+index)%3===1) {
    // Ventilated ridge monitor, open louvres above the laundry loft.
    const ridgeWidth=(style%2?1.72:2.36);
    draft.box('Oak','hide',0,peak+.201,d*.5,ridgeWidth,.626,.743);
    for(const side of SIDES) {
      const z=d*.5+side*.384;
      for(let j=0;j<5;j++)draft.box('Flaking',paint.door,0,peak+.091+j*.092,z,ridgeWidth-.08,.043,.153,0,side*.302);
      for(const px of [-.47,0,.47])draft.box('Oak','hide',px*ridgeWidth,peak+.217,z,.069,.626,.087);
    }
    draft.box('Tin',paint.roof,0,peak+.552,d*.5,ridgeWidth+.241,.098,1.031);
  } else if(style%3===0) {
    const x=(w*.5-.998)*hand;
    draft.drum('Metal','iron',x,peak+.423,d*.5,.037,1.145,.029,7);
    draft.oval('Brass','tarnish',x,peak+1.031,d*.5,.148,.142,.144);
    draft.box('Brass','bronze',x,peak+.767,d*.5,.921,.037,.043);
    draft.triangle('Metal','tarnish',[x-.623,peak+.768,d*.5],[x-.353,peak+.874,d*.5],[x-.353,peak+.632,d*.5]);
    draft.box('Tin','iron',x+.344,peak+.767,d*.5,.194,.193,.02);
  }
  if(levels===2&&style%2===0) {
    for(let i=0;i<4;i++) {
      const x=(i/3-.5)*(w-.551);
      draft.box('DarkWood','flue',x,4.758,-.146,.119,2.977,.144);
      if(i!==3)draft.beam('Oak','hide',[x,3.232,-.16],[x+(w-.551)/3,4.072,-.16],.109);
    }
  }
  if(site.trade) {
    // Lettering sits on the leading frame, above the striped awning.
    // The old eaves used to hide the name from a person in the street.
    const start=u-hand*.936;
    const end=-hand*(w*.5-.362);
    const width=Math.abs(end-start);
    const covered=site.id!=='H00'&&site.id!=='H41'&&width>1.27;
    const reach=covered?1.124+gen()*.364:0;
    const x=covered?(start+end)*.5:site.id==='H00'?-.269:0;
    const sy=covered?2.614:2.789;
    const l=covered?Math.min(width+.026,3.857):Math.min(w-.716,3.985);
    const z=covered?-.284-reach:-.579;
    if(covered)awning(draft,x,2.554,-.266,width,reach,CANVAS[(index+style)%CANVAS.length],gen);
    for(const edge of SIDES) {
      const px=x+edge*l*.411;
      draft.beam('Metal','iron',[px,sy+.144,-.157],[px,sy+.043,z],.052);
      draft.box('Metal','soot',px,sy-.097,z+.094,.063,.518,.063);
    }
    draft.box('Flaking',paint.door,x,sy,z,l,.635,.136);
    for(const side of SIDES)draft.box('Brass','brass',x,sy+side*.306,z-.069,l+.045,.046,.09);
    press.stamp(signs,site,x,sy,z-.074,l-.085,.566);
    // The produce stall at the first bend owns its striped tent and ropes.
    if(site.id==='H00') {
      // Bridge the back of the existing market canopy to the new masonry.
      draft.box('Oak','cedar',-3.14,1.867,-.778,2.617,.134,1.638);
      for(const x of [-2.348,-4.083]) {
        draft.box('Oak','hide',x,.355,-.465,.122,3.087,.122);
        draft.beam('Oak','hide',[x,1.237,-.456],[x,1.841,-1.139],.101);
      }
    }
  } else {
    const upper=levels>1?2.91:2.817;
    draft.box('Tin',paint.roof,u,upper-.164,-.566,2.194,.083,1.099,0,-.245);
    for(const side of SIDES) {
      const x=u+side*.969;
      draft.beam('Oak','flue',[x,upper-.236,-.939],[x,upper-.845,-.174],.075);
      draft.box('Oak','cedar',x,upper-.089,-.59,.117,.089,.91,0,-.245);
    }
    const x=u-hand*1.096;
    draft.box('Flaking',paint.door,x,1.58,-.182,.438,.31,.103);
    press.stamp(signs,site,x,1.58,-.239,.421,.296);
  }
  const anchor=u+(site.trade&&site.id!=='H00'?hand:-hand)*1.049;
  lantern(draft,anchor,2.092,-.201,-1,.887);
}
function worksFront(work,draft,signs,press) {
  const {site}=work;
  const hall=site.kind==='hall';
  const mill=site.kind==='mill';
  for(const entry of site.doors) {
    const {u,back,width,height}=entry;
    const s=back?1:-1;
    const front=back?site.d:0;
    const h=mill?4.19:hall?3.02:2.386;
    for(const edge of SIDES) {
      const x=u+edge*(width*.5+.198);
      const z=front+s*.222;
      draft.box('Metal','iron',x,height+h*.5,z,.257,h,.291);
      for(const y of [.177,h-.19])draft.box('Brass','brass',x,height+y,z,.323,.239,.354);
      for(let j=.518;j<h-.25;j+=.489)
        draft.oval('Brass','tarnish',x,height+j,z+s*.152,.073,.073,.049,0,0,0,6);
      if(mill)lantern(draft,x+edge*.396,height+3.212,z,s,1.19);
    }
    if(hall) {
      const sideWidth=4.094-width*.5;
      const metal=back?'slate':'enamel';
      // Keep the relief wheel over the entrance. The name on either side
      // is clear of the brass rays and the live microphones in the yard.
      for(const edge of SIDES) {
        const centre=u+edge*(width*.5+sideWidth*.5);
        draft.box('Tin',metal,centre,3.209,front+s*.34,sideWidth,6.381,.047);
        draft.box('Metal','smoked',centre,2.517,front+s*.449,1.798,.526,.112);
        press.stamp(signs,site,centre,2.517,front+s*.514,1.706,.477,back?0:PI);
      }
      draft.box('Tin',metal,u,4.628,front+s*.34,width,3.537,.047);
      draft.box('Brass','brass',u,2.85,front+s*.416,width+.309,.113,.106);
    } else {
      const y=height+h+.328;
      const l=mill?3.785:2.535;
      draft.box('Flaking','smoked',u,y,front+s*.288,l,.56,.161);
      press.stamp(signs,site,u,y,front+s*.375,l-.101,.542,back?0:PI);
    }
    if(!mill)continue;
    draft.pipe('Tin','iron',[u-width*.5,height+h-.157,front],[u+width*.5,height+h-.157,front],.203,.203,13);
    for(let i=1;i<=9;i++) {
      const x=u-width*.5+width*i/10;
      draft.box('Metal','soot',x,height+h-.151,front,.042,.441,.447);
    }
    const reach=entry.steps*.305+.286;
    for(const sign of SIDES) {
      const x=u+sign*(width*.5-.19);
      for(let j=0;j<entry.steps;j+=2)
        draft.box('Enamel','pollen',x,height-.205*j+.005,front+s*(.218+.305*j),.177,.018,.071);
    }
  }
  if(mill)for(const sign of SIDES) {
    const x=sign*(site.w*.5-.719);
    const z=-.41;
    draft.drum('Pipe','iron',x,site.roof*.5,z,.136,site.roof+.332);
    for(let i=0;i<6;i++)draft.drum('Tin','tarnish',x,.592+1.71*i,z,.184,.128);
  }
}
export function facade(work,draft,signs,press) {
  const gen=mulberry32(work.style.seed^37149);
  windows(work,draft,gen);door(work,draft);
  if(work.site.kind==='house')cottage(work,draft,signs,press,gen);
  else worksFront(work,draft,signs,press);
}
