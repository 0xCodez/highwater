// Enamel, copper and cast iron above the original boarding sill. Both
// faces share the same lift gear, but the mill uses rolled bows and the
// city uses stepped ribs and an opal fanlight.
import {Group,Matrix4} from 'three';
import {BUTTON,DIAL} from './hoist-plates.js';
import {BOTH,path,workshop} from './event-workshop.js';
import {DEG,mix,smooth,TAU} from './field.js';
import {blocks,ID,model,turn} from './hoist-shapes.js';

const BARRIER={width:3.609,south:2.252,height:1.114,travel:1.246};
const OPEN=.082,SHUT=1.357;
const sig=(city)=>city?'enamel':'red';

// The triangular flag is one physical drum. As the cage sets off or docks,
// the next face rolls through the aperture without another texture upload.
function annunciator(world,parent,upper,drum) {
  const plunger=new Group();
  parent.add(plunger);
  plunger.position.set(BUTTON[0],BUTTON[2],BUTTON[1]);
  const button=workshop(world),direction=upper?-1:1;
  turn(button,'gold',[0,0,0],1,[[.113,-.035],[.113,.01],[.107,.026],[.091,.029]],32);
  button.cap('jade',[0,.024,0],1,.094,.024,28);
  for(const sign of BOTH)button.pipe('sun',[sign*.052,.038,-direction*.022],[0,.038,direction*.029],.011,7);
  button.hoop('lamp',[0,.037,0],1,.089,.006,32,4);
  model(button,'spring-loaded push button',plunger);
  return progress=>{
    const away=upper?1-progress:progress;
    const roll=smooth(away,0,.039)+smooth(away,.961,1);
    drum.rotation.x=(2-roll)*TAU/3;
    plunger.position.z=BUTTON[1]-.025*Math.sin(Math.PI*away)**2;
  };
}

function piers(parts,city) {
  const {cap,panel,pipe,cord,ball,hoop}=parts;
  const paint=sig(city);
  for(const sign of BOTH) {
    const x=2.302*sign,y=2.443;
    panel('ink',[x,2.328,1.869],[.584,.471,3.827],2,.144,.052,4);
    // A turned base, tapered shaft, and a flaring springer carry the canopy.
    turn(parts,paint,[x,y,0],2,[
      [.329,-.13],[.329,.134],[.309,.176],[.278,.193],[.267,.286],
      [.22,.347],[.21,.876],[.181,2.813],[.222,2.917],[.231,3.029],
      [.324,3.144],[.324,3.224],[.215,3.316],[.191,4.186]
    ],18);
    for(const [height,radius,depth] of [[.152,.34,.061],[.335,.249,.043],[.817,.232,.075],
      [1.928,.217,.051],[2.856,.231,.05],[3.104,.321,.06],[3.254,.344,.063],[4.191,.254,.083]])
      cap('brass',[x,y,height],2,radius,depth,18);
    for(let i=-3;i<=3;i++) {
      const a=i*.475,sin=Math.sin(a),cos=Math.cos(a);
      pipe(i%2?'aged':'gold',[x+sin*.209,y+cos*.209,.825],[x+sin*.182,y+cos*.182,2.858],.014,6,.011);
    }
    // Prismatic gaslight with a cage, burner, and rolled overhanging cap.
    const lamp=[x,2.821,2.591];
    pipe('ink',[x,y,2.171],[x,2.816,2.151],.061);
    cord('brass',path(8,t=>[x,2.568+.253*Math.sin(t*Math.PI*.5),1.875+.279*(1-Math.cos(t*Math.PI*.5))]),.028);
    turn(parts,'aged',lamp,2,[[.031,-.527],[.075,-.416],[.153,-.321],[.16,-.264],[.123,-.246]],14);
    turn(parts,'sun',lamp,2,[[.098,-.259,.58],[.119,-.185,.89],[.139,.221],[.125,.266,.56]],14);
    for(const h of [-.249,.245])hoop('gold',[x,lamp[1],lamp[2]+h],2,.144,.018,16,5);
    for(let i=0;i<7;i++) {
      const a=i*TAU/7;
      pipe('aged',[x+.125*Math.cos(a),lamp[1]+.125*Math.sin(a),2.331],
        [x+.15*Math.cos(a),lamp[1]+.15*Math.sin(a),2.847],.012,5);
    }
    turn(parts,paint,lamp,2,[[.209,.232],[.215,.27],[.193,.304],[.102,.389],[.072,.463],[.015,.504]],18);
    hoop('brass',[x,2.821,2.861],2,.211,.014,18,5);
    ball('gold',[x,2.821,3.103],[.046,.066,.061],9,5);
    const post=BUTTON[0]*sign;
    panel('ink',[post,2.513,-.067],[.495,.491,.243],2,.123,.032);
    panel('brass',[post,2.517,.056],[.514,.479,.063],2,.126,.019);
    panel(paint,[post,2.507,.982],[.423,.286,1.989],2,.14,.04);
    const spring=city?2.483:2.178;
    const neck=2.004*sign;
    cap(paint,[neck,2.496,(1.853+spring)*.5],2,.109,spring-1.812,13);
    for(const level of [1.919,spring-.068])
      turn(parts,'brass',[neck,2.496,level],2,[[.112,-.056],[.144,-.031],[.144,.032],[.118,.062]],14);
    panel('aged',[post,2.55,.411],[.463,.371,.823],2,.134,.044);
    panel('gold',[post,2.646,1.36],[.477,.242,1.027],1,.211,.053,5);
    panel('ink',[post,2.766,1.36],[.43,.084,.957],1,.192,.029,5);
    if(sign<0) {
      panel(paint,[post,2.808,1.36],[.363,.009,.681],1,.128,.004);
      for(const top of BOTH)cap('gold',[post,2.818,1.357+top*.343],1,.023,.033,6);
    } else {
      panel('aged',[post,2.789,1.611],[.366,.057,.159],1,.044,.009);
      panel('ink',[post,2.815,1.611],[.333,.009,.116],1,.026,.003);
      turn(parts,'brass',[post,2.785,1.324],1,
        [[.147,-.007],[.147,.014],[.134,.035],[.119,.035],[.115,.007]],28);
      for(const side of BOTH)cap('silver',[post+side*.15,2.814,1.055],1,.014,.027,6);
    }
    for(const at of [.233,.648])cap('brass',[post,2.729,at],1,.036,.027,8);
  }
}

