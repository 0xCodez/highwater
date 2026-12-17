import {CatmullRomCurve3} from 'three';
import {clamp,color,mix,smooth,TAU} from './field.js';
import {SIDES} from './horse-skin.js';
import {prepared} from './horse-cache.js';
import {patches,trim,vec} from './horse-craft.js';

// The mouthpiece rests in the commissure of the lips. Reins pull on the
// rear quarter of the two loose rings instead of passing through the jaw.
export const BIT=[1.376,1.564,.095];
const HIDE=color('hair').lerp(color('hide'),.284);
const EDGE=color('pupil').lerp(HIDE,.343);
const PORT=color('flag').lerp(HIDE,.462);
const BEVEL=color('seam').lerp(HIDE,.531);
const STITCH=color('cork').lerp(color('twine'),.301);
const ALLOY=color('bronze').lerp(color('inlay'),.586);
const CREST=color('inlay').lerp(color('tag'),.331);
const PATINA=color('tarnish').lerp(color('seam'),.194);
const SILVER=color('silver').lerp(color('slate'),.274);
const {cos,sin}=Math;
function spline(knots,closed=false) {
  return new CatmullRomCurve3(knots.map(p=>vec(...p)),closed,'centripetal');
}
function around(half) {
  return half.concat(half.slice(1,-1).reverse().map(([x,y,z])=>[x,y,-z]));
}

export function leatherwork(leather,metal) {
  const centre=vec(),edge=vec(),out=vec(),guide=vec();
  // A strap is a curved strip of leather with a rolled welt, a blind
  // underside and two rows of small saddle stitches. All fitting locations
  // share this frame, even where the noseband turns over the nasal bone.
  function strap(knots,normal,width,dye,options={}) {
    const {closed=false,studs=false,thread=true,rail=false}=options;
    const curve=spline(knots,closed);
    const length=curve.getLength();
    const count=Math.max(12,Math.ceil(length/.016));
    const nodes=Array.from({length:count+1},(_,i)=>{
      const p=curve.getPointAt(i/count),forward=curve.getTangentAt(i/count);
      const facing=vec(...(typeof normal==='function'?normal(p):normal)).normalize();
      const side=vec().crossVectors(facing,forward).normalize();
      facing.crossVectors(forward,side).normalize();
      return {p,side,facing};
    });
    const at=(u,w=0,h=0)=>{
      const step=count*clamp(u),i=Math.min(count-1,Math.floor(step)),t=step-i;
      const a=nodes[i],b=nodes[i+1];
      centre.lerpVectors(a.p,b.p,t);
      edge.lerpVectors(a.side,b.side,t);
      out.lerpVectors(a.facing,b.facing,t);
      return guide.copy(centre).addScaledVector(edge,.5*width*w).addScaledVector(out,h).toArray();
    };
    const surface=(u,w=0,h=0)=>at(u,w,.0049-.0026*w*w+h);
    leather.cloth(count,6,(u,v)=>surface(u,v*2-1),(u,v)=>{
      const worn=smooth(Math.abs(v-.5),.33,.51);
      return dye.clone().lerp(BEVEL,worn*.646).multiplyScalar(.964+.041*sin(42.47*u));
    },(u,v)=>[u*length*7.67,v*width*8.87]);
    leather.cloth(count,1,(u,v)=>at(u,v*2-1,-.003),EDGE);
    const dashes=Math.max(7,Math.floor(length/.0097));
    for(const sign of SIDES) {
      leather.cloth(count,1,(u,v)=>at(u,sign,-.003+.00531*v),EDGE);
      leather.cord(count,4,t=>surface(t,sign*.967),.00151,EDGE);
      if(rail)metal.cord(count,5,t=>surface(t,sign*.827,.00073),.00122,ALLOY);
      if(thread)for(let i=0;i<dashes;i++) {
        const root=(i+.125)/dashes;
        leather.cloth(2,1,(u,v)=>{
          const needle=(.41+.59*sin(Math.PI*u))*(v-.5)*.00291/width;
          const t=root+.678*u/dashes;
          return surface(t,sign*(.661+(u-.5)*.046+needle),.00036+.0003*sin(Math.PI*u));
        },STITCH);
      }
    }
    if(studs) {
      const n=Math.floor(length/.027);
      for(let i=1;i<n;i++) {
        const t=i/n;
        const outer=surface(t,0,.00023);
        metal.ball(outer,[.00327,.00327,.00327],i%2?CREST:ALLOY,7,4);
      }
    }
    return {length,at:surface,width};
  }
  function keeper({at,length},u,tint=EDGE,extent=.008) {
    const band=(t,v,h=0)=>at(u+(v-.5)*extent/length,(2*t-1)*1.084,.0067-.0034*(2*t-1)**4+h);
    leather.cloth(7,2,band,tint);
    for(const v of [0,1])leather.cord(7,4,t=>band(t,v),.00147,BEVEL);
    for(const t of [0,1])leather.cloth(2,2,(v,s)=>band(t,v,-s*.0073),EDGE);
  }
  function buckle(strap,u) {
    const {at,length,width}=strap,d=.026/length;
    const soft=x=>Math.sign(x)*Math.abs(x)**.582;
    metal.cord(28,7,t=>at(u+d*soft(cos(TAU*t)),1.264*soft(sin(TAU*t)),.0067),.00346,ALLOY);
    metal.cord(5,6,t=>at(u,1.243*(2*t-1),.004),.00261,PATINA);
    metal.cord(7,6,t=>at(u+d*t,0,.0059+.0053*sin(Math.PI*.748*t)),.00264,CREST);
    metal.cord(8,6,t=>at(u+d,(2*t-1)*.873,.0069),.00478,ALLOY);
    keeper(strap,u-d*1.614);
    keeper(strap,u+d*1.517,BEVEL,.012);
    for(let hole=0;hole<3;hole++) {
      const t=u+(2.312+hole*.706)*d;
      if(t>.984)break;
      const size=width*.087;
      leather.ball(at(t,0,.00012),[size,size,size],EDGE.clone().multiplyScalar(.194),7,4);
    }
  }
  function stud({at,width},t) {
    const r=.417*width;
    metal.ball(at(t),[r,r,r*.576],PATINA,12,6);
    metal.ball(at(t,0,.0036),[r*.867,r*.867,r*.521],ALLOY,12,6);
    metal.ball(at(t,0,.00654),[r*.467,r*.467,r*.448],CREST,10,6);
  }
  return {strap,keeper,buckle,stud};
}

