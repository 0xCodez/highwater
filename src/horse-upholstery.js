import {color,mix,smooth,TAU} from './field.js';
import {SIDES} from './horse-skin.js';
import {leatherwork} from './horse-bridle.js';
import {patches,point,trim,vec} from './horse-craft.js';
import {velvet} from './horse-coat.js';
import {prepared} from './horse-cache.js';
import {workshop} from './event-workshop.js';

const {cos,sin}=Math;
const SPAN=1.674;
const RUSSET=color('hide').lerp(color('seam'),.37);
const BOOT=color('hair').lerp(color('pupil'),.579);
const TANNED=color('hide').lerp(color('hair'),.418);
const LINING=color('signal').lerp(color('hair'),.402);
const THREAD=color('twine').lerp(color('cork'),.367);
const BRASS=color('bronze').lerp(color('inlay'),.51);
const BRIGHT=color('inlay').lerp(color('tag'),.246);
const RECESS=color('tarnish').lerp(color('hair'),.279);
const GOLD=color('honey').lerp(color('cork'),.631);
const native=([x,z,y])=>[x,y,z];
const soften=(x,exponent)=>Math.sign(x)*Math.abs(x)**exponent;

// Tightly quilted merino. The two crossing rows follow the same channels
// as the displaced padding. Derivative AA avoids a moiré on the far side.
function textile(world) {
  const material=trim(world,.847,0,.00071);
  material.map=velvet();
  const base=material.onBeforeCompile;
  material.onBeforeCompile=shader=>{
    base(shader);
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 cell=vec2(vMapUv.x+vMapUv.y,vMapUv.x-vMapUv.y);
      vec2 fold=abs(fract(cell+.5)-.5);
      float edge=min(fold.x,fold.y);
      float aperture=clamp(max(fwidth(cell.x),fwidth(cell.y)),.006,.184);
      float weave=texture2D(map,vMapUv*vec2(.463,1.161)).r;
      float loft=smoothstep(0.,.214+aperture,edge);
      float stitch=1.-smoothstep(.011,.025+aperture,edge);
      float flight=fold.x<fold.y?cell.y:cell.x;
      float dash=smoothstep(.297,.48,abs(fract(flight*6.)-.5));
      float thread=stitch*(.217+.48*dash)*(1.-smoothstep(.018,.093,aperture));
      diffuseColor.rgb*=.641+.488*loft+.49*(weave-.669)+thread;`);
  };
  material.name='Mallow · oxblood quilting';
  return material;
}
function leather(world) {
  const material=trim(world,.497,0,.00047);
  material.map=velvet();
  const base=material.onBeforeCompile;
  material.onBeforeCompile=shader=>{
    base(shader);
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      float pore=texture2D(map,vMapUv).g;
      float grain=texture2D(map,vMapUv.yx*.71).r;
      float wear=texture2D(map,vMapUv.yx*.163+vec2(.103,.721)).r;
      diffuseColor.rgb*=.046+.485*pore+.448*grain+.292*wear;`);
  };
  material.name='Mallow · oiled saddle leather';
  return material;
}

function stitches(batch,curve,side,count,width=.00147,tint=THREAD) {
  const across=vec(),along=vec(),normal=vec(0,0,side);
  for(let i=0;i<count;i++) {
    const a=curve((i+.1)/count),b=curve((i+.758)/count);
    along.fromArray(b).sub(vec(...a));
    across.crossVectors(normal,along).normalize();
    batch.cloth(2,1,(u,v)=>{
      const p=point(a,b,u);
      const w=width*(.17+.83*sin(u*Math.PI))*(v-.5);
      return [p[0]+w*across.x,p[1]+w*across.y,p[2]+side*.00031*sin(Math.PI*u)];
    },tint);
  }
}

