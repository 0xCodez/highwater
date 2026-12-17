import {Bench,V,sides,part,line,finish as m,fabric,silk,falloff} from './atelier-craft.js';
import {TAU,mulberry32} from './field.js';
import {VANITY} from './atelier-layout.js';
import {ARCH} from './atelier-mirror.js';
import {PRINT} from './atelier-print.js';

const shades=['jewel','inlet','lilac','flag'];
const pearl=part('tag',.22,.19),powder=part('sclera',.77,.011);
const powderBox=part('jewel',.39,.11);

function bevel() {
  const piece=new Bench(),{spring,radius,sill}=ARCH;
  const z=VANITY.wall;
  // Capsule arch, weighted sill and individual porcelain lampholders.
  const path=r=>[V(-r,sill,z),...line(28,u=>V(-r*Math.cos(u*Math.PI),
    spring+r*Math.sin(u*Math.PI),z)),V(r,sill,z)];
  piece.tube(m.ebony,path(radius+.103),.109,8);
  piece.tube(m.gold,path(radius+.018),.036,7);
  piece.tube(m.brass,path(radius+.211),.017,6);
  piece.press(m.walnut,V(0,sill-.029,z),'y',1.613,.21,.109,.07,.027);
  piece.block(m.gold,0,sill-.013,z+.103,1.523,.029,.019);
  function bulb(x,y) {
    piece.disc(m.brass,V(x,y,z+.092),'z',.062,.052,9);
    piece.disc(m.enamel,V(x,y,z+.119),'z',.044,.041,9);
    piece.oval(m.lamp,V(x,y,z+.171),.064,.069,.068,12);
  }
  for(const side of sides)for(let j=0;j<5;j++)bulb(side*.731,1.291+j*.216);
  for(let j=0;j<9;j++){
    const a=(j+.733)*Math.PI/9.466;
    bulb(-.731*Math.cos(a),spring+.731*Math.sin(a));
  }
  return piece;
}
function dresser(furnishing,x,style) {
  const {seat}=VANITY;
  const tint=fabric(shades[style]);
  for(let i=0;i<3;i++) {
    const y=.24+i*.272;
    furnishing.press(i===2?m.walnut:m.frame,V(x,y,-6.535),'z',1.63,.245,.106,.056,.014);
    furnishing.rim(m.brass,x,y,-6.475,1.506,.166,.046,.006,'z',3);
    for(const hand of sides) {
      const center=x+hand*.337;
      furnishing.tube(m.gold,[V(center-.134,y,-6.476),V(center-.119,y,-6.422),
        V(center+.119,y,-6.422),V(center+.134,y,-6.476)],.012,6);
      furnishing.disc(m.iron,V(x+hand*.849,y,-6.48),'z',.028,.021,8);
    }
  }
  furnishing.disc(m.brass,V(x,.788,-6.455),'z',.033,.026,10);
  furnishing.oval(m.black,V(x,.788,-6.439),.009,.017,.007,6);
  // The bank retains the stool contact. A deep upholstered skirt and flared
  // foot enclose it while leaving an open gap under the front drawer.
  const anchor=V(x,0,seat);
  furnishing.turn(m.teal,anchor,'y',[[.268,.005],[.28,.02],[.279,.039],
    [.235,.066],[.166,.224],[.131,.333],[.129,.381],[.203,.435],[.284,.458]],22);
  for(const [y,r] of [[.034,.274],[.072,.236],[.314,.14],[.407,.175],[.447,.26]])
    furnishing.hoop(m.gold,V(x,y,seat),'y',r,.011,20,5);
  furnishing.turn(tint,anchor,'y',[[.234,.422],[.302,.444],[.324,.49],[.327,.54],
    [.304,.586],[.263,.604],[.106,.611],[.002,.597]],28);
  for(const y of [.463,.572])furnishing.hoop(m.cord,V(x,y,seat),'y',.314,.006,28,4);
  for(let j=0;j<12;j++) {
    const a=j*TAU/12;
    furnishing.oval(m.gold,V(x+.32*Math.cos(a),.514,seat+.32*Math.sin(a)),.009,.009,.009,5);
  }
}

