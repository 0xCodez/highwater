// Static elements only. The carriage, landing gate, boarding gap and both
// hoists are owned by the railway simulation and can move independently.
import {BoxGeometry,BufferAttribute,BufferGeometry,Matrix4,Vector3} from 'three';
import {FINISH as F,RANGE} from './city-works.js';

const FIXED=new Matrix4();
const LEVEL=48.465;
const STATIONS=[
  {centre:16.5,half:15.33,mill:true,ceiling:53.798},
  {centre:551.9,half:31.84,mill:false,ceiling:57.57},
];
const SIDES=[-1,1];
const PARAPETS=[
  {z:-65.677,hand:-1,gap:1.324},
  {z:-69.991,hand:1,gap:2.16},
];
const PITCH=.782;
const INLAY_WIDTH=.616;
const INLAY_HEIGHT=1.031;

function panelInserts(kit,station) {
  const {box,reach}=kit;
  const {centre,half,mill}=station;
  for(const {z,hand,gap} of PARAPETS)for(const side of SIDES) {
    const span=half-gap;
    const mid=centre+side*(half+gap)*.5;
    const colour=mill?'hide':'smoked';
    kit.set(FIXED,mid,LEVEL+.58,z,span*.5);
    reach(RANGE.door);
    box('bronze',mid,LEVEL+.074,z+hand*.029,span,.075,.063);
    box('tarnish',mid,LEVEL+1.307,z+hand*.018,span,.049,.066);
    const inset=mill?F.millPanel:F.cityPanel;
    for(let i=0;i<Math.floor(span/PITCH);i++){
      const x=centre+side*(gap+(i+.5)*PITCH);
      if(i%4===2||i===0) {
        box(colour,x,LEVEL+.707,z+hand*.024,INLAY_WIDTH,INLAY_HEIGHT,.065,inset);
      } else {
        box('tarnish',x,LEVEL+.704,z+hand*.013,.563,.977,.029);
        box(colour,x,LEVEL+.704,z+hand*.027,.527,.938,.039,F.wood);
      }
    }
    // Brass light wells mark either side of the boarding lane.
    const x=centre+side*(gap+.24);
    box('brass',x,LEVEL+1.042,z+hand*.072,.311,.317,.056);
    box('noon',x,LEVEL+1.042,z+hand*.105,.239,.242,.047,F.lamp);
    box('tarnish',x,LEVEL+1.043,z+hand*.135,.035,.266,.034);
    box('tarnish',x,LEVEL+1.043,z+hand*.135,.261,.035,.034);
    if(hand>0)continue;
    reach(RANGE.knob);
    for(let i=0;i<Math.floor(span/PITCH);i++) {
      const u=centre+side*(gap+(i+.5)*PITCH);
      box('brass',u,LEVEL+.014,z-.427,.721,.023,.139);
      for(const stripe of SIDES)box('smoked',u+.189*stripe,LEVEL+.026,z-.422,.316,.011,.053);
    }
  }
}
function standard(kit,station) {
  const {box,reach,panel}=kit;
  const {mill,centre,ceiling}=station;
  const ink=mill?'hide':'smoked';
  const nameIndex=mill?17:16;
  const lineIndex=mill?19:18;
  const y=LEVEL+3.413,z=-67.791;
  const height=ceiling-y;
  kit.set(FIXED,centre,y,z,9);
  reach(RANGE.shop);
  for(const side of SIDES) {
    const x=centre+side*(mill?4.87:8.2);
    box(ink,x,y,z,3.72,.871,.149);
    box(ink,x,y,z-.102,3.601,.769,.074,F.sign+nameIndex,0,Math.PI);
    box(ink,x,y,z+.102,3.601,.769,.074,F.sign+nameIndex);
    for(const hand of SIDES) {
      box('brass',x,y+.429*hand,z,3.814,.055,.324);
      box('bronze',x+1.43*hand,y+height*.5+.19,z,.054,height-.27,.049);
    }
    box('inlay',x,y-.462,z,3.608,.049,.15);
    box('noon',x,y-.49,z,3.294,.039,.096,F.lamp);
  }
  // This clock faces along the platform. Neither it nor the slim suspension
  // rods cover the boarding cue when viewed from the lift entrance.
  const ribs=18;
  for(let i=0;i<ribs;i++) {
    const turn=i*Math.PI*2/ribs;
    box('tarnish',centre,y+.304+.642*Math.cos(turn),z+.642*Math.sin(turn),.208,.081,.237,F.alloy,turn);
    box('brass',centre,y+.304+.68*Math.cos(turn),z+.68*Math.sin(turn),.096,.038,.248,F.alloy,turn);
  }
  for(const hand of SIDES){
    panel('quartz',centre+hand*.115,y+.304,z,1.361,1.361,F.clock,hand*Math.PI*.5);
    box('brass',centre,y+height*.5+.407,z+hand*.261,.09,height-.732,.076);
  }
  box('smoked',centre,y+.956,z,.33,.126,.834);
  box(ink,centre,52.304,-71.505,4.27,.704,.086,F.sign+lineIndex);
}
function columns(kit) {
  const {box,reach}=kit;
  const z=-69.45;
  for(let i=0;i<9;i++) {
    const x=515+8.2*i;
    kit.set(FIXED,x,52.47,z,5.12);
    reach(RANGE.shop);
    box('smoked',x,LEVEL+.163,z,1.014,.311,1.115);
    box('brass',x,LEVEL+.331,z,1.034,.119,1.132);
    box('patina',x,55.45,z,1.041,.494,1.122);
    for(const hand of SIDES) {
      box('inlay',x+hand*.462,52.109,z,.047,6.683,1.055);
      box('tarnish',x+hand*.478,52.084,z,.061,6.152,.721);
      box('smoked',x+hand*.502,52.084,z,.05,6.096,.653);
      box('bronze',x+hand*.523,52.029,z,.028,5.938,.069);
      box('brass',x,55.45+hand*.292,z,1.154,.11,1.255);
      box('patina',x+hand*.912,56.273,z,.289,2.445,.514,F.alloy,0,0,-hand*.689);
      box('bronze',x+hand*.891,56.311,z+.253,.132,2.437,.079,F.alloy,0,0,-hand*.689);
      box('brass',x+.422*hand,52.124,z+.524,.068,6.158,.042);
    }
    box('smoked',x,51.994,z+.529,.66,6.152,.046);
    for(let j=-1;j<=1;j++) {
      const height=j===0?5.87:5.503;
      box('bronze',x+j*.158,52.102,z+.555,.073,height,.034);
    }
    box('patina',x,50.392,z+.55,.524,1.033,.173);
    box('worklight',x,50.393,z+.63,.363,.855,.097,F.lamp);
    box('inlay',x,50.393,z+.685,.024,.876,.03);
    for(const hand of SIDES)box('brass',x,50.393+hand*.408,z+.617,.513,.113,.177);
  }
  // A line of ribs breaks up the large expanse of canopy from the air.
  kit.set(FIXED,547.8,58.414,-61,38);
  reach(RANGE.terrace);
  for(let i=0;i<=40;i++) {
    const x=511.714+i*1.804;
    for(const hand of SIDES)box('bronze',x,58.63,-61+hand*5.592,.097,.202,11.309,F.alloy,hand*.046);
  }
  box('patina',547.8,59.026,-61,72.114,.274,.412);
}