// A rounded box gusset is pinched at the base of the saddlebag. The lid
// turns over it from behind. Long tabs reach the buckles below the flap.
function wallet(side,hide,metal,fittings) {
  const centre=-.47;
  const p=(x,y,z)=>[centre+x,y,z*side];
  const edge=(t,v)=>{
    const bow=sin(Math.PI*v);
    const r=.86+.134*bow;
    const x=.13*r*soften(cos(TAU*t),.493);
    const y=1.321+.118*r*soften(sin(TAU*t),.548);
    return p(x,y,.277+.154*v+.004*bow*sin(9.427*t));
  };
  hide.cloth(34,7,edge,(u,v)=>TANNED.clone().lerp(BOOT,.716*(1-smooth(v,.02,.757))));
  for(const v of [.241,.814,1])hide.cord(32,5,t=>edge(t,v),.00481,v===1?RUSSET:BOOT);
  hide.cloth(32,5,(u,v)=>{
    const a=edge(u,1);
    return point(p(0,1.321,.448),a,v);
  },TANNED);
  const flap=(u,v,k=0)=>{
    const w=u*2-1;
    const lip=smooth(v,.811,1);
    const x=w*(.119-.02*lip);
    const y=1.455-v*(.153-.016*w*w)+.009*lip*w*w;
    const z=.428+.021*(1-w*w)+.013*sin(Math.PI*v)-.045*(1-smooth(v,0,.208))+k;
    return p(x,y,z);
  };
  hide.cloth(16,10,flap,(u,v)=>RUSSET.clone().lerp(TANNED,.181+.132*cos(v*7.341)));
  // The flap turns back over the gusset into a hidden return. This
  // closes the bag and carries both straps all the way to the back.
  const cap=(u,v)=>{
    const face=flap(u,0),h=sin(v*Math.PI);
    return [face[0],mix(1.39,face[1],v)+.03*h,mix(side*.269,face[2],v)];
  };
  hide.cloth(16,7,cap,(u,v)=>TANNED.clone().lerp(RUSSET,smooth(v,0,.952)));
  for(const u of [0,1]) {
    hide.cord(12,5,t=>flap(u,t),.00539,BOOT);
    hide.cord(9,5,t=>cap(u,t),.00539,BOOT);
    stitches(hide,t=>flap(mix(u,.5,.061),t,.003),side,15);
  }
  hide.cord(21,6,t=>flap(t,1),.00574,BOOT);
  stitches(hide,t=>flap(t,.922,.0031),side,26);
  const seam=(t,h=0)=>p(.092*cos(Math.PI*(1-t)),1.297-.065*sin(Math.PI*t)**.363,.435+h);
  stitches(hide,t=>seam(t,.003),side,29,.00148,GOLD);
  for(const sign of SIDES) {
    const x=.067*sign;
    const knots=[p(x,1.381,.262),p(x,1.452,.319),p(x,1.464,.362),p(x,1.459,.405),
      p(x,1.429,.451),p(x,1.394,.461),p(x,1.334,.464),p(x,1.296,.451),p(x,1.238,.448)];
    const tongue=fittings.strap(knots,q=>[0,.192+smooth(q.y,1.394,1.455)*2.81,side*(1-1.73*(1-smooth(Math.abs(q.z),.278,.429)))],.0234,RUSSET);
    fittings.buckle(tongue,.846);
    fittings.stud(tongue,.691);
    metal.ball(p(x,1.253,.454),[.005,.005,.00271],BRIGHT,8,4);
  }
  // A small chased brass rosette with a star cut into the centre.
  metal.ball(p(0,1.367,.462),[.021,.021,.0047],RECESS,14,7);
  const crest=(t,r,z)=>p(r*cos(TAU*t),1.367+r*sin(TAU*t),z);
  metal.cord(24,5,t=>crest(t,.0187,.464),.00176,BRASS);
  metal.cord(16,5,t=>crest(t,.009+.004*cos(TAU*t*8),.467),.00171,BRIGHT);
  metal.ball(crest(0,0,.468),[.0049,.0049,.0024],BRIGHT,8,5);
}

function tread(side,batch,saddle) {
  const [x,y,z]=saddle.iron;
  // Keep the actual contact surface of the tread under the rider's boot.
  batch.panel('brass',[x,z*side,y],[.069,.184,.023],2,.013,.005,3);
  batch.panel('strap',[x,z*side,y+.009],[.056,.162,.012],2,.006,.002,2);
  for(let i=-2;i<=2;i++)batch.pipe('aged',[x+i*.011,(z-.074)*side,y+.014],
    [x+i*.011,(z+.074)*side,y+.014],.0026,4);
}

