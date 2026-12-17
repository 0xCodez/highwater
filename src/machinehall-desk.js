import {BOTH} from './event-workshop.js';
import {TAU} from './field.js';
import {bezier,pose,radial,RAIL} from './machinehall-fit.js';

const WIDTH=3.722;
const knobPitch=.132;
const ledges=[.19,1.194,2.021];
const screenX=[-1.19,0,1.19];
function consoleBody(parts) {
  const {panel,box,pipe,print,cord}=parts;
  panel('ink',[0,-.091,.119],[WIDTH,.994,.214],2,.151,.028,3);
  panel('jade',[0,-.092,.664],[WIDTH-.123,.799,1.081],2,.152,.024,3);
  panel('steel',[0,-.176,1.585],[WIDTH,.647,.965],1,.156,.028,4);
  panel('ocean',[0,-.51,1.575],[WIDTH-.093,.127,.851],1,.119,.025,3);
  for(const x of screenX){
    panel('ink',[x,-.578,1.61],[1.048,.124,.669],1,.071,.018,3);
    const screen=x===0?'ring':x<0?'scan':'temp';
    print(screen,[x,-.644,1.621],.953,.54);
    print('pulse',[x,-.652,1.309],.482,.036,x);
    if(x!==0){
      print('perforated',[x,.156,1.622],[.957,0,0],.539);
      for(const sign of BOTH)box('cool',[x+sign*.483,.16,1.621],[.021,.034,.582]);
      print('pulse',[x,.162,1.419],[.476,0,0],.031,x);
    }
    print('slats',[x,.312,.647],[.952,0,0],.628);
    box('ink',[x,-.505,.629],[.951,.036,.654]);
    print('slats',[x,-.529,.629],.893,.516);
  }
  // The inside of the rail faces the central aisle. A second small
  // annunciator repeats the six adjacent drum numbers at eye level.
  panel('ink',[0,.159,1.626],[1.242,.064,.491],1,.054,.014,2);
  print('relay',[0,.198,1.765],[1.047,0,0],.08);
  for(let slot=0;slot<6;slot++) {
    const x=(slot-2.5)*.186;
    box('steel',[x,.192,1.579],[.181,.039,.223]);
    box('live',[x,.212,1.454],[.084,.015,.009]);
  }
  panel('ink',[0,-.333,1.132],[WIDTH+.139,1.311,.138],2,.158,.024,3);
  panel('jade',[0,-.353,1.199],[WIDTH+.063,1.266,.082],2,.154,.009,3);
  panel('aged',[0,-.969,1.129],[WIDTH-.217,.101,.124],1,.033,.012,2);
  panel('dark',[0,-.811,1.255],[.787,.307,.041],2,.024,.006,2);
  print('key',[0,-.811,1.279],[-.737,0,0],[0,.283,0]);
  panel('ink',[0,-.213,2.065],[WIDTH+.061,.817,.148],2,.083,.016,3);
  print('control',[0,-.627,2.061],1.191,.146);
  for(const side of BOTH) {
    const x=side*1.768;
    pipe('steel',[x,-.68,.173],[x,-.68,1.088],.063,9);
    pipe('brass',[x,-.689,.269],[x,-.689,.946],.067,9);
    cord('brass',[[x,-.242,1.158],[x,-.502,1.196],[x,-.624,1.297],
      [x,-.624,1.899],[x,-.606,1.999],[x,-.457,2.069]],.031,7);
    box('lamp',[side*1.167,-.627,2.051],[.825,.041,.039]);
    box('ink',[x,.302,.598],[.096,.103,.825]);
    for(const z of ledges)box('brass',[x,.266,z],[.093,.176,.061]);
    panel('steel',[side*1.035,-.775,1.252],[1.071,.331,.042],2,.031,.009,2);
    print('audio',[side*.777,-.779,1.277],[-.488,0,0],[0,.237,0]);
  }
  pipe('steel',[-1.771,-.68,.228],[1.771,-.68,.228],.043,8);
  box('aged',[0,.345,.176],[WIDTH-.419,.039,.08]);
}
function consoleDetails({box,cap,cord,pipe,print,panel}){
  // Individual keycaps sit above a printed bed. Distant desks retain the
  // impressions at a distance even when the switchgear is culled.
  for(let j=0;j<5;j++)for(let i=0;i<14;i++) {
    if(j===4&&i>2&&i<10)continue;
    const x=.3685-.737*(32+44*i)/640;
    const y=-.6695-.283*(32+47*j)/256;
    box('dark',[x,y,1.287],[.049,.048,.021]);
    print('cap'+(j*14+i),[x,y,1.301],[-.043,0,0],[0,.042,0]);
  }
  box('steel',[.014,-.912,1.287],[.343,.046,.022]);
  for(const x of screenX){
    for(const sign of BOTH){
      for(const z of [1.311,1.903])cap('silver',[x+sign*.489,-.643,z],1,.015,.024,6);
      pipe('steel',[x+sign*.547,-.539,1.209],[x+sign*.547,-.539,1.968],.016,6);
    }
  }
  for(const sign of BOTH) {
    for(let i=0;i<3;i++){
      const x=sign*(1.137+i*knobPitch);
      cap('ink',[x,-.844,1.285],2,.044,.021,9);
      cap(i===0?'signal':'jade',[x,-.844,1.324],2,.034,.063,12);
      box('ivory',[x,-.854,1.359],[.007,.022,.008]);
      cap('aged',[x,-.709,1.284],2,.033,.014,8);
      const shift=i===1?.027:-.023;
      pipe('silver',[x,-.709,1.284],[x,-.709+shift,1.353],.008,6);
      cap('dark',[x,-.709+shift,1.353],0,.014,.046,8);
    }
    for(let i=0;i<4;i++){
      const x=sign*(.466+i*.066);
      box('dark',[x,-.968,1.227],[.056,.052,.032]);
      box(i?'ivory':'signal',[x,-.975,1.249],[.041,.036,.017]);
    }
    // Signal, power and earth cables enter the back of the cabinet through glands.
    for(let i=0;i<5;i++){
      const x=sign*(.877+.129*i);
      const z=.601+.076*i;
      cap('brass',[x,.338,z],1,.048,.093,8);
      cord(['jade','signal','strap','steel','strap'][i],bezier([x,.366,z],[x,.509,z-.051],
        [x*.905,.439,.132],[x*.916,.398,.068],8),.017,5);
      cap('steel',[x*.916,.399,.068],2,.042,.119,9);
    }
    panel('dark',[sign*.294,.353,.804],[.456,.112,.366],1,.029,.008,2);
    print(sign===1?'serial':'hazard',[sign*.294,.414,.805],[sign===1?.422:.298,0,0],.298);
  }
}

