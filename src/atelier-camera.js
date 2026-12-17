// A wheeled television pedestal would not fit the camera landing. Each of
// the three Alder cameras is on a split-leg tripod with a geared tilt head.
import {Euler} from 'three';
import {BASE,CENTRE,HALL,Bench,V,sides,part,line,finish as m,ringAt} from './atelier-craft.js';
import {CAMERAS,TIER,TRIPOD} from './atelier-layout.js';
import {TAU,mix,angleGap,smooth,clamp} from './field.js';
import {PRINT} from './atelier-print.js';

const shell=part('haze',.32,.12);
const liner=part('undershirt',.42,.19);
const focus=part('coal',.56,.16);
const HEIGHT=1.592,PIVOT=1.322;

function tripod(batch) {
  const {feet,hinge:top,low,high,legs}=TRIPOD;
  for(let i=0;i<legs;i++){
    const a=(i+.5)*TAU/legs;
    const place=(r,h,s=0)=>ringAt(r,a,h).add(V(s*Math.cos(a),0,-s*Math.sin(a)));
    const foot=place(feet,low);
    const hinge=place(top,high);
    batch.oval(m.rubber,foot,.064,.046,.073,9);
    batch.pipe(m.brass,foot,place(.462,.131),.029,7,.024);
    batch.pipe(m.silver,place(.46,.114),place(.227,.751),.021,8);
    for(const side of sides){
      batch.pipe(m.iron,place(.31,.519,.028*side),place(.074,1.16,.028*side),.017,7);
      batch.pipe(m.steel,place(.32,.496,.028*side),place(.28,.597,.028*side),.021,7);
      batch.pipe(m.brass,place(.39,.286,.015*side),place(.041,.258,.009*side),.007,5);
    }
    for(const t of [.436,.685,.943]){
      const p=place(mix(feet,top,t),mix(low,high,t));
      batch.press(m.black,p,'x',.075,.059,.118,.014,.005,new Euler(-.35,a,0,'YXZ'));
      batch.oval(m.gilt,p.clone().add(ringAt(.041,a,.004)),.017,.017,.017,6);
    }
    batch.pipe(m.gold,place(.074,1.16,-.054),place(.074,1.16,.054),.036,8);
    batch.oval(m.iron,hinge,.041,.047,.052,8);
  }
  batch.turn(m.steel,V(),'y',[[0,.229],[.062,.236],[.066,.26],[.043,.286],[0,.286]],10);
  batch.turn(m.black,V(),'y',[[0,1.118],[.119,1.129],[.133,1.163],[.134,1.19],
    [.108,1.213],[.139,1.238],[.14,1.267],[.108,1.287],[0,1.296]],16);
  for(const y of [1.182,1.241,1.261])batch.disc(m.brass,V(0,y,0),'y',.14,.009,16);
  batch.disc(m.iron,V(0,1.322,0),'x',.106,.289,15);
  for(const side of sides){
    batch.disc(m.black,V(side*.155,1.319,0),'x',.076,.036,14);
    batch.disc(m.brass,V(side*.181,1.319,0),'x',.052,.021,12);
    batch.disc(m.steel,V(side*.194,1.319,0),'x',.026,.009,8);
    // Angled pan bars terminate in moulded, ribbed grips.
    const start=V(side*.127,1.303,-.02),bend=V(side*.227,1.29,-.244);
    const handle=V(side*.278,1.106,-.53),tip=V(side*.294,1.018,-.663);
    batch.tube(m.steel,[start,bend,handle],.012,6);
    batch.pipe(m.rubber,handle,tip,.025,8,.022);
    for(let j=0;j<5;j++){
      const point=t=>handle.clone().lerp(tip,t);
      batch.pipe(j?m.iron:m.brass,point(.04+j*.21),point(.092+j*.21),.026,7);
    }
    batch.oval(m.black,tip,.023,.024,.026,7);
  }
  batch.press(m.black,V(0,1.404,0),'y',.381,.533,.073,.037,.01);
  batch.press(m.brass,V(0,1.442,0),'y',.282,.48,.016,.029);
}

