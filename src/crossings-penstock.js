// The service stair at the head of the cut ends just before the independent
// landing balustrade. Each pan lip lands at the surveyed 184 mm riser.
import {mix} from './field.js';
import {SIDES,EAST,SOUTH,UP,add,path,glaze,stream} from './crossings-craft.js';

const STAIR={foot:678.6,head:695.16,low:54.48,crest:60,z:506,rail:1.81,treads:30,posts:11,frames:9};
const {foot,head,low,crest,z,rail,treads,posts,frames}=STAIR;
const run=head-foot,step=run/treads,rise=(crest-low)/treads;
const angle=Math.atan2(crest-low,run);
const grade=(t,side,h=0,offset=0)=>[mix(foot,head,t),mix(low,crest,t)+h,z+side*(rail+offset)];
const onFlight=(x,south,y)=>x>foot-.143&&x<head-.05&&Math.abs(south-z)<1.98&&y>low-.085;
export const flightRows={
  WeirAbutment:(x,south,y,slot)=>slot==='Metal'&&onFlight(x,south,y),
  WeirFastenings:onFlight,WeirHandrail:onFlight,WeirLattice:true
};

function tread(skin,index,rng) {
  const x=foot+index*step,height=low+(index+1)*rise;
  const point=(dx,h,s)=>[x+dx,height+h,z+s];
  const wash=glaze('iron','conduit',rng(.234,.73));
  const span=1.902;
  // Folded sheet with a return and a recessed, pressed angle on each riser.
  const fold=[[.004,-.023],[.019,.001],[step-.008,.001],[step-.003,-.014],
    [step-.003,-.05],[.062,-.05],[.062,-.182],[.017,-.182],[.006,-.161]];
  skin.roll('Tin',wash,pointLine(span),EAST,fold,false);
  function pointLine(half){return [point(0,0,-half),point(0,0,half)]}
  const nose=[[.097,-.005],[.087,.009],[.009,.009],[-.009,-.008],[-.009,-.032],[.019,-.037],[.032,-.005]];
  skin.roll('Metal','silver',pointLine(1.738),EAST,nose,false);
  skin.box('Metal','soot',x+.054,height+.0096,z,.028,.003,3.319);
  skin.box('BlueIron','smoked',x+.009,height-.152,z,.014,.057,3.705);
  for(const sign of SIDES) {
    const edge=sign*1.551;
    const side=s=>edge+sign*s;
    const shade=glaze('pollen','honey',rng(0,.372));
    // A worn yellow insert wraps the nosing. Leave two bare screw heads in
    // the top and one in the web so the eye reads the depth of each step.
    skin.member('Enamel',shade,point(.037,-.004,side(-.167)),point(.037,-.004,side(.167)),.096,.033,.009,EAST);
    skin.box('Enamel',shade,x+.001,height-.046,z+edge,.024,.061,.334);
    for(const d of [-.099,0,.099]){
      skin.face('Metal','soot',[point(-.01,.0129,side(d-.039)),point(.077,.0129,side(d+.007)),
        point(.077,.0129,side(d+.049)),point(-.01,.0129,side(d+.003))]);
    }
    for(const d of [-.826,.127])skin.stud(point(.023,.01,side(d)),.015,1,1,'iron');
    skin.stud(point(.004,-.093,edge),.022,0,-1,'iron');
    for(const dx of [.191,.415])skin.stud(point(dx,.002,edge),.018,1,1,'iron');
    // Short ventilation slots in the vertical return, sheltered by the rim.
    for(let k=0;k<6;k++){
      const s=sign*(.884+k*.081);
      skin.face('Metal','pupil',[point(.002,-.116,s-.018),point(.002,-.061,s+.002),
        point(.002,-.061,s+.034),point(.002,-.116,s+.014)]);
    }
  }
}