function atomiser(bench,x,z,tint,scale,jet=false) {
  const bottle=new Bench(false);
  bottle.turn(tint,V(),'y',[[.049,0],[.053,.02],[.049,.103],[.044,.128],
    [.022,.155],[.022,.173],[0,.174]],10);
  bottle.turn(m.gold,V(),'y',[[.023,.146],[.029,.153],[.027,.17],[.017,.178],[.017,.194],[0,.195]],10);
  bottle.disc(m.gold,V(0,.018,0),'y',.053,.012,10);
  bottle.disc(m.enamel,V(0,.087,.046),'z',.023,.006,10);
  bottle.disc(m.gilt,V(0,.087,.051),'z',.011,.004,8);
  if(jet) {
    bottle.pipe(m.gold,V(0,.183,0),V(-.042,.183,0),.006,6);
    bottle.tube(m.rubber,[V(.016,.193,0),V(.083,.215,.006),V(.126,.208,.008),
      V(.14,.18,.016),V(.134,.119,.024),V(.118,.08,.03)],.004,5);
    bottle.oval(tint,V(.116,.052,.032),.036,.049,.03,10);
  } else {
    bottle.oval(pearl,V(0,.208,0),.03,.023,.03,9);
  }
  bench.place(bottle,x,0,z,.08,0,0,scale);
}

function cosmetics(bench,index,random) {
  const side=index%2?1:-1;
  const own=silk(shades[index]);
  const tray=new Bench(false);
  tray.press(m.brass,V(0,.014,0),'y',.453,.281,.029,.031);
  tray.press(m.marble,V(0,.029,0),'y',.439,.268,.012,.032);
  tray.rim(m.gold,0,.04,0,.451,.277,.03,.009,'y',2);
  const glass=new Bench();
  atomiser(glass,-.117,-.061,own,1.14,true);
  atomiser(glass,.093,-.039,m.teal,.96);
  atomiser(glass,.148,.064,pearl,.71);
  tray.place(glass,0,.035,0);
  bench.place(tray,side*.482,0,-.061,side*.129);
  // Brush pot, separate ferrules, oval bristles and one fallen powder brush.
  const cup=V(-side*.497,0,-.178);
  bench.turn(m.teal,cup,'y',[[.071,.002],[.064,.112],[.073,.147],[.058,.158],
    [.055,.147],[.051,.069],[0,.069]],13);
  bench.hoop(m.gilt,V(cup.x,.148,cup.z),'y',.067,.006,15,4);
  for(let i=0;i<7;i++){
    const theta=i*2.4;
    const h=.222+random()*.109;
    const axis=t=>V(cup.x+.098*Math.cos(theta)*t,.077+(h-.077)*t,cup.z+.081*Math.sin(theta)*t);
    bench.pipe(i%2?m.cherry:m.black,axis(0),axis(.81),.006,5,.008);
    bench.pipe(m.gilt,axis(.81),axis(.978),.008,6,.012);
    bench.oval(i%3?m.ebony:powder,axis(1.01),.018,.034,.018,7);
  }
  const lid=new Bench(false);
  lid.disc(m.brass,V(),'y',.088,.014,18);
  lid.disc(m.glass,V(0,.009,0),'y',.075,.006,17);
  bench.disc(own,V(-side*.288,.023,.124),'y',.092,.045,18);
  bench.disc(m.gold,V(-side*.288,.049,.124),'y',.093,.011,18);
  bench.disc(powder,V(-side*.288,.055,.124),'y',.08,.014,18);
  bench.place(lid,-side*.288,.128,.008,0,1.27);
  bench.pipe(m.frame,V(-side*.527,.012,.253),V(-side*.371,.012,.166),.007,7);
  bench.oval(stitchBrush(index),V(-side*.542,.021,.266),.032,.019,.02,9);
  for(let i=0;i<(index===1?4:2);i++){
    const x=side*(.169+.062*i);
    bench.disc(i%2?m.gold:m.black,V(x,.035,.219),'y',.017,.068,8);
    bench.disc(m.brass,V(x,.081,.219),'y',.013,.031,8);
    bench.oval(i%2?powderBox:silk('flag'),V(x,.104,.219),.011,.018,.011,8);
  }
  if(index===2||index===0) {
    const note=new Bench();
    note.block(m.ivory,0,.003,0,.234,.005,.287);
    note.transfer(m.paper,PRINT.notes[index===2?2:1],(u,v)=>V((u-.5)*.234,.006,.287*(.5-v)));
    bench.place(note,-.012,0,.089,.154);
  } else {
    const strand=t=>V(.027+.139*Math.sin(t*TAU),.01,.087+.183*Math.cos(t*TAU));
    bench.tube(m.cord,line(28,strand),.003,4);
    for(let i=0;i<42;i++)bench.oval(pearl,strand(i/42),.009,.009,.009,5);
    bench.oval(own,V(.025,.016,.289),.021,.017,.027,9);
  }
  // Keepsake card clipped to the frame.
  const paper=new Bench();
  paper.transfer(m.paper,PRINT.notes[(index+1)%4],(u,v)=>V((u-.5)*.126,v*.171,0));
  paper.block(m.brass,0,.169,.003,.027,.026,.008);
  bench.place(paper,side*.502,.192,-.431,0,-.16,.167*side);
}
const stitchBrush=i=>i%2?m.frame:powder;