function lens(batch) {
  const centre=V(0,HEIGHT,0);
  const brassRing=(r,z,d,surface=m.gold)=>batch.disc(surface,V(0,HEIGHT,z),'z',r,d,32);
  batch.press(m.black,V(0,HEIGHT,.286),'z',.386,.354,.069,.095,.012);
  batch.turn(m.iron,centre,'z',[[.17,.31],[.174,.339],[.152,.37],[.14,.39],
    [.115,.398],[.114,.646],[.122,.667]],32);
  brassRing(.166,.352,.011);
  // Focus rack, aperture stop, engraved distance drum and geared zoom band.
  for(const [z,r,d] of [[.425,.136,.061],[.54,.147,.074],[.631,.146,.028]]){
    brassRing(r,z,d,focus);
    for(const side of sides)brassRing(r+.001,z+d*.492*side,.007,side<0?m.silver:m.iron);
    for(let i=0;i<40;i++){
      const a=TAU*i/40;
      batch.block(i%5===0?m.steel:m.iron,(r+.001)*Math.sin(a),HEIGHT+(r+.001)*Math.cos(a),
        z,.007,.006,d*.83,0,0,-a);
    }
  }
  brassRing(.128,.481,.041,m.steel);
  for(let i=0;i<38;i++){
    const a=TAU*i/38;
    batch.block(i%5?m.ivory:m.gilt,.129*Math.sin(a),HEIGHT+.129*Math.cos(a),
      .482,.0025,.0025,i%5?.014:.032,0,0,-a);
  }
  batch.turn(m.black,centre,'z',[[.128,.656],[.174,.692],[.185,.759],
    [.183,.778],[.171,.781],[.163,.77],[.142,.716],[.119,.714]],36);
  batch.hoop(m.gilt,V(0,HEIGHT,.69),'z',.172,.005,36,5);
  for(const r of [.158,.149,.138,.126,.111]) {
    const z=.723+(r-.138)*.39;
    batch.hoop(m.iron,V(0,HEIGHT,z),'z',r,.003,32,4);
  }
  // A recessed convex front element and a multi-leaf mechanical iris. The
  // optical coating also catches a moving reflection of the overhead strips.
  batch.disc(m.shade,V(0,HEIGHT,.715),'z',.143,.009,32);
  batch.turn(m.glass,centre,'z',[[.126,.719],[.117,.73],[.089,.741],[.039,.746],[0,.748]],36);
  for(let i=0;i<10;i++){
    const a=TAU*i/10;
    const blade=(r,b,z)=>V(r*Math.sin(b),HEIGHT+r*Math.cos(b),z);
    batch.strip(i%2?liner:m.black,[[blade(.089,a,.743),blade(.089,a+.63,.743)],
      [blade(.046,a+.889,.749),blade(.046,a+1.52,.749)]],false);
  }
  batch.disc(m.shade,V(0,HEIGHT,.75),'z',.047,.003,28);
  batch.oval(m.ice,V(-.034,HEIGHT+.053,.748),.021,.008,.002,8);
  batch.oval(m.glass,V(.054,HEIGHT-.061,.745),.012,.01,.003,7);
  batch.oval(m.lamp,V(-.01,HEIGHT+.047,.751),.004,.004,.002,5);
}

