import {TAU,mulberry32} from './field.js';
import {Bench,M,SIDES} from './stacks-joinery.js';
import {PRINT} from './stacks-print.js';

export const CLUBS=SIDES.flatMap(side=>SIDES.map(end=>
  [side*2.474,.027,end*1.84-.23,-side*(90+end*31)*Math.PI/180]));

// Enamel over an opal liner. The open underside is visible from the bottom
// step. Pivot screws clamp the shade into the split arms of a cast yoke.
export function deskLight(g,x,y,z,turn=0,size=1) {
  g.at(x,y,z,turn,()=>{
    g.lathe('bronze',0,0,0,[[.144,0,.48],[.146,.012],[.14,.023],[.126,.025],[.121,.037],
      [.104,.041],[.077,.052],[.06,.07],[.045,.072],[.038,.094],[.025,.098],[.021,.328]],M.gilt,24,.816);
    for(const [rise,r] of [[.011,.145],[.029,.128],[.061,.069],[.092,.041],[.151,.024],[.307,.026],[.328,.029]])
      g.ring('inlay',0,rise,0,r,.004,M.gilt,23,r>.028&&rise<.1?.816:1);
    g.bead('tarnish',0,.339,0,.036,.043,.036,M.gilt,13);
    for(const side of SIDES){
      g.tube('brass',22,t=>{
        const a=t*Math.PI*.5;
        return [side*.228*Math.sin(a),.336+.156*(1-Math.cos(a)),.041*t*t];
      },.012,M.gilt,8);
      g.rod('bronze',[side*.172,.491,.041],[side*.246,.491,.041],.025,M.gilt,11);
      g.bead('inlay',side*.248,.491,.041,.012,.022,.022);
      g.rod('hair',[side*.26,.478,.04],[side*.26,.505,.04],.0018,M.wood);
    }
    const profile=(u,v,layer)=>{
      const a=(v-.5)*Math.PI*1.12;
      const r=layer*(1-.24*Math.abs(2*u-1)**8);
      return [(u-.5)*.397,.459+r*Math.cos(a)-.013*Math.sin(a),.041+r*Math.sin(a),
        .78+.24*Math.cos(a)*Math.sin(Math.PI*u)];
    };
    g.patch('inlet',M.light,18,15,(u,v)=>profile(u,v,.118));
    g.patch('noon',M.light,13,12,(u,v)=>profile(u,v,.111));
    for(const edge of [0,1]){
      g.tube('brass',18,t=>profile(t,edge,.119),.004);
      g.tube('bronze',15,t=>profile(edge,t,.118),.004);
      g.patch('lake',M.enamel,1,15,(u,v)=>{
        const p=profile(edge,v,.118);
        p[1]=.453+(p[1]-.453)*u;return p;
      });
    }
    g.bead('glint',0,.512,.052,.171,.033,.037,M.light,14);
    for(let j=0;j<17;j++)g.bead('brass',.137,.452-j*.008,.104,.0031,.0031,.0031,M.gilt,5,3);
    g.bead('bronze',.137,.306,.104,.009,.018,.009);
  },size);
}
export function pen(g,x,y,z,yaw,size=1) {
  g.at(x,y,z,yaw,()=>{
    g.rod('pupil',[-.077,.006,0],[.059,.006,0],.006,M.enamel,10);
    g.rod('brass',[-.077,.006,0],[-.069,.006,0],.0063);
    g.rod('inlay',[.048,.006,0],[.059,.006,0],.0065);
    g.rod('brass',[.059,.006,0],[.077,.006,0],t=>.006*(1-t)+.00044);
    g.bead('hair',-.077,.006,0,.004,.006,.006,M.enamel);
    g.rod('inlay',[-.073,.013,0],[-.038,.014,0],.0017);
  },size);
}
export function glasses(g,x,y,z,yaw=0,size=1) {
  g.at(x,y,z,yaw,()=>{
    for(const side of SIDES){
      const ox=side*.038;
      g.ring('inlay',ox,.008,0,.032,.0019,M.gilt,27,.93);
      g.ring('tarnish',ox,.006,0,.032,.0012,M.gilt,27,.93);
      g.tube('brass',10,t=>[side*(.07-.134*t),.012+.009*Math.sin(t*Math.PI),-.013-.023*t],.0015);
      g.rod('hair',[side*-.027,.013,-.032],[side*-.061,.013,-.036],.0028,M.hide);
      g.bead('tarnish',ox+side*.033,.008,0,.004);
    }
    g.tube('brass',8,t=>[(t-.5)*.017,.008+.004*Math.sin(Math.PI*t),-.009],.002);
  },size);
}
export function cup(g,x,y,z,yaw=0,colour='quartz') {
  g.at(x,y,z,yaw,()=>{
    g.lathe(colour,0,0,0,[[.04,.002],[.082,.005],[.111,.024],[.11,.028],
      [.093,.022],[.073,.013],[.001,.01]],M.porcelain,27);
    for(const r of [.092,.109])g.ring('brass',0,.027+(r-.109)*.27,0,r,.0019,M.gilt,27);
    g.lathe(colour,0,.012,0,[[.037,.001],[.041,.007],[.036,.014],[.052,.028],[.062,.084],
      [.063,.108],[.058,.106],[.056,.062],[.002,.014]],M.porcelain,28);
    g.ring('brass',0,.12,0,.061,.0025,M.gilt,27);
    g.ring('inlay',0,.109,0,.062,.0015,M.gilt,27);
    g.lathe('hair',0,.103,0,[[.058,0],[.056,-.002],[.0001,-.002]],M.enamel,28);
    g.ring('wax',0,.102,0,.054,.0015,M.wood,25);
    for(let i=0;i<18;i++) {
      const a=i/18*TAU,r=.043+i*.0004;
      g.bead('cord',r*Math.cos(a),.101,r*Math.sin(a),.0018,.00084,.0018,M.porcelain,5,3);
    }
    g.hoop(colour,.069,.076,0,.031,.033,.008,M.porcelain,21);
    g.rod('silver',[-.082,.022,.011],[-.068,.036,.123],.003);
    g.bead('silver',-.064,.033,.131,.007,.003,.012);
    g.bead('silver',-.083,.023,.002,.012,.003,.017);
  });
}