function canopy(parts,city) {
  const {pipe,cap,panel,cord,hoop}=parts,paint=sig(city);
  const spring=city?2.483:2.178;
  for(const side of BOTH) {
    // Hollow cast spandrels. The two patterns have a common outer seat.
    for(const [depth,colour,wire] of [[2.476,'ink',.093],[2.539,'brass',.049],[2.564,'gold',.019]]) {
      const bow=path(17,t=>{
        const a=t*Math.PI*.5;
        return [side*(.821+1.183*Math.cos(a)),depth,spring+(3.434-spring)*Math.sin(a)];
      });
      cord(colour,bow,wire,8);
    }
    for(let i=0;i<6;i++) {
      const a=.128+.19*i;
      const x=.821+1.18*Math.cos(a),h=spring+(3.434-spring)*Math.sin(a);
      if(city) {
        pipe(i%2?'brass':'aged',[side*x,2.496,h],[side*x,2.496,3.472],.033,6);
        cap('gold',[side*x,2.525,h+.047],1,.042,.072,8);
      } else {
        const centre=[side*1.803,2.52,3.251];
        pipe('brass',centre,[side*x,2.52,h],.024,6);
        if(i===0)for(const [style,radius,depth] of [['ink',.187,.112],['brass',.138,.151],['red',.089,.163]])
          cap(style,centre,1,radius,depth,20);
      }
    }
    panel('brass',[side*2.274,2.414,3.843],[.46,.239,.737],1,.147,.052);
    panel(paint,[side*2.274,2.547,3.843],[.359,.068,.617],1,.139,.027);
    for(const sign of BOTH)cap('gold',[side*2.274,2.586,3.843+sign*.181],1,.048,.037,8);
    for(const h of [3.435,4.228]) {
      pipe('gold',[0,2.532,h],[side*2.491,2.532,h],.044,8);
      pipe('aged',[0,2.412,h],[side*2.527,2.412,h],.122,8);
    }
    // The clock sits on a shallow curved copper hood, with a fan of
    // forged bars behind it. The edges sweep to the corner shoes.
    const arch=path(22,t=>[side*2.593*t,2.429,4.216+1.354*Math.cos(Math.PI*.5*t)]);
    cord('ink',arch,.115,8);
    cord('gold',arch.map(([x,y,h])=>[x,y+.095,h+.024]),.035,6);
    for(let i=0;i<8;i++) {
      const u=.157+i*.106;
      const x=2.593*u,h=4.216+1.354*Math.cos(Math.PI*.5*u);
      const base=city?x*.85:1.026*u;
      pipe(i%2?'brass':paint,[base*side,2.444,4.224],[side*x,2.444,h],i%2?.025:.039,6);
      if(city)cap('ice',[side*x,2.508,h-.036],1,.04,.061,8);
    }
  }
  panel('ink',[0,2.412,4.293],[5.489,.649,.115],2,.196,.031);
  panel('brass',[0,2.412,4.355],[5.478,.643,.064],2,.192,.027);
  const at=[0,2.476,DIAL[2]];
  turn(parts,paint,at,1,[[.474,-.256],[.588,-.17],[.593,-.073],[.565,.101],[.529,.177]],40);
  turn(parts,'gold',at,1,[[.55,.143],[.551,.174],[.534,.211],[.487,.213],[.471,.19],[.456,.19]],44);
  cap('ink',[0,2.645,DIAL[2]],1,.483,.071,44);
  hoop('brass',[0,2.678,DIAL[2]],1,.457,.021,44,6);
  for(let i=0;i<10;i++) {
    const a=TAU*i/10;
    cap('aged',[.512*Math.cos(a),2.694,DIAL[2]+.512*Math.sin(a)],1,.02,.034,6);
  }
}

