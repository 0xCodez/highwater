import {Group,Matrix4,Quaternion,Vector3} from 'three';
import {TOKENS} from './runtime/tokens.js';
import {clamp,DEG,mix,palette,smooth,TAU} from './field.js';
import {BOTH,path,pivot,printShop,vehicleContact,workshop} from './event-workshop.js';
import {frame} from './event-motion.js';
import {lifeRing,PIER} from './marine-pier.js';
import {DRIVE} from './marine-navigation.js';

export const HELM={seat:.208,root:-.282,eye:1.373,axle:.718,height:.969,tilt:.264,radius:.211,lock:.802};
const STERN=-2.79,STEM=3.077,COAMING=1.18;
const FRAMES=40;
const profile=[
  // Station, half beam, sheer, chine as a fraction of beam, keel.
  [STERN,.847,.686,.924,-.304],[-2.43,.936,.669,.953,-.351],
  [-1.63,1.037,.639,.965,-.393],[-.76,1.097,.626,.956,-.424],
  [.13,1.101,.643,.913,-.427],[.91,1.046,.716,.873,-.413],
  [1.57,.916,.805,.796,-.345],[2.19,.652,.879,.703,-.211],
  [2.69,.336,.958,.587,.026],[STEM,.017,1.014,.427,.427]
];

