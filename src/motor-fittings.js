// Interchangeable brightwork and running gear on the common chassis.
import {Euler} from 'three';
import {TAU} from './field.js';
import {Stamp,V,line,finish as F,sides} from './motor-shapes.js';
import {CHASSIS} from './motor-body.js';
const {wheel,axle,track}=CHASSIS;
const LAMP_HEIGHT=.776;
const brakeY=.771;
function bumper(body,sign) {
  // Wrapped corners continue past the lamps. Two black buffers stand proud
  // of the bar and a plated top edge picks up the hangar windows.
  const rail=(y,depth)=>{
    const center=sign>0?2.163:2.19;
    const half=body.count(8,4);
    const r=.229+depth;
    const curve=line(half,u=>V(sign*(center-.262+r*Math.cos((1-u)*TAU*.25)),y,-.718-r*Math.sin((1-u)*TAU*.25)));
    for(let i=1;i<12;i++){
      const v=i/6-1;
      curve.push(V(sign*(center+depth-.033*v*v),y,.718*v));
    }
    curve.push(...line(half,u=>V(sign*(center-.262+r*Math.cos(u*TAU*.25)),y,.718+r*Math.sin(u*TAU*.25))));
    return curve;
  };
  body.strip(F.chrome,[[.362,-.058],[.36,-.012],[.376,.016],[.398,.025],[.474,.025],[.489,.016],[.498,-.007],[.498,-.064],[.361,-.064]].map(pair=>rail(...pair)),false);
  body.strip(F.seal,[rail(.405,.028),rail(.439,.028)],false);
  for(const side of sides) {
    const center=(sign>0?2.17:2.18)*sign;
    body.press(F.chrome,V(center,.437,.471*side),'x',.072,.211,.104,.025,.018);
    body.press(F.seal,V(center+sign*.047,.437,.471*side),'x',.051,.148,.044,.019,.009);
    body.press(F.black,V(sign*2.031,.416,.48*side),'x',.098,.086,.158);
  }
  const x=sign>0?2.204:-2.231;
  body.press(F.brushed,V(x,.433,0),'x',.447,.163,.027,.018,.006);
  body.sheet(F.plate,1,1,(u,v)=>V(x+sign*.015,.363+.14*v,sign*(.205-.41*u)));
}
function headlight(body,side) {
  const seat=V(2.033,LAMP_HEIGHT,.667*side),n=body.count(32,14);
  body.turn(F.lower,seat,'x',[[.18,-.086,.69],[.173,.015],[.154,.054],[.139,.059]],n);
  body.turn(F.seal,seat,'x',[[.144,.046],[.146,.062],[.133,.07]],n);
  body.turn(F.chrome,seat,'x',[[.136,.057],[.137,.076],[.123,.086],[.109,.082],[.104,.067]],n);
  body.turn(F.head,seat,'x',[[.107,.07,.67],[.091,.083,.79],[.062,.09],[.024,.095,.82],[0,.096]],n);
  if(!body.fine)return;
  body.hoop(F.brass,seat.clone().add(V(.077,0,0)),'x',.106,.004,26,4);
  // Flutes moulded in the lens. Keep the central filament visible at noon.
  for(let i=-5;i<=5;i++){
    const z=i*.0179;
    const reach=Math.sqrt(.101**2-z*z);
    body.tube(F.gauge,line(5,u=>{
      const y=reach*(2*u-1);
      return V(.097-2.06*(y*y+z*z),y,z).add(seat);
    }),.0019,4);
  }
  body.disc(F.lamp,seat.clone().add(V(.097,0,0)),'x',.017,.005,12);
  for(const delta of [-.084,.084])body.disc(F.iron,seat.clone().add(V(.085,.084,delta)),'x',.005,.006,6);
}
function indicator(body,side) {
  const position=V(1.936,.945,.824*side);
  body.oval(F.chrome,position,.075,.053,.084,14);
  body.oval(F.amber,position.clone().add(V(.031,0,.019*side)),.066,.043,.066,14);
}
function grille(body,bus) {
  const center=V(2.083,.751,0);
  const width=bus?.94:.861,height=bus?.283:.343;
  body.press(F.chrome,center,'x',width+.035,height+.038,.076,.126,.016);
  body.press(F.dark,center.clone().add(V(.041,0,0)),'x',width,height,.02,.112,.009);
  const bars=bus?3:6;
  for(let j=0;j<bars;j++) {
    const u=j/(bars-1),span=width-.045-.069*(u*2-1)**4;
    const y=.754+(u-.5)*(height-.083);
    const levels=bus?[[0,-.021],[.016,-.015],[.021,.009],[0,.025]]:[[0,-.011],[.011,-.008],[.012,.006],[0,.012]];
    body.strip(F.chrome,levels.map(([x,h])=>line(10,t=>{
      const a=2*t-1;
      return V(2.137+x+.02*(1-a*a),y+h+.009*Math.abs(a),span*.5*a);
    })),false);
  }
  if(body.fine) {
    for(let i=-8;i<=8;i++){
      const z=.042*i;
      body.pipe(F.iron,V(2.136,.627,z),V(2.136,.88,z),.004,4);
    }
  }
  for(const side of sides){
    for(let j=0;j<3;j++) {
      const span=.21-j*.048;
      const y=.982-j*.015;
      body.pipe(F.chrome,V(2.083,y-.017,.043*side),V(2.053,y,span*side),.009,5,.005);
    }
  }
  const hub=V(2.092,.963,0);
  body.disc(F.brass,hub,'x',.057,.029,18);
  body.disc(F.badge,hub.clone().add(V(.017,0,0)),'x',.044,.015,18);
  body.hoop(F.chrome,hub.clone().add(V(.025,0,0)),'x',.025,.005,15,4);
  if(!bus)body.press(F.brass,V(2.176,.745,0),'x',.018,.303,.017,.007,.004);
}
function rear(body) {
  const back=V(-2.143,.979,.086);
  body.press(F.seal,back,'x',.157,.054,.023,.022,.008);
  body.press(F.chrome,back.clone().add(V(-.014,0,.016)),'x',.174,.029,.043,.012,.009);
  for(const side of sides) {
    const center=V(-2.097,brakeY,.68*side);
    body.press(F.black,center,'x',.136,.398,.074,.061,.019);
    body.press(F.chrome,center.clone().add(V(-.031,0,0)),'x',.129,.389,.031,.06,.008);
    for(const [offset,material,h] of [[.12,F.amber,.102],[0,F.red,.133],[-.12,F.reverse,.083]]){
      const p=center.clone().add(V(-.048,offset,0));
      body.press(material,p,'x',.102,h,.046,.029,.013);
    }
    body.disc(F.chrome,V(-2.116,.579,.39*side),'x',.048,.029,16);
    body.disc(F.red,V(-2.135,.579,.39*side),'x',.04,.025,16);
    if(!body.fine)continue;
    for(let i=-2;i<=2;i++) {
      const y=brakeY+.023*i;
      body.pipe(F.red,V(-2.169,y,.68*side-.046),V(-2.169,y,.68*side+.046),.003,4);
    }
  }
  body.sheet(F.crest,5,5,(u,v)=>V(-2.119,.645+.257*v,-.533+u*.257));
  for(let n=0;n<5;n++){
    const y=.626+.052*n;
    body.tube(F.seal,line(7,u=>V(-2.117+.014*u,y,.123+u*.386)),.009,5);
    body.tube(F.lower,line(7,u=>V(-2.119+.014*u,y+.011,.123+u*.386)),.011,5);
  }
}
function chassis(body) {
  body.press(F.dark,V(-.186,.382,0),'y',3.788,1.322,.098,.069,.022);
  body.press(F.lining,V(.335,.485,0),'y',1.877,1.673,.078,.083,.019);
  body.press(F.dark,V(-.182,.338,0),'x',1.165,.203,2.171,.055,.021);
  for(const side of sides) {
    body.pipe(F.iron,V(axle*side,wheel,track),V(axle*side,wheel,-track),.065,10);
    body.oval(F.black,V(axle*side,wheel,0),.172,.134,.214,9);
    body.press(F.seal,V(0,.313,.587*side),'x',.12,.126,3.996,.024,.009);
    if(body.fine)for(const x of [-axle,axle]){
      const z=.639*side;
      body.pipe(F.tin,V(x-.097,.287,z),V(x+.077,.679,z-.104*side),.038,7);
    }
  }
  body.pipe(F.iron,V(-1.857,.214,.524),V(-.688,.214,.524),.055,10);
  body.pipe(F.tin,V(-2.214,.201,.524),V(-1.478,.243,.524),.04,13);
  body.disc(F.dark,V(-2.211,.202,.524),'x',.036,.006,12);
}
export function fitBody(body,bus) {
  chassis(body);
  grille(body,bus);
  for(const side of sides) {
    headlight(body,side);indicator(body,side);bumper(body,side);
  }
  rear(body);
}