function sill(parts,city,upper) {
  const {panel,pipe,cap}=parts;
  if(!upper) {
    // A matching route plate is already fitted at the upper station.
    panel('gold',[0,2.484,3.838],[4.177,.12,.739],1,.169,.038,5);
    panel(sig(city),[0,2.544,3.838],[4.096,.071,.674],1,.131,.023,5);
    for(const side of BOTH)for(let i=0;i<3;i++) {
      const x=side*(1.759+i*.085);
      pipe('brass',[x,2.584,3.683+i*.035],[x,2.584,3.993-i*.035],.022,7);
    }
  }
  // The brass edge and non-slip comb stop at the moving cabin's sill.
  panel('ink',[0,2.344,-.025],[3.568,.551,.055],2,.063,.019);
  if(!upper)panel('aged',[0,2.344,-.138],[3.58,.565,.221],2,.059,.029);
  else {
    panel('ink',[0,2.252,-.664],[3.715,.257,1.213],1,.16,.041);
    for(const edge of BOTH)panel('brass',[edge*1.681,2.252,-.647],[.138,.29,1.211],2,.048,.017);
  }
  for(const z of [2.087,2.192,2.303,2.595])
    pipe('brass',[-1.788,z,.003],[1.788,z,.003],.013,6);
  for(const side of BOTH)for(let i=0;i<11;i++) {
    const x=side*(.134+.153*i);
    for(const sign of BOTH)pipe('steel',[x+sign*.064,2.384,.004],[x,2.49,.004],.013,5);
    cap('aged',[x,2.136,.002],2,.023,.011,6);
  }
}

