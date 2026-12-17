import {Bench,V,finish as m,part,line,sides,fabric,silk,ringAt,falloff} from './atelier-craft.js';
import {mulberry32,mix,TAU} from './field.js';
import {VANITY,RISER,FORMS,RAILS} from './atelier-layout.js';
import {PRINT} from './atelier-print.js';
import {textiles} from './atelier-textile.js';
import {vanity} from './atelier-vanity.js';
import {silverGlass} from './atelier-mirror.js';

const ceiling=5.59;
const dyed=fabric('lake',.61),sable=fabric('smoked',.43);
const lacquer=part('lake',.27,.16,0,.68);
const blue=part('ocean',.51,.08,0,.49);
const honey=silk('flax');
const centre=V(0,0,RISER.z);

function paving(room) {
  const floor=new Bench();
  // The L-shaped plan leaves the stage's existing light passage open.
  const pave=(x0,x1,z0,z1,cols,rows,y)=>floor.sheet(m.marble,cols,rows,
    (u,v)=>V(mix(x0,x1,u),y,mix(z0,z1,v)),(u,v,p)=>{
      const radius=Math.hypot(p.x,p.z-RISER.z);
      const perimeter=Math.min(p.x-x0,x1-p.x);
      const pillar=perimeter<.481?.246:0;
      let light=.952-.54*Math.exp(-(((radius-3.145)/.339)**2))-.21*Math.exp(-perimeter*1.46)-pillar;
      if(p.z< -4.45) {
        const column=(p.x-VANITY.first)/VANITY.step;
        const x=(column-Math.round(column))*VANITY.step;
        light-=.652*falloff(x,p.z-VANITY.seat,.362,.396)+.57*falloff(x,p.z+6.563,2,.17);
      }
      for(const [x,,z] of RAILS)light-=.57*falloff(p.x-x,p.z-z,.453,1.47);
      light-=.68*falloff(p.x-FORMS[2][0],p.z-FORMS[2][2],.474,.461);
      return Math.max(.12,light);
    });
  pave(-7.13,1.181,-7.797,-1.618,52,43,.008);
  pave(-7.13,7.13,-1.618,8.766,70,58,.008);
  for(let i=-6;i<=6;i++)floor.block(m.inlay,1.04*i,.009,3.632,.009,.002,10.395);
  for(let i=-1;i<=8;i++)floor.block(m.inlay,0,.009,1.04*i,14.188,.002,.009);
  for(const r of [3.32,3.367,3.905])
    floor.hoop(m.brass,V(0,.011,RISER.z),'y',r,.011,86,5);
  for(const [i,radius] of [3.12,2.786,2.45].entries()) {
    const top=.135+i*.123;
    const profile=[[radius+.009,top-.124],[radius+.017,top-.081],[radius+.024,top-.033],
      [radius+.012,top+.006],[radius-.332,top+.006]];
    floor.turn(i%2?m.walnut:lacquer,centre,'y',profile,86);
    for(const [height,r,coating] of [[top-.078,radius+.022,m.gold],[top-.041,radius+.029,m.lamp],
      [top+.005,radius-.061,m.gilt]])floor.hoop(coating,V(0,height,RISER.z),'y',r,.012,86,5);
  }
  // The pale upper platform has a radially joined veneer. Shade the actual
  // footprints of the two forms instead of baking two identical dark discs.
  const top=RISER.top+.007;
  floor.sheet(m.inlay,98,18,(u,v)=>ringAt(v*RISER.radius,u*TAU,top,RISER.z),(u,v,p)=>{
    const shadow=falloff(Math.abs(p.x)-1.444,p.z-2.88,.464,.492);
    return 1.329-.928*shadow-.336*v**10;
  });
  for(const radius of [.643,.702,2.205,2.276,2.428])
    floor.hoop(m.gold,V(0,top+.003,RISER.z),'y',radius,.011,80,4);
  for(let i=0;i<32;i++){
    const a=i*TAU/32;
    const at=(r,da=0)=>ringAt(r,a+da,top+.004,RISER.z);
    floor.strip(i%2?m.gold:lacquer,[[at(.707,-.048),at(.707,.048)],
      [at(i%2?1.172:1.733,-.003),at(i%2?1.172:1.733,.003)]],false);
    floor.pipe(m.gold,at(2.273),at(2.41),.01,4);
  }
  room.add('Marquetry and fitting steps',floor);
}

