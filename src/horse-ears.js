import {color,mulberry32,smooth,TAU} from './field.js';
import {prepared} from './horse-cache.js';
import {patches,trim} from './horse-craft.js';
import {SIDES} from './horse-skin.js';

const sin=Math.sin,cos=Math.cos;
const ROOT=[.999,2.095,.076];
function shell(u,v) {
  const front=cos(TAU*u),side=sin(TAU*u);
  const rise=Math.sin(Math.PI*v);
  const cap=Math.sqrt(1-v);
  const height=.224*v-.0094*side*rise;
  const radius=.051*cap*(.852+.414*rise);
  const crease=(front>0?front**1.614:0)*Math.min(1.324*radius,(.044+.011*v)*rise**.82);
  return [.067*v+.013*v*v+front*radius-crease,
    height+.023*front*rise,radius*side*(.743+.351*rise+.159*front)];
}
function pinna() {
  const group=patches();
  const fur=color('hair').lerp(color('hide'),.26);
  const point=color('pupil').lerp(color('coal'),.12);
  const rose=color('flue').lerp(color('seam'),.37);
  const nose=color('flue').lerp(color('cork'),.183);
  const rng=mulberry32(725115);
  group.cloth(30,21,shell,(u,v)=>{
    const front=cos(u*TAU),cap=smooth(v,.541,.967);
    const velvet=fur.clone().lerp(point,cap*.943);
    velvet.lerp(rose,smooth(front,.27,.956)*.764);
    return velvet.multiplyScalar((.947+.092*rng())*(1-.451*smooth(front,.582,.916)));
  });
  for(const side of SIDES) {
    const outline=t=>shell(.19*side,.087+t*.868);
    group.cord(21,6,outline,t=>.0041*(1-t**3),fur);
    group.cord(15,5,t=>shell(side*.121,.168+t*.663),t=>.0032*(1-.993*t*t),rose);
    // Short dark fibres over the rim, paler tufts down in the concha.
    for(let i=0;i<174;i++) {
      const lower=.091+.812*rng();
      const a=side*(.047+.123*rng());
      const [x,y,z]=shell(a,lower);
      const length=(.0113+.0433*rng())*(1-.64*lower);
      const inside=smooth(cos(a*TAU),.046,.854);
      const tone=fur.clone().lerp(nose,.572*inside+.417*inside*rng()).lerp(point,.734*lower);
      const tilt=.227+rng()*.563;
      group.hair(3,[.298,.68,.853],t=>[x+length*t*(.826-.598*t),y+length*t*tilt,
        z+length*t*side*(.223-.946*inside)],.00086+.00093*rng(),tone);
    }
  }
  return group;
}
export function ears(world,skull) {
  const group=prepared()?patches():pinna();
  const first=group.build('Mallow · left pinna',trim(world,.594,0,.000441),skull);
  first.castShadow=true;
  const second=first.clone();
  second.name='Mallow · right pinna';
  second.scale.z=-1;
  skull.add(second);
  first.position.set(ROOT[0],ROOT[1],-ROOT[2]);
  second.position.set(...ROOT);
  return [first,second];
}
