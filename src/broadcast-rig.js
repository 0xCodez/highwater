import {DoubleSide,Matrix4,ShaderMaterial,Vector3} from 'three';
import {Shop,V,sides,rot,pose,ink,desk,line} from './broadcast-kit.js';
import {plate} from './broadcast-print.js';

const bridges=[
  {depth:3.72,rail:6.72,fixtures:[-8.7,-6.6,-4.5,-2.4,0,2.4,4.5,6.6,8.7]},
  {depth:11.43,rail:8.34,fixtures:[-8.3,-6.45,-4.72,-2.14,2.14,4.72,6.45,8.3]}
];

function truss(batch,{depth,rail}) {
  const span=20.85,half=span*.5,steps=27,pitch=span/steps,height=.374;
  for(const side of sides){
    const z=depth+side*.184;
    for(const y of [rail,rail+height])batch.pipe(ink.tin,V(-half,y,z),V(half,y,z),.035,7);
    for(let i=0;i<steps;i++) {
      const start=-half+i*pitch;
      batch.pipe(ink.graphite,V(start,rail,z),V(start+pitch*.5,rail+height,z),.017,5);
      batch.pipe(ink.graphite,V(start+pitch*.5,rail+height,z),V(start+pitch,rail,z),.017,5);
      batch.pipe(ink.graphite,V(start,rail,z),V(start+pitch*.5,rail,depth),.014,4);
    }
  }
  for(const x of [-9.2,-5.2,-1.52,1.52,5.2,9.2]){
    batch.pipe(ink.graphite,V(x,rail+height,depth-.22),V(x,rail+height,depth+.22),.041,6);
    batch.pipe(ink.tin,V(x,rail+height,depth),V(x,9.28,depth),.023,6);
    batch.disc(ink.brass,V(x,rail+height+.067,depth),'y',.073,.08,9);
  }
  for(let j=0;j<3;j++)batch.tube(ink.rubber,line(49,u=>V((u-.5)*span,rail+.147+.102*Math.cos(38*u+j*.86),depth+j*.033)),.015,4);
}

function fresnel(){
  // Lens tube points +Z. The blade hinges and rear cooling louvres travel
  // with the barrel, while the U-shaped mounting yoke stays vertical.
  const lamp=new Shop(false);
  lamp.turn(ink.graphite,V(),'z',[[0,-.373],[.146,-.373],[.192,-.314],[.203,-.229],
    [.204,.147],[.233,.191],[.231,.248],[.165,.254]],16);
  for(let i=0;i<4;i++)lamp.disc(ink.black,V(0,0,-.263+i*.069),'z',.216,.027,16);
  lamp.disc(ink.brass,V(0,0,.154),'z',.214,.026,16);
  lamp.disc(ink.black,V(0,0,.246),'z',.224,.032,18);
  lamp.turn(ink.lamp,V(),'z',[[.193,.263,.64],[.167,.286,.82],[.101,.302,1],[0,.304,1]],20);
  for(let i=0;i<4;i++)lamp.place(pose(0,0,0,0,0,i*Math.PI*.5),()=>{
    lamp.pipe(ink.tin,V(-.143,.208,.251),V(.143,.208,.251),.014,6);
    const w=i%2?.185:.237;
    const edge=[V(-.143,.208,.251),V(-w,.341,.465),V(w,.341,.465),V(.143,.208,.251)];
    lamp.cap(ink.black,edge);
    lamp.tube(ink.graphite,edge,.007,4,true);
  });
  lamp.cord(ink.rubber,[V(-.096,.043,-.36),V(-.113,.102,-.445),V(-.23,.272,-.407),V(-.263,.194,-.102),
    V(-.238,.052,0)],.011,12,4);
  return lamp;
}

