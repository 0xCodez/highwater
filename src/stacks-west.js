// The loft and the reading corner use different datums, just like the house
// bank. The book hinge projects 462 mm towards the reader from table centre.
import {ShaderMaterial,Mesh,PlaneGeometry,DoubleSide} from 'three';
import {color,TAU,DEG} from './field.js';
import {Bench,M,SIDES,polar} from './stacks-joinery.js';
import {PRINT} from './stacks-print.js';
import {westCases,LOFT_CASES,folio} from './stacks-bindery.js';
import {cup,glasses,pen,stems} from './stacks-furniture.js';

export const TABLE=[68,32.156,58.05],LOFT=[72,34.97,62];
const FLOOR=-.774;
const CHAIRS=[
  [-1.099,FLOOR,.08,85*DEG],[-.105,FLOOR,-1.039,-6*DEG],[1.006,FLOOR,.03,-95*DEG]
];
const TEA=[.427,.005,-.124];

export function westContact(table,loft) {
  for(const pose of CHAIRS)table.at(...pose,()=>{
    table.box('hide',0,.421,.014,.516,.109,.497);
    table.patch('hide',M.wood,9,1,(u,v)=>{
      const a=(u-.5)*2.02;
      return [.323*Math.sin(a),.449+v*.489,-.302*Math.cos(a)];
    });
  });
  for(const [x,z,n] of LOFT_CASES)loft.box('hide',x+.346,1.121,z,.288,2.277,n*1.259);
}

// Bowed steam rising over the tea. Its root stays at the liquid level and
// its upper edge fades into the view through the window, even when paused.
const steamVertex=/* glsl */`
uniform float uClock; // simulation seconds
varying vec2 steamUV;
void main() {
  steamUV=uv;
  vec3 p=position;
  p.x+=uv.y*.027*sin(uv.y*7.-uClock*1.72);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const steamFragment=/* glsl */`
