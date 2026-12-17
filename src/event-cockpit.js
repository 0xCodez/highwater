import {Euler,Group,Vector3} from 'three';
import {clamp,DEG,mix,palette,smooth,TAU} from './field.js';
import {BOTH,cutDisplay,path,pivot,printShop,workshop} from './event-workshop.js';

const TAIL=-1.843,SPAN=.761,FLOOR=1.18,PILOT=.562;
const HOME=new Vector3(512.5,12.64,-128.25);
const dialNames=['AIRSPEED','ALTITUDE','CLIMB','N1  PORT','N1  STBD','GYRO','VOLTS','TEMP'];
const FACTORS=[20,2,1,10,10,30,4,20];

// Open the existing canopy where opaque nose panels covered the glazing.
// Retain the rubber gasket, exterior mullions, wing and passenger shell.
function retire(x,y,z,slot) {
  const side=Math.abs(y);
  if(x>3.338&&x<5.119&&z>1.191&&z<2.911&&side<1.101)return true;
  if(x> -2.26&&x<.837&&z>1.211&&z<2.862&&side>.617&&side<1.461)
    return slot!=='Glass';
  if(x<3.775||x>6.51)return false;
  if(slot==='Glass')return true;
  if(slot!=='Metal'&&slot!=='Cloth'||x<3.928||x>6.412)return false;
  return Math.atan2(side,z-(2.493-.104*(x-3.8)))/DEG<123.9;
}
const SECTIONS=[[3.542,1.698,.642,4.407],[4.317,1.574,.768,4.168],
  [5.178,1.302,.976,3.826],[5.872,1.016,1.243,3.369],[6.412,.634,1.591,2.843],
  [6.641,.318,1.834,2.522]];