function guard(world,parent,base) {
  const parts=workshop(world);
  const {pipe,panel,cap,hoop}=parts;
  for(const h of [.106,.884,1.075]) {
    panel(h===.884?'brass':'jade',[0,0,h],[BARRIER.width,.095,.084],2,.038,.014);
  }
  for(const side of BOTH) {
    for(let i=0;i<7;i++) {
      const x=(.377+i*.221)*side;
      pipe('steel',[x,0,.092],[x,0,1.054],.031,7);
      cap('brass',[x,0,.85],2,.046,.129,9);
      if(i<6) {
        pipe('aged',[x,0,.24],[x+side*.221,0,.831],.019,5);
        pipe('aged',[x,0,.831],[x+side*.221,0,.24],.019,5);
      }
    }
    for(const h of [.295,.588,.947])cap('gold',[1.729*side,0,h],1,.037,.099,7);
    pipe('lamp',[side*.379,.051,1.07],[side*1.652,.051,1.07],.012,6);
  }
  panel('ink',[0,0,.568],[.778,.118,1.032],1,.271,.033,4);
  panel('brass',[0,.058,.568],[.715,.038,.973],1,.244,.013,4);
  panel('red',[0,.079,.568],[.652,.023,.91],1,.233,.007,4);
  hoop('ivory',[0,.102,.587],1,.213,.026,24,6);
  pipe('ivory',[-.124,.105,.587],[.124,.105,.587],.025,7);
  const door=model(parts,'upper landing guard',parent);
  const [body]=blocks(world,'HoistGuard',[[0,0,0,0,1,1,1,0,0]],'HWLandingGuard');
  const matrix=new Matrix4();
  // A pre-existing save or a map entry can start on the hoist side of
  // the gate. Release that traveller until they reach the safe platform.
  let release=false;
  let previous;
  return distance=>{
    const {pos}=world.actor;
    const south=pos.z-base.z;
    const beside=!world.events.vehicle&&Math.abs(pos.x-base.x)<BARRIER.width*.5+.29&&Math.abs(pos.y-base.y)<.65;
    release=beside&&south>-2.1&&south<BARRIER.south+(release?.44:.37);
    const open=release?1:1-smooth(distance,OPEN,SHUT);
    if(open===previous)return;
    previous=open;
    const dy=-open*BARRIER.travel;
    door.visible=open<1;
    door.position.set(0,dy,BARRIER.south);
    body.enabled=door.visible;
    if(body.enabled) {
      matrix.makeScale(BARRIER.width,BARRIER.height,.149);
      matrix.setPosition(base.x,base.y+dy+BARRIER.height*.5,base.z+BARRIER.south);
      world.scenery.contact.update(body,matrix);
    }
  };
}

export function landings(world,root,index,rise,plates) {
  const city=index===1;
  const bridge=workshop(world);
  piers(bridge,city);canopy(bridge,city);
  const levels=[],moving=[];
  let frame,pointer;
  const hand=workshop(world);
  hand.pipe('red',[0,0,-.117],[0,0,.35],.033,8,.009);
  hand.cap('ink',[0,.014,0],1,.066,.051,16);
  hand.cap('gold',[0,.046,0],1,.042,.036,12);
  let barrier;
  for(const upper of [false,true]) {
    const floor=new Group();
    floor.position.y=upper?rise:0;
    root.add(floor);
    const altitude=root.position.y+floor.position.y;
    const fascia=new Group();
    floor.add(fascia);
    levels.push({floor,altitude,fascia});
    if(!upper) {
      frame=model(bridge,'cast iron portico',floor);
      pointer=model(hand,'position indicator',fascia);
    } else {
      floor.add(frame.clone());
      fascia.add(pointer.clone());
      barrier=guard(world,floor,root.position.clone().setY(altitude));
    }
    const fittings=workshop(world);
    sill(fittings,city,upper);
    model(fittings,upper?'platform comb plate':'street enamels',floor);
    const drum=plates(fascia,city,upper);
    const indicator=floor.getObjectByName(ID+'position indicator');
    indicator.position.set(DIAL[0],DIAL[2],DIAL[1]);
    moving.push({indicator,flag:annunciator(world,fascia,upper,drum)});
    const solids=[];
    const {x,z}=root.position;
    for(const side of BOTH) {
      solids.push([x+side*2.306,z+2.422,altitude+1.676,0,.593,.624,3.505,0,0],
        [x+side*BUTTON[0],z+2.592,altitude+.983,0,.466,.482,2.012,0,0]);
    }
    solids.push([x,z+2.462,altitude+4.803,0,1.145,.516,1.153,0,0]);
    if(!upper)solids.push([x,z+2.344,altitude-.122,0,3.58,.565,.25,0,0]);
    else solids.push([x,z+2.252,altitude-.625,0,3.715,.257,1.25,0,0]);
    blocks(world,'HoistEntrance',solids);
  }
  let previousHeight;
  return (height,eye)=>{
    for(const {floor,altitude,fascia} of levels) {
      floor.visible=Math.abs(eye.y-altitude-2.4)<37;
      fascia.visible=eye.z>root.position.z+2.39;
    }
    barrier(root.position.y+rise-height);
    if(previousHeight===height)return;
    previousHeight=height;
    const progress=(height-root.position.y)/rise;
    for(const {indicator,flag} of moving) {
      flag(progress);
      indicator.rotation.z=mix(73,-73,progress)*DEG;
    }
  };
}
