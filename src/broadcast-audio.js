// The receiver shares its switch with the game's existing radio event.
// All drives and meter needles stop together, with no extra source of audio.
import {TAU,DEG} from './field.js';
import {V,Shop,sides,rot,pose,ink,salon} from './broadcast-kit.js';
import {plate} from './broadcast-print.js';

const master={x:-.781,y:1.643,z:11.306,pitch:.381};
const meter={x:-2.171,y:1.463,z:11.276,pitch:.191};
const platter={x:1.081,y:1.416,z:11.802};
const rates={takeup:1.91,supply:1.53,disc:TAU*100/180};

function speaker() {
  const body=new Shop(false);
  body.press(ink.walnut,V(0,.803,.336),'z',1.218,1.618,.846,.039,.018);
  body.press(ink.aged,V(0,.804,-.088),'z',1.169,1.571,.038,.049,.007);
  body.press(ink.speaker,V(0,.805,-.112),'z',1.128,1.522,.034,.036,.008);
  for(const [y,r] of [[.562,.423],[1.268,.208]]){
    const centre=V(0,y,-.131);
    body.turn(ink.graphite,centre,'z',[[r,0],[r*.994,-.023],[r*.98,-.046],[r*.856,-.053]],28);
    body.hoop(ink.brass,V(0,y,-.162),'z',r*.973,.009,32,5);
    body.turn(ink.rubber,centre,'z',[[r*.944,-.041],[r*.878,-.067],[r*.825,-.076],[r*.78,-.067],
      [r*.74,-.049],[r*.718,-.036]],28);
    body.turn(ink.black,centre,'z',[[r*.744,-.036],[r*.57,-.022],[r*.28,-.005],[0,-.005]],28);
    body.oval(y>1?ink.gold:ink.graphite,V(0,y,-.147),r*.317,r*.317,r*.144,18);
    for(let i=0;i<8;i++){
      const a=TAU*i/8;
      body.disc(ink.silver,V(.934*r*Math.sin(a),y+.934*r*Math.cos(a),-.187),'z',.009,.009,6);
    }
  }
  for(const side of sides){
    body.disc(ink.void,V(side*.343,1.282,-.134),'z',.076,.022,18);
    body.hoop(ink.tin,V(side*.343,1.282,-.142),'z',.075,.008,18,5);
    for(const y of [.111,1.499])body.disc(ink.brass,V(.491*side,y,-.131),'z',.017,.012,8);
  }
  body.print(ink.instrument,plate.sound,V(0,.105,-.132),.259,.089);
  return body;
}

function flange(){
  const wheel=new Shop(false);
  // The windows between spokes are real openings over the tape pack.
  wheel.turn(ink.silver,V(),'z',[[.309,.019],[.327,.014],[.328,-.014],[.32,-.023],
    [.279,-.023],[.264,-.016],[.264,.014],[.274,.02]],46);
  wheel.hoop(ink.chrome,V(0,0,-.023),'z',.31,.004,44,4);
  for(let i=0;i<3;i++)wheel.place(pose(0,0,0,0,0,TAU*i/3),()=>{
    const arm=[V(-.092,.05,-.02),V(-.037,.212,-.02),V(-.073,.273,-.02),
      V(.104,.264,-.02),V(.079,.202,-.02),V(.082,.046,-.02)];
    wheel.cap(ink.silver,arm);
    wheel.strip(ink.tin,[arm,arm.map(p=>V(p.x,p.y,.02))]);
    wheel.disc(ink.black,V(.017,.198,-.021),'z',.013,.009,10);
    wheel.disc(ink.chrome,V(.017,.198,-.029),'z',.006,.009,6);
  });
  wheel.disc(ink.silver,V(),'z',.119,.052,28);
  wheel.disc(ink.black,V(0,0,-.036),'z',.095,.037,24);
  wheel.disc(ink.aged,V(0,0,-.064),'z',.071,.034,18);
  wheel.disc(ink.chrome,V(0,0,-.084),'z',.047,.016,18);
  for(let i=0;i<3;i++){
    const a=TAU*i/3;
    wheel.disc(ink.brass,V(Math.cos(a)*.082,Math.sin(a)*.082,-.062),'z',.012,.024,8);
  }
  return wheel;
}

