import {Matrix4} from 'three';
import {Hull} from './city-structure.js';
import {SEATS} from './repose-seat.js';
import {BOTH,path,workshop} from './event-workshop.js';
import {mix,TAU} from './field.js';

// Behind the two outdoor station benches. The open sides and forecourt
// leave room to meet travellers, mount, sit down and depart either way.
const PAIR=SEATS.slice(0,2),PILLAR=1.073,BACK=-.438;
const ROOF={sill:2.392,rise:.339,width:1.398,back:-.649,front:1.073};
const top=x=>ROOF.sill+ROOF.rise*(1-(x/ROOF.width)**2);
function supports(kit) {
  const {pipe,cord,cap,hoop,ball}=kit;
  for(const hand of BOTH) {
    const x=PILLAR*hand;
    const crown=top(x);
    pipe('jade',[x,BACK,.033],[x,BACK,crown],.061,10,.049);
    for(const [y,r,h,style] of [
      [.032,.116,.063,'aged'],[.086,.091,.044,'brass'],
      [.157,.081,.104,'jade'],[.211,.087,.034,'gold'],
      [.879,.067,.018,'brass'],[.927,.067,.028,'brass'],
      [1.84,.072,.03,'gold'],[1.912,.076,.088,'jade'],
      [2.035,.081,.043,'gold'],[crown-.084,.083,.126,'aged'],
      [crown-.024,.107,.052,'gold']
    ])cap(style,[x,BACK,y],2,r,h,12);
    // A pressed return inside the cantilever describes a second, shorter
    // arc under the glass. Circular stops are captured by the rolled edge.
    const bend=t=>[x,BACK+1.382*t,1.853+.671*(1-(1-t)**3)];
    cord('jade',path(15,bend),.038,7);
    cord('brass',path(15,t=>{
      const [x,z,h]=bend(t);
      return [x+.019*hand,z,h-.026];
    }),.017,5);
    hoop('gold',[x,-.219,2.3],0,.139,.019,21,5);
    cord('gold',path(13,t=>[x-hand*.517*t*t,BACK,1.952+.712*t]),.028,6);
    pipe('jade',[x,BACK,1.96],[x-.445*hand,BACK,2.57],.021,6);
    pipe('brass',[x,.798,crown],[x,.798,crown-.117],.019,6);
    cap('aged',[x,.798,crown-.122],2,.073,.056,12);
    ball('sun',[x,.798,crown-.187],[.071,.071,.091],10,6);
    cap('brass',[x,.798,crown-.265],2,.03,.027,9);
  }
  pipe('brass',[-PILLAR,BACK,1.984],[PILLAR,BACK,1.984],.032,8);
  // A small sunrise set over the back frame repeats the clock's fanlight.
  for(const r of [.229,.277]){
    cord('gold',path(18,t=>[Math.cos(t*Math.PI)*r,BACK,2.06+Math.sin(t*Math.PI)*r]),.013,5);
  }
  for(let i=0;i<13;i++){
    const a=i*TAU/24;
    const edge=top(.654*Math.cos(a))-.068;
    const reach=Math.min(.746,(edge-2.06)/Math.max(.1,Math.sin(a)));
    const radial=r=>[Math.cos(a)*r,BACK,2.06+Math.sin(a)*r];
    pipe(i%2?'brass':'gold',radial(.28),radial(reach),.013,5,.019);
    if(i%2===0)ball('brass',radial(reach),[.036,.028,.035],7,4);
  }
  pipe('brass',[-.801,BACK,2.057],[.801,BACK,2.057],.018,6);
  cap('gold',[0,BACK,2.062],1,.087,.033,16);
  cap('jade',[0,BACK+.023,2.062],1,.056,.017,14);
}
function lanternRoof(kit) {
  const {surface,cord,pipe,cap,ball}=kit;
  const {back,front,width}=ROOF;
  const pane=(u,v)=>{
    const x=mix(-width,width,u);
    return [[x,mix(back,front,v),top(x)],[.347*x,0,.985],u*3.5,v*1.7];
  };
  surface('pane',30,1,pane);
  // A rolled standing seam, brass drips and two grooves in the outer hoop.
  for(const z of [back,front]) {
    for(const [height,radius,surface] of [[-.038,.057,'jade'],[.014,.025,'gold'],[-.087,.018,'brass']]) {
      cord(surface,path(26,t=>{
        const x=(2*t-1)*width;
        return [x,z,top(x)+height];
      }),radius,7);
    }
  }
  for(let j=0;j<=10;j++){
    const x=width*(j/5-1),height=top(x);
    const side=j===0||j===10;
    pipe(side?'jade':'aged',[x,back,height-.026],[x,front,height-.026],side?.073:.032,7);
    pipe('gold',[x,back,height+.019],[x,front,height+.019],side?.031:.013,6);
    for(const z of [back-.046,front+.046])
      ball('gold',[x,z,height-.028],[.032,.027,.032],7,4);
  }
  cap('brass',[0,front+.032,top(0)-.045],1,.112,.078,20);
  cap('jade',[0,front+.078,top(0)-.045],1,.086,.024,18);
  ball('gold',[0,front+.089,top(0)-.045],[.049,.024,.049],9,5);
}

export function shelter(world,root,base){
  const forms=PAIR.map(([x,z])=>{
    const matrix=new Matrix4().makeRotationY(z>0?Math.PI:0).setPosition(x,base,z);
    const hull=new Hull(world.scenery,matrix,'MeridianShelter');
    for(const sign of BOTH)hull.box(sign*PILLAR,1.256,BACK,.131,2.512,.131,'Brass');
    for(let j=0;j<10;j++){
      const width=ROOF.width/5;
      const u=(j-4.5)*width;
      const {front,back}=ROOF;
      hull.box(u,top(u)-.031,(front+back)*.5,width,.116,front-back,'Glass');
    }
    hull.attach();
    return matrix.setPosition(x,0,z);
  });
  let group;
  return function show() {
    const p=world.camera.position;
    const squared=(p.x-599.15)**2+p.z*p.z+(p.y-base)**2;
    if(squared>83**2){if(group)group.visible=false;return}
    if(!group){
      const kit=workshop(world);
      supports(kit);
      lanternRoof(kit);
      group=kit.build('Meridian · arched rain shelters',root,forms.length);
      forms.forEach((matrix,i)=>group.setMatrixAt(i,matrix));
      group.instanceMatrix.needsUpdate=true;
      group.frustumCulled=true;
    }
    group.visible=true;
    group.castShadow=world.tuning.shadows&&squared<32**2;
  };
}
