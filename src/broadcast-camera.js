// Two pedestal cameras. The carriage stays braked on the floor, the head
// pans about its bearing and the whole optical train tilts about the trunnion.
import {TAU} from './field.js';
import {Shop,ink,pose,V,rot,sides,roundedPath,rig} from './broadcast-kit.js';
import {plate} from './broadcast-print.js';

function pedestal() {
  const body=new Shop(false);
  for(let arm=0;arm<3;arm++)body.place(pose(0,0,0,arm*TAU/3+Math.PI),()=>{
    for(const hand of sides) {
      // Rubber tyres have separate rolling shoulders, hubs and axle caps.
      const hub=V(hand*.071,.095,.463);
      body.turn(ink.rubber,hub,'x',[[.047,-.031],[.084,-.031],[.095,-.021],[.095,.021],[.084,.031],[.047,.031]],16);
      body.disc(ink.tin,hub,'x',.063,.066,14);
      body.disc(ink.silver,V(hand*.108,.095,.463),'x',.04,.009,14);
      body.disc(ink.black,V(hand*.115,.095,.463),'x',.018,.009,8);
      body.pipe(ink.silver,V(hand*.038,.105,.46),V(hand*.038,.223,.437),.022,6);
      // Tripod stays between the sprung column collar and the cast dolly.
      body.pipe(ink.tin,V(hand*.042,.566,.137),V(hand*.042,.231,.389),.019,6);
    }
    body.press(ink.graphite,V(0,.217,.414),'y',.178,.244,.072,.064,.02);
    body.disc(ink.chrome,V(0,.264,.408),'y',.061,.033,12);
    body.press(ink.black,V(0,.265,.235),'y',.14,.389,.104,.055,.017,rot(.136));
    body.press(ink.red,V(0,.227,.551),'y',.105,.065,.023,.012,.005,rot(.21));
  });
  body.turn(ink.graphite,V(),'y',[[.02,.163],[.139,.163],[.197,.198],[.192,.296],[.161,.331],[.138,.391],[.138,.76],[.158,.787],[.158,.854],[0,.854]],24);
  body.turn(ink.enamel,V(),'y',[[.138,.347],[.146,.369],[.146,.731],[.14,.754]],24);
  body.disc(ink.brass,V(0,.812,0),'y',.163,.027,24);
  body.disc(ink.chrome,V(0,.96,0),'y',.084,.264,22);
  body.disc(ink.black,V(0,1.064,0),'y',.114,.07,24);
  for(let i=0;i<3;i++) {
    const a=i*TAU/3;
    body.pipe(ink.graphite,V(0,1.061,0),V(.334*Math.cos(a),1.096,.334*Math.sin(a)),.019,6);
  }
  body.hoop(ink.rubber,V(0,1.096,0),'y',.335,.023,36,7);
  body.turn(ink.silver,V(),'y',[[.07,1.077],[.07,1.184],[.148,1.206],[.148,1.232]],24);
  body.disc(ink.brass,V(0,1.213,0),'y',.152,.011,24);
  body.disc(ink.black,V(0,1.247,0),'y',.142,.048,24);
  return body;
}

function objective(head) {
  // Zoom sleeve, geared focus rings, front filter thread and matte shade.
  head.turn(ink.black,V(),'z',[[.102,.219],[.153,.263],[.159,.292],[.123,.313],
    [.117,.392],[.137,.455],[.137,.524],[.17,.552],[.17,.646],[.153,.652]],36);
  for(const [z,r,w,surface] of [[.312,.136,.021,ink.silver],[.346,.131,.039,ink.rubber],
    [.398,.135,.043,ink.graphite],[.431,.137,.009,ink.gold],[.48,.151,.08,ink.rubber],
    [.533,.147,.018,ink.red],[.564,.176,.025,ink.graphite],[.63,.175,.008,ink.chrome]]){
    head.turn(surface,V(),'z',[[r-.017,z-w*.5],[r,z-w*.5+.002],[r,z+w*.5-.002],[r-.017,z+w*.5]],32);
  }
  for(let i=0;i<36;i++){
    const a=TAU*i/36;
    head.pipe(i%6?ink.graphite:ink.silver,V(.15*Math.cos(a),.15*Math.sin(a),.452),
      V(.15*Math.cos(a),.15*Math.sin(a),i%6?.499:.513),.0045,4);
  }
  head.turn(ink.rubber,V(),'z',[[.173,.592],[.188,.609],[.203,.69],[.201,.709],
    [.189,.712],[.173,.676],[.155,.672],[.144,.654],[.139,.635],[.127,.632]],44);
  head.hoop(ink.tin,V(0,0,.669),'z',.153,.0047,32,4);
  head.face(ink.lens,V(0,0,.64),'z',.139,.025,44);
  // Side flags flare away from the front element. Top flag is cantilevered
  // on stays fixed to the lens support instead of floating over the body.
  head.press(ink.black,V(0,.189,.664),'y',.457,.258,.021,.026,.005,rot(-.13));
  for(const side of sides){
    const flag=[V(.168*side,.146,.573),V(.219*side,.193,.786),
      V(.223*side,-.086,.747),V(.175*side,-.14,.588)];
    head.cap(ink.black,flag);
    head.tube(ink.graphite,flag,.005,4,true);
    head.pipe(ink.tin,V(.127*side,.081,.537),V(.197*side,.178,.614),.011,6);
    head.pipe(ink.silver,V(.079*side,-.174,.12),V(.079*side,-.174,.59),.014,7);
    head.disc(ink.graphite,V(.079*side,-.174,.592),'z',.017,.014,8);
  }
  head.press(ink.graphite,V(0,-.167,.55),'z',.249,.052,.043,.02,.005);
}