// One indexed wheel is instanced four times. The outside face is at +Z.
// The broad contact patch blends into the sidewall across a turned shoulder.
export function runningGear(fine) {
  const tyre=new Stamp(fine),n=tyre.count(38,17);
  const center=V();
  if(!fine){
    tyre.turn(F.tyre,center,'z',[[0,-.083],[.294,-.095],[.331,-.078],[wheel,-.061],
      [wheel,.066],[.323,.099],[.263,.111],[.195,.101]],n);
    tyre.turn(F.rim,center,'z',[[.208,.087],[.209,.116],[.195,.112],[.18,.094],[.113,.119],[0,.12]],n);
    tyre.turn(F.chrome,center,'z',[[.118,.116],[.111,.135],[.079,.155],[0,.164]],n);
    return tyre.build();
  }
  const tread=[[.19,-.089],[.246,-.103],[.288,-.106],[.321,-.096],[.34,-.077],[wheel,-.063]];
  for(const z of [-.048,-.014,.014,.048]) {
    tread.push([wheel,z-.004],[wheel-.006,z-.002,.51],[wheel-.006,z+.002,.51],[wheel,z+.004]);
  }
  tread.push([wheel,.064],[.342,.078],[.329,.093],[.306,.106],[.264,.113],[.225,.11],[.213,.102],[.196,.098],[.19,.082]);
  tyre.turn(F.tyre,center,'z',tread,n);
  tyre.turn(F.black,center,'z',[[.197,-.089],[0,-.089],[0,.081],[.203,.081]],n);
  tyre.turn(F.rim,center,'z',[[.207,.069],[.211,.109],[.205,.116],[.186,.113],[.18,.097],[.146,.098],[.128,.119],[.11,.126],[0,.129]],n);
  tyre.turn(F.chrome,center,'z',[[.117,.12],[.115,.133],[.091,.149],[.054,.16],[.022,.162],[0,.158]],n);
  tyre.hoop(F.brushed,V(0,0,.112),'z',.204,.007,n,4);
  tyre.disc(F.badge,V(0,0,.16),'z',.033,.008,14);
  tyre.hoop(F.brass,V(0,0,.165),'z',.031,.003,n,4);
  for(let j=0;j<8;j++) {
    const a=TAU*j/8;
    const x=Math.cos(a),y=Math.sin(a);
    tyre.oval(F.black,V(.162*x,.162*y,.101),.018,.018,.004,8);
    tyre.disc(F.iron,V(.082*x,.082*y,.157),'z',.008,.01,6);
    tyre.disc(F.chrome,V(.082*x,.082*y,.163),'z',.005,.003,6);
  }
  for(const r of [.221,.25,.301])
    tyre.hoop(F.rubber,V(0,0,r===.301?.105:.111),'z',r,.0027,n,4);
  for(let i=0;i<52;i++){
    // Shoulder sipes rake in opposite directions across the two sidewalls.
    const azimuth=i*TAU/52;
    for(const side of sides) {
      const incision=(phase,z,r)=>V(r*Math.cos(phase),r*Math.sin(phase),z*side);
      const cuts=[[-.008,.017,.3465],[.015,.068,.346],[.017,.092,.33],[.022,.102,.314]];
      tyre.strip(F.seal,cuts.map(([a,z,r])=>[incision(azimuth+a,z,r),incision(azimuth+a+.017,z,r)]),false);
    }
  }
  return tyre.build();
}