// Cubic Hermite interpolation through the shipwright's stations. The keel
// rises before the stem, while the stern carries its beam to the transom.
function loft(x,key) {
  let i=1;
  while(i<profile.length-1&&x>profile[i][0])i++;
  const a=profile[Math.max(0,i-2)],b=profile[i-1],c=profile[i],d=profile[Math.min(i+1,profile.length-1)];
  const span=c[0]-b[0],t=clamp((x-b[0])/span);
  const left=(c[key]-a[key])/(c[0]-a[0]),right=(d[key]-b[key])/(d[0]-b[0]);
  return mix(b[key],c[key],smooth(t))+span*t*(1-t)*((1-t)*left-t*right);
}
const beam=x=>loft(x,1),sheer=x=>loft(x,2);
const chine=x=>loft(x,1)*loft(x,3);
const base=x=>Math.max(-.114,loft(x,4)+.134);
const rim=(x,side,offset=0,height=0)=>[x,side*(beam(x)+offset),sheer(x)+height];
const along=(i,lo=STERN,hi=STEM)=>mix(lo,hi,i);
function hull(parts) {
  const {surface,cord,pipe,panel,box,cap}=parts;
  for(const side of BOTH) {
    const finish=(key,lo,hi,strength)=>{
      surface(key,FRAMES,2,(u,v)=>{
        const x=along(u),level=mix(lo,hi,v);
        const bow=1-smooth(x,2.03,STEM);
        const width=mix(chine(x),beam(x),level)+.037*Math.sin(Math.PI*level)*bow;
        const slope=(beam(x+.01)-beam(x-.01))/.02;
        return [[x,width*side,mix(base(x),sheer(x),level)],[-slope,side,-.22+.25*level],
          x*.57,level*.421,strength*(.81+.19*level)];
      });
    };
    surface('red',FRAMES,4,(u,v)=>{
      const x=along(u);
      return [[x,side*chine(x)*v,mix(loft(x,4),base(x),Math.pow(v,1.49))],
        [smooth(x,1.23,STEM),side*v*.47,-1],u*2.6,v,.84];
    });
    finish('red',0,.209,.974);
    finish('ivory',.209,.253,1);
    finish('ocean',.253,.744,1.032);
    finish('gold',.744,.767,1.129);
    finish('ivory',.767,.977,.981);
    finish('walnut',.977,1,1);
    // Inner ceiling, cap rail, half-round rubbing strake and deck shelf.
    surface('walnut',26,3,(u,v)=>{
      const x=along(u,STERN,COAMING+.15),w=beam(x)-.077;
      return [[x,side*w*(.82+.18*v),mix(.077,sheer(x),v)],[0,-side,.16],x*.52,v*.36,.77+.22*v];
    });
    surface('oak',FRAMES,2,(u,v)=>{
      const x=along(u),width=Math.max(.002,beam(x)-v*.156);
      return [[x,side*width,sheer(x)+.023],[0,0,1],u*2.98,v*.14,1.189];
    });
    cord('walnut',path(FRAMES,t=>rim(along(t),side,0,.007)),.042,8);
    cord('silver',path(FRAMES,t=>rim(along(t),side,.034,.007)),.014,6);
    cord('gold',path(25,t=>rim(along(t,STERN,1.42),side,-.157,.03)),.012);
    cord('walnut',path(25,t=>rim(along(t,STERN,1.42),side,-.127,-.04)),.071,7);
    for(let n=0;n<21;n++) {
      const x=along((n+.4)/21,STERN,2.49);
      cap('brass',rim(x,side,-.062,.03),2,.012,.013,6);
    }
    for(let j=0;j<11;j++){
      const x=-2.18+j*.312;
      pipe('oak',[x,side*(beam(x)-.19),.106],rim(x,side,-.094,-.05),.033,6);
      cap('gold',rim(x,side,-.123,-.106),1,.017,.099,6);
    }
    // Fastenings and two pairs of cream canvas fenders on seized pendants.
    for(const x of [-1.977,1.482]) {
      const p=(offset,h)=>rim(x,side,offset,h);
      cord('linen',[p(-.106,.039),p(.063,.047),p(.113,-.122)],.011);
      const fender=(d)=>p(.102,d);
      pipe('linen',fender(-.101),fender(-.417),.081,11,.084);
      for(const h of [-.104,-.414]){
        parts.ball('ivory',fender(h),[.08,.081,.089],10,5);
        cap('jade',fender(h),2,.083,.041,11);
      }
      cap('brass',fender(-.056),2,.033,.089);
    }
  }
  // Broad framed transom, varnished slats, underwater rudder and wet exhausts.
  parts.surface('walnut',4,5,(u,v)=>[
    [STERN-.004,(u-.5)*mix(chine(STERN),beam(STERN),v)*2,mix(-.203,sheer(STERN),v)],
    [-1,0,0],u*1.148,v*.55,1.03]);
  for(let j=0;j<5;j++)box('oak',[STERN-.017,0,.096+j*.126],[.037,1.618+j*.013,.12]);
  for(const side of BOTH) {
    pipe('brass',[STERN-.023,side*.809,.043],[STERN-.023,side*.842,.691],.023,7);
    cap('silver',[STERN-.046,side*.511,.136],0,.066,.074,14);
    cap('ink',[STERN-.085,side*.511,.136],0,.047,.008,14);
  }
  pipe('walnut',[STERN,-.847,.687],[STERN,.847,.687],.041);
  pipe('gold',[STERN-.039,-.848,.687],[STERN-.039,.848,.687],.011);
  pipe('brass',[STEM-.07,0,.361],[STEM,0,1.018],.025);
  // Slatted bilge boards and padded aft thwart. The pilot sits on a
  // suspended leather seat, with the knees clear of the instrument shelf.
  box('ink',[-.483,0,.121],[3.63,1.549,.065]);
  for(let j=-7;j<=7;j++){
    const length=3.827-.454*Math.pow(Math.abs(j)/7,3);
    box('oak',[-.487,j*.118,.151],[length,.112,.038]);
  }
  panel('walnut',[-2.374,0,.371],[.792,1.677,.554],2,.071,.019,2);
  panel('leather',[-2.255,0,.647],[.601,1.656,.109],2,.062,.022,3);
  panel('padding',[-2.559,0,.784],[.132,1.651,.439],0,.063,.027,3);
  for(const side of BOTH) {
    const z=side*.821;
    pipe('brass',[-2.578,z,.663],[-2.578,z,.988],.023);
    pipe('gold',[-2.58,z,.988],[-2.258,z,.643],.017);
    for(let i=0;i<7;i++)box('blued',[-1.97,side*(.213+.081*i),.391],[.04,.047,.23]);
  }
  pipe('linen',[-2.555,-.789,1.001],[-2.555,.789,1.001],.011);
  for(let j=-4;j<=4;j++)pipe('jade',[-2.486,j*.173,.714],[-2.486,j*.173,.945],.006,5);
  // The stern carries an orange cork ring with a hand line.
  lifeRing(parts,[STERN-.095,.472,.436],0,.183);
}