function finder(head){
  head.press(ink.tin,V(0,.218,-.13),'y',.195,.144,.041,.018,.01);
  head.disc(ink.graphite,V(0,.254,-.142),'x',.04,.175,12);
  head.place(pose(0,.291,-.238,0,.15),()=>{
    head.press(ink.graphite,V(),'z',.358,.217,.149,.034,.018);
    head.press(ink.rubber,V(0,0,-.079),'z',.342,.199,.029,.023,.009);
    head.sheet(ink.finder,1,1,(u,v)=>V((.5-u)*.295,(v-.5)*.166,-.094));
    for(const side of sides) {
      head.press(ink.rubber,V(.166*side,0,-.139),'x',.121,.209,.012,.009,.004);
      head.disc(ink.tin,V(.186*side,-.025,.003),'x',.024,.023,12);
    }
    head.press(ink.black,V(0,.101,-.148),'y',.344,.141,.017,.012,.004,rot(.06));
  });
  for(const side of sides){
    head.pipe(ink.graphite,V(.132*side,.179,.032),V(.132*side,.283,.082),.017,7);
    head.pipe(ink.graphite,V(.132*side,.283,.082),V(.132*side,.278,.188),.017,7);
  }
  head.press(ink.graphite,V(0,.274,.148),'y',.296,.131,.036,.023,.009);
  head.press(ink.tally,V(0,.303,.149),'z',.199,.059,.104,.027,.011);
  head.cord(ink.rubber,[V(.122,.272,-.162),V(.203,.237,-.136),V(.206,.193,-.223),
    V(.185,.096,-.361),V(.11,.082,-.34)],.008);
}
function cradles(head){
  for(const side of sides) {
    const start=V(side*.206,-.125,-.093);
    const elbow=V(side*.283,-.247,-.595);
    const grip=V(side*.293,-.265,-.802);
    const stop=V(side*.298,-.263,-.887);
    head.disc(ink.tin,start,'x',.044,.061,10);
    head.pipe(ink.chrome,start,elbow,.017,8);
    head.pipe(ink.black,elbow,stop,.03,9,.024);
    head.pipe(ink.rubber,grip,stop,.032,9,.03);
    head.oval(ink.black,stop,.031,.031,.015,10);
    for(let j=0;j<4;j++)head.hoop(ink.graphite,grip.clone().lerp(stop,(j+1)*.2),'z',.031,.002,11,4);
    head.press(ink.graphite,V(side*.282,-.226,-.648),'z',.083,.083,.128,.028,.012);
    head.press(ink.silver,V(side*.282,-.18,-.643),'y',.039,.062,.022,.009,.004,rot(-.13));
    head.disc(ink.red,V(side*.328,-.222,-.632),'x',.016,.018,10);
    head.cord(ink.rubber,[V(.129*side,-.088,-.347),V(.17*side,-.189,-.409),
      V(.234*side,-.29,-.518),V(.28*side,-.273,-.594)],.007);
  }
  head.cord(ink.rubber,[V(.033,-.09,-.347),V(.027,-.117,-.443),V(.097,-.37,-.459),
    V(.152,-.544,-.299),V(.126,-.546,-.107),V(.014,-.431,-.022)],.014,20,6);
}
function cameraHead(side){
  const head=new Shop(false);
  const shell=(z,w,h,r,y=0)=>roundedPath(w,h,r,4).map(([x,up])=>V(x,y+up,z));
  const fore=shell(.243,.369,.346,.054,.004);
  const back=shell(-.262,.336,.337,.043);
  head.strip(ink.cream,[back,shell(-.214,.405,.383,.067),shell(-.148,.421,.394,.067),
    shell(.071,.416,.394,.071),shell(.196,.402,.376,.064),fore]);
  head.cap(ink.cream,fore);
  head.strip(ink.graphite,[back,shell(-.281,.35,.346,.042),shell(-.326,.323,.313,.037)]);
  head.cap(ink.rubber,shell(-.326,.323,.313,.037));
  head.press(ink.enamel,V(0,.004,.246),'z',.377,.357,.047,.043,.012);
  head.press(ink.graphite,V(0,-.164,-.025),'y',.394,.445,.081,.061,.01);
  head.press(ink.black,V(0,.192,.009),'y',.314,.393,.029,.04,.008);
  for(const hand of sides) {
    head.place(pose(hand*.208,.008,-.004,hand*Math.PI*.5),()=>{
      head.press(ink.enamel,V(0,0,0),'z',.358,.232,.022,.034,.006);
      head.press(ink.tin,V(0,0,.009),'z',.318,.156,.014,.015,.004);
      head.print(ink.instrument,plate.cameras[side>0?1:0],V(0,0,.017),.301,.122,0);
      for(let i=-4;i<=4;i++)head.pipe(ink.graphite,V(i*.029-.009,.127,-.019),V(i*.029+.006,.146,-.028),.0062,5);
      head.pipe(ink.brass,V(-.173,-.114,.006),V(.173,-.114,.006),.005,5);
      for(const end of sides)for(const level of sides)
        head.disc(ink.silver,V(.162*end,.087*level,.011),'z',.0055,.005,6);
    });
    head.press(ink.graphite,V(.132*hand,.002,-.326),'z',.046,.235,.017,.012,.004);
    for(let i=-2;i<=2;i++){
      const point=V(.132*hand,.044*i,-.34);
      head.disc(ink.tin,point,'z',.015,.013,9);
      head.disc(i===2?ink.tally:i===1?ink.glow:ink.void,point.clone().add(V(0,0,-.009)),'z',.01,.008,9);
    }
  }
  head.print(ink.instrument,plate.filter,V(0,.082,-.327),.187,.072);
  for(let i=-2;i<=2;i++){
    head.disc(ink.silver,V(.038*i,.012,-.338),'z',.013,.021,10);
    head.disc(ink.black,V(.038*i,.012,-.351),'z',.011,.008,10);
  }
  head.disc(ink.brass,V(.033,-.09,-.341),'z',.022,.032,10);
  head.press(ink.graphite,V(0,-.221,0),'y',.286,.421,.057,.035,.008);
  head.disc(ink.black,V(0,-.256,0),'x',.067,.277,12);
  for(const hand of sides)head.disc(ink.brass,V(.142*hand,-.256,0),'x',.049,.017,12);
  objective(head);finder(head);cradles(head);
  return head;
}