export function roofLoad(type,fine) {
  const load=new Stamp(fine),crossbars=[-1.722,-.993,-.257,.531];
  if(type!=='saloon'){
    for(const side of sides) {
      const z=side*.625;
      for(const x of crossbars){
        load.pipe(F.tin,V(x,1.96,side*.832),V(x,2.19,z),.021,6);
        load.press(F.black,V(x,1.956,side*.834),'z',.106,.054,.033,.012,.004);
      }
      load.tube(F.brushed,[V(-1.803,2.18,z),V(-1.803,2.266,z),V(-1.769,2.302,z),V(.53,2.302,z),V(.603,2.261,z),V(.607,2.182,z)],.017,7);
      load.pipe(F.tin,V(-1.815,2.191,z),V(.62,2.191,z),.024,7);
      for(const x of [-1.31,-.689,-.068,.287])load.pipe(F.brushed,V(x,2.19,z),V(x,2.293,z),.011,5);
    }
    for(const x of crossbars)load.pipe(F.brushed,V(x,2.175,-.659),V(x,2.175,.659),.025,7);
    for(let j=-2;j<=2;j++)load.press(F.wood,V(-.612,2.201,j*.218),'y',2.336,.139,.029,.021,.007);
    if(type==='line') {
      // Section ladder, held on the roof with two leather girths.
      for(const side of sides)load.press(F.brushed,V(-.459,2.273,.31*side),'x',.056,.106,2.756,.019,.007);
      for(let i=0;i<11;i++)load.pipe(F.tin,V(-1.748+.257*i,2.265,-.31),V(-1.748+.257*i,2.265,.31),.019,6);
      for(const x of [-1.417,.247])load.press(F.strap,V(x,2.337,0),'y',.067,.691,.019,.006,.003);
    } else if(type==='works'){
      load.press(F.cloth,V(-.644,2.355,-.068),'z',1.527,.27,.856,.103,.096);
      for(const x of [-1.167,-.123]) {
        load.press(F.strap,V(x,2.364,-.068),'x',.871,.276,.063,.095,.007);
        load.press(F.brass,V(x,2.408,.376),'z',.071,.066,.017,.008,.005);
      }
    }
  }
  if(type==='saloon') {
    for(const side of sides){
      const base=V(1.111,1.987,side*.598);
      load.press(F.chrome,base,'x',.143,.054,.12,.025,.01);
      load.oval(F.amber,base.clone().add(V(.047,0,0)),.046,.021,.061,10);
    }
  } else {
    const p=V(.852,2.139,0);
    load.turn(F.seal,p,'y',[[.133,-.049],[.118,.032],[.107,.047],[.093,.049]],15);
    load.turn(F.chrome,p,'y',[[.112,.023],[.112,.049],[.106,.056]],16);
    load.turn(F.beacon,p,'y',[[.103,.049],[.098,.169],[.091,.186],[.067,.201],[0,.205]],18);
    if(fine)for(let j=0;j<4;j++)load.hoop(F.amber,p.clone().add(V(0,.064+j*.03,0)),'y',.102-j*.0015,.003,18,4);
  }
  return load.build();
}