function knob(batch,x,y,z,radius,side=1) {
  const origin=V(x,y,z);
  batch.turn(ink.silver,origin,'z',[[radius*.91,0],[radius,-.012],[radius,-.049],[radius*.91,-.056],[0,-.056]],14);
  batch.hoop(ink.tin,V(x,y,z-.045),'z',radius,.002,14,4);
  batch.pipe(ink.void,V(x,y+radius*.33,z-.057),V(x+side*.24*radius,y+radius*.86,z-.057),.0018,4);
}

function recorder(batch) {
  const {x,y,z,pitch}=master;
  batch.press(ink.graphite,V(x,1.511,11.728),'z',1.712,1.038,.612,.052,.021);
  batch.press(ink.tin,V(x,1.502,11.406),'z',1.641,.947,.063,.037,.011);
  batch.press(ink.black,V(x,1.167,11.359),'z',1.502,.226,.056,.024,.007);
  batch.print(ink.instrument,plate.reel,V(x,1.145,11.324),.366,.128);
  for(const side of sides){
    const reel=x+side*pitch;
    const radius=side>0?.241:.198;
    batch.disc(ink.black,V(reel,y,11.363),'z',.322,.045,28);
    batch.disc(ink.darkWood,V(reel,y,11.334),'z',radius,.038,32);
    for(let i=0;i<4;i++)batch.hoop(ink.walnut,V(reel,y,11.313),'z',radius-.023*i,.003,32,4);
    // The tape wraps the tension arm, pinch roller and the heads.
    const guide=x+side*.649;
    const roller=x+side*.272;
    batch.tube(ink.oak,[V(reel+radius*.942*side,y-.314*radius,z+.037),
      V(guide+.044*side,1.253,z+.037),V(guide+.03*side,1.202,z+.037),
      V(guide,1.191,z+.037),V(roller,1.233,z+.037),V(x,1.233,z+.037)],.006,5);
    for(const [u,v,r] of [[guide,1.237,.046],[roller,1.192,.042]]){
      batch.disc(ink.rubber,V(u,v,11.325),'z',r,.079,14);
      batch.disc(ink.silver,V(u,v,11.28),'z',r*.73,.017,14);
      batch.disc(ink.void,V(u,v,11.269),'z',r*.231,.009,8);
    }
    knob(batch,x+.737*side,1.092,11.337,.051,side);
  }
  batch.press(ink.silver,V(x,1.257,11.302),'z',.406,.079,.089,.021,.006);
  for(let i=0;i<5;i++){
    batch.press(i===0?ink.red:ink.silver,V(x+.335+i*.061,1.136,11.319),'z',.052,.049,.031,.006);
    batch.disc(i===2?ink.signal:ink.black,V(x-.532+i*.067,1.136,11.319),'z',.014,.028,8);
  }
  for(const side of sides)batch.press(ink.walnut,V(x+.847*side,1.514,11.699),'z',.071,1.047,.705,.028,.011);
  batch.print(ink.instrument,plate.label,V(x,2.032,11.717),.411,.192,Math.PI,-Math.PI*.5);
}