uniform float uClock; // advected vapour
uniform vec3 uMist;   // palette colour
varying vec2 steamUV;
void main() {
  float y=steamUV.y;
  float x=(steamUV.x-.5)*2.;
  float sweep=sin(uClock*2.3-y*8.)*.39;
  float v=exp(-19.*pow(abs(x-sweep*.71),2.))+.74*exp(-31.*pow(abs(x+.26+y*sweep),2.));
  float edge=(1.-smoothstep(.21,1.,y))*smoothstep(.0,.13,y);
  gl_FragColor=vec4(uMist,.17*edge*v*(.69+.31*sin(14.*y-uClock*3.1)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function vapour(group,material) {
  const uniforms={uClock:material.uniforms.uClock,uMist:{value:color('glint')}};
  const ink=new ShaderMaterial({uniforms,vertexShader:steamVertex,fragmentShader:steamFragment,
    transparent:true,depthWrite:false,side:DoubleSide,forceSinglePass:true});
  const mesh=new Mesh(new PlaneGeometry(.142,.257,1,12),ink);
  mesh.name='Hot tea · rising steam';mesh.userData.sweep=.126;
  mesh.position.set(TEA[0],TEA[1]+.225,TEA[2]);
  group.add(mesh);return mesh;
}

function windsor(group,material) {
  const g=new Bench(4.23);
  for(const sx of SIDES)for(const sz of SIDES){
    const x=.184*sx,z=.166*sz;
    g.rod('hide',[x*1.31,0,z*1.26],[x,.421,z],t=>.016+.013*t,M.wood,9);
    g.bead('seam',x*1.202,.136,z*1.171,.027,.056,.027,M.wood,10);
    g.ring('brass',x*1.286,.034,z*1.236,.019,.005,M.gilt,9);
    if(sz<0)g.rod('seam',[x,.399,z],[x*1.12,.935,z*1.313],.018,M.wood,9);
  }
  for(const side of SIDES)g.rod('hide',[.222*side,.16,-.196],[.222*side,.16,.196],.013,M.wood);
  g.rod('seam',[-.224,.16,0],[.224,.16,0],.013,M.wood);
  g.board('hair',0,.393,.01,.542,.073,.502,.121);
  g.board('seam',0,.442,.011,.521,.089,.487,.116,M.hide);
  g.bead('mill',0,.477,0,.24,.031,.217,M.hide,21,8);
  // The bent hoop and scarf joint extend below the crest. Alternating cane
  // strips arch forward at their crossings.
  const bow=(t,h)=>{
    const a=(t-.5)*2.118;
    return [.311*Math.sin(a),h+.039*Math.cos(a),-.306*Math.cos(a)];
  };
  for(const h of [.652,.895,.918])g.tube('hide',23,t=>bow(t,h),h>.9?.029:.016,M.wood,9);
  for(const edge of [0,1])g.tube('seam',11,t=>bow(edge,.408+t*.509),.024,M.wood,8);
  for(let j=0;j<17;j++)g.tube(j%2?'cord':'honey',7,t=>bow(j/16,.647+.247*t),.0056,M.wool,4);
  for(let i=0;i<7;i++)g.tube(i%2?'honey':'cord',32,t=>{
    const p=bow(t,.674+.031*i);
    p[2]+=.005*Math.cos(16*t*Math.PI+i*Math.PI);return p;
  },.0046,M.wool,4);
  g.tube('brass',22,t=>bow(t,.943),.004);
  for(let j=0;j<15;j++)g.bead('brass',(j-7)*.023,.431,.256,.0038,.0038,.0038,M.gilt,5,3);
  g.build(group,material,'Bentwood and woven cane',CHAIRS);
}

function pedestal(g) {
  g.disk(PRINT.rug,0,FLOOR+.004,.131,1.616,M.carpet,true,58);
  g.lathe('hide',0,FLOOR,0,[[.37,0],[.383,.022],[.369,.049],[.224,.074],[.154,.093],[.176,.124],[.132,.156],
    [.111,.213],[.142,.281],[.126,.437],[.104,.484],[.127,.512],[.232,.548],[.27,.611],[.39,.666]],M.wood,27);
  for(const [r,h] of [[.373,.022],[.171,.125],[.118,.233],[.13,.497],[.258,.606]])g.ring('brass',0,FLOOR+h,0,r,.008);
  for(let i=0;i<12;i++) {
    const a=i*TAU/12;
    g.tube('seam',13,t=>polar(a,.136+.253*t*t,FLOOR+.343+.329*t),.024,M.wood,7);
  }
  g.lathe('seam',0,0,0,[[.86,-.117],[.884,-.102],[.885,-.078],[.869,-.064],[.87,-.041],[.891,-.025],
    [.887,-.008],[.871,0],[.74,0],[.736,-.002],[.001,-.002]],M.wood,72);
  for(const [r,h] of [[.883,-.094],[.873,-.048],[.887,-.014],[.846,0],[.741,0]])g.ring('brass',0,h,0,r,.0043,M.gilt,64);
  g.lathe('lake',0,0,0,[[.735,0],[.0001,0]],M.hide,68);
  for(const r of [.684,.708])g.ring('honey',0,.0011,0,r,.0017,M.gilt,59);
  for(let j=0;j<56;j++) {
    const a=j*TAU/56;
    g.face(j%2?'cord':'tarnish',M.wood,polar(a,.753,.0007),polar(a+.018,.786,.0007),
      polar(a+.055,.834,.0007),polar(a+.03,.779,.0007));
  }
}

function personal(g) {
  // Clear x -0.47 to 0.17, z 0.25 to 0.68 for the actual book, turn and
  // folded leaf. The note can be read before the player opens the cover.
  g.top(PRINT.oaks,.004,.07132,.462,.275,.389);
  g.at(-.093,.001,-.171,-.136,()=>{
    g.box('twine',0,.003,0,.49,.005,.438,M.paper);
    g.top(PRINT.map,0,.006,0,.483,.432);
  });
  g.at(.327,.002,.245,-.134,()=>{
    g.box('cord',0,0,0,.224,.004,.266,M.paper);
    g.top(PRINT.letter,0,.003,0,.219,.261);
    pen(g,.133,.006,0,1.18,1.36);
  });
  g.at(-.419,.003,.069,-.217,()=>{
    g.box('twine',0,.001,0,.256,.003,.13,M.paper);
    g.top(PRINT.ticket,0,.004,0,.25,.124);
    g.bead('flag',.101,.011,.027,.021,.008,.019,M.hide,13);
    g.ring('jewel',.101,.017,.027,.014,.0019,M.hide,14);
    for(const s of SIDES)g.rod('signal',[.094,.021,.027],[.104,.021,.027+s*.009],.0014,M.hide,5);
  });
  cup(g,...TEA,-.327,'quartz');
  glasses(g,.112,.011,.021,-.466,1.19);
  folio(g,'signal',-.408,.009,-.247,.368,.281,.059,.198);
  folio(g,'hair',-.383,.068,-.258,.331,.236,.047,.028,true);
  g.at(.093,.005,-.551,0,()=>stems(g,0,0,0,6133),.723);
  // A dropped stem and one loose petal beside the writing pad.
  g.at(.332,.006,.434,.329,()=>{
    g.tube('larch',10,t=>[(t-.5)*.201,.002,.017*Math.sin(Math.PI*t)],.0018,M.wood);
    for(let j=0;j<6;j++)for(const side of SIDES) {
      const x=-.053+.027*j;
      g.patch(j%2?'willow':'larch',M.linen,2,5,(u,v)=>[
        x+.033*v+.012*(u-.5)*Math.sin(v*Math.PI),.004+.008*Math.sin(v*Math.PI),.013+side*(.008+.006*j)*v]);
    }
  });
}
function readingLight(g) {
  g.at(-.658,1.546,-.151,0,()=>{
    g.lathe('tarnish',0,0,0,[[.033,.136],[.051,.191],[.048,.219],[.029,.255],[.014,.269],[.012,1.004]],M.gilt,12);
    g.lathe('brass',0,0,0,[[.128,1.004],[.112,.961],[.059,.951],[.043,.922]],M.gilt,16);
    for(let j=0;j<18;j++) {
      const a=j*TAU/18;
      const segment=(u,v)=>polar(a+u*TAU/18,.281-.196*Math.sin(v*1.349),.016+.212*v-.023*Math.sin(u*Math.PI)*(1-v));
      g.patch(j%3?'lake':'patina',M.enamel,6,8,segment);
      g.tube('brass',8,t=>segment(0,t),.005);
      g.tube('inlay',8,t=>segment(t,0),.007);
    }
    g.bead('noon',0,.071,0,.153,.081,.153,M.light,28,9);
    g.ring('brass',0,.165,0,.127,.007,M.gilt,24);
  });
  // The window remains transparent, including the line of sight to the mill.
  for(const offset of [-1.698,1.747]){
    g.at(offset,.046,-2.113,0,()=>{
      g.box('hide',0,.263,.022,.043,.396,.064);
      g.rod('brass',[0,.156,.072],[0,.344,.072],.018);
      g.rod('bronze',[0,.232,.082],[.147,.232,.099],.013);
      g.bead('brass',.141,.232,.099,.017);
    });
  }
}

// The illustrations sit on the surveyed bowed leaf. Use the same source
// matrix as the story mechanism, so a paused turn or a reset stays aligned.
function endpaper(group,material,scenery) {
  const sheet=new Bench();
  for(const face of SIDES) {
    sheet.patch('glint',M.ink,12,1,(u,v)=>{
      const x=.011+.267*(face<0?1-u:u);
      const y=-.0145+.0021*Math.sin(Math.PI*x/.273)+face*.00329;
      return [x,y,(.5-v)*.385,.819+.181*Math.sin(Math.PI*u)**.36];
    },face<0?PRINT.score:PRINT.seal);
  }
  const page=sheet.build(group,material,'The two oaks · illustrated endpaper');
  page.userData.sweep=.921;page.matrixAutoUpdate=false;
  return ()=>{
    const leaf=scenery.moving.get('HWBookLeaf')?.[0];
    const cover=scenery.moving.get('HWBookCover')?.[0];
    page.visible=page.visible&&!!leaf&&!!cover&&!leaf.hidden[0]&&cover.source[0]<.99999;
    if(!page.visible)return;
    page.matrix.fromArray(leaf.source);
    for(let axis=0;axis<3;axis++)page.matrix.elements[12+axis]-=TABLE[axis];
    page.matrixWorldNeedsUpdate=true;
  };
}
export function westTable(group,material,stats,scenery) {
  const g=new Bench(4.23);
  pedestal(g);readingLight(g);personal(g);
  windsor(group,material);
  g.build(group,material,'West window · maps and tea');
  const steam=vapour(group,material),turn=endpaper(group,material,scenery);
  return (t,eye)=>{
    turn();
    steam.rotation.y=Math.atan2(eye.x-TABLE[0]-TEA[0],eye.z-TABLE[2]-TEA[2]);
  };
}

export function loft(group,material,stats) {
  westCases(group,material,stats);
  const g=new Bench(4.23);
  // Brass library lights on curved arms, illuminating the top row without
  // occupying the aisle between the two old freestanding sections.
  for(const [x,z,count] of LOFT_CASES)for(let i=0;i<count;i++)g.at(x,0,z+(i-(count-1)/2)*1.259,Math.PI/2,()=>{
    for(const s of SIDES) {
      g.tube('brass',9,t=>[.166*s,2.292+.096*Math.sin(t*Math.PI),.211+.422*t],.011);
      g.ring('bronze',.166*s,2.287,.211,.036,.008,M.gilt,12);
    }
    g.patch('brass',M.gilt,1,11,(u,v)=>[(u-.5)*.546,2.254+.078*Math.sin(Math.PI*v),.634+.077*Math.cos(Math.PI*v)]);
    g.bead('noon',0,2.267,.639,.238,.026,.057,M.light,14,7);
    for(const side of SIDES)g.bead('tarnish',side*.269,2.284,.634,.012,.049,.077);
  });
  g.build(group,material,'West loft · shelf lights');
  return ()=>{};
}
