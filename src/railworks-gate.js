import {Ironwork,SIDES,collision} from './railworks-iron.js';
import {LEVEL} from './railworks-roofs.js';
import {tinted} from './village-geometry.js';
import {mulberry32,TAU} from './field.js';

const FENCE=-65.733;
const LAMP=1.681;
const LABEL=2.922;
const FLOOR=LEVEL+.006;
const CENTER=-67.81;
const HALFWAY=1.448;
const WAY=-66.233;

function direction(g,stamp,x,y,z,city) {
  const enamel=city?'lake':'signal';
  for(const sign of SIDES) {
    const post=x+sign*.648;
    g.drum('Metal','iron',post,LEVEL+1.551,z,.033,.474);
    g.drum('Brass','bronze',post,LEVEL+1.427,z,.064,.085);
  }
  g.mould('Metal','smoked',x,y,z,1.957,.546,.144,.163,.027);
  g.mould('Brass','inlay',x,y,z-.069,1.924,.511,.057,.156);
  g.mould('Enamel',enamel,x,y,z-.103,1.864,.454,.026,.143,.009);
  stamp(city?'west':'east',x,y,z-.119,1.787,.406,Math.PI);
}

function aspect(g,x,y,z,lit,ink) {
  g.pipe('Brass','tarnish',[x,y,z],[x,y,z-.084],.109,.124,16);
  g.ring('Metal','pupil',x,y,z-.092,.099,.013,0,0,18);
  g.oval('Enamel','pupil',x,y,z-.088,.186,.186,.037,0,0,0,13);
  lit.oval('Lamp',ink,x,y,z-.096,.163,.163,.053,0,0,0,14);
  lit.ring('Glow',ink,x,y,z-.117,.071,.004,0,0,18);
  // A projecting, raked half-hood leaves the signal clear from below.
  g.sheet('Metal','soot',14,1,(u,v)=>{
    const angle=TAU*(u*.536-.018);
    const nx=Math.cos(angle),ny=Math.sin(angle),r=.124+.007*v;
    return [x+nx*r,y+ny*r,z-.063-v*(.043+.099*ny),nx,ny,0,u*.42,v*.165];
  });
}

function gate({g,model,stamp,world},station){
  const {x,city,index}=station;
  const green=new Ironwork(g.slots),red=new Ironwork(g.slots);
  const z=FENCE-.082;
  const center=LEVEL+1.842;
  for(const side of SIDES) {
    const at=x+LAMP*side;
    g.turned('Brass','bronze',at,LEVEL,z,[[1.33,.083],[1.421,.093],[1.462,.108],[1.514,.069],[1.599,.053]],12);
    g.mould('Brass','tarnish',at,center,z,.363,.712,.165,.178,.032,2,5);
    g.mould('Enamel','pupil',at,center,z-.094,.325,.662,.065,.157,.021,2,5);
    aspect(g,at,center+.146,z-.123,red,'poppy');
    aspect(g,at,center-.146,z-.123,green,'inlet');
    g.drum('Metal','smoked',at,center+.357,z,.109,.037,.082);
    g.drum('Brass','bronze',at,center+.391,z,.058,.041,.038);

    // Protect the corner of the parapet without narrowing the boarding lane.
    const heel=x+side*HALFWAY;
    g.drum('Brass','tarnish',heel,LEVEL+.704,FENCE-.05,.048,1.408,.048,10);
    for(const h of [.126,1.359])
      g.drum('Brass','inlay',heel,LEVEL+h,FENCE-.05,.058,.072,.058,10);
  }
  direction(g,stamp,x+LABEL,center,z,city);
  const sign=x-2.334;
  g.drum('Metal','smoked',sign,LEVEL+1.551,z,.047,.441);
  g.pipe('Brass','brass',[sign,center,z+.057],[sign,center,z-.063],.314,.316,32);
  g.pipe('Enamel',city?'lake':'signal',[sign,center,z-.062],[sign,center,z-.09],.294,.287,32);
  g.ring('Brass','inlay',sign,center,z-.092,.261,.009,0,0,31);
  stamp('number1',sign,center,z-.095,.424,.422,Math.PI);

  g.mould('Brass','bronze',x,FLOOR+.003,WAY,1.556,.008,.262,.042,.003,1,2);
  g.mould('Enamel','smoked',x,FLOOR+.008,WAY,1.492,.007,.214,.033,.002,1,2);
  stamp('step',x,FLOOR+.013,WAY,1.218,.191,Math.PI,true);
  // Follow the authored gate matrix. The same threshold as the passage
  // guard guarantees a green lens only after the landing gate is down.
  const barrier=world.scenery.moving.get('HWGate'+index)[0];
  const proceed=model(green,' · proceed');
  const halt=model(red,' · stop');
  return ()=>{
    const clear=(LEVEL-barrier.source[13])/1.49>=.91;
    proceed.visible=clear;halt.visible=!clear;
  };
}

