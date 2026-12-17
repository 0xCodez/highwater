import {clamp,color,mix,mulberry32,smooth,TAU} from './field.js';
import {lip,nostril,recess} from './horse-form.js';
import {SIDES} from './horse-skin.js';
import {prepared} from './horse-cache.js';
import {patches,trim} from './horse-craft.js';

const cos=Math.cos,sin=Math.sin;
const charcoal=color('coal').lerp(color('flue'),.241);
const leather=color('hair').lerp(color('flue'),.237);
const dark=color('pupil').multiplyScalar(.244);
const soft=color('soot').lerp(color('flue'),.594);

// The upper wing rolls into the nostril rather than ending at its mouth.
// During exertion it lifts clear of the entrance and opens the channel.
function alar(group,side,skin,noise) {
  function surface(t,k,open) {
    const a=TAU*t,u=cos(a),v=sin(a);
    const wing=smooth(u,-.341,.411)*smooth(v,-.881,-.056);
    const back=smooth(-u,-.053,.964);
    const gate=Math.sin(Math.PI*clamp((k-.03)*1.297));
    const r=.062+1.153*k;
    // The broad mobile flap overhangs one wall of the passage. At rest
    // it makes the opening a crescent. On a full breath it unrolls.
    const indent=gate*(.192+.307*wing)*(1-.763*open);
    const [x,y]=nostril(r*u-indent,v*(r-.13*gate*(1-open))-.046*gate);
    const outside=skin(x,y);
    const [px,py]=nostril(u*1.13,v*1.13);
    const outer=skin(px,py);
    const lift=smooth(k,.092,.672);
    const depth=mix(.066,Math.max(.093,outer-.0013),lift);
    const fold=Math.exp(-(((k-.593)*6.07)**2))*(.0148*wing+.0047*back+.00142);
    const wingHeight=depth+fold+.0024*open*gate;
    const contour=.00206*sin(Math.PI*k)+.00057;
    const ridge=Math.max(wingHeight,outside+contour);
    const z=mix(ridge,outside-.00106,smooth(k,.814,.997));
    return [x,y,z*side];
  }
  group.cloth(51,22,surface,(t,k)=>{
    const wing=smooth(cos(t*TAU),-.416,.871);
    const border=k+wing*.057;
    const tone=dark.clone().lerp(charcoal,smooth(border,.417,.597));
    tone.lerp(soft,(.729+.248*wing)*smooth(border,.46,.652)).lerp(leather,.627*smooth(k,.743,.926));
    return tone.multiplyScalar(1.186+.306*noise()+.127*sin(17.45*k+.692));
  });
  for(let i=0;i<96;i++) {
    const root=noise(),depth=.411+.158*noise(),length=.0031+.008*noise();
    const tilt=noise()*.011;
    const tone=charcoal.clone().lerp(color('honey'),.632*noise());
    group.hair(2,[1,.41,.061],(s,open)=>{
      const [x,y,z]=surface(root,depth,open);
      return [x+tilt*s*-cos(TAU*root),y-length*s*sin(TAU*root)-.002*s*s,z-side*length*s*.577];
    },.00063,tone);
  }
}

// The lips meet along a shallow S curve. The central section is tucked
// under the projecting upper lip. Keep the fine muzzle hairs separate
// from the much shorter hairs elsewhere on the face.
function mouth(group,side,skin,noise) {
  const line=(u,v)=>{
    const t=1-(1-u)**1.31;
    const x=1.329+.255*t;
    const y=lip(x)+(v-.5)*.032;
    const fade=smooth(t,.017,.16)*(1-smooth(t,.942,1));
    const groove=.0041*Math.exp(-(((v-.527)*8.11)**2));
    const roll=.0035*Math.exp(-(((v-.243)*7.38)**2))+.0027*Math.exp(-(((v-.793)*6.14)**2));
    const z=skin(x,y)+fade*(.0021+roll-groove*.399)-.004*(1-fade+smooth(Math.abs(v-.5),.339,.488));
    return [x,y,z*side];
  };
  group.cloth(47,14,line,(u,v)=>{
    const tone=dark.clone().lerp(charcoal,smooth(Math.abs(v-.517),.056,.229));
    return tone.lerp(leather,.418*smooth(v,.617,.939)).multiplyScalar(.831+.233*noise());
  });
  // The lowest fold between the two halves of the mobile upper lip.
  const [x,y,z]=line(.833,.54);
  group.cord(15,5,t=>[mix(x,1.592,t)+.0026*sin(Math.PI*t),y+.0008*t,z*(1-t)],
    t=>.0013+.0017*sin(Math.PI*t),dark);
  for(let i=0;i<156;i++) {
    const x=1.384+noise()*.19;
    const lower=noise()>.38;
    const y=lip(x)+(lower?-1:1)*(.008+.031*noise());
    const z=skin(x,y);
    if(z<.042||recess(x,y)<1.193)continue;
    const radius=.000296+.000632*noise();
    const point=[x,y,(z+.00014)*side];
    const length=mix(.007,.041,noise()**1.638);
    const tilt=x-1.492+.051*noise(),dy=.418+noise()*.7;
    const tone=dark.clone().lerp(charcoal,.32+.381*noise());
    group.hair(2,[.006,1,0],t=>[point[0]+radius*(2*t-1),point[1],point[2]+side*.00061],
      t=>radius*(.393+1.097*sin(Math.PI*t)),tone);
    if(i%3===1)continue;
    const tint=charcoal.clone().lerp(color('honey'),.627*noise());
    group.hair(3,[.896,.53,.19],t=>[x+4.716*length*tilt*t,y-length*t*(dy+.192*t),
      side*(z+length*t*(1.1-.327*t))],.00061,tint);
  }
}
export function muzzle(world,skull,skin) {
  const moving=patches(true),still=patches();
  const noise=mulberry32(61328);
  if(!prepared())for(const side of SIDES) {
    alar(moving,side,skin,noise);
    mouth(still,side,skin,noise);
  }
  const folds=moving.build('Mallow · alar folds',trim(world,.656,0,.00073),skull,18);
  still.build('Mallow · lips and vibrissae',trim(world,.618,0,.00052),skull,11);
  return (t,pose)=>{
    const intake=sin(t*1.792)*.5+.5,pace=pose.gallop+pose.fast;
    const breath=mix(.083+.269*intake,.43+.327*(1+sin(pose.angle-.916))*.5+.123*pace,pose.active);
    folds.morphTargetInfluences[0]=clamp(breath);
  };
}