function chandelier(room) {
  const crown=new Bench();
  const ring=(r,h,thick,finish)=>crown.hoop(finish,V(0,h,RISER.z),'y',r,thick,68,6);
  const cove=V(0,ceiling-.16,RISER.z);
  crown.disc(lacquer,cove,'y',3.26,.144,60);
  for(const r of [1.98,2.38,2.791,3.162])ring(r,5.33,.027,m.gold);
  for(const r of [2.817,2.537,1.871]) {
    const y=3.657+(2.817-r)*.73;
    ring(r,y,.074,m.brass);
    ring(r-.012,y-.063,.034,r<2?m.lamp:m.ice);
    ring(r,y+.098,.021,m.gold);
  }
  for(let i=0;i<20;i++) {
    const a=i*TAU/20;
    const at=(r,y,s=0)=>ringAt(r,a+s,y,RISER.z);
    if(i%2===0) {
      crown.pipe(m.brass,at(2.817,3.684),at(2.817,5.349),.014,6);
      crown.pipe(m.gilt,at(1.877,4.341),at(1.877,5.354),.012,5);
      crown.turn(m.gold,at(2.817,3.652),'y',[[.084,.051],[.076,.174],[.033,.23]],8);
    }
    crown.pipe(m.gold,at(2.828,3.713),at(2.524,3.913),.021,6);
    // Two interleaved rings of ribbed opal petals turn back towards the
    // canopy at their free ends. The centre stays open from below.
    for(let tier=0;tier<2;tier++) {
      const outer=tier===0;
      const petal=(u,v)=>{
        const tip=v*Math.PI;
        const radius=(outer?2.498:1.904)-(outer?1.534:1.314)*v+.156*Math.sin(tip);
        const width=(.015+.158*Math.sin(tip)**.72)*(u*2-1);
        const height=(outer?3.915:4.424)+1.161*v-.651*Math.sin(tip)
          +.179*Math.abs(2*u-1)*Math.sin(tip);
        return at(radius,height,width+tier*.153+.115*v);
      };
      crown.sheet((i+tier)%3?outer?m.enamel:m.ice:outer?m.gold:m.lamp,6,12,petal,
        (u,v)=>.72+.35*Math.sin(Math.PI*u)+.09*v);
      for(const u of [0,.5,1])crown.tube(u===.5?m.lamp:m.brass,line(12,v=>petal(u,v)),u===.5?.014:.009,4);
    }
    const p=at(2.681,3.623);
    const drop=.211+.126*Math.sin(a*4)**2;
    crown.pipe(m.gilt,p,at(2.681,3.623-drop),.006,4);
    crown.turn(m.lamp,at(2.681,3.623-drop),'y',[[0,-.123],[.033,-.068],[.031,-.034],[0,.006]],7);
  }
  crown.turn(m.gold,centre,'y',[[.14,4.322],[.313,4.592],[.379,4.88],[.461,5.326]],34);
  crown.oval(m.lamp,V(0,4.327,RISER.z),.196,.259,.196,16);
  room.add('Iris chandelier',crown);
}
function arches(arch,hand,width,x,y,z) {
  for(const r of [width-.057,width+.026]) {
    const path=[V(x-r,.098,z),...line(24,t=>V(x-r*Math.cos(t*Math.PI),
      y+r*Math.sin(t*Math.PI),z)),V(x+r,.098,z)];
    arch.tube(hand===1?m.brass:m.gold,path,.028,6);
  }
}