function skin(x,deg,margin=0) {
  let index=0;
  while(index+2<SECTIONS.length&&SECTIONS[index+1][0]<x)index++;
  const a=SECTIONS[index],b=SECTIONS[index+1];
  const t=(x-a[0])/(b[0]-a[0]);
  const width=mix(a[1],b[1],t),sole=mix(a[2],b[2],t),top=mix(a[3],b[3],t);
  const alpha=deg*DEG;
  return [x,(width+margin)*Math.sin(alpha),(top+sole)*.5+((top-sole)*.5+margin)*Math.cos(alpha)];
}
function canopy(parts) {
  const {surface,cord,pipe}=parts;
  for(const side of BOTH) {
    const screen=(u,v)=>{
      const x=mix(3.914,6.416,u);
      return [x,side*mix(0,73-13*smooth(x,5.52,6.406),v)];
    };
    const cheek=(u,v)=>{
      const x=mix(3.914,6.416,u);
      return [x,side*mix(73-13*smooth(x,5.52,6.406),125,v)];
    };
    for(const shape of [screen,cheek]) {
      surface('tint',18,10,(u,v)=>{
        const [x,theta]=shape(u,v);
        const point=skin(x,theta,.036);
        return [point,[.42*u,Math.sin(theta*DEG),Math.cos(theta*DEG)],u*2.1,v*1.41];
      });
      for(const fixed of [0,1])for(const edge of [t=>shape(t,fixed),t=>shape(fixed,t)]) {
        cord('ink',path(16,t=>skin(...edge(t),-.025)),.064,7);
        cord('brass',path(16,t=>skin(...edge(t),.032)),.013,5);
      }
    }
    const rib=(t,offset)=>skin(4.689+.073*Math.sin(t*Math.PI),side*t*73,offset);
    cord('jade',path(18,t=>rib(t,-.044)),.044);
    cord('silver',path(18,t=>rib(t,-.087)),.007,5);
    parts.ball('ink',rib(1,-.028),[.069,.08,.075]);
    cord('ink',path(12,t=>skin(4.607+.286*t,side*(73+t*52),-.013)),.052,7);
    const wiper=[skin(5.714,side*72,-.024),skin(5.814,side*34,-.09),skin(5.843,side*19,-.081)];
    parts.ball('steel',wiper[0],[.041,.031,.048],8,5);
    cord('ink',wiper,.01,5);
    pipe('dark',wiper[2],skin(5.625,side*14,-.081),.021,6);
  }
  // Cover the joint to the unmodified nose light fairing.
  cord('ink',path(32,t=>skin(6.42,(t-.5)*242,-.04)),.111,7);
  cord('gold',path(32,t=>skin(6.462,(t-.5)*243,.058)),.019,5);
  cord('ink',path(28,t=>skin(3.87+t*2.559,0,-.083)),.043);
  cord('silver',path(28,t=>skin(3.87+t*2.559,0,-.121)),.008);
}
function seat(world,parent) {
  const {panel,pipe,cord,cap,ball,build}=workshop(world);
  // Suspended shell and widening hydraulic post.
  cap('ink',[0,0,.046],2,.234,.06,16);
  pipe('steel',[0,0,.053],[0,0,.23],.112,11,.09);
  cap('silver',[0,0,.241],2,.068,.184,10);
  panel('ink',[0,0,.354],[.624,.631,.111],2,.091,.021,3);
  panel('leather',[.036,0,.469],[.669,.683,.173],2,.128,.053,4);
  panel('suede',[.071,0,.54],[.533,.486,.064],2,.093,.027,3);
  panel('ink',[-.302,0,.928],[.119,.688,1.117],0,.097,.041,4);
  panel('leather',[-.228,0,.961],[.139,.672,1.053],0,.131,.047,4);
  for(let row=0;row<5;row++)panel('suede',[-.151,0,.676+.135*row],[.089,.513,.139],0,.052,.03,2);
  for(const side of BOTH) {
    const at=(x,y,z)=>[x,y*side,z];
    ball('leather',at(-.171,.261,.976),[.091,.104,.394],10,8);
    panel('gold',at(-.281,.286,1.344),[.106,.073,.226],1,.038,.013);
    pipe('silver',at(-.259,.174,1.302),at(-.259,.174,1.594),.021);
    pipe('steel',at(-.271,.346,.641),at(.176,.346,.815),.028);
    panel('strap',at(-.018,.346,.838),[.531,.085,.092],2,.041,.021);
    cap('brass',at(-.296,.352,.722),1,.046,.036);
    cap('steel',at(-.296,.379,.722),1,.024,.017,6);
    // A pair of webbing straps passes through the shell near the shoulder.
    const route=(t,inset)=>at(-.388-.014*Math.sin(t*Math.PI),
      mix(.188,.036,t)+inset,.686+.609*(1-t)+.046*Math.sin(t*Math.PI));
    for(const edge of [-.012,.012])
      cord('strap',path(10,t=>route(t,edge)),.018,5);
    for(const edge of [-.026,.026])
      cord('tan',path(10,t=>{const p=route(t,edge);p[0]-=.017;return p}),.0026,4);
    panel('silver',at(-.384,.196,1.304),[.061,.088,.046],0,.011,.007);
    panel('brass',at(-.395,.044,.716),[.039,.073,.076],0,.013,.006);
    for(let j=0;j<4;j++)cap('gold',at(-.365,.263,.67+.205*j),0,.013,.013,7);
    cord('tan',path(15,t=>at(-.318,.323,.556+t*.78)),.006,5);
  }
  panel('ink',[-.398,0,.927],[.055,.391,.197],0,.043,.022);
  panel('dark',[-.435,0,.927],[.027,.316,.149],0,.025,.009);
  for(let i=0;i<7;i++)pipe('steel',[-.449,-.113+i*.038,.891],[-.449,-.115+i*.038,.962],.007,5);
  pipe('silver',[-.429,-.204,.838],[-.429,.204,.838],.014);
  panel('strap',[-.27,0,1.488],[.233,.542,.313],0,.112,.041,5);
  panel('tan',[-.209,0,1.509],[.192,.527,.272],0,.104,.052,5);
  panel('suede',[-.132,0,1.493],[.087,.44,.216],0,.095,.032,4);
  panel('brass',[-.392,0,1.485],[.017,.169,.049],0,.012,.005);
  const seats=build('Aircraft · stitched flight seats',parent,10);
  let count=0;
  for(const side of BOTH) {
    pivot(seats,count++,[3.885,side*PILOT,FLOOR],2,0);
    for(let i=0;i<4;i++)pivot(seats,count++,[TAIL+SPAN*i,side*.993,FLOOR],2,-side*Math.PI/2);
  }
}

