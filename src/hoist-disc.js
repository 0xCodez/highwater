import {BOTH} from './event-workshop.js';
import {mix,TAU} from './field.js';
import {lip,polar,turn} from './hoist-shapes.js';

const CENTRE=[0,0,0];


// The flower is cut into separate resonator tongues. Each tongue has
// a rounded crown and a polished edge that follows its spiral in plan.
function tongues(parts,service) {
  const count=service?7:12,step=TAU/count;
  const sweep=service?-.432:.278;
  for(let i=0;i<count;i++) {
    const angle=i*step;
    const sample=(u,v,raised)=>{
      const radius=mix(.332,.678,u),s=2*v-1;
      const width=.441-.064*(2*u-1)**6;
      const theta=angle+sweep*(1-u*u)+s*width*step;
      const crown=.011*(1-s*s);
      const height=.2776+crown+raised;
      const camber=s*.053/(radius*step);
      const normal=[-Math.sin(theta)*camber,Math.cos(theta)*camber,1];
      return [polar(theta,radius,height),normal,radius,theta*radius,.71+.36*(1-s*s)];
    };
    const face=service?i%2?'ocean':'cool':i%2?'enamel':'jade';
    parts.surface(face,7,4,(u,v)=>sample(u,v,0));
    parts.surface(service?'silver':'gold',7,1,(u,v)=>sample(u,mix(.079,.162,v),.0024));
    parts.surface(service?'jade':'brass',6,1,(u,v)=>sample(.12+u*.648,mix(.48,.527,v),.0015));
  }
}

export function plate(parts,service) {
  const {cap}=parts;
  // Stop just shy of the existing live ring. Its signal wave is still a
  // separate effect and emerges through the gaps between the contacts.
  cap('ink',[0,0,.265],2,.699,.023,52);
  lip(parts,'aged',.672,.701,.275,.006,52);
  lip(parts,service?'silver':'brass',.725,.766,.263,.009,52);
  lip(parts,'steel',.769,.796,.258,.007,52);
  lip(parts,'aged',.848,.865,.259,.008,52);
  tongues(parts,service);
  const bezel=service?'silver':'gold';
  turn(parts,bezel,CENTRE,2,[[.347,.254,.54],[.348,.277],[.34,.282],
    [.316,.284],[.307,.274,.81],[.294,.275],[.287,.279],[.267,.276],[.261,.257,.52]],56);
  cap(service?'ocean':'jade',[0,0,.269],2,.265,.019,48);
  lip(parts,'aged',.239,.248,.277,.002,44);
  for(const side of BOTH) {
    const y=(service?.15:.212)*side;
    cap('aged',[service?y:0,y,.277],2,.019,.008,10);
    cap('gold',[service?y:0,y,.281],2,.012,.007,6);
  }
}

export function plateFittings(parts,service) {
  const {cap,pipe}=parts;
  const keys=service?7:12;
  for(let i=0;i<keys;i++) {
    const a=i*TAU/keys;
    const at=polar(a,.646,.289);
    cap('ink',at,2,.027,.009,9);
    cap(service?'gold':'silver',at,2,.018,.014,6);
    const screwAngle=i*2.95;
    const x=.011*Math.cos(screwAngle),y=.011*Math.sin(screwAngle);
    pipe('ink',[at[0]-x,at[1]-y,.297],[at[0]+x,at[1]+y,.297],.0027,4);
    const r=.745;
    for(let j=0;j<3;j++) {
      const theta=a+(j-1)*.052;
      const p=d=>polar(theta,d,.274);
      pipe('ink',p(r-.011),p(r+.011),.005,5);
    }
    // A segmented network of contacts, protected by a dark gasket.
    const start=a+.112,duration=TAU/keys-.205;
    turn(parts,'ink',CENTRE,2,[[.76,.273],[.734,.273]],7,start,duration);
    turn(parts,service?'live':'brass',CENTRE,2,[[.754,.275],[.739,.275]],7,start,duration);
  }
}

// Fixed dog-clutches and tread plates. The blank sector at pi leaves
// the original seven-segment pad number visible on the static rim.
export function collar(parts,service) {
  const {cap,pipe}=parts;
  if(service) {
    turn(parts,'jade',CENTRE,2,[[1.137,-.152],[1.171,-.033],[1.183,.049],[1.173,.128],[1.154,.157],[1.154,.201]],56);
    for(const z of [.037,.183])turn(parts,'silver',CENTRE,2,[[1.165,z-.025],[1.185,z],[1.172,z+.018]],48);
    lip(parts,'silver',1.092,1.146,.294,.012,54);
    lip(parts,'ocean',.985,1.09,.299,.007,54);
    lip(parts,'live',.931,.962,.301,.006,54);
  } else {
    lip(parts,'steel',1.116,1.144,.258,.014,56);
    lip(parts,'gold',1.083,1.103,.267,.006,56);
    for(let i=0;i<16;i++) {
      if(i===8)continue;
      const angle=i*TAU/16;
      const start=angle-.161,arc=.322;
      turn(parts,'steel',CENTRE,2,[[1.079,.266],[1.072,.277],[.951,.277],[.939,.267]],6,start,arc);
      for(const side of BOTH) {
        const a=angle+side*.087;
        pipe('ink',polar(a,.96,.278),polar(a,1.063,.278),.007,5);
      }
      cap('aged',polar(angle,1.016,.277),2,.035,.011,10);
      cap('gold',polar(angle,1.016,.285),2,.023,.012,6);
    }
  }
  const dogs=service?9:4;
  for(let i=0;i<dogs;i++) {
    const angle=(i+.5)*TAU/dogs;
    const a=angle-.069,arc=.138,h=service?.309:.282;
    const height=r=>polar(angle,r,h+.013);
    turn(parts,'ink',CENTRE,2,[[1.138,h-.019],[1.129,h+.009],[.932,h+.009],[.914,h-.016]],4,a,arc);
    turn(parts,service?'silver':'brass',CENTRE,2,[[1.106,h+.009],[1.089,h+.022],
      [.956,h+.022],[.934,h+.009]],4,a+.016,arc-.032);
    for(const r of [.965,1.076])cap('ink',height(r),2,.024,.024,8);
    for(const sign of BOTH)pipe('aged',polar(angle+sign*.041,.934,h+.023),
      polar(angle+sign*.041,1.107,h+.023),.008,5);
    pipe('steel',polar(angle-.055,1.111,h+.014),polar(angle+.055,1.111,h+.014),.014,7);
  }
}

// A second, flush lid sits at the bottom. It remains in the chamber when
// the car leaves and is replaced by the actual disc only while docking.
export function returnCover(parts,service) {
  const {cap,pipe}=parts;
  cap('steel',[0,0,.002],2,.833,.014,36);
  lip(parts,'aged',.681,.81,.008,.006,36);
  lip(parts,service?'silver':'brass',.279,.306,.012,.008,32);
  cap(service?'ocean':'jade',[0,0,.015],2,.283,.015,36);
  for(let j=0;j<16;j++) {
    const angle=j*TAU/16;
    const p=r=>polar(angle,r,.013);
    pipe('ink',p(.324),p(.667),.009,5);
    cap('steel',p(.757),2,.03,.014,6);
    if(j%4===0)for(const sign of BOTH)
      pipe('ice',polar(angle+sign*.111,.558,.024),polar(angle,.435,.024),.012,5);
  }
}