function bow(parts) {
  const {cord,surface,pipe,cap,ball}=parts;
  // Crown the foredeck, following the sheer exactly, and taper the teak
  // pay seams individually at the bow instead of scaling a flat rectangle.
  const wood=(x,z)=>sheer(x)+.031+.093*(1-smooth(x,1.33,STEM))*(1-(z/beam(x))**2);
  const width=.112;
  surface('oak',26,16,(u,v)=>{
    const x=along(u,COAMING),z=(v*2-1)*beam(x);
    return [[x,z,wood(x,z)],[-.088,.177*z,1],x*.71,z*.77,1.21];
  });
  for(let i=-8;i<=8;i++){
    const z=i*width;
    let end=STEM;
    while(beam(end)<Math.abs(z)+.037&&end>COAMING)end-=.025;
    if(end<=COAMING)continue;
    cord('linen',path(17,t=>{
      const x=mix(COAMING,end,t);
      return [x,z,wood(x,z)+.003];
    }),.005,4);
  }
  for(const side of BOTH) {
    const rail=t=>rim(along(t,1.49,2.72),side,-.087,.173);
    cord('silver',path(14,rail),.015,7);
    for(const t of [0,.51,1]){
      const [x,z,y]=rail(t);
      pipe('silver',[x,z,sheer(x)+.031],[x,z,y],.014);
      cap('brass',[x,z,sheer(x)+.068],2,.031,.042);
    }
    const x=1.803;
    const lamp=h=>rim(x,side,-.063,h);
    cap('brass',lamp(.084),2,.059,.063);
    ball(side===1?'live':'stop',lamp(.13),[.048,.046,.044]);
    cap('gold',lamp(.163),2,.046,.009);
    for(const station of [-2.538,1.474]) {
      const at=(dx,h)=>rim(station+dx,side,-.089,h);
      for(const dx of [-.049,.049])pipe('silver',at(dx,.024),at(dx,.102),.015);
      pipe('brass',at(-.128,.105),at(.128,.105),.023,9);
    }
  }
  cap('gold',[2.688,0,1.014],2,.072,.131,12);
  pipe('brass',[2.675,-.14,1.094],[2.675,.14,1.094],.023);
  const coils=path(122,t=>{
    const r=mix(.082,.227,t),a=TAU*6*t;
    const x=1.974+Math.cos(a)*r,z=-.233+Math.sin(a)*r;
    return [x,z,wood(x,z)+.021];
  });
  cord('linen',coils,.012,5);
  cord('tan',[coils.at(-1),[2.317,-.166,.969],[2.631,-.072,1.005],[2.681,.061,1.023]],.013);
  // Hinged chart hatch and flush pull.
  parts.panel('walnut',[1.646,.229,.93],[.39,.413,.049],2,.029,.008,2);
  parts.panel('oak',[1.646,.229,.96],[.345,.372,.022],2,.026,.007,2);
  for(let i=0;i<5;i++)parts.box('aged',[1.538+.053*i,.229,.974],[.019,.315,.011]);
}

function seating(parts) {
  const {panel,cap,pipe,cord,box}=parts;
  const {seat}=HELM;
  cap('blued',[seat,0,.19],2,.212,.048,15);
  cap('silver',[seat,0,.348],2,.076,.303,12);
  cap('gold',[seat,0,.476],2,.141,.065,14);
  panel('strap',[seat-.059,0,.51],[.668,.596,.097],2,.07,.021);
  panel('tan',[seat-.045,0,.546],[.675,.585,.084],2,.076,.024,4);
  // The traveller wears a full pack. Set the backrest aft of the pack
  // rather than running the straps through the leather cushion.
  const back=seat-.471;
  for(const side of BOTH){
    const z=.23*side;
    pipe('brass',[seat-.179,z,.359],[back-.009,z,.923],.022);
    pipe('silver',[seat-.179,z,.359],[seat,z,.496],.015);
    cap('brass',[back-.006,z,.871],0,.039,.159,10);
  }
  panel('padding',[back,0,.777],[.102,.615,.374],0,.084,.022,4);
  panel('leather',[back+.057,0,.78],[.072,.58,.33],0,.077,.026,4);
  cord('linen',path(40,t=>{
    const a=TAU*t;
    return [back-.06,.28*Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.469),
      .777+.162*Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.483)];
  }),.007,5);
  // Inboard hatch with two bronze dog latches and a pair of air intakes.
  panel('jade',[-1.084,0,.327],[1.21,1.293,.344],2,.099,.027);
  panel('walnut',[-1.084,0,.513],[1.234,1.318,.107],2,.075,.024);
  for(let i=-5;i<=5;i++)box('oak',[-1.084,i*.11,.571],[1.136,.103,.024]);
  for(const side of BOTH) {
    const z=side*.558;
    panel('brass',[-1.113,z,.591],[.513,.081,.029],2,.016,.005,2);
    for(let i=0;i<9;i++)box('ink',[-1.303+i*.048,z,.606],[.022,.059,.008]);
    for(const x of [-1.554,-.651]) {
      cap('silver',[x,z,.591],2,.043,.018,10);
      pipe('brass',[x-.052,z,.612],[x+.052,z,.612],.014);
    }
  }
}