function pavement(g,station) {
  const {x,city,width}=station;
  const rand=mulberry32(city?32054:4816);
  if(!city) {
    // Large cast paving panels with chamfered seams between the edge tiles.
    // Eight millimetres fit under both the moving gate and the old tread inserts.
    const columns=29,rows=5,pitch=2*width/columns;
    const size=.708;
    g.sheet('Concrete','flue',1,1,(u,v)=>[x+(u-.5)*width*2,FLOOR-.003,CENTER+(v-.5)*rows*size,0,1,0,u,v]);
    for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
      const cx=x-width+i*pitch,cz=CENTER+(j-2.5)*size;
      const tone=tinted(j%4?'pavement':'granite',.932+rand()*.112);
      const uv=rand()*4;
      g.sheet('Concrete',tone,1,1,(u,v)=>[cx+.005+u*(pitch-.01),FLOOR,cz+.005+v*(size-.01),
        0,1,0,u*.608+uv,v*.523+uv]);
    }
  }
  const line=city?'lake':'signal';
  for(const hand of SIDES){
    const front=hand===1;
    const z=CENTER+hand*1.529;
    const gap=front?1.281:2.081;
    const half=(width-gap)*.5;
    for(const end of SIDES){
      const mid=x+end*(gap+half);
      g.box('FineStone',line,mid,FLOOR+.001,z,half*2,.007,.208);
      for(const sign of SIDES)g.box('Brass','inlay',mid,FLOOR+.004,z+sign*.077,half*2,.005,.018);
      if(front) {
        // A ribbon of individual grooves runs behind the brass safety rail.
        const count=Math.ceil(2*half/.142);
        for(let i=0;i<count;i++) {
          const center=x+end*(gap+(i+.5)*half*2/count);
          g.box('Metal','brass',center,FLOOR+.006,z,.024,.005,.102);
        }
      }
    }
    // Return the inlaid strip into the sill as a flush quarter-round.
    const radius=.195,edge=1.281,z0=CENTER+1.529;
    g.sheet('Brass','bronze',9,1,(u,v)=>{
      const angle=u*Math.PI*.5,r=radius+(v-.5)*.026;
      return [x+hand*(edge+radius-r*Math.sin(angle)),FLOOR+.008,
        z0+radius-r*Math.cos(angle),0,1,0,u,v];
    });
    g.box('Brass','bronze',x+hand*edge,FLOOR+.006,z0+radius+.101,.026,.004,.202);
    for(let i=0;i<14;i++){
      const at=x+hand*(.842+i*.029);
      g.box('Metal','iron',at,FLOOR+.005,WAY,.017,.009,.197);
    }
  }
  // Four tactile rows on the sill are flush with the stair nosing.
  for(let j=0;j<4;j++)g.box('Brass',j%2?'bronze':'inlay',x,FLOOR+.003,-65.761-j*.044,2.592,.011,.024);
}

export function gates(layer,scenery,stations){
  for(const station of stations) {
    const {x,name,width}=station;
    const body=new Ironwork(scenery.slots);
    for(const hand of SIDES)body.box('Metal','iron',x+hand*LAMP,LEVEL+1.802,FENCE-.179,.358,.821,.375);
    body.box('Metal','iron',x+LABEL,LEVEL+1.841,FENCE-.142,1.949,.533,.129);
    body.box('Metal','iron',x-2.334,LEVEL+1.841,FENCE-.142,.607,.607,.129);
    collision(scenery,name+'Signals',body);
    layer(name,'signal box',[x-4,LEVEL,-66.72,x+4,LEVEL+2.44,-65.54],51,kit=>gate(kit,station));
    layer(name,'safety courses',[x-width,LEVEL,-70,x+width,LEVEL+.15,-65.57],54,({g})=>pavement(g,station));
  }
}