function paintDials(art) {
  const {pen}=art;
  for(let i=0;i<8;i++) {
    const left=(i%4)*256+128,top=Math.floor(i/4)*256+128;
    pen.save();
    pen.translate(left,top);
    const colour=pen.createRadialGradient(0,-89,3,0,-81,211);
    colour.addColorStop(0,palette.smoked);colour.addColorStop(.59,palette.pupil);
    colour.addColorStop(1,palette.undershirt);
    pen.fillStyle=colour;pen.beginPath();pen.arc(0,0,126,0,TAU);pen.fill();
    pen.strokeStyle=palette.silver;pen.lineWidth=2;
    pen.beginPath();pen.arc(0,0,118,0,TAU);pen.stroke();
    pen.strokeStyle=palette.poppy;pen.lineWidth=7;
    pen.beginPath();pen.arc(0,0,108,-.39,.761);pen.stroke();
    pen.textAlign='center';pen.textBaseline='middle';pen.lineWidth=3;
    for(let j=0;j<=50;j++) {
      const angle=(-225+270*j/50)*DEG;
      const start=j%5===0?85:96;
      const x=Math.cos(angle),y=Math.sin(angle);
      pen.strokeStyle=j>41?palette.worklight:palette.glint;
      pen.beginPath();pen.moveTo(x*start,y*start);pen.lineTo(x*106,y*106);pen.stroke();
      if(j%5===0) {
        pen.fillStyle=palette.glint;pen.font='bold 16px sans-serif';
        pen.fillText(String(j/5*FACTORS[i]),x*70,y*70);
      }
    }
    pen.fillStyle=palette.inlay;pen.font='bold 18px sans-serif';
    pen.fillText(dialNames[i],0,37);
    pen.fillStyle=palette.silver;pen.font='bold 13px monospace';
    pen.fillText('HW  '+(12+i),0,58);
    pen.restore();
  }
}
// The glass sits above the painted scale. The raised hands can therefore
// cast a crisp silhouette over graduations without a per-frame canvas copy.
function panelArt() {
  const art=printShop(1024,768);
  paintDials(art);
  const {pen}=art;
  pen.textBaseline='middle';pen.textAlign='center';
  pen.fillStyle=palette.inlay;pen.font='600 35px sans-serif';
  pen.fillText('K E S T R E L    /    0 7',244,545);
  pen.fillStyle=palette.quartz;pen.font='600 26px monospace';
  pen.fillText('PORT    LIFT    STBD',245,599);
  pen.fillText('FUEL     N1     TRIM     AUX',245,644);
  pen.fillText('HEAT   AUTO   PUMP    NAV    COM',245,692);
  pen.fillStyle=palette.noon;pen.font='bold 33px sans-serif';pen.fillText('C A B I N',245,744);
  // Weather radar on a phosphor CRT, etched range lines and return pips.
  pen.save();pen.translate(758,635);
  const base=pen.createRadialGradient(0,0,18,0,0,238);
  base.addColorStop(0,palette.lake);base.addColorStop(.75,palette.iris);base.addColorStop(1,palette.pupil);
  pen.fillStyle=base;pen.fillRect(-242,-123,484,248);
  pen.strokeStyle=palette.inlet;
  for(let i=-8;i<=8;i++) {
    pen.beginPath();pen.moveTo(i*32,-116);pen.lineTo(i*32,116);pen.stroke();
    pen.beginPath();pen.moveTo(-241,i*32);pen.lineTo(241,i*32);pen.stroke();
  }
  pen.strokeStyle=palette.enamel;
  for(let i=1;i<=4;i++) {
    pen.beginPath();pen.arc(0,0,i*28,0,TAU);pen.stroke();
  }
  pen.lineWidth=2;pen.strokeStyle=palette.silver;pen.setLineDash([5,7]);
  pen.beginPath();pen.moveTo(-156,97);pen.lineTo(42,-23);pen.lineTo(81,-91);pen.lineTo(126,-119);pen.stroke();
  pen.setLineDash([]);pen.strokeStyle=palette.inlay;pen.lineWidth=5;
  pen.beginPath();pen.moveTo(-21,9);pen.lineTo(0,-10);pen.lineTo(21,9);pen.stroke();
  pen.fillStyle=palette.glint;pen.font='bold 19px monospace';
  for(const [x,y,label] of [[-128,80,'01'],[42,-24,'02'],[81,-91,'03']]) {
    pen.fillRect(x-4,y-4,8,8);pen.fillText(label,x+19,y+3);
  }
  pen.fillText('NAV  1',-183,-97);pen.fillText('AUTO',193,97);pen.fillText('2 KM',-184,-63);
  pen.restore();
  return art;
}
function consoleTrim(parts,art) {
  const {panel,pipe,cap,cord,ball}=parts;
  panel('ink',[4.816,0,2.328],[.421,2.214,.891],0,.193,.068,6);
  panel('steel',[4.616,0,2.341],[.088,2.123,.822],0,.146,.029,6);
  panel('strap',[4.742,0,2.785],[.533,2.246,.106],2,.163,.035,5);
  cord('tan',path(28,t=>[4.472+.078*Math.abs(2*t-1)**14,(t-.5)*2.112,2.797]),.006);
  panel('ink',[4.565,0,2.269],[.155,.401,.698],0,.069,.027);
  panel('brass',[4.486,0,2.416],[.048,.379,.244],0,.038,.018);
  panel('ink',[4.452,0,2.415],[.032,.363,.224],0,.029,.014);
  art.mark([4.433,0,2.419],[0,.332,0],[0,0,.18],[516,512,484,246]);
  art.mark([4.474,0,2.63],[0,.322,0],[0,0,.046],[0,513,482,60]);
  art.mark([4.471,0,2.139],[0,.328,0],[0,0,.045],[0,667,482,49]);
  for(let i=0;i<5;i++) {
    const y=(i-2)*.0636;
    cap(i===3?'stop':'live',[4.48,y,2.182],0,.011,.041);
    cap('steel',[4.477,y,2.077],0,.024,.043);
    pipe('silver',[4.451,y,2.079],[4.411,y,2.081+(i%2?-.023:.018)],.006,7,.01);
  }
  // Twin throttle handles pivot from an angled pedestal between the seats.
  panel('ink',[4.127,0,1.608],[.871,.321,.776],1,.132,.038);
  panel('steel',[4.128,0,1.997],[.813,.291,.048],2,.042,.015);
  for(const side of BOTH) {
    const at=(x,y,z)=>[x,side*y,z];
    panel('ink',at(4.176,.061,2.018),[.327,.044,.023],2,.021,.005);
    pipe('silver',at(4.232,.061,2.012),at(4.115,.061,2.193),.013,7,.021);
    cap('leather',at(4.104,.058,2.201),1,.039,.098,13);
    cap('gold',at(4.104,.104,2.201),1,.032,.017,11);
    panel('steel',at(4.785,.849,1.602),[.417,.237,.613],1,.065,.021);
    const y=PILOT*side;
    panel('jade',[4.57,y,2.323],[.057,.747,.741],0,.106,.016,5);
    for(const sign of BOTH) {
      for(const high of BOTH)cap('silver',[4.539,y+.323*sign,2.34+high*.287],0,.011,.018,6);
      const foot=y+sign*.151;
      pipe('steel',[4.483,foot,1.255],[4.719,foot,1.597],.029);
      panel('ink',[4.69,foot,1.539],[.063,.243,.215],0,.049,.019);
      for(let i=0;i<4;i++)pipe('silver',[4.655,foot-.079,1.492+i*.034],[4.655,foot+.079,1.492+i*.034],.005,5);
    }
    const hudX=4.527;
    art.mark([hudX,y,2.567],[0,.474,0],[0,0,.036],[0,621,476,45]);
    for(let i=0;i<6;i++) {
      const pin=y+(i-2.5)*.09;
      cap('ink',[hudX,pin,2.62],0,.026,.024,10);
      ball(['stop','ice','live','ink','lamp','live'][i],[4.509,pin,2.62],[.012,.017,.017],8,4);
      cap('steel',[hudX,pin,2.021],0,.027,.042,9);
      cap(i%3?'ink':'red',[4.499,pin,2.021],0,.022,.045,12);
      pipe('silver',[4.472,pin,2.021],[4.472,pin+.006,2.038],.0026,4);
    }
    // Forked control column, two universal joints and a leather bellows.
    cap('ink',[4.33,y,1.23],2,.137,.072,12);
    pipe('steel',[4.33,y,1.241],[4.24,y,2.061],.053,9,.039);
    for(let i=0;i<6;i++)cap('strap',[4.33-.004*i,y,1.274+.033*i],2,.124-.011*i,.026);
    cap('brass',[4.249,y,2.049],1,.046,.111);
    pipe('silver',[4.249,y,2.049],[4.218,y,2.111],.028);
    cap('ink',[4.255,y,2.112],0,.06,.154,12);
  }
}
function dashboard(world,parent,parts) {
  const art=panelArt();
  const dials=[];
  consoleTrim(parts,art);
  for(const side of BOTH)for(let row=0;row<2;row++)for(let col=0;col<3;col++) {
    const index=(side===1?[6,7,5,0,1,2]:[3,4,5,0,1,2])[row*3+col];
    const y=side*PILOT+.227*(col-1),z=2.197+.238*row;
    parts.cap('ink',[4.526,y,z],0,.11,.055,24);
    parts.hoop('brass',[4.499,y,z],0,.1,.009,24);
    parts.hoop('silver',[4.493,y,z],0,.093,.003,22,4);
    art.mark([4.49,y,z],[0,.184,0],[0,0,.184],[index%4*256,Math.floor(index/4)*256,256,256]);
    dials.push([[4.485,y,z],index]);
  }
  art.mount('Aircraft · scale faces',parent);
  const hand=workshop(world);
  hand.pipe('ivory',[0,0,-.024],[0,0,.068],.0052,5,.003);
  hand.pipe('stop',[0,0,.063],[0,0,.081],.0037,5,.0011);
  hand.cap('gold',[-.007,0,0],0,.011,.013,10);
  const needles=hand.build('Aircraft · live needles',parent,dials.length);
  const column=workshop(world);
  column.panel('blued',[0,0,0],[.052,.353,.047],0,.023,.011);
  column.cap('ink',[-.02,0,0],0,.041,.037,14);
  column.cap('brass',[-.043,0,0],0,.029,.019,16);
  column.cap('jade',[-.055,0,0],0,.019,.01,6);
  for(const side of BOTH) {
    const at=(x,y,z)=>[x,y*side,z];
    const rail=[at(0,.133,0),at(-.013,.189,-.005),at(-.027,.222,.011),at(-.037,.232,.038),at(-.044,.232,.177)];
    column.cord('silver',rail,.019,8);
    column.pipe('strap',at(-.045,.232,.031),at(-.049,.232,.181),.028,10,.023);
    column.cap('brass',at(-.046,.232,.05),2,.029,.015,10);
    column.cap('steel',at(-.049,.232,.182),2,.024,.017,10);
    column.cap('signal',at(-.049,.232,.194),2,.013,.014,8);
  }
  const yokes=column.build('Aircraft · bank controls',parent,2);
  const angles=new Euler(0,0,0,'YZX');
  const gauges=new Float32Array(8);
  return (cabin,t)=>{
    angles.setFromRotationMatrix(cabin.body);
    const rpm=cabin.rate;
    const altitude=clamp((cabin.body.elements[13]-HOME.y)/119);
    gauges[0]=rpm*clamp(.23+.44*altitude-cabin.tilt*.33);
    gauges[1]=altitude;
    gauges[2]=.5+angles.z;
    gauges[3]=rpm*(.76+.021*Math.sin(t*1.82));
    gauges[4]=rpm*(.76+.019*Math.cos(t*1.83));
    gauges[5]=.5+angles.x*.442;
    gauges[6]=.34+rpm*.31;
    gauges[7]=.11+rpm*.54;
    for(let i=0;i<dials.length;i++) {
      const [center,index]=dials[i];
      const value=clamp(gauges[index]+rpm*.003*Math.sin(t*23+i*.37));
      pivot(needles,i,center,0,(value-.5)*270*DEG);
    }
    for(let i=0;i<2;i++)pivot(yokes,i,[4.218,BOTH[i]*PILOT,2.112],0,angles.x*1.291);
  };
}
export function cockpit(world) {
  const root=new Group(),bridge=new Group();
  root.matrixAutoUpdate=false;root.visible=false;
  root.add(bridge);world.scene.add(root);
  const shell=workshop(world);
  canopy(shell);
  const glazing=shell.build('Aircraft · laminated canopy',root);
  const escort=glazing.clone();
  escort.matrixAutoUpdate=false;
  world.scene.add(escort);
  const trim=workshop(world);
  seat(world,bridge);
  const move=dashboard(world,bridge,trim);
  trim.build('Aircraft · console and throttles',bridge);
  cutDisplay(world,'KestrelAirframe',retire);
  const patrolSeat=new Vector3();
  return (cabin,t,aboard,patrol)=>{
    patrolSeat.setFromMatrixPosition(patrol.body);
    escort.visible=patrolSeat.distanceToSquared(world.actor.pos)<238**2;
    if(escort.visible) {
      escort.matrix.copy(patrol.body);
      escort.matrixWorldNeedsUpdate=true;
    }
    const distance=aboard?0:world.actor.pos.distanceTo(HOME);
    root.visible=distance<238;
    if(!root.visible)return;
    root.matrix.copy(cabin.body);
    root.matrixWorldNeedsUpdate=true;
    bridge.visible=distance<53;
    if(bridge.visible)move(cabin,t);
  };
}