function flowers(bench,x,z) {
  const vase=new Bench();
  vase.turn(m.teal,V(),'y',[[.042,0],[.068,.042],[.061,.104],[.031,.213],
    [.042,.248],[.034,.252],[.027,.22]],14);
  for(const h of [.027,.241])vase.hoop(m.gold,V(0,h,0),'y',h<.1?.058:.043,.004,14,4);
  const stem=fabric('willow'),foliage=silk('clover');
  for(let i=0;i<5;i++) {
    const a=i*2.399;
    const tip=V(.119*Math.sin(a),.483+.085*Math.cos(a*2.16),.117*Math.cos(a));
    const stalk=t=>V(tip.x*t*t,.167+t*(tip.y-.167),tip.z*t*t);
    vase.tube(stem,line(7,stalk),.003,4);
    vase.sheet(foliage,2,5,(u,v)=>{
      const leaf=stalk(.37);
      leaf.x+=.113*v*Math.sin(a)+.055*(u-.5)*Math.sin(Math.PI*v);
      leaf.y+=.101*Math.sin(v*2.14);
      leaf.z+=.106*v*Math.cos(a)-.017*Math.abs(2*u-1);
      return leaf;
    });
    for(let j=0;j<6;j++){
      vase.sheet(j%2?powder:i%2?powderBox:m.enamel,4,4,(u,v)=>{
        const theta=j*TAU/6+a+(u-.5)*1.47;
        const r=.007+.047*Math.sin(v*2.44);
        return V(tip.x+Math.sin(theta)*r,tip.y+.062*v+.014*Math.sin(Math.PI*u),tip.z+Math.cos(theta)*r);
      },(u,v)=>.42+.63*v);
    }
    vase.oval(m.cord,tip.clone().add(V(0,.05,0)),.021,.02,.021,7);
  }
  bench.place(vase,x,VANITY.counter+.003,z);
}

export function vanity(room) {
  const trim=new Bench(false),desk=new Bench(false);
  const random=mulberry32(26071);
  const {first,step,counter}=VANITY;
  const mid=first+1.5*step;
  trim.block(m.frame,mid,2.726,-7.809,7.923,5.491,.195);
  for(let i=0;i<66;i++){
    const x=mid+(i-32.5)*.114;
    trim.block(i%3?m.walnut:m.rail,x,2.746,-7.677,.071,5.48,.094);
  }
  for(const y of [3.297,3.431,4.724,5.329]){
    trim.block(m.gold,mid,y,-7.504,7.68,.056,.12);
  }
  trim.press(m.teal,V(mid,4.097,-7.586),'z',4.59,1.023,.163,.39,.049);
  trim.rim(m.gilt,mid,4.097,-7.489,4.548,.991,.381,.018);
  trim.transfer(m.backlit,PRINT.ward,(u,v)=>V(mid+(u-.5)*3.514,4.089+(v-.5)*.814,-7.486));
  const positions=[];
  for(let i=0;i<4;i++){
    const x=first+i*step;
    positions.push([x,0,0]);
    dresser(trim,x,i);
    const items=new Bench(false);
    cosmetics(items,i,random);
    desk.place(items,x,counter+.002,-7.034);
  }
  flowers(desk,first+.81,-7.261);
  flowers(desk,first+step*2+.87,-7.324);
  trim.press(m.frame,V(mid,.514,-7.18),'y',7.144,1.383,.911,.079,.018);
  trim.press(m.marble,V(mid,counter-.04,-7.182),'y',7.35,1.462,.078,.101,.016);
  trim.rim(m.gold,mid,counter-.038,-7.182,7.358,1.474,.102,.014,'y',4);
  trim.block(m.brass,mid,.081,-6.493,7.132,.084,.064);
  trim.block(m.tube,mid,.94,-6.48,7.108,.024,.027);
  trim.sheet(m.marble,80,14,(u,v)=>V(mid+(u-.5)*7.188,counter,-7.487+1.002*v),
    (u,v,p)=>{
      const dx=(p.x-first)/step;
      const offset=(dx-Math.round(dx))*step;
      return .957-.34*falloff(Math.abs(offset)-.461,v-.399,.249,.179)-.27*(1-v)**5;
    });
  room.add('Ogee vanity and velvet stools',trim);
  room.add('Arched mirrors and opal lamps',bevel(),positions);
  room.add('Scent, pearl strings and brushes',desk,null,11);
}