function iron(side,metal,hide,fittings,saddle) {
  const p=(x,y,z)=>[x,y,side*z];
  const [x,y,z]=saddle.iron;
  const bow=t=>p(x,y+.185*sin(t*Math.PI)**.697,z+.084*cos(Math.PI*t));
  metal.cord(26,8,bow,t=>.0093+.0025*cos(t*TAU)**2,BRASS,[1,0,0]);
  metal.cord(22,7,t=>p(x,y+.204+.022*cos(TAU*t),z+.024*sin(TAU*t)),.00543,BRIGHT,[1,0,0]);
  for(const sign of SIDES) {
    const tip=z+sign*.084;
    metal.ball(p(x,y+.025,tip),[.017,.018,.013],BRASS);
    metal.ball(p(x,y+.025,tip+sign*.012),[.008,.008,.004],BRIGHT,8,4);
  }
  const leather=fittings.strap([p(.022,1.499,.271),p(.049,1.434,.361),p(.078,1.346,.417),
    p(.076,1.253,.443),p(x,y+.224,z)],q=>[.427,.216,side],.033,TANNED);
  fittings.keeper(leather,.287,BOOT,.015);
  fittings.buckle(leather,.538);
  fittings.keeper(leather,.912,BOOT,.012);
  hide.cord(11,6,t=>p(x+.004,y+.218+.012*cos(TAU*t),z+.019*sin(TAU*t)),.0058,RUSSET,[1,0,0]);
}