function receiver(batch){
  const {x,y,z}=platter;
  batch.press(ink.walnut,V(1.235,1.174,11.754),'y',1.488,.861,.345,.043,.019);
  batch.press(ink.silver,V(1.235,1.179,11.302),'z',1.424,.28,.048,.027,.007);
  batch.press(ink.rubber,V(1.05,1.192,11.276),'z',.966,.203,.022,.014);
  batch.print(ink.tuner,plate.scale,V(1.05,1.192,11.263),.931,.184);
  knob(batch,1.827,1.182,11.274,.093);
  knob(batch,1.629,1.183,11.274,.061,-1);
  batch.disc(ink.signal,V(1.733,1.083,11.27),'z',.012,.022,8);
  batch.press(ink.graphite,V(1.235,1.348,11.749),'y',1.419,.818,.024,.031);
  batch.disc(ink.tin,V(x,y-.031,z),'y',.369,.057,40);
  for(let i=0;i<3;i++)batch.hoop(ink.rubber,V(x,y-.039+.013*i,z),'y',.369,.004,40,4);
  batch.disc(ink.void,V(x,y,z),'y',.361,.014,44);
  batch.face(ink.disc,V(x,y+.008,z),'y',.356,0,84);
  batch.disc(ink.chrome,V(x,y+.033,z),'y',.014,.057,10);
  for(const r of [.129,.194,.242,.312,.345])batch.hoop(ink.graphite,V(x,y+.009,z),'y',r,.001,36,4);
  const pivot=V(1.719,1.505,11.997),pickup=V(1.331,1.449,11.633);
  batch.disc(ink.tin,V(1.719,1.411,11.997),'y',.09,.102,20);
  batch.disc(ink.black,V(1.719,1.486,11.997),'y',.069,.086,16);
  batch.disc(ink.silver,pivot,'z',.031,.157,12);
  batch.pipe(ink.tin,V(1.819,1.521,12.092),pivot,.024,9);
  batch.pipe(ink.black,V(1.849,1.521,12.118),V(1.781,1.514,12.057),.061,14);
  batch.cord(ink.chrome,[pivot,V(1.641,1.502,11.885),V(1.534,1.468,11.733),V(1.389,1.459,11.667),pickup],.013,15,7);
  batch.press(ink.black,pickup,'y',.124,.056,.036,.009,.005,rot(0,-.473));
  batch.pipe(ink.gold,pickup,V(1.303,1.425,11.629),.005,5);
  for(let i=0;i<4;i++)batch.press(i?ink.silver:ink.red,V(1.609+i*.076,1.368,11.472),'y',.058,.087,.019,.009);
}
function amplifier(batch){
  const {x,y,z}=meter;
  batch.press(ink.walnut,V(x,1.322,11.779),'z',.892,.639,.842,.049,.016);
  batch.press(ink.enamel,V(x,1.319,11.338),'z',.839,.588,.059,.031,.009);
  batch.press(ink.brass,V(x,y,z+.018),'z',.794,.312,.037,.01);
  batch.print(ink.tuner,plate.meters,V(x,y,z-.003),.763,.291);
  for(const side of sides)knob(batch,x+side*.302,1.187,z+.033,.083,side);
  for(let i=0;i<4;i++){
    knob(batch,x-.138+i*.092,1.194,z+.032,.032);
    batch.disc(i===2?ink.signal:ink.graphite,V(x-.138+i*.092,1.11,z+.027),'z',.011,.027,8);
  }
  batch.press(ink.walnut,V(2.331,1.376,11.79),'z',.609,.761,.728,.034,.016);
  batch.press(ink.speaker,V(2.331,1.376,11.414),'z',.574,.729,.031,.016);
  batch.print(ink.instrument,plate.tuner,V(2.331,1.173,11.395),.518,.13);
  batch.print(ink.chart,plate.scope,V(2.331,1.496,11.395),.512,.303);
  for(const side of sides)knob(batch,2.331+side*.187,1.066,11.386,.039);
}

export function audioGear(set){
  const group=set.salon;
  set.copies('Walnut reference monitors',speaker(),sides.map(side=>pose(salon.x+side*3.35,1,11.51)),31,group);
  const batch=new Shop(false);
  batch.place(pose(salon.x,0,0),()=>{recorder(batch);receiver(batch);amplifier(batch)});
  set.mesh('Reproduction desk · master, amplifier and stereo receiver',batch,26,group);
  const spools=[],needles=[];
  const reel=flange().build();
  for(const side of sides){
    const hub=set.mesh('Tape transport '+(side>0?'B':'A'),reel,26,group);
    hub.position.set(salon.x+master.x+side*master.pitch,master.y,master.z-.029);
    spools.push(hub);
    const batch=new Shop(false);
    batch.pipe(ink.red,V(),V(0,.207,0),.0035,4);
    batch.disc(ink.black,V(),'z',.013,.005,8);
    const needle=set.mesh('VU '+(side>0?'R':'L'),batch,13,group);
    needle.position.set(salon.x+meter.x+side*meter.pitch,meter.y-.117,meter.z-.008);
    needles.push(needle);
  }
  const label=new Shop(false);
  label.disc(ink.red,V(),'y',.103,.006,22);
  label.print(ink.instrument,plate.mic,V(.001,.004,.044),.115,.047,Math.PI,-Math.PI*.5);
  const disc=set.mesh('Studio pressing',label,17,group);
  disc.position.set(salon.x+platter.x,platter.y+.014,platter.z);
  let paused=0,stopped=null;
  return function transport(t,on){
    if(!on)stopped??=t;
    else if(stopped!==null){paused+=t-stopped;stopped=null}
    const reelTime=(stopped??t)-paused;
    spools[0].rotation.z=-rates.supply*reelTime;
    spools[1].rotation.z=-rates.takeup*reelTime+.419;
    disc.rotation.y=-rates.disc*reelTime;
    for(let i=0;i<2;i++)needles[i].rotation.z=on?DEG*(9+13*Math.sin(t*7.18+i*.49)+8*Math.sin(t*16.21)): -34*DEG;
  };
}