function body(batch) {
  batch.press(shell,V(0,HEIGHT,-.039),'z',.452,.379,.624,.092,.024);
  batch.press(m.teal,V(0,HEIGHT,-.224),'z',.467,.389,.24,.085,.018);
  batch.rim(m.gold,0,HEIGHT,-.109,.469,.39,.084,.005);
  batch.rim(m.steel,0,HEIGHT,.235,.453,.379,.09,.006);
  batch.press(m.iron,V(0,HEIGHT,-.377),'z',.427,.332,.078,.061,.012);
  batch.rim(m.gold,0,HEIGHT,-.418,.354,.281,.056,.004);
  batch.transfer(m.paper,PRINT.serial,(u,v)=>V((.5-u)*.172,HEIGHT+.095+(v-.5)*.067,-.421));
  for(let i=0;i<6;i++) {
    const x=(i-2.5)*.046;
    batch.disc(m.black,V(x,1.51,-.43),'z',.018,.037,9);
    batch.disc(i===1?m.red:m.silver,V(x,1.51,-.449),'z',.011,.006,7);
  }
  for(const side of sides){
    batch.press(m.blue,V(side*.228,HEIGHT+.014,.061),'x',.263,.143,.022,.026,.006);
    batch.transfer(m.paper,PRINT.badge,(u,v)=>V(side*.241,HEIGHT+.015+(v-.5)*.085,.058-side*(u-.5)*.232));
    for(let j=0;j<9;j++){
      batch.block(m.black,side*.235,HEIGHT+.024,-.304+j*.021,.009,.119,.01,0,.129);
    }
    for(const z of [-.315,.197])for(const y of [1.481,1.712]) {
      batch.disc(m.bronze,V(side*.234,y,z),'x',.011,.013,7);
      batch.block(m.iron,side*.242,y,z,.003,.004,.013,0,.54);
    }
    batch.disc(m.iron,V(side*.246,1.49,-.158),'x',.052,.032,14);
    batch.disc(m.gilt,V(side*.272,1.49,-.158),'x',.041,.021,14);
    batch.disc(m.black,V(side*.286,1.49,-.158),'x',.028,.013,12);
    const loop=line(16,t=>V(side*(.242+.081*Math.sin(t*Math.PI)),1.439-.269*Math.sin(t*Math.PI),
      mix(-.279,.208,t)));
    batch.tube(m.rubber,loop,.009,5);
  }
  // Insulated handhold, red tally with a metal visor, eyepiece and bellows.
  batch.tube(m.iron,[V(0,1.767,-.146),V(0,1.853,-.138),V(0,1.873,-.102),
    V(0,1.873,.145),V(0,1.847,.17),V(0,1.769,.17)],.018,8);
  batch.pipe(m.rubber,V(0,1.873,-.093),V(0,1.873,.119),.023,8);
  batch.press(m.black,V(0,1.8,.242),'z',.146,.078,.071,.021,.009);
  batch.press(m.red,V(0,1.803,.281),'z',.12,.046,.027,.019,.008);
  batch.pipe(m.iron,V(.139,1.746,-.024),V(.156,1.846,-.136),.023,7);
  batch.press(m.black,V(.162,1.851,-.238),'z',.137,.117,.22,.043,.015);
  batch.turn(m.rubber,V(.162,1.851,0),'z',[[.054,-.331],[.051,-.388],[.037,-.415],
    [.056,-.465],[.064,-.487],[.059,-.504],[.044,-.502],[.032,-.461]],18);
  batch.disc(m.glass,V(.162,1.851,-.469),'z',.038,.003,16);
  for(const z of [-.362,-.378,-.394])batch.hoop(m.iron,V(.162,1.851,z),'z',.051,.004,14,4);
  const socket=V(-.108,1.596,-.437);
  batch.disc(m.brass,socket,'z',.023,.048,10);
  batch.tube(m.black,[socket,V(-.101,1.548,-.498),V(-.099,1.09,-.445),V(-.109,.854,-.372),
    V(-.143,.732,-.27),V(-.148,.71,-.168),V(-.135,.821,-.099),V(-.059,1.138,-.042)],.01,6);
}
export function cameras(room,world) {
  const legs=new Bench(),camera=new Bench();
  tripod(legs);
  body(camera);
  lens(camera);
  room.add('Geared tripods',legs,CAMERAS);
  const casting=camera.build().translate(0,-PIVOT,0);
  const heads=CAMERAS.map(([x,y,z],i)=>{
    const assembly=room.add('Alder television camera '+(i+1),casting);
    assembly.position.set(x,y+PIVOT,z);
    return assembly;
  });
  // The pan/tilt gears follow the speaker only inside the marked circle.
  // Outside it the two side cameras and the high camera frame the same mark.
  return ()=>{
    const pos=world.actor.pos;
    const dx=pos.x-CENTRE,dz=pos.z-HALL-TIER.centre;
    const follow=1-smooth(Math.hypot(dx,dz),.67,2.53);
    const targetHeight=mix(1.586,pos.y-BASE+1.479,follow);
    heads.forEach((head,i)=>{
      const [x,y,z,yaw]=CAMERAS[i];
      const east=dx*follow-x,south=TIER.centre+dz*follow-z;
      const swivel=clamp(angleGap(Math.atan2(east,south),yaw),-.183,.183);
      const tilt=clamp(Math.atan2(y+HEIGHT-targetHeight,Math.hypot(east,south)),-.079,.19);
      head.rotation.set(tilt,yaw+swivel,0,'YXZ');
    });
  };
}