export function fieldGuide(g,x,y,z,yaw=0,size=1) {
  g.at(x,y,z,yaw,()=>{
    for(const side of SIDES) {
      const w=.253,depth=.347;
      g.board('hide',side*.129,.007,0,.26,.014,.369,.009,M.hide,3);
      const page=(u,v,lift=1)=>{
        const s=side>0?u:1-u;
        const height=.022+.036*lift+(.028*Math.sin(s*Math.PI)-.011*(1-s))*(.36+.64*lift);
        return [side*(.001+s*w),height+.002*Math.sin(v*7+s*3),(.5-v)*depth,(.62+.38*Math.pow(s,.27))];
      };
      for(const edge of [0,1]) {
        g.patch('twine',M.paper,16,2,(u,v)=>{
          const p=page(u,edge,v);p[1]-=.008*(1-v);return p;
        });
        for(const v of [.13,.31,.54,.78])g.tube(v<.4?'cord':'chalk',16,u=>page(u,edge,v),.0008,M.paper,4);
      }
      g.box('tag',side*.251,.036,0,.006,.042,.347,M.paper);
      g.patch('glint',M.ink,20,7,(u,v)=>page(u,v),side<0?PRINT.plate:PRINT.letter);
    }
    g.tube('signal',17,t=>[.009+.016*t*t,.047-.034*t*t,.168+.072*t],.004,M.wool);
  },size);
}