// Both cul-de-sacs and the extra eight metres of the west wing were left open
// outside the stock MeridianStop. Build one indexed contact body from the very
// same box dimensions that feed the visible railing batch.
function outerRail(kit,scenery) {
  const {box,reach}=kit;
  const unit=new BoxGeometry();
  const points=[],indices=[],corner=new Vector3();
  const y=LEVEL;
  const west=511.784,east=583.737;
  const north=-70.026,south=-65.605,join=520.16;
  function bar(ink,x,alt,z,w,h,d) {
    box(ink,x,alt,z,w,h,d);
    const first=points.length/3;
    const shape=unit.attributes.position;
    for(let i=0;i<shape.count;i++) {
      corner.fromBufferAttribute(shape,i);
      points.push(x+corner.x*w,alt+corner.y*h,z+corner.z*d);
    }
    for(const id of unit.index.array)indices.push(first+id);
  }
  function segment(x,z,width,along) {
    kit.set(FIXED,x,y+.625,z,width*.5);
    reach(RANGE.terrace);
    for(const [alt,h,ink] of [[.11,.19,'patina'],[.473,.062,'bronze'],[.961,.072,'smoked'],[1.213,.108,'brass']]) {
      bar(ink,x,y+alt,z,along?width:.102,h,along?.102:width);
    }
    const posts=Math.ceil(width/.93);
    for(let i=0;i<=posts;i++) {
      const shift=width*(i/posts-.5);
      const cx=x+(along?shift:0),cz=z+(along?0:shift);
      bar('smoked',cx,y+.609,cz,.088,1.236,.088);
      box('inlay',cx,y+1.095,cz,.123,.126,.126);
      if(i%2===0)box('noon',cx,y+1.294,cz,.096,.097,.096,F.lamp);
    }
  }
  for(const z of [north,south])segment((west+join)*.5,z,join-west,true);
  for(const x of [west,east])segment(x,(north+south)*.5,south-north,false);
  const body=new BufferGeometry();
  const materialId=new Uint8Array(points.length/3).fill(scenery.slots.indexOf('Metal'));
  body.setAttribute('position',new BufferAttribute(new Float32Array(points),3));
  body.setAttribute('materialId',new BufferAttribute(materialId,1));
  body.setIndex(indices);body.computeBoundingBox();
  const fixed={key:'MeridianOuterRail',motion:'',n:1,placements:[0,0,0,0,1,1,1,0,0],floor:true};
  scenery.contact.register(fixed,body);
  unit.dispose();
}
export function stations(kit,scenery) {
  for(const station of STATIONS) {
    panelInserts(kit,station);
    standard(kit,station);
  }
  columns(kit);
  outerRail(kit,scenery);
}