function bit(metal,leather,side) {
  const [x,y,z]=BIT;
  const p=(dx,dy,dz=0)=>[x+dx,y+dy,(z+dz)*side];
  const ring=t=>p(.036*cos(t*TAU),.036*sin(t*TAU),.016*cos(t*TAU)+.004);
  metal.cord(37,8,ring,.00512,ALLOY);
  metal.cord(22,6,t=>ring(.608+.249*t),t=>.00563+.00094*sin(t*Math.PI),CREST);
  metal.cord(9,10,t=>p(.0055*t,-.005*t,-.033+.036*t),.00743,SILVER,[0,1,0]);
  metal.ball(p(.003,-.002,.001),[.011,.011,.0063],PATINA,14,6);
  metal.ball(p(.003,-.002,.005),[.008,.008,.0051],SILVER,12,6);
  metal.cord(7,8,t=>p(.005,.003-.038*t,.006*t),.00589,ALLOY);
  // The rolled leather terminates around the ring. A backstay conceals
  // the free end while the soft leather flexes toward the hand.
  leather.cord(13,6,t=>p(-.018+.008*cos(t*4.77),.034+.009*sin(t*4.77),.001),.00699,HIDE);
  leather.cord(6,7,t=>p(-.031-.029*t,.002+.004*t,.025*t-.011),.0084,BEVEL);
  metal.cord(15,5,t=>p(-.052,.0097*cos(TAU*t)+.004,.0067+.0097*sin(TAU*t)),.00192,ALLOY,[1,0,0]);
}

function headstall(leather,metal,skin) {
  const {strap,keeper,buckle,stud}=leatherwork(leather,metal);
  const outward=p=>[p.x-1.343,p.y-1.697,p.z];
  const nose=strap(around([[1.455,1.776,0],[1.447,1.77,.047],[1.426,1.754,.084],
    [1.39,1.728,.103],[1.333,1.689,.106],[1.274,1.645,.092],[1.235,1.614,.062],
    [1.227,1.608,.029],[1.226,1.607,0]]),outward,.0346,HIDE,{closed:true,rail:true});
  leather.cord(50,7,t=>nose.at(t,0,.0008),.00427,PORT);
  const browline=[[1.226,2.058,0],[1.21,2.06,.062],[1.176,2.061,.091],
    [1.106,2.061,.124],[1.041,2.066,.132],[.981,2.072,.132]];
  const brow=strap([...browline].reverse().concat(browline.slice(1).map(([x,y,z])=>[x,y,-z])),p=>[p.x-1,.03,p.z],.031,PORT,{studs:true,rail:true});
  // The final two knots return under the forelock, keeping the centre
  // continuous over the blaze. The crownpiece sits behind both ears.
  const crown=strap([[.961,2.076,-.127],[.927,2.109,-.107],[.907,2.143,-.051],
    [.908,2.161,0],[.907,2.143,.051],[.927,2.109,.107],[.961,2.076,.127]],
    p=>[-.039,p.y-2.067,p.z],.043,HIDE);
  keeper(crown,.079);keeper(crown,.921);
  for(const side of SIDES) {
    const p=(x,y,z)=>[x,y,z*side];
    const fitted=(x,y,lift=.009)=>p(x,y,skin(x,y)+lift);
    const cheek=strap([p(.957,2.086,.121),fitted(.989,2.047),fitted(1.025,1.981,.012),
      fitted(1.071,1.921,.012),fitted(1.106,1.874,.014),fitted(1.159,1.812,.023),
      p(1.205,1.767,.133),p(1.252,1.716,.111),p(1.295,1.665,.111),p(1.362,1.591,.101)],
      [0,0,side],.031,HIDE);
    const throat=strap([p(.949,2.088,.123),p(.919,2.031,.148),p(.921,1.966,.178),
      p(.948,1.877,.193),p(.989,1.797,.183),p(1.032,1.747,.139),p(1.093,1.709,.081),p(1.105,1.704,0)],
      u=>[-.216,Math.min(0,(u.y-1.869)*4.89),side],.021,HIDE);
    buckle(cheek,.376);buckle(throat,.293);
    keeper(cheek,.871,HIDE,.014);
    stud(cheek,.094);stud(cheek,.927);
    const annex=strap([p(1.249,1.724,.119),p(1.273,1.698,.121),p(1.321,1.68,.116)],
      [0,0,side],.02,PORT,{thread:false});
    stud(annex,.851);
    stud(brow,side>0?.022:.978);
    bit(metal,leather,side);
  }
}
export function bridle(world,skull,skin) {
  const leather=patches(),metal=patches();
  if(!prepared())headstall(leather,metal,skin);
  const bridle=leather.build('Mallow · stitched headstall',trim(world,.421,0,.000437),skull);
  bridle.castShadow=true;
  metal.build('Mallow · loose rings and brass keepers',trim(world,.269,.811,.000043),skull);
}
