import {BOTH,path,workshop} from './event-workshop.js';
import {model,turn} from './hoist-shapes.js';
import {TAU,smooth} from './field.js';

// This assembly is a child of the same moving cage as the original folding
// grille. Its mechanism follows the grille handle, including skipped rides.
const KEY=1.591,GATE=1.852;
const DIAL=2.842;
const FACE=[1.262,1.673];

function switchboard(world,cage,parts) {
  const {pipe,cap,hoop,panel}=parts;
  const plunger=workshop(world);
  turn(plunger,'gold',[0,0,0],0,[ [.083,.025],[.083,.013],[.08,0],[.075,-.005],[.06,-.005] ],32);
  plunger.cap('jade',[0,0,0],0,.067,.012,30);
  for(const sign of BOTH)
    plunger.pipe('sun',[-.01,sign*.041,-.017],[-.01,0,.025],.009,6);
  const key=model(plunger,'floor key cap',cage);
  for(const level of FACE) {
    // Countersunk fasteners and a recessed scale around the ivory key.
    for(let i=0;i<18;i++) {
      const a=TAU*(i/17-.5)*.764;
      const point=r=>[1.616,KEY+Math.sin(a)*r,level+Math.cos(a)*r];
      pipe('silver',point(.12),point(i%3?.129:.137),.003,5);
    }
    parts.cord('aged',path(28,t=>[1.631,KEY+.137*Math.sin((t-.5)*TAU*.793),
      level+.137*Math.cos((t-.5)*TAU*.793)]),.006,5);
    for(const side of BOTH) {
      const y=KEY+side*.152;
      cap('gold',[1.634,y,level],0,.017,.026,10);
      pipe('ink',[1.619,y-.007,level-.005],[1.619,y+.007,level+.005],.003,4);
    }
  }
  for(const side of BOTH) {
    panel('brass',[1.633,KEY+side*.124,1.46],[.014,.075,.01],0,.005,.002,2);
  }
  hoop('aged',[1.634,KEY,1.868],0,.065,.011,20,5);
  const handle=cage.getObjectByName('Lift · gate handles');
  const indicator=cage.getObjectByName('Lift · direction light');
  return visible=>{
    key.visible=visible;
    if(!visible)return;
    const lock=1-smooth(Math.abs(handle.instanceMatrix.array[12]),.048,1.55);
    const up=indicator.position.y>1.48;
    key.position.set(1.527+.016*lock,up?FACE[1]:FACE[0],KEY);
    key.rotation.x=up?0:Math.PI;
  };
}

export function carriage(world,cage) {
  const parts=workshop(world);
  const {cap,panel,pipe,cord,hoop}=parts;
  const key=switchboard(world,cage,parts);
  // Stays, bearing pins and double tracks lock the screen to the car.
  for(const side of BOTH) {
    pipe('aged',[-1.787,GATE+.079*side,3.284],[1.787,GATE+.079*side,3.284],.04,8);
    for(const level of [.093,3.212]) {
      const x=1.736*side;
      panel('ink',[x,GATE,level],[.148,.17,.121],2,.049,.021);
      cap('brass',[x,GATE,level],1,.051,.193,12);
    }
    const at=(u,h)=>[side*1.949,u,h];
    for(const z of [3.693,4.248])pipe('brass',at(-1.941,z),at(1.924,z),.032,7);
    for(let i=0;i<5;i++) {
      const u=(i-2)*.724;
      cord('gold',path(14,t=>at(u+.362*Math.cos(t*Math.PI),3.692+.554*Math.sin(t*Math.PI))),.019,6);
      for(const sign of BOTH)
        pipe('aged',at(u,3.693),at(u+sign*.208,4.145),.012,5);
      cap('gold',at(u,3.73),0,.057,.059,10);
    }
    // Decorative stays also provide a mounting for the visible rear dial.
    const stand=h=>[side*.338,-1.877,h];
    pipe('brass',stand(1.246),stand(3.564),.026,7);
    for(const h of [DIAL-.269,DIAL+.269])cap('gold',stand(h),1,.049,.169,8);
    for(const radius of [.45,.471]) {
      const bow=path(16,t=>[side*Math.cos((t-.5)*1.853)*radius,-1.849,DIAL+Math.sin((t-.5)*1.853)*radius]);
      cord('gold',bow,.014,6);
    }
    for(const sign of BOTH) {
      const x=1.133*side,y=1.231*sign;
      // Split polished trim panels catch a narrow moving highlight in the
      // upper corners without frosting the landscape at passenger height.
      panel('brass',[x,y,4.341],[.741,.354,.099],2,.171,.036,5);
      panel('jade',[x,y,4.299],[.692,.308,.086],2,.148,.032,5);
      for(let i=-4;i<=4;i++) {
        const dx=.061*i;
        const w=.115*Math.sqrt(1-dx*dx/.077);
        pipe('ink',[x+dx,y-w,4.249],[x+dx,y+w,4.249],.015,6);
      }
    }
  }
  hoop('aged',[0,0,4.311],2,.733,.056,44,7);
  for(let i=0;i<24;i++) {
    const a=i*TAU/24;
    const p=(r,h)=>[Math.cos(a)*r,Math.sin(a)*r,h];
    cap('gold',p(.787,4.303),2,.017,.065,6);
    pipe('aged',p(.851,4.348),p(1.234,4.351),.017,6);
  }
  const trim=model(parts,'cage transoms, selector and grille track',cage);
  return visible=>{
    trim.visible=visible;
    key(visible);
  };
}
