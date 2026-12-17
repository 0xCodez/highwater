// The Relay is built in metres from the threshold of the main pavilion.
// X east, Y up, Z towards the stage. The deck and stairs stay in the bank.
import {CatmullRomCurve3,Euler,Matrix4,Vector3} from 'three';
import {color,TAU} from './field.js';
import {Stamp,part,roundedPath,V,line,sides} from './motor-shapes.js';

export {V,line,sides,part,roundedPath};
export const origin=V(560,12.697,54.44);
export const deck={height:.393,center:10.09,radius:3.98,seat:1.79,back:10.31};
export const salon={x:-20.54,z:6.42,r:2.411,rug:.028,arc:1.252};
export const rig={x:5.39,z:6.724,height:1.538,yaw:.989};
export const desk={x:4.472,z:2.974,foot:.669,width:2.415};
export const rot=(x=0,y=0,z=0)=>new Euler(x,y,z,'YXZ');
export const pose=(x,y,z,yaw=0,pitch=0,roll=0)=>new Matrix4()
  .makeRotationFromEuler(rot(pitch,yaw,roll)).setPosition(x,y,z);
export const mode={
  cloth:1,wood:2,light:3,key:4,red:5,radio:6,lens:7,mesh:9,letter:10,sign:11,
  onAir:12,meter:13,program:14,view:15,marquee:16,velvet:18,stage:19,record:20,
  rug:21,screen:22
};

function blend(key,other,mix,level,rough,metal,kind=0) {
  const surface=part(key,rough,metal,kind);
  surface.rgb.lerp(color(other),mix).multiplyScalar(level);
  return surface;
}
export const ink={
  void:part('pupil',.9,0,0,.19),rubber:part('pupil',.73,.035,0,.57),
  black:part('coal',.47,.29,0,.74),graphite:part('soot',.38,.45),
  enamel:part('smoked',.27,.34,0,.72),blue:part('lake',.28,.37,0,.69),
  silver:part('silver',.32,.77),chrome:part('glint',.17,.88),
  tin:part('slate',.38,.69),brass:part('brass',.31,.76),
  gold:part('inlay',.22,.76),aged:part('tarnish',.43,.68),
  green:part('inlet',.36,.19),red:part('flag',.37,.15),
  cream:part('facade',.38,.13),white:part('quartz',.32,.06),
  walnut:part('hide',.41,.08,mode.wood),oak:part('cedar',.47,.05,mode.wood),
  darkWood:part('hair',.44,.07,mode.wood),
  chenille:blend('flag','lilac',.16,.63,.89,0,mode.cloth),
  garnet:blend('poppy','flag',.7,1.18,.85,0,mode.cloth),
  drape:blend('flag','lilac',.14,.83,.9,0,mode.velvet),
  teal:blend('lake','smoked',.33,1.36,.71,.025,mode.cloth),
  silk:blend('inlet','foam',.19,.86,.68,.02,mode.cloth),
  honey:blend('wax','pollen',.29,1.12,.69,.02,mode.cloth),
  leather:blend('poppy','wax',.56,1.13,.58,.02,mode.cloth),
  linen:part('twine',.79,0,mode.cloth),
  stage:blend('smoked','undershirt',.27,.66,.29,.36,mode.stage),
  glow:part('worklight',.45,.12,mode.light),pearl:part('noon',.31,.14,mode.light),
  cyan:part('summer',.31,.18,mode.light),lamp:part('noon',.25,.09,mode.key),
  tally:part('poppy',.22,.27,mode.red),signal:part('inlet',.33,.11,mode.radio),
  lens:part('lake',.1,.43,mode.lens),speaker:part('pupil',.58,.07,mode.mesh),
  marquee:part('worklight',.27,.17,mode.marquee),
  instrument:part('glint',.5,0,mode.letter),title:part('glint',.4,.03,mode.sign),
  air:part('glint',.46,.04,mode.onAir),tuner:part('glint',.5,0,mode.meter),
  broadcast:part('glint',.4,0,mode.program),finder:part('glint',.4,0,mode.view),
  chart:part('glint',.4,0,mode.screen),disc:part('pupil',.22,.25,mode.record),
  rug:part('lake',.91,0,mode.rug)
};

const point=new Vector3();
export class Shop extends Stamp {
  // Bake a contiguous set of parts into a single draw, in the parent's frame.
  place(matrix,work) {
    const first=this.pos.length;
    work();
    this.transform(first,matrix);
  }
  transform(first,matrix) {
    for(let i=first;i<this.pos.length;i+=3)point.fromArray(this.pos,i).applyMatrix4(matrix).toArray(this.pos,i);
  }
  cord(surface,points,radius,count=14,edges=5) {
    const path=new CatmullRomCurve3(points);
    this.tube(surface,path.getPoints(count),radius,edges);
  }
  // A flat print is always read from its outward face. Default looks -Z.
  print(surface,rect,centre,width,height,yaw=Math.PI,pitch=0,roll=0) {
    const turn=rot(pitch,yaw,roll);
    const [left,top,span,rise]=rect;
    this.sheet(surface,1,1,(u,v)=>V((u-.5)*width,(v-.5)*height,0).applyEuler(turn).add(centre),
      null,(u,v)=>[left+1.5+(span-3)*u,top+1.5+(rise-3)*(1-v)]);
  }
  // A disk with useful radial coordinates, for the objective and vinyl.
  face(surface,centre,axis,radius,convex=0,count=40) {
    this.sheet(surface,count,convex?6:1,(u,v)=>{
      const a=u*TAU,x=Math.cos(a)*radius*v,y=Math.sin(a)*radius*v;
      const depth=convex*(1-v*v);
      return (axis==='y'?V(x,depth,-y):V(x,y,depth)).add(centre);
    });
  }
  // Upholstery is sampled at the profile, including the piping recess.
  cushion(surface,centre,width,depth,radius,section,sides=4) {
    const outlines=section.map(([inset,y])=>roundedPath(width-2*inset,depth-2*inset,radius-inset*.35,sides)
      .map(([x,z])=>V(x,y,-z).add(centre)));
    this.strip(surface,outlines);
    this.cap(surface,outlines[0]);
    this.cap(surface,outlines.at(-1));
  }
}

export function audienceSeats(each) {
  for(const side of sides)for(let row=0;row<4;row++)for(let column=0;column<7;column++) {
    // The sound desk and its swivel chair replace three seats on each of
    // two consecutive terraces. Their original rise and run stay intact.
    if(side>0&&row>=2&&column>=1&&column<=3)continue;
    each(side*(2.744+.864*column),(row+1)*.223+.019,5.172-1.097*row,-side*(.105+.0227*column),row,column);
  }
}