function guard(skin,side) {
  const position=(t,h,offset=0)=>grade(t,side,h+.069,offset);
  const p=(i,h,d=0)=>position(i/posts,h,d);
  const axis=[Math.cos(angle),Math.sin(angle),0];
  // The return bends back to the middle rail, easing the sharp entrance at
  // the bottom. Tube centres and kick plates follow the collision barriers.
  skin.member('Metal','smoked',p(0,.094),p(posts,.094),.081,.164,.009);
  skin.pipe('BlueIron','conduit',p(0,.469),p(posts,.469),.021,.021,7);
  skin.pipe('BlueIron','conduit',p(0,.766),p(posts,.766),.024,.024,7);
  const sweep=path(12,t=>add(p(0,.922),[-.127*Math.sin(t*Math.PI),-.156*Math.cos(t*Math.PI),0]));
  skin.cable('Pipe','silver',[...sweep,p(posts,1.077)],.046,12);
  for(let i=0;i<=posts;i++) {
    const at=(h,d=0)=>p(i,h,d);
    const anchor=at(0);
    const [x,y,s]=anchor;
    const marker=i%3===0||i===posts;
    const enamel=marker?'pollen':'inlet';
    if(i<posts) {
      skin.turn('BlueIron','smoked',anchor,[[-.24,.063],[-.033,.089],[.117,.087],[.181,.079],[.215,.054],
        [.378,.051],[.431,.046],[.991,.046],[1.035,.055],[1.081,.056]],9);
      skin.member('Metal','iron',at(-.033),at(.063),.213,.228,.021,EAST);
      for(const dx of [-.072,.072])for(const dz of [-.065,.065])skin.stud([x+dx,y+.063,s+dz],.021,1,1,'tarnish');
    }
    for(const height of [.469,.766,1.078]) {
      const r=height>1?.061:.036;
      skin.pipe('Metal','iron',add(at(height),axis,-.089),add(at(height),axis,.089),r,r,9);
      for(const sign of SIDES)skin.pipe('Metal','conduit',add(at(height),axis,sign*.073),
        add(at(height),axis,sign*.105),r*1.09,r*.938,9);
      skin.stud(at(height,-r),.017,2,-side,'iron');
    }
    skin.turn('Enamel',enamel,anchor,[[.844,.048],[.858,.056],[.958,.056],[.969,.048]],10);
    for(const h of [.862,.946])skin.drum('Metal','tarnish',x,y+h,s,.058,.014,.058,10);
    if(!marker)continue;
    // Hooded foot lights point down the stairs. Both the ceramic ferrule
    // and the bent guard stay within the outside face of the post.
    skin.turn('Metal','smoked',anchor,[[.201,.073],[.223,.101],[.244,.096]],10);
    skin.turn('Lamp','worklight',anchor,[[.245,.074],[.351,.078]],10);
    skin.turn('Metal','smoked',anchor,[[.348,.13],[.367,.135],[.402,.073],[.417,.042]],10);
    for(const sign of SIDES)skin.pipe('Metal','iron',[x+sign*.083,y+.236,s],[x+sign*.083,y+.371,s],.009,.009,5);
  }
}

function trellis(skin,side) {
  const high=-.265,lowChord=-2.104;
  const p=(i,h,d=0)=>grade(i/frames,side,h,d);
  const section=[[-.158,-.153],[.158,-.153],[.158,-.111],[.029,-.111],[.029,.111],[.158,.111],
    [.158,.153],[-.158,.153],[-.158,.111],[-.029,.111],[-.029,-.111],[-.158,-.111]];
  for(const h of [high,lowChord])skin.roll('BlueIron','smoked',[p(0,h),p(frames,h)],SOUTH,section);
  for(let i=0;i<=frames;i++) {
    skin.member('Metal','iron',p(i,high),p(i,lowChord),.138,.147,.012);
    if(i<frames){
      const a=p(i,i%2?high:lowChord),b=p(i+1,i%2?lowChord:high);
      skin.member('BlueIron','conduit',a,b,.122,.196,.016);
    }
    for(const h of [high,lowChord]) {
      const [x,y,wall]=p(i,h,.086);
      const sign=h===high?-1:1;
      const border=[[x-.25,y-.117*sign],[x+.235,y-.102*sign],[x+.24,y+.094*sign],
        [x+.094,y+.287*sign],[x-.105,y+.287*sign],[x-.244,y+.107*sign]];
      skin.facing('Metal','iron',sign>0?border:border.reverse(),wall,wall+.039*side,.013);
      for(const [dx,dy] of [[-.159,0],[.151,0],[0,.178]])skin.stud([x+dx,y+sign*dy,wall+side*.039],.041,2,side,'silver');
      if(side===1)skin.beam('BlueIron','iron',p(i,h),p(i,h,-rail*2),.132,.171);
    }
  }
  // Small bypass pipe below the walkway, with flanged unions and support
  // shoes. The penstock proper remains in its original gallery.
  const at=t=>grade(t,side,-.74,.059);
  const tangent=[Math.cos(angle),Math.sin(angle),0];
  skin.pipe('Pipe',side>0?'mill':'iron',at(0),at(1),.167,.167,12);
  for(let i=0;i<=frames;i++) {
    const base=at(i/frames);
    for(const sign of SIDES) {
      skin.pipe('Metal','iron',add(base,tangent,sign*.009),add(base,tangent,sign*.062),.209,.209,11);
    }
    skin.pipe('Brass','tarnish',add(base,tangent,-.009),add(base,tangent,.009),.212,.212,11);
    skin.beam('BlueIron','smoked',add(base,UP,.174),p(i,high),.073,.074);
  }
  for(const t of [0,1]) {
    const elbow=t===0?-1:1;
    skin.cable('Pipe',side>0?'mill':'iron',path(8,f=>{
      const turn=f*Math.PI*.5;
      return add(at(t),[elbow*.351*Math.sin(turn),-.351*(1-Math.cos(turn)),0]);
    }),.167,12);
    const top=add(at(t),[elbow*.351,-.351,0]);
    const node=add(top,UP,t===0?-1.28:-.97);
    const bend=path(8,f=>{
      const turn=f*Math.PI*.5;
      return add(node,[0,.322*(1-Math.sin(turn)),-side*.322*(1-Math.cos(turn))]);
    });
    skin.pipe('Pipe','iron',top,bend[0],.167,.167,12);
    skin.cable('Pipe','iron',bend,.167,12);
    const manifold=[node[0],node[1],z];
    skin.pipe('Metal','smoked',bend.at(-1),manifold,.167,.167,10);
    skin.turn('Metal','iron',manifold,[[0,.221],[side*.066,.221],[side*.101,.166]],12,2);
    skin.beam('Metal','iron',add(bend.at(-1),UP,.073),grade(t,side,-2.11,-.26),.131,.114);
  }
}