// A shell of individually recessed leather diamonds. The buttons sit inside
// the craters, the rolled arms close against walnut cheeks at the two ends.
export function clubChairs(group,material) {
  const g=new Bench(5.32);
  for(const sx of SIDES)for(const sz of SIDES) {
    const x=sx*.483,z=sz*.366;
    g.lathe('hair',x,0,z,[[.039,0],[.048,.024],[.036,.06],[.054,.087],[.046,.142],[.058,.192]],M.wood,9);
    g.ring('brass',x,.04,z,.04,.007,M.gilt,9);
  }
  g.board('hair',0,.187,0,1.276,.111,1.035,.184);
  g.board('seam',0,.278,.006,1.342,.147,1.077,.192,M.hide);
  g.board('signal',0,.414,.101,1.251,.204,.966,.181,M.hide,7);
  g.bead('signal',0,.485,.107,.589,.066,.439,M.hide,28,9);
  for(const y of [.251,.319,.457])g.rod(y>.36?'mill':'hair',[-.477,y,.581-(y>.36?0:.037)],[.477,y,.581-(y>.36?0:.037)],.006,M.hide);
  for(let i=-10;i<=10;i++)g.bead('brass',i*.044,.283,.547,.006,.006,.005,M.gilt,6,3);
  const arc=(u,v,r)=>{
    const theta=(u-.5)*4.41;
    return [r*Math.sin(theta),.284+v*(.584+.351*Math.sin(u*Math.PI)**1.76),-.759*r*Math.cos(theta)];
  };
  const relief=(u,v)=>{
    const a=Math.cos(TAU*(u*7+v*2)),b=Math.cos(TAU*(u*7-v*2));
    const button=((1+a)*(1+b)*.25)**2;
    const seams=Math.max(a,b)**7;
    const p=arc(u,v,.626-.042*Math.sin(v*Math.PI)+button*.053+seams*.006);
    p[3]=.981-.363*button-.078*seams+.034*Math.sin(u*9.4+v*8);
    return p;
  };
  g.patch('signal',M.hide,112,32,relief);
  g.patch('hair',M.hide,38,6,(u,v)=>arc(u,v,.773+.024*Math.sin(Math.PI*v)));
  for(let j=1;j<=3;j++)for(let i=0;i<=7;i++){
    const u=(i+(j%2)*.5)/7,v=j/4;
    if(u>=1||u<.004)continue;
    const [x,y,z]=relief(u,v);
    g.bead('seam',x,y,z,.016,.016,.016,M.hide,7,4);
  }
  for(const end of [0,1]){
    g.patch('seam',M.hide,6,6,(u,v)=>arc(end,v,.621+.153*u));
    const [x,y,z]=arc(end,1,.693);
    g.bead('signal',x,y,z,.126,.129,.125,M.hide,15,8);
    g.hoop('mill',x,y,z+.076,.099,.102,.007,M.hide,18);
    g.bead('brass',x,y,z+.126,.017);
    for(let i=0;i<8;i++){
      const [x,y,z]=arc(end,(i+1)*.104,.711);
      g.bead('bronze',x,y,z+.012,.007,.007,.008,M.gilt,6,3);
    }
  }
  g.tube('signal',51,t=>arc(t,1,.693),t=>.093+.039*Math.abs(t*2-1)**4,M.hide,12);
  g.tube('mill',51,t=>arc(t,.992,.603),.006,M.hide);
  g.tube('hair',51,t=>arc(t,.989,.789),.008,M.hide);
  g.tube('hair',38,t=>arc(t,0,.729),.069,M.hide);
  g.build(group,material,'Oxblood · reading chairs',CLUBS);
}

export function stems(g,x,y,z,seed=2149) {
  const r=mulberry32(seed);
  g.at(x,y,z,0,()=>{
    g.lathe('lake',0,0,0,[[.06,.003],[.072,.016],[.092,.13],[.087,.206],[.037,.247],
      [.035,.299],[.057,.316],[.055,.321],[.029,.31],[.029,.255]],M.porcelain,20);
    for(const [radius,h] of [[.072,.017],[.092,.133],[.091,.15],[.054,.319]])g.ring('brass',0,h,0,radius,.0021);
    for(let j=0;j<11;j++) {
      const a=j*2.39996,radius=.082+r()*.121,h=.496+r()*.265-radius*.27;
      const head=[radius*Math.cos(a),h,radius*Math.sin(a)];
      g.tube('larch',7,t=>[head[0]*t*t,.267+t*(h-.267),head[2]*t*t],.0027,M.wood,4);
      for(let k=0;k<3;k++){
        const b=a+k*2.39996,v=.28+.156*k;
        g.patch(k%2?'pine':'willow',M.wood,2,6,(u,w)=>{
          const r=w*.113,wide=Math.sin(Math.PI*w)*(u-.5)*.036;
          return [head[0]*v*v+r*Math.cos(b)-wide*Math.sin(b),.267+v*(h-.267)+w*.095+.012*Math.cos(u*Math.PI),
            head[2]*v*v+r*Math.sin(b)+wide*Math.cos(b)];
        });
      }
      for(let i=0;i<6;i++) {
        const theta=a+i*TAU/6;
        g.patch(j%3?'noon':'jewel',M.linen,3,4,(u,v)=>{
          const s=(u-.5)*.041*Math.sin(v*Math.PI*.91);
          return [head[0]+.049*v*Math.cos(theta)-s*Math.sin(theta),
            h-.011*v+.022*Math.sin(v*2.8)+s*.4,head[2]+.049*v*Math.sin(theta)+s*Math.cos(theta)];
        });
      }
      g.bead('pollen',head[0],h+.009,head[2],.015,.014,.015,M.wool,7,4);
    }
  });
}