// A single engraved atlas for all four instruments and the painted lettering.
// Black enamel speed and rev scales have illuminated indices and moving hands.
const DIALS=[[-.349,.091,'KNOTS',2],[-.115,.069,'TEMP',10],[.115,.069,'FUEL',10],[.349,.091,'RPM ×100',4]];
const FACE_X=.926,DIAL_Y=1.02;
const dialAngle=value=>(-225+270*clamp(value))*DEG;
function inscriptions(parent) {
  const {pen,mark,mount}=printShop(1024,512);
  pen.textAlign='center';pen.textBaseline='middle';
  for(let i=0;i<DIALS.length;i++) {
    const [z,r,label,scale]=DIALS[i];
    pen.save();pen.translate(128+256*i,128);
    const enamel=pen.createRadialGradient(0,-88,8,0,0,150);
    enamel.addColorStop(0,palette.smoked);enamel.addColorStop(1,palette.pupil);
    pen.fillStyle=enamel;pen.beginPath();pen.arc(0,0,125,0,TAU);pen.fill();
    pen.strokeStyle=palette.inlay;pen.lineWidth=3;pen.stroke();
    for(let tick=0;tick<=40;tick++) {
      const a=dialAngle(tick/40),x=Math.cos(a),y=Math.sin(a);
      const long=tick%4===0,radius=long?88:98;
      pen.lineWidth=long?4:2;
      pen.strokeStyle=tick>34&&i!==2?palette.poppy:palette.quartz;
      pen.beginPath();pen.moveTo(x*radius,y*radius);pen.lineTo(x*109,y*109);pen.stroke();
      if(long) {
        pen.font='bold 19px '+TOKENS.font.display;
        pen.fillStyle=palette.glint;pen.fillText(String(tick*scale/4),x*72,y*72);
      }
    }
    pen.fillStyle=palette.noon;pen.font='bold 20px '+TOKENS.font.display;
    pen.fillText(label,0,48,112);
    pen.restore();
    mark([FACE_X,z,DIAL_Y],[0,2*r,0],[0,0,2*r],[256*i,0,256,256]);
  }
  pen.font='bold 103px '+TOKENS.font.serif;pen.fillStyle=palette.quartz;
  pen.fillText('T E R N',303,334);
  pen.font='bold 29px '+TOKENS.font.display;pen.fillStyle=palette.noon;
  pen.fillText('H I G H W A T E R',303,417);
  mark([STERN-.043,-.214,.432],[0,.948,0],[0,0,.339],[0,256,606,216]);
  pen.font='bold 54px '+TOKENS.font.display;pen.fillStyle=palette.quartz;
  pen.fillText('LAKE MAIL',814,319,369);
  pen.font='bold 30px '+TOKENS.font.display;
  pen.fillStyle=palette.noon;pen.fillText('0 5     /     0 6',814,376);
  mark([-.983,0,.924],[0,.406,0],[.19,0,0],[613,263,408,149]);
  pen.fillStyle=palette.inlay;pen.font='bold 32px '+TOKENS.font.serif;
  pen.fillText('TERN     •     No. 04',816,462);
  mark([FACE_X-.002,0,1.126],[0,.274,0],[0,0,.052],[614,433,408,59]);
  return mount('Launch · instruments and lettering',parent);
}

function parcel(parts) {
  const {panel,box,pipe,cord}=parts;
  // Waxed-canvas mail trunk stowed on the engine box. Leather straps and
  // stitched rolled edges keep it readable from the following camera.
  panel('fabric',[-.984,0,.736],[.628,.745,.298],2,.068,.033);
  panel('jade',[-.984,0,.883],[.664,.783,.072],2,.044,.018);
  for(const side of BOTH) {
    const z=side*.253;
    box('leather',[-.984,z,.92],[.682,.071,.017]);
    for(const sign of BOTH){
      box('leather',[-.984+sign*.325,z,.75],[.025,.071,.329]);
      box('gold',[-.984+sign*.342,z,.812],[.02,.089,.086]);
      box('walnut',[-.984+sign*.354,z,.812],[.012,.06,.051]);
    }
    pipe('linen',[-1.261,side*.389,.898],[-.712,side*.389,.898],.006,5);
  }
  cord('leather',[[-1.296,-.106,.753],[-1.361,-.085,.744],[-1.361,.085,.744],[-1.296,.106,.753]],.015);
}