function hat(bench,x,y,z,cloth,ribbon) {
  const form=new Bench(false);
  form.turn(cloth,V(),'y',[[.07,.013],[.216,.016],[.226,.031],[.154,.039],
    [.137,.053],[.117,.171],[.082,.195],[0,.19]],18);
  form.turn(ribbon,V(),'y',[[.14,.05],[.133,.083]],18);
  form.tube(m.cord,line(9,u=>V(.11+.048*u,.056+.201*u,.031+.048*Math.sin(Math.PI*u))),.005,4);
  form.oval(ribbon,V(.126,.075,.071),.026,.028,.031,8);
  bench.place(form,x,y,z,-.327);
}
function pins(bench,x,y,z,tint) {
  const p=V(x,y,z);
  bench.turn(tint,p,'y',[[.104,0],[.112,.043],[.111,.232],[.076,.246],[0,.246]],12);
  for(const h of [.024,.222])bench.disc(m.brass,V(x,y+h,z),'y',.121,.032,12);
}
function cupboards(room) {
  const stock=new Bench(false);
  const random=mulberry32(338899);
  const fabricKeys=['jewel','pollen','inlet','ocean','lilac','flax','flag','foam','cloud','patina'];
  const swatch=()=>fabric(fabricKeys[Math.floor(random()*fabricKeys.length)]);
  for(const hand of sides) {
    const rear=new Bench(false);
    // Arched lockers have rolled cornices and separate backs. Negative space
    // between small collections leaves each shelf legible from the platform.
    for(let bay=0;bay<2;bay++){
      const x=(bay-.5)*2.372;
      rear.block(m.walnut,x,2.304,0,2.417,4.52,.32);
      rear.press(sable,V(x,2.374,.172),'z',2.256,4.007,.18,.609,.059);
      rear.press(lacquer,V(x,2.237,.233),'z',2.093,3.968,.113,.731,.041);
      arches(rear,hand,1.103,x,3.303,.469);
      for(const edge of sides) {
        const stile=x+edge*1.139;
        rear.block(m.frame,stile,1.879,.296,.136,3.518,.396);
        rear.block(m.gold,stile,1.895,.503,.028,3.308,.028);
      }
      for(let level=0;level<4;level++){
        const y=.438+.817*level;
        rear.press(m.walnut,V(x,y,.363),'y',2.23,.481,.104,.069,.01);
        rear.block(m.gold,x,y+.026,.605,2.119,.028,.009);
        rear.block(m.lamp,x,y-.064,.55,2.025,.022,.021);
        const shelf=y+.052;
        if(level===3){
          for(let i=0;i<3;i++) {
            const stand=x+(i-1)*.591;
            const h=i===1?.529:.313;
            rear.turn(m.gold,V(stand,shelf,.441),'y',[[.125,.012],[.076,.031],[.012,.064],
              [.012,h-.091],[.096,h-.022],[.116,h]],10);
            hat(rear,stand,shelf+h,.441,swatch(),honey);
          }
        } else if(level===1&&bay===0){
          for(let i=0;i<6;i++){
            const top=shelf+(i%2?.154:0);
            const at=x+(i-2.5)*.302;
            rear.disc(m.walnut,V(at,shelf+.082,.433),'y',.13,.149,12);
            pins(rear,at,top,.447,swatch());
            rear.oval(m.enamel,V(at,top+.279,.441),.024,.035,.026,7);
          }
        } else if((level+bay)%2===1) {
          for(let j=0;j<4;j++) {
            const box=x+(j-1.5)*.488;
            const h=.186+random()*.12;
            const dye=swatch();
            rear.turn(dye,V(box,shelf,.442),'y',[[.187,0],[.192,h-.033],[.202,h-.026],
              [.203,h],[0,h]],16);
            rear.hoop(m.gold,V(box,shelf+h-.029,.442),'y',.202,.009,16,4);
            rear.block(m.enamel,box,shelf+h*.45,.637,.129,.052,.017);
            if(j%2===bay)hat(rear,box,shelf+h,.441,swatch(),m.cord);
          }
        } else {
          for(let column=0;column<3;column++) {
            const height=2+Math.floor(random()*3);
            const stack=x+(column-1)*.657;
            for(let j=0;j<height;j++) {
              const shade=swatch();
              const z=.456+random()*.036;
              rear.press(shade,V(stack+.036*random(),shelf+.061+j*.121,z),'x',
                .298,.121,.548-random()*.05,.048,.021);
              rear.block(m.cord,stack+.099,shelf+.061+j*.121,z+.146,.031,.117,.012);
            }
          }
        }
      }
      rear.press(m.frame,V(x,.204,.341),'z',2.315,.338,.466,.043,.017);
      rear.rim(m.gold,x,.204,.579,2.167,.224,.053,.008);
      rear.disc(m.brass,V(x,.201,.604),'z',.052,.059,10);
    }
    stock.place(rear,hand*4.444,0,8.751,Math.PI);
  }
  room.add('Hat blocks, ribbon spools and linen presses',stock);
}