function support(skin,x,side) {
  const y=mix(low,crest,(x-foot)/run)-2.044;
  const pos=[x,y,z+side*1.398];
  // Concrete bents already exist in the original hull. Recessed neck, taper
  // and shoe articulate the transfer into the two deep longitudinal beams.
  const capital=[[-.651,-.645],[-.552,-.736],[.552,-.736],[.651,-.645],
    [.651,.645],[.552,.736],[-.552,.736],[-.651,.645]];
  const shape=capital.map(([dx,dz])=>[x+dx,pos[2]+dz]);
  skin.facing('Weathered','granite',shape,y-.369,y+.224,.069,1);
  const seat=anchor=>[anchor[0],anchor[1],anchor[2]+side*.19];
  skin.member('Metal','iron',seat(add(pos,UP,.186)),seat(add(pos,UP,.291)),.711,.884,.051,EAST);
  for(let j=1;j<6;j++) {
    const h=y-j*3.5;
    skin.member('Granite','slate',[x,h-.093,pos[2]],[x,h+.093,pos[2]],.904,1.34,.075,EAST);
  }
  // The diagonals bolt to opposite faces. The centre pin joins each pair.
  for(const sign of SIDES){
    const axis=add(pos,EAST,sign*.468);
    const from=add(axis,UP,-3.21),to=add(axis,[0,-5.426,-side*2.796]);
    skin.beam('Metal','iron',from,to,.129,.172);
    for(const [cx,cy,cz] of [from,to]) {
      const centre=[cx-sign*.052,cy,cz];
      skin.member('BlueIron','smoked',add(centre,UP,-.287),add(centre,UP,.287),.097,.514,.021,EAST);
      for(const dy of [-.178,.178]) {
        skin.stud(add(centre,[sign*.048,dy,Math.sign(dy)*side*.158]),.045,0,sign,'silver');
      }
    }
    if(side===1) {
      const boss=[axis[0],y-4.318,z];
      skin.turn('Metal','conduit',boss,[[-.068,0],[-.068,.144],[.068,.144],[.068,0]],10,0);
      skin.stud(add(boss,EAST,sign*.068),.067,0,sign,'iron');
    }
  }
  if(side===1)for(const h of [-.467,-5.438]){
    skin.member('Weathered','granite',add(pos,UP,h),add(pos,[0,h,-2.796]),.716,.441,.074,EAST);
  }
}

export function penstock(skin) {
  const rng=stream(960061);
  for(let i=0;i<treads;i++)tread(skin,i,rng);
  for(const side of SIDES) {
    guard(skin,side);
    trellis(skin,side);
    for(const x of [683.3,690.47,696.38])support(skin,x,side);
  }
}