function helm(world,parent,parts) {
  const {surface,cord,pipe,panel,ball,cap,box}=parts;
  const {axle,height,tilt,radius}=HELM;
  panel('walnut',[1.194,0,.85],[.321,1.876,.348],0,.113,.021);
  panel('oak',[1.018,0,.966],[.168,1.376,.398],0,.115,.026,4);
  panel('walnut',[1.113,0,.494],[.085,1.687,.638],0,.057,.011);
  for(const [z,r] of DIALS) {
    cap('brass',[.941,z,DIAL_Y],0,r+.011,.027,25);
    cap('ink',[.936,z,DIAL_Y],0,r,.017,23);
    parts.hoop('gold',[FACE_X,z,DIAL_Y],0,r,.005,26,5);
    cap('gold',[FACE_X-.016,z,DIAL_Y],0,.008,.022);
  }
  for(const side of BOTH) {
    for(let k=0;k<3;k++) {
      const z=side*(.197+k*.077);
      cap('brass',[.932,z,.876],0,.023,.027);
      pipe('steel',[.918,z,.876],[.861,z,.907],.008);
      ball(k===1?'red':'ink',[.857,z,.909],[.014,.014,.016],8,4);
    }
    for(let j=0;j<4;j++)box('brass',[.927,side*.56,.922+.046*j],[.02,.118,.016]);
    // Side curtains, curved windscreen and bright centre support.
    const panelPoint=(u,v)=>[1.368-.196*v-.381*u*u,side*u*(.926-v*.094),1.007+v*(.325-u*.064)-.121*u*u];
    surface('pane',12,3,(u,v)=>[panelPoint(u,v),[1,.64*side*u,.43],u,v]);
    for(const t of [0,1]){
      const edge=path(13,u=>panelPoint(u,t));
      cord(t?'silver':'gold',edge,t?.014:.025,8);
    }
    pipe('brass',panelPoint(1,0),panelPoint(1,1),.019);
    pipe('silver',panelPoint(1,1),rim(.37,side,-.078,.05),.017);
    pipe('brass',panelPoint(1,0),rim(.928,side,-.079,.052),.023);
  }
  pipe('silver',[1.368,0,1.012],[1.172,0,1.331],.012);
  pipe('gold',[axle,0,height],[.983,0,height+.071],.039,14,.068);
  // Throttle quadrant with an ivory grip and a milled gate.
  panel('blued',[.708,.645,.673],[.35,.091,.179],1,.035,.01);
  cap('brass',[.687,.59,.717],1,.079,.036,14);
  const lever=workshop(world);
  lever.pipe('silver',[0,0,0],[0,0,.218],.015);
  lever.ball('ivory',[0,0,.224],[.042,.043,.061]);
  const control=lever.build('Launch · throttle',parent);
  const boss=new Group();
  parent.add(boss);
  boss.position.set(axle,height,0);boss.rotation.z=tilt;
  const wheel=workshop(world);
  wheel.hoop('walnut',[0,0,0],0,radius,.02,40,9);
  wheel.hoop('oak',[-.012,0,0],0,radius,.013,40,7);
  for(let j=0;j<3;j++){
    const angle=TAU*j/3+.095;
    const end=[0,radius*Math.sin(angle),-radius*Math.cos(angle)];
    wheel.pipe('silver',[-.027,0,0],end,.024,9,.011);
    wheel.ball('brass',end,[.021,.021,.021],8,5);
  }
  wheel.cap('brass',[-.024,0,0],0,.059,.069,19);
  wheel.cap('jade',[-.063,0,0],0,.045,.012,19);
  wheel.hoop('gold',[-.073,0,0],0,.032,.004);
  wheel.pipe('gold',[-.073,0,-.029],[-.073,0,.029],.005);
  const rimMesh=wheel.build('Launch · wheel',boss);
  const needle=workshop(world);
  needle.box('signal',[0,.021,0],[.007,.098,.005]);
  const hands=needle.build('Launch · instruments',parent,DIALS.length);
  return (boat,t,aboard)=>{
    pivot(rimMesh,0,[0,0,0],0,boat.rudder*HELM.lock);
    pivot(control,0,[.687,.561,.717],1,-.583*boat.power*Math.sign(boat.speed)+.09);
    for(let j=0;j<DIALS.length;j++){
      const value=j===0?Math.abs(boat.speed)*1.94384/20:j===1?.73:j===2?.83:
        aboard?.207+.694*boat.power+.009*Math.sin(t*23):0;
      pivot(hands,j,[FACE_X-.009,DIALS[j][0],DIAL_Y],0,dialAngle(value));
    }
  };
}