function cut(hide,metal,pad,wrap,saddle) {
  const fittings=leatherwork(hide,metal);
  // The rider solver samples the exact same seat profile.
  const seat=(u,v,thickness=0)=>{
    const rear=-.38+.061*v*v;
    const front=.133-.072*v*v;
    const x=mix(rear,front,u);
    const width=.185-.054*smooth(u,.33,.93)+.007*sin(Math.PI*u);
    const slope=.084*(1-smooth(u,.0,.329))+.076*smooth(u,.638,1);
    return [x,saddle.top+slope+thickness-v*v*(.089+.035*(1-smooth(u,0,.377))),width*v];
  };
  for(const side of SIDES) {
    const fit=(x,theta,height)=>native(wrap(x,side*theta,height));
    const skirt=(u,v,lift=0)=>{
      const rounded=smooth(v,.771,1)**2;
      const rear=-.616+.054*v*v+.066*rounded,front=.178+.028*sin(v*Math.PI)-.065*rounded;
      const x=mix(rear,front,u);
      const a=v*(SPAN-.141*smooth(u,.71,1))+.047*sin(Math.PI*u)*v;
      const bulge=.00262*(cos(43.982*u+31.416*v)+cos(43.982*u-31.416*v));
      // Compress the pad under the seat tree, then release the loft
      // where the quilting emerges behind the saddle and knee panels.
      const seatLoad=smooth(x,-.381,-.293)*(1-smooth(x,.073,.139))*(1-smooth(v,.204,.396));
      return fit(x,a,.023+bulge*(1-.81*smooth(v,.874,.959))+lift-.031*seatLoad);
    };
    pad.cloth(39,29,skirt,(u,v)=>LINING.clone().lerp(color('flag'),.196+.496*smooth(v,.271,.932)),
      (u,v)=>[u*7,v*5]);
    const edge=(t,h=0)=>skirt(t,1,h);
    hide.cord(32,6,t=>edge(t),.01134,BOOT);
    hide.cord(32,5,t=>skirt(mix(.014,.986,t),.971,.007),.00487,GOLD);
    hide.cord(32,4,t=>skirt(mix(.022,.978,t),.918,.008),.00271,THREAD);
    stitches(hide,t=>skirt(t,.948,.009),side,61,.00203,GOLD);
    for(const u of [0,1]) {
      hide.cord(28,5,t=>skirt(u,t),.0113,BOOT);
      hide.cord(28,4,t=>skirt(mix(u,.5,.049),t*.967,.006),.00372,GOLD);
    }
    // Suede knee rolls, scalloped flaps and a doubled, sewn girth.
    const band=(u,v,k=0)=>fit(.092+u*.105,mix(1.093,Math.PI,v),.014+k+.036*(1-smooth(v,.281,.412)));
    hide.cloth(6,19,band,TANNED);
    for(const u of [.047,.953]) {
      hide.cord(21,5,t=>band(u,t,.003),.00418,BOOT);
      stitches(hide,t=>band(mix(u,.5,.188),t,.005),side,49,.00194,GOLD);
    }
    const flap=(u,v,k=0)=>{
      const bottom=smooth(v,.641,1);
      const x=mix(-.326+.195*v+.051*bottom,.124+.072*sin(3.17*v)-.111*bottom,u);
      const a=.518+v*(.803+.186*sin(Math.PI*u));
      const roll=.019*smooth(u,.476,.822)*(1-smooth(u,.852,1))*sin(v*Math.PI);
      return fit(x,a,.042+k+roll);
    };
    hide.cloth(24,20,flap,(u,v)=>TANNED.clone().lerp(RUSSET,.335+.46*sin(v*Math.PI)*u));
    for(const u of [0,1]) {
      hide.cord(23,6,t=>flap(u,t,.001),.00871,BOOT);
      hide.cord(22,4,t=>flap(mix(u,.5,.073),t,.0045),.0022,RUSSET);
      stitches(hide,t=>flap(mix(u,.5,.122),t*.978,.0053),side,47,.00192);
    }
    hide.cord(17,6,t=>flap(t,1,.003),.00832,BOOT);
    stitches(hide,t=>flap(t,.968,.007),side,23,.00172);
    const roll=(u,v)=>{
      const base=flap(.451+.519*u,.117+.683*v,.004);
      const lift=Math.pow(sin(Math.PI*u)*sin(Math.PI*v),.751)*smooth(v,.246,.738);
      base[2]+=side*lift*.023;
      return base;
    };
    hide.cloth(9,14,roll,(u,v)=>RUSSET.clone().lerp(TANNED,.61*u+.379*v));
    hide.cord(18,5,t=>roll(.058,t),.0033,TANNED);
    const rise=(u,v,k=0)=>seat(u,v*side,k);
    hide.cloth(22,13,rise,(u,v)=>RUSSET.clone().lerp(TANNED,.286+.404*v));
    const base=(u,v,t)=>{
      const upper=rise(u,v);
      const angle=.992+.114*sin(u*Math.PI);
      const lower=fit(upper[0],angle*v,.034+.04*v);
      const join=point(upper,lower,t);
      join[0]+=(u-.5)*.042*sin(Math.PI*t);
      join[2]+=side*.021*sin(Math.PI*t)*v;
      // A straight chord would burrow into the knee flap at mid-span.
      // Ease the skirt around the barrel, retaining the exact seat edge.
      const theta=Math.atan2(Math.abs(join[2]),join[1]-1.127);
      const fitted=fit(join[0],theta,.073+.005*sin(Math.PI*t));
      const delta=Math.max(0,Math.abs(fitted[2])-Math.abs(join[2]));
      const move=smooth(t,0,.168)*smooth(v,.239,1)*smooth(delta,0,.004);
      return point(join,fitted,move);
    };
    const skirtRoll=(u,t)=>base(u,1,t);
    hide.cloth(22,11,skirtRoll,(u,t)=>TANNED.clone().lerp(RUSSET,.692*t));
    hide.cord(26,5,t=>rise(t,1),.0119,BOOT);
    hide.cord(28,5,t=>skirtRoll(t,1),.0074,BOOT);
    stitches(hide,t=>rise(t,.926,.003),side,47);
    stitches(hide,t=>{
      const rim=skirtRoll(t,.928);
      rim[2]+=side*.00197;
      return rim;
    },side,43,.00139,GOLD);
    for(const u of [0,1]) {
      const block=(v,k)=>base(u,v,k);
      hide.cloth(12,7,block,TANNED);
      hide.cord(15,7,t=>rise(u,t),.0185,RUSSET);
      stitches(hide,t=>rise(u,t,.0191),side,15,.00171);
      const ring=rise(u,.988,-.009);
      ring[2]+=side*.013;
      metal.ball(ring,[.022,.022,.014],RECESS,12,6);
      ring[2]+=side*.009;
      metal.ball(ring,[.016,.016,.009],BRASS,12,6);
      ring[2]+=side*.009;
      metal.ball(ring,[.008,.008,.005],BRIGHT,10,5);
    }
    wallet(side,hide,metal,fittings);
    iron(side,metal,hide,fittings,saddle);
  }
}

export function upholstery(world,parent,wrap,saddle) {
  const hide=patches(),metal=patches(),pad=patches();
  if(!prepared())cut(hide,metal,pad,wrap,saddle);
  const batch=workshop(world);
  for(const side of SIDES)tread(side,batch,saddle);
  pad.build('Mallow · padded quilt',textile(world),parent);
  hide.build('Mallow · saddle tree, knee rolls and bags',leather(world),parent).castShadow=true;
  metal.build('Mallow · stirrups and chased brass',trim(world,.298,.793,.000068),parent);
  batch.build('Mallow · treads',parent);
}
