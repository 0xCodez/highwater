import {Matrix4} from 'three';
import {clamp,DEG,mix,TAU} from './field.js';
import {BOTH,path,pivot,vehicleContact,workshop} from './event-workshop.js';

// The locomotive is drawn from horizontal sections. The two ends of every
// section share the same tangent as the side sheets. A taper at window
// height makes a real inclined windscreen, with a curved brow above.
const REAR=10.174,NOSE=19.164,WIDTH=1.716;
const BODY=[
 // height, half beam, end projection, surface up to next station
  [-.333,1.378,1.912,'ink'],[-.216,1.603,2.191,'steel'],
  [-.047,1.696,2.31,'gold'],[.071,1.711,2.346,'jade'],
  [.425,WIDTH,2.412,'ocean'],[.707,WIDTH,2.423,'ocean'],
  [1.08,WIDTH,2.379,'ocean'],[1.221,WIDTH,2.311,'brass'],
  [1.292,WIDTH,2.265,'ivory'],[1.412,1.709,2.12,'ocean'],
  [1.552,1.696,1.978,'jade'],[1.637,1.687,1.914,'tint'],
  [2.488,1.612,1.248,'tint'],[2.633,1.588,1.124,'jade'],
  [2.764,1.551,1.019,'gold'],[2.81,1.529,.988,'ocean'],
  [2.986,1.414,.882,'enamel'],[3.132,1.236,.764,'jade'],
  [3.236,.913,.548,'jade'],[3.276,.424,.366,'jade'],
  [3.288,.009,.14]
];
const center=[0,0,0];
const windowRib=1.637,windowBrow=2.633;
function station(z) {
  let i=0;
  while(i<BODY.length-2&&z>BODY[i+1][0])i++;
  const a=BODY[i],b=BODY[i+1];
  return [1,2].map(index=>mix(a[index],b[index],(z-a[0])/(b[0]-a[0])));
}
function tip(sign,angle,z,offset=0) {
  const [width,end]=station(z);
  const radius=sign>0?end:Math.min(.388,end);
  return [(sign>0?NOSE:REAR)+sign*(radius+offset)*Math.cos(angle),(width+offset)*Math.sin(angle),z];
}
function nose(parts,sign) {
  const {surface,pipe,cord}=parts;
  const point=(a,z,d)=>tip(sign,a,z,d);
  const curve=(from,to,z,d,n=28)=>path(n,t=>point(mix(from,to,t)*DEG,z,d));
  for(let i=0;i<BODY.length-1;i++) {
    const [low,,,style]=BODY[i],high=BODY[i+1][0];
    const glass=style==='tint';
    surface(glass&&sign<0?'jade':style,sign>0?32:16,1,(u,v)=>{
      const z=mix(low,high,v),phi=(u-.5)*Math.PI;
      const k=sign<0?.43:1;
      const wing=Math.sin(phi),front=Math.cos(phi);
      const [a,b]=station(z-.026),[c,e]=station(z+.026);
      const slope=((a-c)*wing*wing+(b-e)*front*front*k)/.052;
      const scale=1/Math.hypot(1,slope);
      return [point(phi,z),[sign*scale*front,scale*wing,slope*scale],u*3.9,z*.482];
    });
  }
  for(const z of [.074,1.292,windowRib,windowBrow,2.809])cord(z<1.5?'gold':'brass',curve(-90,90,z,.003),.019);
  if(sign<0)return;
  // A three-pane windshield, raked corner posts, a sun visor and wipers.
  for(const a of [-89,-57,0,57,89]) {
    const mullion=(d)=>path(9,t=>point(a*DEG,mix(windowRib-.05,windowBrow+.041,t),d));
    cord('ink',mullion(.001),.061,8);
    cord('silver',mullion(.053),.013,6);
  }
  for(const z of [windowRib,windowBrow])cord('ink',curve(-90,90,z,.004),.047,7);
  cord('ocean',curve(-90,90,2.687,.061),.073,8);
  cord('silver',curve(-90,90,2.667,.133),.012,5);
  for(const side of BOTH) {
    const at=(a,z,d=.035)=>point(a*side*DEG,z,d);
    const pivot=at(34,1.656,.072);
    parts.ball('steel',pivot,[.051,.044,.037],8,4);
    cord('ink',[pivot,at(28,1.935,.071),at(25,2.048,.095)],.019);
    cord('ink',path(8,t=>at(25-12*t,2.055+.433*t,.076)),.023);
    // Raised Art Deco wings taper towards the centre headlamp.
    for(let j=0;j<3;j++) {
      cord(j===0?'ivory':'gold',path(19,t=>at(7+t*83,.731-.102*j+(.355+.046*j)*Math.sin(Math.PI*t*.5),.017)),j===0?.041:.023);
    }
    const lamp=at(44,.494,.02);
    const forward=d=>[lamp[0]+d*.883,lamp[1]+side*d*.47,lamp[2]];
    pipe('ink',forward(-.136),forward(.08),.247,16,.226);
    pipe('brass',forward(.075),forward(.126),.227,16,.205);
    pipe('sun',forward(.124),forward(.137),.176,18,.171);
    parts.ball('sun',forward(.144),[.049,.147,.162],12,6);
    for(const height of [-.062,.062]) {
      const grill=forward(.181);
      const end=k=>[grill[0]-.089*k,grill[1]+.154*side*k,grill[2]+height];
      pipe('aged',end(-1),end(1),.009,5);
    }
    // Cast buffers and air hoses, both terminating at the front coupling.
    parts.cap('ink',[21.374,side*.916,-.128],0,.126,.671,12);
    parts.cap('silver',[21.631,side*.916,-.128],0,.104,.247,12);
    parts.cap('steel',[21.773,side*.916,-.128],0,.203,.095,16);
    parts.cap('dark',[21.819,side*.916,-.128],0,.175,.027,16);
    cord('strap',path(15,t=>[21.547+.094*Math.sin(t*Math.PI),side*(.218+.461*t),-.243-.451*Math.sin(t*Math.PI)]),.039,6);
  }
  const mount=point(0,.738,.012);
  parts.cap('ink',mount,0,.296,.142,28);
  parts.hoop('brass',[mount[0]+.078,0,mount[2]],0,.25,.041,28,7);
  parts.cap('gold',[mount[0]+.088,0,mount[2]],0,.226,.033,26);
  parts.ball('lamp',[mount[0]+.108,0,mount[2]],[.063,.192,.192],16,8);
  // Three converging vertical ribs below the central lantern.
  for(const j of [-1,0,1])cord('silver',path(8,t=>point(.056*j,.111+t*.346,.022)),.018,5);
  parts.panel('ink',[21.42,0,-.344],[.37,.614,.215],0,.057,.021);
  parts.panel('steel',[21.688,0,-.339],[.366,.291,.18],0,.047,.019);
  parts.hoop('dark',[21.864,0,-.33],2,.137,.052,13,6);
}
function sides(parts,art) {
  const {pipe,panel,cord,cap,box,surface}=parts;
  const cuts=[REAR,11.041,12.163,15.753,17.492,NOSE];
  for(const side of BOTH) {
    const at=(x,z,d=0)=>[x,side*(station(z)[0]+d),z];
    for(let j=0;j<cuts.length-1;j++) {
      const start=cuts[j],end=cuts[j+1];
      for(let i=0;i<BODY.length-1;i++) {
        const [low,w,,style]=BODY[i],[high,w2]=BODY[i+1];
        const finish=style==='tint'&&j!==4?'jade':style;
        const slope=Math.atan2(w-w2,high-low);
        surface(finish,1,1,(u,v)=>{
          const z=mix(low,high,v),x=mix(start,end,u);
          return [at(x,z),[0,side*Math.cos(slope),Math.sin(slope)],x*.57,z*.672];
        });
      }
      if(j!==4)cord('aged',path(8,t=>at(start,.105+t*2.657,.003)),.016,5);
    }
    for(const z of [.073,1.292,windowRib,windowBrow,2.809])pipe(z<1.5?'gold':'brass',at(REAR,z),at(NOSE,z),.019,5);
    for(const [z,r] of [[1.085,.041],[1.029,.023],[.972,.023]])
      pipe(r>.03?'ivory':'gold',at(11.077,z),at(NOSE,z),r,6);
    // Shaded turbine slats, dual fan housings, cut-down steps at the service hatch.
    panel('ink',at(13.91,2.126,.041),[3.461,.139,.915],1,.129,.024,4);
    for(const x of [13.101,14.724]) {
      cap('steel',at(x,2.116,.118),1,.406,.064,19);
      cap('dark',at(x,2.116,.163),1,.364,.048,19);
      parts.hoop('brass',at(x,2.116,.189),1,.347,.017,16,5);
    }
    for(let i=0;i<9;i++)pipe('cool',[12.299,side*1.832,1.773+i*.086],[15.528,side*1.832,1.773+i*.086],.019,5);
    for(let i=0;i<5;i++)pipe('ink',[12.335+i*.779,side*1.849,1.719],[12.335+i*.779,side*1.849,2.527],.021,5);
    for(const x of [10.599,11.564,16.645]) {
      const breadth=x>15?1.438:.769;
      panel('ink',at(x,2.091,.018),[breadth,.13,.991],1,.134,.031);
      panel(x>15?'blued':'ocean',at(x,2.091,.063),[breadth-.089,.113,.876],1,.091,.024);
      if(x>15) {
        panel('brass',at(x,2.091,.119),[1.271,.056,.626],1,.179,.016,5);
        panel('jade',at(x,2.091,.151),[1.207,.031,.567],1,.168,.013,5);
        art.label('power',[x,side*1.841,2.091],side,1.039,.338);
      } else {
        for(let i=0;i<6;i++)box('steel',[x,side*1.793,1.827+i*.102],[.533,.081,.036]);
      }
    }
    for(const x of [17.46,17.656,18.977]) {
      cord('ink',path(6,t=>at(x,1.524+t*1.174,.021)),.048);
      cord('gold',path(6,t=>at(x,1.54+t*1.15,.062)),.011,5);
    }
    const edge=17.489;
    panel('jade',[18.316,side*1.73,.644],[1.28,.061,1.124],1,.083,.024);
    for(const x of [edge+.226,edge+1.39]) {
      const grab=path(11,t=>at(x,.323+t*.784,.037+.106*Math.sin(Math.PI*t)**.33));
      cord('silver',grab,.023);
      for(const t of [0,1])cap('brass',grab[t*11],1,.047,.053,7);
    }
    for(const y of [-.211,-.486])panel('steel',[18.27,side*1.627,y],[1.25,.369,.062],2,.083,.019,2);
    for(let i=0;i<3;i++) {
      const x=11.586+i*2.211;
      panel('jade',at(x,.481,.016),[2.031,.068,.56],1,.091,.021,3);
      for(const k of BOTH)for(const j of BOTH)cap('gold',at(x+k*.903,.477+j*.207,.048),1,.022,.022,6);
    }
    // Foreshortened hood vents above the generators.
    for(const x of [11.433,13.467,15.471,17.5]) {
      panel('steel',[x,side*.476,3.237],[1.813,.743,.149],2,.153,.034,3);
      for(let i=0;i<8;i++)box('ink',[x-.693+.197*i,side*.477,3.316],[.091,.599,.026]);
    }
    // Driver's bench, instrument stand, brass screen and a pair of horns.
    panel('leather',[18.276,.647*side,1.822],[.183,.53,.839],0,.126,.036,3);
    cap('silver',[18.343,.647*side,1.372],2,.087,.5);
    panel('ink',[19.919,.617*side,1.602],[.588,.849,.416],0,.102,.041,3);
    pipe('brass',[18.933,.463*side,3.273],[19.647,.463*side,3.195],.058,11,.143);
    cap('dark',[19.653,.463*side,3.195],0,.113,.011,11);
    cap('steel',[19.119,.463*side,3.167],2,.052,.182);
  }
  box('ink',[17.532,0,2.009],[.151,3.167,1.119]);
  panel('steel',[14.594,0,-.364],[9.328,2.916,.33],2,.369,.077,3);
  for(let i=0;i<5;i++)panel('ink',[9.86+.085*i,0,1.377],[.063,3.061,2.919],0,.208,.019,3);
}
// A diamond current collector rides the scalloped contact wire. The arms
// share the same model. A changing angle keeps their length constant.
function collector(world,root,parts) {
  const base=13.577,foot=3.563,length=1.191;
  const {pipe,cap,panel}=parts;
  for(const side of BOTH)for(const end of BOTH) {
    const x=base+end*.494,y=side*.431;
    for(let i=0;i<4;i++)cap(i===2?'ivory':'steel',[x,y,3.309+i*.058],2,.104-i*.009,.052,8);
    panel('ink',[x,y,3.522],[1.187,.161,.106],2,.06,.023);
  }
  pipe('ink',[base,-.56,foot],[base,.56,foot],.074,9);
  const arms=workshop(world);
  arms.pipe('red',center,[length,0,0],.042,7);
  arms.cap('steel',[length,0,0],1,.075,.131,9);
  arms.cap('gold',[length,0,0],1,.048,.142,7);
  const runners=arms.build('Coach · pantograph arms',root,8);
  const shoe=workshop(world);
  for(const end of BOTH) {
    shoe.cord('aged',[[end*.128,-1.013,-.137],[end*.128,-.826,0],[end*.128,.826,0],[end*.128,1.013,-.137]],.035,6);
    shoe.pipe('steel',[end*.128,-.833,.021],[end*.128,.833,.021],.022,6);
    shoe.pipe('ink',[-.128,end*.43,-.041],[.128,end*.43,-.041],.049,6);
  }
  const contact=shoe.build('Coach · collector shoe',root);
  const origin=[base,0,foot],elbow=[0,0,0];
  return x=>{
    const phase=(x+base+164)%43.8/43.8;
    const height=4.928-.51*Math.sin(phase*Math.PI)-.064;
    const rise=(height-foot-.041)*.5;
    const angle=Math.asin(clamp(rise/length));
    const run=length*Math.cos(angle);
    contact.position.set(base,height,0);
    let index=0;
    for(const side of BOTH)for(const end of BOTH) {
      origin[1]=side*.43;
      elbow[0]=base+end*run;
      elbow[1]=origin[1];
      elbow[2]=foot+rise;
      pivot(runners,index++,origin,1,end>0?angle:Math.PI-angle);
      pivot(runners,index++,elbow,1,end>0?Math.PI-angle:angle);
    }
  };
}
export function locomotive(world,root,art) {
  const shell=workshop(world);
  nose(shell,1);nose(shell,-1);
  sides(shell,art);
  const collect=collector(world,root,shell);
  const mesh=shell.build('Coach · Lake Limited electric',root);
  mesh.castShadow=true;
  const turbines=workshop(world);
  turbines.cap('brass',center,1,.093,.046,9);
  for(let i=0;i<8;i++) {
    const angle=TAU*i/8;
    const blade=(t,d)=>[t*Math.cos(angle+d),0,t*Math.sin(angle+d)];
    turbines.pipe('cool',blade(.077,0),blade(.314,-.233),.042,5,.022);
  }
  const blades=turbines.build('Coach · cooling rotors',root,4);
  // Register the actual curved front and sides. A single large box would
  // block the walkway near the taper and cover the space above the coupler.
  const [engine]=vehicleContact(world,mesh,'Locomotive','HWEngine');
  const {contact}=world.scenery;
  const matrix=new Matrix4();
  let previousX=-Infinity;
  const at=[0,0,2.116];
  return (x,t,near)=>{
    if(previousX!==x) {
      contact.update(engine,matrix.makeTranslation(x,root.position.y,root.position.z));
      previousX=x;
      collect(x);
    }
    if(!root.visible)return;
    blades.visible=near;
    if(!near)return;
    for(let i=0;i<4;i++) {
      at[0]=13.101+i%2*1.623;
      at[1]=i<2?-1.801:1.801;
      pivot(blades,i,at,1,t*2.625*(i%2?1:-1));
    }
  };
}