// The dock end stays on its cleat. The other end follows the moving
// gunwale, taking up slack as the hull pitches at its berth.
function mooringLines(world) {
  const count=12;
  const rope=workshop(world);
  rope.pipe('tan',[0,0,-.5],[0,0,.5],.017,7,.017,false);
  const lines=rope.build('Launch · bow and stern lines',world.scene,count*2);
  const start=new Vector3(),finish=new Vector3(),last=new Vector3(),p=new Vector3();
  const up=new Vector3(0,1,0),direction=new Vector3(),mid=new Vector3(),size=new Vector3();
  const rotation=new Quaternion(),matrix=new Matrix4();
  return (dock,basis,visible)=>{
    lines.visible=visible;
    if(!visible)return;
    let index=0;
    for(const [x,u] of [[-2.538,18.12],[1.474,22.39]]) {
      start.set(x,sheer(x)+.107,-dock.dir*(beam(x)-.089)).applyMatrix4(basis);
      finish.set(dock.x+dock.dir*(u-PIER.centre),.82,15.21);
      last.copy(start);
      for(let i=1;i<=count;i++){
        const t=i/count;
        p.lerpVectors(start,finish,t);
        p.y-=.344*t*(1-t);
        direction.subVectors(p,last);
        size.set(1,direction.length()+.003,1);
        rotation.setFromUnitVectors(up,direction.normalize());
        mid.lerpVectors(last,p,.5);
        lines.setMatrixAt(index++,matrix.compose(mid,rotation,size));
        last.copy(p);
      }
    }
    lines.instanceMatrix.needsUpdate=true;
  };
}

export function launch(world) {
  const parent=new Group();
  parent.name='Launch · Tern';
  parent.matrixAutoUpdate=false;
  world.scene.add(parent);
  const parts=workshop(world);
  hull(parts);
  bow(parts);
  seating(parts);
  parcel(parts);
  const updateHelm=helm(world,parent,parts);
  inscriptions(parent);
  const hullMesh=parts.build('Launch · carvel hull',parent);
  const [solid]=vehicleContact(world,hullMesh,'MailLaunch','HWFerry');
  const lines=mooringLines(world);
  const transform=parent.matrix;
  const mast=new Vector3();
  // The long wave has the same two phases as the lake shader. Shorter
  // engine vibration is kept out of the camera by the pose solve.
  function update(boat,t,aboard) {
    const {x,z,power,rudder,speed}=boat;
    const distance=world.actor.pos.distanceToSquared(mast.set(x,0,z));
    parent.visible=aboard||distance<137*137;
    solid.enabled=!aboard&&distance<18*18;
    if(!parent.visible){lines(null,null,false);return}
    const swell=.77*x+.98*z+.69*t,lap=.54*x-.57*z+.27*t;
    const bounce=.023*Math.sin(swell)+.014*Math.sin(lap)+.011*Math.sin(1.879*t);
    const pitch=.009*Math.cos(swell)+.006*Math.sin(1.341*t)+power*.046*Math.sign(speed);
    const heel=.017*Math.sin(lap)+.014*Math.sin(1.537*t)+rudder*power*.105;
    frame(transform,x,z,DRIVE.level+bounce,boat.yaw,pitch,heel);
    parent.matrixWorldNeedsUpdate=true;
    hullMesh.castShadow=aboard||distance<900;
    if(solid.enabled)world.scenery.contact.update(solid,transform);
    lines(boat.moored??boat.origin,transform,(!aboard||!!boat.moored)&&distance<54*54);
    updateHelm(boat,t,aboard);
  }
  return {update,transform};
}