export function desks(factory) {
  const controls=[];
  for(let bank=0;bank<8;bank++) {
    const angle=(bank+.5)*TAU/8;
    const station=pose(...radial(angle,RAIL),angle+TAU/4);
    controls.push(station);
    factory.block('LowerRail · control desk',station,[0,-.148,.546],[WIDTH,1.074,1.092]);
    factory.block('LowerRail · control desk',station,[0,-.349,1.162],[WIDTH+.113,1.343,.219]);
    factory.block('LowerRail · control desk',station,[0,-.216,1.681],[WIDTH,.876,.911]);
    factory.block('LowerRail · control desk',station,[0,-.821,1.303],[3.124,.232,.097]);
  }
  factory.batch('circuit desks',controls,consoleBody,{range:52});
  factory.batch('circuit fittings',controls,consoleDetails,{range:7});
  factory.batch('desk numbering',[pose()],({print})=>{
    for(let bank=0;bank<8;bank++) {
      const a=(bank+.5)*TAU/8;
      const [east,south]=radial(a,RAIL-.217);
      const tangent=a+TAU/4;
      for(let slot=0;slot<6;slot++) {
        const number=(bank*6+slot+12)%48;
        const [dx,dy]=radial(tangent,(slot-2.5)*.186);
        print('n'+number,[east+dx,south+dy,1.579],radial(tangent,.164),.184,200+number);
      }
    }
  },{printOnly:true,range:38});
}
