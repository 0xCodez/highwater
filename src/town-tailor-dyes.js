import {Vector4} from 'three';
import {color,clamp,mix,mulberry32,TAU} from './field.js';

// The ID survives culling, a conversation or a change in camera distance.
// No global random state is consumed while someone is off camera.
function signature(text) {
  let hash=2166136261;
  for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);
  return hash>>>0;
}
const EYES=['iris','riverEye','brow','hair','clover'];
const TRIM=['straw','flax','binding','cork','bronze'];
const DARK=['soot','hair','shadowRoot','brow','seam'];
const ROLES={
  Baker:{iris:.02904,beard:0},
  Steward:{iris:.02928,beard:0},
  Operator:{iris:.02848,beard:.06},
  Porter:{iris:.03065,beard:1}
};
// The four hosts at the Forum have their own house colours. All cloth shares
// one atlas and one surface program, including their street clothes.
const COUNTER={
  Ida:{coat:'inlet',band:'signal',apron:'twine',hair:'brow',eye:'iris',smile:.28,pattern:2},
  Seth:{coat:'weave',band:'honey',hair:'shadowRoot',eye:'riverEye',smile:.074,pattern:1},
  Linn:{coat:'enamel',band:'poppy',hair:'hair',eye:'brow',smile:.15,pattern:3},
  Rafi:{coat:'mill',band:'ocean',hair:'soot',eye:'iris',smile:.17,pattern:0}
};
const SILHOUETTE={
  'keeper:Ida':0,'keeper:Seth':1,'keeper:Linn':0,'keeper:Rafi':0,
  Orla:2,Bram:1,Ruth:2,Art:3,Theo:0,Rose:0,Nell:2
};
export function silhouette(outfit,id) {
  if(!id)return 0;
  if(Object.hasOwn(SILHOUETTE,id))return SILHOUETTE[id];
  const choice=signature(outfit+' / '+id)%10;
  if(choice<4)return 0;
  if(choice>=8)return 3;
  return choice<(outfit==='Porter'?7:6)?1:2;
}
export function outfitLevels(file,outfit,id) {
  const style=silhouette(outfit,id);
  if(!style)return file.levels;
  const neck=id==='Ruth'||id==='Bram'||(id!=='Orla'&&id!=='keeper:Seth'&&signature('wind/'+id)%10<4);
  return neck?file.warm[style]:file.variants[style];
}
export function cut(outfit,look,id) {
  const role=ROLES[outfit];
  const rand=mulberry32(signature(outfit+'|'+look+'|'+id.replace(/^keeper:/,'')));
  const pick=list=>list[Math.floor(rand()*list.length)];
  const span=(low,high)=>mix(low,high,rand());
  const house=id.startsWith('keeper:')?COUNTER[id.slice(7)]??{}:{};
  const age=span(.037,.923);
  const beard=outfit==='Porter'?span(.64,1):outfit==='Operator'&&rand()>.61?span(.11,.46):role.beard;
  const face=new Vector4(span(-.119,.158),span(-.059,.065),span(-.0046,.0067),span(-.115,.114));
  if(id==='keeper:Ida')face.set(.096,.022,.0018,.071);
  if(id==='Orla')face.set(.143,.046,.0012,.111);
  const features=new Vector4(role.iris,beard,age,span(-1,1));
  const cap=new Vector4(span(-.016,.015),span(.757,1.105),span(-.119,.097),span(-.81,.96));
  if(id==='keeper:Rafi')cap.set(-.006,.88,-.016,.16);
  if(id==='keeper:Ida')cap.set(.006,.815,.027,.06);
  const style=silhouette(outfit,id);
  if(style) {
    cap.x*=.294;cap.y=1+(cap.y-1)*.346;
    cap.z*=.31;
  }
  const pattern=house.pattern??Math.floor(rand()*5);
  const thread=new Vector4(pattern,span(.51,.995),span(.06,.96),span(.061,.963));
  if(id==='keeper:Seth')thread.w=.648;
  const eye=color(house.eye??pick(EYES)).lerp(color('honey'),span(.02,.31));
  const yarn=color(pick(TRIM)).lerp(color('thread'),span(.11,.246));
  const hair=color(house.hair??pick(DARK));
  const silver=id==='Bram'?.627:Math.max(0,age-.48);
  hair.lerp(color('chalkBoot'),silver*silver*1.114);
  // Fighters and patrol uniforms keep the original torso and hem. Three's
  // Vector4 defaults to w=1, which would raise the trouser seam by a metre.
  // Street clothes allow a wider silhouette under the same hand rig.
  const tailor=mulberry32(signature('fit/'+outfit+'/'+id));
  const build=id?new Vector4(mix(-.083,.059,tailor()),mix(-.114,.163,tailor()),
    mix(-.079,.082,tailor()),mix(-.031,.029,tailor())):new Vector4(0,0,0,0);
  if(id==='Orla'||id==='Ruth'||id==='keeper:Ida')build.set(-.072,-.111,.059,.013);
  const character=new Vector4(style,mix(-.93,.941,tailor()),mix(-1,.981,tailor()),mix(-.97,1,tailor()));
  return {face,features,cap,thread,build,character,eye,yarn,hair,house,life:new Vector4(0,0,0,0),
    phase:span(.05,12.6),pace:span(.891,1.113),period:span(3.11,6.31),double:rand()>.73,
    smile:house.smile??span(-.068,.294),tint:span(.014,.173),
    wash:color(pick(['weave','cork','smoked','seam','cloud','inlet'])),value:span(.941,1.167)};
}

function srgb(value) {
  return Math.round(255*clamp(1.055*Math.pow(Math.max(0,value),1/2.4)-.055));
}
// Fixed, seamless woven twill at two scales. Pack the four masks into one
// extra mipmapped layer. Distant coats resolve into the average yarn tone.
// R = thread relief, G = dye grain, B = pores, A = fine strokes and stubble.
export function weave(layer,size) {
  const random=mulberry32(137904);
  const dark=srgb(.349),mid=srgb(.5),light=srgb(.759);
  const period=8,warp=Array.from({length:period},(_,k)=>Math.cos(k/period*TAU));
  const red=[dark,mid,light];
  const tone=Array.from({length:256},(_,i)=>srgb(i/255));
  for(let y=0;y<size;y++)for(let x=0;x<size;x++) {
    const i=4*(y*size+x);
    const stitch=Math.floor(x/period)-Math.floor(y/period);
    const over=(stitch&3)<2;
    const ridge=over?warp[x%period]:warp[y%period];
    const lift=over?1:-1;
    const exposure=clamp(.469+.187*ridge+.093*lift+.071*random());
    layer[i]=tone[Math.round(255*exposure)];
    layer[i+1]=tone[Math.floor(random()*256)];
    layer[i+2]=red[random()>.891?0:random()>.279?1:2];
    layer[i+3]=Math.floor(random()*256);
  }
  // Short tapered hairs. The alpha channel is already linear, so it does
  // not need another colour transform before sampling the strand mask.
  for(let ink=0;ink<3100;ink++) {
    const x=Math.floor(random()*size),y=Math.floor(random()*size);
    const run=2+Math.floor(random()*6),skew=(random()-.5)*.971;
    const density=random()>.821?1:0;
    for(let n=0;n<run;n++) {
      const u=(size+x+Math.round(n*skew))%size,v=(size+y+n)%size;
      const i=4*(v*size+u)+3;
      layer[i]=Math.round(mix(layer[i],255*density,1-.86*n/run));
    }
  }
}