function leads(batch,shadow,side) {
  const place=(x,y,z)=>V(side*x,y,z);
  const grommet=place(8.252,.006,5.923);
  const loop=place(7.366,.018,6.151);
  batch.disc(ink.tin,grommet,'y',.083,.012,16);
  batch.disc(ink.void,place(8.252,.013,5.923),'y',.06,.008,16);
  batch.cord(ink.rubber,[grommet,place(8.09,.016,5.919),place(7.82,.014,5.989),
    place(7.62,.013,6.22),place(7.42,.013,6.41),place(6.944,.013,6.347),
    place(6.43,.013,6.04),place(6.035,.014,6.145),place(5.836,.024,6.53),
    place(5.731,.261,6.752),place(5.566,.472,6.724),place(5.524,.472,6.724)],.013,42);
  for(let i=0;i<2;i++)batch.hoop(ink.rubber,loop.clone().add(V(0,i*.021,0)),'y',.279+.022*i,.012,28,5);
  batch.disc(ink.tin,place(5.543,.472,6.724),'x',.031,.043,10);
  shadow(loop.x,.002,loop.z,.47,.42,.26);
  shadow(rig.x*side,.003,rig.z,.723,.69,.56);
  for(let i=0;i<3;i++) {
    const a=i*TAU/3+Math.PI;
    shadow(side*rig.x+.463*Math.sin(a),.003,rig.z+.463*Math.cos(a),.167,.142,.76);
  }
}

const track={pan:.089,tilt:.034,rate:.319,tiltRate:.267,phase:1.76};
export function* cameras(set){
  const positions=[],heads=[];
  const floor=new Shop(false);
  for(const side of sides) {
    positions.push(pose(side*rig.x,0,rig.z));
    const head=set.mesh('Camera '+(side<0?1:2)+' · optical head',cameraHead(side),32);
    head.position.set(side*rig.x,rig.height,rig.z);heads.push({head,side});
    leads(floor,set.shadow,side);
    yield;
  }
  set.mesh('Camera umbilicals',floor,19);
  set.copies('Braked pedestals',pedestal(),positions,35);
  const {uCrop}=set.surface.uniforms;
  const vFov=42;
  const tan=Math.tan(vFov*Math.PI/360)*2;
  function trackCameras(t) {
    for(const {head,side} of heads){
      const pan=track.pan*Math.sin(t*track.rate+side*track.phase);
      const tilt=track.tilt*Math.sin(t*track.tiltRate+side);
      head.rotation.set(tilt,-side*rig.yaw+pan,0,'YXZ');
      uCrop.value.setComponent(side<0?0:2,-pan/(tan*16/9));
      uCrop.value.setComponent(side<0?1:3,-tilt/tan);
    }
  }
  return {trackCameras,vFov};
}