function shafts(world,set,lights) {
  // A soft-edged crossed section of haze is cheaper than postprocessing the
  // full game. Terminate every beam at the actual height of the round deck.
  const haze=new Shop(false);
  for(const {start,goal,hand} of lights) {
    const width=hand===0?1.13:.91;
    const across=new Vector3().subVectors(goal,start).cross(V(0,1,0)).normalize();
    haze.sheet(hand>0?ink.cyan:ink.pearl,1,4,(u,v)=>start.clone().lerp(goal,v)
      .addScaledVector(across,(u-.5)*2*(.154+width*v)));
  }
  const surface=new ShaderMaterial({
    name:'The Relay · atmosphere between barn doors',vertexColors:true,
    transparent:true,depthWrite:false,side:DoubleSide,forceSinglePass:true,
    uniforms:{uBeacon:world.lights.state.uBeacon},
    vertexShader:`
      varying vec2 vCone;
      varying vec3 vTint;
      void main(){
        vCone=uv;
        vTint=color;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec4 uBeacon; // show light fade in x
      varying vec2 vCone;
      varying vec3 vTint;
      void main(){
        float across=1.-smoothstep(.03,.49,abs(vCone.x-.5));
        float depth=smoothstep(0.,.16,vCone.y)*(1.-smoothstep(.12,1.,vCone.y));
        gl_FragColor=vec4(vTint*1.35,across*depth*uBeacon.x*.137);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  return set.mesh('Light shafts',haze,26,set.house,surface);
}

export function overhead(world,set){
  const structure=new Shop(false),lamps=[],beams=[];
  for(const bridge of bridges){
    truss(structure,bridge);
    for(const x of bridge.fixtures){
      const {depth,rail}=bridge;
      const hand=Math.sign(x);
      const back=depth>9;
      const top=V(x,rail-.585,depth-.184);
      const target=V(x*.26,.407,back?8.57:10.17);
      const delta=target.clone().sub(top);
      const yaw=Math.atan2(delta.x,delta.z),pitch=Math.atan2(-delta.y,Math.hypot(delta.x,delta.z));
      const mount=pose(top.x,top.y,top.z,yaw);
      structure.place(mount,()=>{
        structure.disc(ink.tin,V(0,.545,0),'y',.067,.126,9);
        structure.pipe(ink.graphite,V(-.282,.466,0),V(.282,.466,0),.04,6);
        structure.pipe(ink.silver,V(0,.464,0),V(0,.584,0),.035,7);
        for(const side of sides) {
          structure.pipe(ink.graphite,V(.268*side,.461,0),V(.268*side,0,0),.031,6);
          structure.disc(ink.tin,V(.251*side,0,0),'x',.067,.094,10);
          structure.disc(ink.brass,V(.303*side,0,0),'x',.035,.022,8);
        }
        structure.cord(ink.rubber,[V(-.261,0,0),V(-.362,-.04,0),V(-.431,.307,.062),V(-.328,.696,.083),
          V(.011,.655,0)],.009,10,4);
      });
      lamps.push(mount.clone().multiply(new Matrix4().makeRotationX(pitch)));
      if(Math.abs(x)<5)beams.push({start:top.addScaledVector(delta.normalize(),.304),goal:target,hand});
    }
  }
  set.mesh('Suspended pipe grid',structure,51);
  set.copies('Fresnels on focus yokes',fresnel(),lamps,51);
  return shafts(world,set,beams);
}

function consoleScreen(batch,x,choice) {
  batch.place(pose(x,1.274,.215,0,.116),()=>{
    batch.press(ink.graphite,V(),'z',.551,.36,.257,.046,.011);
    batch.press(ink.tin,V(0,0,-.131),'z',.518,.33,.022,.021,.006);
    batch.press(ink.rubber,V(0,.012,-.146),'z',.496,.291,.016,.018,.005);
    if(choice===0) {
      for(let i=0;i<4;i++)batch.print(ink.chart,[plate.scope,plate.line,plate.bars,plate.scope][i],
        V((i%2-.5)*.234,.011+(i<2?.067:-.067),-.155),.23,.128);
    } else {
      batch.sheet(ink.broadcast,1,1,(u,v)=>V((.5-u)*.467,.012+(v-.5)*.262,-.155),
        null,(u,v)=>[u+(choice>0?2:0),v]);
    }
    batch.disc(ink.glow,V(-.192,-.145,-.146),'z',.006,.008,8);
    for(let j=0;j<4;j++)batch.disc(ink.silver,V(.199-.026*j,-.145,-.146),'z',.008,.007,8);
  });
  batch.pipe(ink.tin,V(x,.893,.24),V(x,1.18,.24),.037,9);
  batch.cord(ink.rubber,[V(x+.104,1.24,.339),V(x+.204,1.095,.399),V(x+.13,.74,.323)],.012,8);
}

function consoleSurface(batch){
  batch.press(ink.black,V(),'y',2.19,.644,.111,.051,.009);
  batch.press(ink.tin,V(0,.059,0),'y',2.156,.602,.013,.023,.005);
  const keyTints=[ink.black,ink.cream,ink.glow,ink.red,ink.graphite,ink.cyan];
  for(let strip=0;strip<12;strip++) {
    const x=-.998+strip*.077;
    batch.press(ink.rubber,V(x,.067,-.104),'y',.01,.258,.008);
    const z=-.117+.085*Math.sin(4.137*strip);
    for(let j=0;j<9;j++){
      const end=j%4===0?.031:.024;
      const tick=-.218+j*.027;
      batch.pipe(ink.black,V(x+.013,.067,tick),V(x+end,.067,tick),.0019,4);
    }
    batch.press(ink.white,V(x,.083,z),'y',.052,.044,.032,.009,.004);
    batch.pipe(ink.black,V(x-.022,.1,z),V(x+.022,.1,z),.0023,4);
    for(let row=0;row<3;row++){
      const cap=row===1?(strip%4?ink.enamel:ink.red):ink.graphite;
      batch.disc(cap,V(x,.086,.113+row*.059),'y',.022,.044,8);
      batch.disc(ink.gold,V(x,.109,.113+row*.059),'y',.013,.004,8);
      batch.pipe(ink.void,V(x,.11,.113+row*.059),V(x+.007*Math.sin(strip+row),.11,.128+row*.059),.0017,4);
    }
    batch.press(strip%4?ink.black:ink.glow,V(x,.077,.049),'y',.046,.027,.019);
  }
  for(let row=0;row<4;row++)for(let key=0;key<9;key++){
    const x=.004+key*.072,z=-.198+row*.103;
    batch.press(keyTints[(key*3+row*5)%6],V(x,.084,z),'y',.054,.058,.031,.007);
  }
  batch.print(ink.instrument,plate.mixer,V(.276,.069,.216),.57,.118,Math.PI,-Math.PI*.5);
  batch.press(ink.black,V(.792,.077,-.066),'y',.243,.381,.022,.024,.005);
  for(const side of sides) {
    const x=.792+side*.051;
    batch.pipe(ink.chrome,V(x,.082,-.181),V(x,.179,-.032),.013,6);
  }
  batch.disc(ink.rubber,V(.792,.179,-.032),'x',.032,.212,12);
  batch.disc(ink.red,V(.79,.105,.218),'y',.057,.069,14);
}

export function controlDesk(set){
  const batch=new Shop(false);
  batch.place(pose(desk.x,desk.foot,desk.z),()=>{
    for(const side of sides) {
      const x=side*(desk.width*.5-.109);
      batch.press(ink.darkWood,V(x,.416,0),'y',.17,.713,.83,.063,.02);
      batch.press(ink.oak,V(x,.822,0),'y',.142,.893,.213,.049,.02,rot(-.139));
      batch.pipe(ink.brass,V(x,.896,-.396),V(x,1.011,.405),.018,7);
      batch.press(ink.walnut,V(side*.984,1.242,.251),'z',.19,.386,.232,.024,.01);
      batch.press(ink.speaker,V(side*.984,1.242,.132),'z',.168,.362,.021,.017);
      for(const [y,r] of [[1.176,.071],[1.326,.038]]){
        batch.disc(ink.tin,V(side*.984,y,.116),'z',r,.02,14);
        batch.disc(ink.void,V(side*.984,y,.103),'z',.88*r,.02,14);
      }
    }
    batch.press(ink.walnut,V(0,.667,.268),'z',2.23,.443,.11,.053,.01);
    batch.press(ink.darkWood,V(0,.748,0),'y',desk.width,.768,.124,.049,.012);
    batch.place(pose(0,.838,-.085,0,-.139),()=>consoleSurface(batch));
    for(let i=-1;i<=1;i++)consoleScreen(batch,i*.561,i);
    batch.press(ink.black,V(0,.773,-.411),'x',.132,.114,2.314,.044,.007);
    // Articulated talkback and headphone cradle at the right cheek.
    batch.cord(ink.graphite,[V(-1.144,.89,.211),V(-1.139,1.297,.218),V(-1.086,1.422,.071),
      V(-1.006,1.437,-.127)],.009,15);
    batch.pipe(ink.rubber,V(-1.006,1.437,-.127),V(-.987,1.435,-.21),.026,10);
    batch.tube(ink.tin,line(16,u=>V(1.187+.038*Math.sin(u*Math.PI),.828+.157*Math.sin(u*Math.PI),
      -.213+.123*Math.cos(u*Math.PI))),.017,6);
    for(const side of sides) {
      batch.disc(ink.rubber,V(1.201,.816,-.213+side*.112),'z',.071,.065,12);
      batch.disc(ink.brass,V(1.201,.816,-.213+side*.147),'z',.043,.011,12);
    }
    // The operator sits on the higher platform immediately behind the desk.
    batch.disc(ink.rubber,V(0,.263,-1.073),'y',.32,.041,20);
    batch.disc(ink.tin,V(0,.449,-1.073),'y',.049,.36,10);
    batch.cushion(ink.teal,V(0,.64,-1.073),.596,.539,.148,
      [[.046,-.062],[0,-.037],[0,.052],[.049,.086]],3);
    batch.press(ink.walnut,V(0,.887,-1.302),'z',.614,.49,.083,.098,.017,rot(-.138));
    batch.press(ink.teal,V(0,.902,-1.248),'z',.579,.457,.097,.083,.022,rot(-.138));
  });
  set.mesh('Vision mixer, patch bay and talkback',batch,26);
}