function walls(room) {
  const structure=new Bench(false);
  structure.block(dyed,0,ceiling,0,14.32,.117,17.422);
  for(const side of sides) {
    const start=side<0?-7.681:-1.222;
    const span=8.716-start;
    // Dark curtains run through the sides of each wall bay.
    const drape=(u,v)=>V(side*(7.052+.062*Math.sin(u*TAU*23)-.646*v**8),
      .009+ceiling*v,start+span*u);
    structure.sheet(dyed,138,9,drape,(u,v)=>.631+.29*Math.cos(u*TAU*23)+.125*v);
    for(const height of [.167,.229,3.264,5.211]) {
      const x=side*(height<4?6.927:6.25);
      structure.pipe(height<3?m.brass:m.gold,V(x,height,start),V(x,height,8.61),.026,7);
    }
    for(const z of [1.722,5.36,7.113]) {
      const x=side*6.761;
      structure.turn(lacquer,V(x,0,z),'y',[[.213,.018],[.231,.269],[.216,.341],
        [.203,3.019],[.219,3.438],[.208,4.992],[.238,5.334]],17);
      for(const y of [.271,3.021,3.213,4.801,4.889])
        structure.disc(m.gold,V(x,y,z),'y',.23,.043,18);
      structure.pipe(m.lamp,V(x-side*.219,.532,z),V(x-side*.219,2.79,z),.018,6);
    }
    for(let i=0;i<7;i++) {
      const z=start+(.5+i)*span/7;
      const aboveFan=side<0&&Math.abs(z+3.327)<1.868;
      const foot=aboveFan?4.813:3.21;
      const curve=u=>V(side*(6.99-2.66*u**1.8),mix(foot,5.504,1-(1-u)**2),z);
      if(aboveFan)structure.disc(m.gold,V(-6.922,foot,z),'x',.098,.155,13);
      structure.tube(m.walnut,line(9,curve),.067,7);
      structure.tube(m.gilt,line(9,u=>curve(u).add(V(-side*.039,-.063,0))),.014,5);
      if(i%2===0) {
        const x=side*5.665;
        structure.pipe(m.gold,V(x,4.051,z),V(x,5.386,z),.014,6);
        structure.turn(m.lamp,V(x,4.158,z),'y',[[0,-.239],[.116,-.126],[.118,.157],
          [.083,.314],[0,.338]],14);
        for(const y of [4.023,4.32])structure.disc(m.gold,V(x,y,z),'y',.125,.042,15);
      }
    }
  }
  // The curtains break cleanly at the turn from the luminous stage passage.
  const frame=new Bench(false);
  frame.press(m.frame,V(0,2.46,0),'z',3.733,4.76,.21,.559,.064);
  frame.press(blue,V(0,2.46,.119),'z',3.471,4.521,.141,.637,.036);
  for(const r of [.667,1.42,1.47,1.586]){
    frame.hoop(r===1.42?m.ice:m.gold,V(0,2.458,.231),'z',r,.016,54,5);
  }
  // The display fan is intarsia in a shallow relief. Each peacock eye is
  // cut from three veneers, with a rounded quill and a spun gilt border.
  for(let i=-6;i<=6;i++) {
    const angle=i*.219;
    const stem=(r,s,z)=>V(Math.sin(angle)*r+Math.cos(angle)*s,
      2.384+Math.cos(angle)*r-Math.sin(angle)*s,z);
    const feather=(u,v)=>stem(.101+v*1.32,(u-.5)*.247*Math.sin(Math.PI*v)**.72,
      .247+.06*Math.sin(Math.PI*u));
    frame.sheet(i%2?m.teal:dyed,4,9,feather,(u,v)=>.5+.46*v+.24*u);
    frame.tube(m.gold,line(12,v=>feather(.5,v)),.009,4);
    frame.tube(m.gilt,line(12,v=>feather(1,v)),.006,4);
    for(const [k,r] of [.081,.059,.031].entries()) {
      const eye=stem(1.19+.016*k,0,.319+k*.008);
      frame.oval([m.gilt,m.velour,m.ice][k],eye,r,r,.012,9);
    }
  }
  frame.hoop(m.gilt,V(0,2.349,.322),'z',.191,.026,32,5);
  frame.oval(m.teal,V(0,2.349,.327),.171,.171,.043,18);
  frame.rim(m.gilt,0,2.46,.226,3.557,4.647,.667,.027);
  for(let i=0;i<19;i++) {
    const x=(i-9)*.138;
    frame.pipe(m.brass,V(x,.271,.213),V(x,.654+.38*Math.abs(x),.213),.013,5);
  }
  structure.place(frame,-6.961,0,-3.327,Math.PI*.5);
  // A fluted return finishes the end grain of the long vanity at the wall.
  const corner=new Bench(false);
  corner.press(lacquer,V(0,2.228,0),'z',1.37,2.379,.177,.194,.031);
  corner.rim(m.gold,0,2.228,.097,1.288,2.301,.175,.016);
  for(let i=-5;i<=5;i++) {
    const length=.934-.013*i*i;
    corner.pipe(i%2?m.bronze:m.gold,V(.094*i,2.228-length,.091),V(.094*i,2.228+length,.091),.014,5);
  }
  structure.place(corner,-6.773,0,-6.936,Math.PI*.5);
  for(const z of [-4.857,-1.731]) {
    structure.turn(m.walnut,V(1.129,0,z),'y',[[.114,.008],[.117,.277],[.09,.311],
      [.081,4.028],[.121,4.168],[.131,4.419]],15);
    structure.pipe(m.gold,V(1.041,.232,z),V(1.041,4.191,z),.024,6);
  }
  const pleat=(u,v)=>V(1.249+5.919*u,.062+5.444*v,-1.221+.064*Math.cos(u*TAU*21)+.048*Math.sin(v*Math.PI));
  structure.sheet(sable,126,10,pleat,(u,v)=>.59+.31*Math.cos(u*TAU*21)+.08*v);
  for(const u of [.007,.027,.486,.514,.971])structure.tube(m.cord,line(8,v=>pleat(u,v)),.014,5);
  for(let i=0;i<7;i++){
    const y=3.747+.128*i;
    structure.pipe(i===3?m.ice:m.gold,V(1.368,y,-1.026),V(6.893,y,-1.026),.021,6);
  }
  const header=V(0,4.476,8.465);
  structure.press(lacquer,header,'z',4.157,1.05,.321,.404,.037);
  structure.rim(m.gilt,0,4.475,8.287,4.055,.957,.406,.034);
  structure.transfer(m.backlit,PRINT.studio,(u,v)=>V((.5-u)*3.371,4.477+(v-.5)*.653,8.273));
  for(const side of sides) {
    const x=side*1.847;
    structure.pipe(m.gold,V(x,.017,8.509),V(x,3.87,8.509),.066,10);
    structure.pipe(m.lamp,V(x-side*.036,.181,8.44),V(x-side*.036,3.78,8.44),.02,6);
  }
  structure.block(m.gold,0,3.843,8.491,3.839,.147,.189);
  for(let i=0;i<10;i++) {
    const z=-7.256+i*1.617;
    structure.pipe(m.walnut,V(-5.749,5.448,z),V(6.141,5.448,z),.056,7);
    structure.pipe(m.gold,V(-5.71,5.393,z),V(6.18,5.393,z),.015,5);
  }
  for(let i=-2;i<=2;i++){
    const x=-3.097+i*1.443;
    structure.turn(m.gold,V(x,0,-5.276),'y',[[.254,5.364],[.412,5.399],[.437,5.478]],24);
    structure.oval(m.lamp,V(x,5.339,-5.276),.271,.108,.271,15);
  }
  room.add('Draperies and dressing alcoves',structure);
}

export function* wardrobe(room,world) {
  paving(room);yield;
  walls(room);yield;
  cupboards(room);yield;
  chandelier(room);yield;
  yield* textiles(room);
  vanity(room);
  return silverGlass(room,world);
}
