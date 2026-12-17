// Each foot of the tower starts at the original plinth. Only real public entrances
// carry a nameplate. The other elevations stay glazed around the corner.
import {Matrix4} from 'three';
import {mulberry32,clamp} from './field.js';
import {FINISH as F,RANGE} from './city-works.js';
import {shops} from './city-shops.js';
import {addressOf} from './city-structure.js';

const TYPES={
  DawnSpire: {shops:[14,10,8,15],styles:[1,2]},
  Ministry:  {shops:[12,10,15,4],styles:[2,1]},
  CivicCrown:{shops:[8,13,11,9],styles:[1,3]},
  Slender:   {shops:[4,9,15,0],styles:[2,3,1]},
  BandTower: {shops:[2,6,1,5,7],styles:[3,1,0]},
  Townhouse: {shops:[1,5,3,6,0,7],styles:[0,3,2]},
};
const STYLES=['canvas','marquee','fan','garden'];
const SPLIT=[-1,1];
const UNDER_CANOPY=2.98;
const corners=new Matrix4(),base=new Matrix4();
const species=gen=>2*Math.floor(6*gen());

function clockArch(kit,x,y,z,radius,ink) {
  const pieces=12,angle=Math.PI/pieces;
  const width=radius*2*Math.sin(angle*.5)+.025;
  for(let i=0;i<pieces;i++) {
    const turn=(i+.5)*angle-Math.PI*.5;
    kit.box(ink,x-Math.sin(turn)*radius,y+Math.cos(turn)*radius,z,width,.125,.183,F.stone,0,0,turn);
  }
  kit.box('inlay',x,y+radius,z+.022,.193,.239,.229);
}
function projectingSign(kit,ink,shop,x,y,bay,vertical) {
  const {box}=kit;
  // Two faces parallel to the walking direction identify an open room from
  // down the street. Chains are above a mounted traveller's head.
  const bracket=x+bay*1.51;
  const height=Math.max(4.23/vertical,y+.71);
  const length=1.849;
  const z=2.247;
  box('tarnish',bracket,height+.439,1.9,.083,.099,2.941);
  box('inlay',bracket,height+.441,3.343,.139,.166,.153);
  box('bronze',bracket,height+.602,1.158,.086,.091,1.117,F.alloy,.352);
  for(const hand of SPLIT) {
    box('brass',bracket,height+.339,z+hand*.633,.04,.231,.041);
    box(ink,bracket+.056*hand,height,z,length,.442,.041,F.sign+shop,0,Math.PI*.5*hand);
    box('inlay',bracket,height+.243*hand,z,.146,.038,length+.104);
    box('tarnish',bracket,height,z+.948*hand,.126,.494,.038);
  }
}

function awning(kit,ink,x,y,width,design) {
  const {box}=kit;
  if(design==='canvas'||design==='garden') {
    const fabric=design==='canvas'?F.cloth:F.wood;
    const ridge=.29;
    box(ink,x,y+.26,1.097,width,.083,1.88,fabric,ridge);
    box(ink,x,y-.083,1.97,width,.202,.071,fabric);
    box('inlay',x,y-.178,1.969,width+.018,.021,.087);
    for(const hand of SPLIT) {
      const edge=x+hand*(width*.49-.044);
      box('brass',edge,y+.198,1.079,.045,.056,1.78,F.alloy,ridge);
      box('tarnish',edge,y-.029,1.082,.034,.048,1.769,F.alloy,-.019);
    }
  } else if(design==='marquee') {
    box('smoked',x,y+.104,1.25,width,.181,1.57);
    box('brass',x,y+.183,1.254,width+.08,.052,1.728);
    box('inlay',x,y,1.256,width+.14,.047,1.866);
    box('noon',x,y+.083,2.046,width-.167,.069,.062,F.lamp);
  } else {
    const radius=width*.493;
    clockArch(kit,x,y+.46-radius,.503,radius,'chalk');
    box('bronze',x,y+.465-radius,.497,width,.055,.274);
  }
}
function flowerBox(kit,gen,x,y,z,width) {
  const {box,panel}=kit;
  box('patina',x,y,z,width,.29,.41);
  box('inlay',x,y+.139,z,width+.064,.066,.444);
  const count=Math.max(2,Math.ceil(width/.65));
  for(let i=0;i<count;i++){
    const p=x+width*((i+.5)/count-.5);
    const size=.63+gen()*.23,high=.39+gen()*.31;
    const variety=F.bloom+Math.floor(gen()*4);
    panel('leaf',p,y+high*.43+.068,z+.079,size,high,variety);
    panel('clover',p,y+high*.43+.081,z,size*.72,high*.86,variety,Math.PI*.37);
  }
}
function shopFront(kit,block,face,shop,style,gen) {
  const {columns,bay,storey,pier}=face;
  const playable=addressOf(block,face);
  const {box,reach}=kit;
  const ink=shops[shop][2];
  const scale=block.matrix.elements[5];
  const front=(columns%2?0:.5)*bay;
  const awningY=Math.max(UNDER_CANOPY,storey*.797,(playable?2.79:2.12)/scale+.43);
  const signY=Math.max(storey+.237,awningY+.989);
  const signWidth=clamp(bay*1.29,3.87,5.3),signHeight=signWidth*.21;
  reach(RANGE.shop);
  if(playable) {
    box('tarnish',front,signY,1.068,signWidth+.17,signHeight+.17,.32);
    box(ink,front,signY,1.244,signWidth+.088,signHeight+.088,.091,F.sign+shop);
    for(const hand of SPLIT) {
      const y=signY+hand*(signHeight*.5+.067);
      box('inlay',front,y,1.26,signWidth+.189,.037,.155);
    }
    projectingSign(kit,ink,shop,front,signY,bay,scale);
  }
  for(let j=0;j<columns;j++) {
    const x=bay*(j+.5-columns*.5);
    if(playable&&Math.abs(x-front)<.01) {
      awning(kit,ink,x,awningY,(style==='marquee'?1.32:1.06)*bay,style==='fan'?'marquee':style);
      continue;
    }
    const width=(1-pier)*bay;
    const useShade=style==='fan'||style==='canvas'||gen()>.32;
    if(useShade)awning(kit,ink,x,awningY,width+.21,style);
    if(gen()<.47||style==='garden')flowerBox(kit,gen,x,1.477,.693,width-.139);
  }
  reach(RANGE.door);
  for(let j=0;j<=columns;j++) {
    const x=bay*(j-columns*.5);
    const edge=j===0||j===columns;
    box('bronze',x,1.514,edge?.971:.839,edge?.685:.414,.159,.316);
    if(!edge&&j%2)continue;
    const y=2.52;
    box('smoked',x,y,.937,.271,.69,.243);
    box('noon',x,y,1.043,.162,.526,.127,F.lamp);
    for(const hand of SPLIT)box('brass',x,y+hand*.315,.986,.308,.055,.295);
    box('tarnish',x,y,1.111,.029,.537,.026);
  }
  for(let j=0;j<columns;j++) {
    const x=bay*(j+.5-columns*.5);
    if(playable&&Math.abs(x-front)<.01)continue;
    const width=bay*(1-pier);
    box('brass',x,1.482,.303,width+.112,.054,.611);
    box('iron',x,(storey+1.47)*.5,.046,.048,storey-1.47,.117);
    box('bronze',x,storey-.737,.054,width,.058,.156);
  }
}

function gallery(kit,face,style,gen) {
  const {columns,bay,floors,storey,pier}=face;
  const {box,reach}=kit;
  const broad=style==='marquee';
  const start=gen()>.6?2:1;
  reach(RANGE.balcony);
  for(let level=start;level<floors;level+=broad?2:3) {
    const height=level*storey+.37;
    const first=style==='canvas'?0:1;
    for(let j=first;j<columns-first;j+=broad?3:2) {
      const x=bay*(j+.5-columns*.5);
      if(!face.tier&&level===1&&Math.abs(x-(columns%2?0:.5*bay))<bay*.93)continue;
      const w=bay*(1-pier)+.337;
      if(style==='garden'||gen()<.319) {
        flowerBox(kit,gen,x,height+.258,1.16,w);
        for(const hand of SPLIT)box('smoked',x+hand*w*.357,height+.11,.639,.084,.109,1.26);
      } else {
        box('granite',x,height,.697,w+.216,.182,1.522,F.stone);
        box('brass',x,height+.102,1.371,w+.23,.085,.27);
        box('oil',x,height+.572,1.426,w,.065,.069);
        box('inlay',x,height+1.04,1.425,w+.103,.066,.093);
        for(const hand of SPLIT) {
          const at=x+hand*w*.487;
          box('smoked',at,height+.546,1.425,.075,.96,.071);
          box('brass',at,height+1.036,.816,.058,.052,1.225);
        }
        if(j%3===0)kit.shrub(x-.41,height+.063,.9,1.142,1.448,species(gen));
      }
    }
  }
  reach(RANGE.shop);
  for(let level=1;level<floors;level++) {
    const y=level*storey+.18;
    if(style==='marquee'||(style==='fan'&&level%2)) {
      box('patina',0,y,.88,face.width+1.99,.22,.47);
      box('inlay',0,y+.11,1.14,face.width+2.06,.063,.139);
    }
  }
}

function terrace(kit,face,style,gen) {
  const width=face.width;
  const {box,reach,shrub}=kit;
  const y=face.height+.805;
  const copper=style==='garden'||style==='fan';
  reach(RANGE.terrace);
  box(copper?'patina':'brass',0,y-.114,1.122,width+2.419,.154,.307);
  box('smoked',0,y+.146,.81,width+1.77,.304,.43);
  const slots=Math.floor(width/3.37);
  for(let i=0;i<slots;i++) {
    const x=width*((i+.5)/slots-.5);
    const hedged=style==='garden'||gen()<.465;
    if(hedged) {
      const h=1.352+gen()*2.915;
      const cypress=gen()>.61;
      shrub(x,y+.022,.506,cypress?h*.453:h*.912,h,cypress?12+2*Math.floor(gen()*4):species(gen));
      box('bronze',x,y+.374,.584,2.348,.438,.704);
    } else {
      box('inlay',x,y+.78,.771,.092,1.33,.092);
      box('noon',x,y+1.434,.764,.187,.219,.185,F.lamp);
    }
  }
  reach(RANGE.balcony);
  box('brass',0,y+1.116,.787,width+1.801,.073,.117);
  for(let i=-1;i<=slots*2+1;i++)box('smoked',i*width/(slots*2)-width*.5,y+.704,.768,.046,.875,.061);
}
export function frontages(kit,block) {
  const group=TYPES[block.key];
  const gen=mulberry32(4276+block.id*1501);
  const count=block.faces.length/4;
  for(let i=0;i<block.faces.length;i++) {
    const face=block.faces[i];
    const style=STYLES[group.styles[(block.index+i%4)%group.styles.length]];
    const address=addressOf(block,face);
    const shop=address?(address.sign??shops.findIndex(([name])=>name===address.name)):group.shops[(block.index*3+i)%group.shops.length];
    base.multiplyMatrices(block.matrix,face.local).multiply(corners.makeTranslation(0,-face.height*.5,0));
    if(face.tier===0) {
      kit.set(base,0,2,1,Math.hypot(face.width*.5,3));
      shopFront(kit,block,face,shop,style,gen);
    }
    kit.set(base,0,face.height*.5,1,Math.hypot(face.width,face.height)*.5);
    gallery(kit,face,style,gen);
    if(face.tier<count-1) {
      kit.set(base,0,face.height+1,0,face.width*.5+1.4);
      terrace(kit,face,style,gen);
    }
  }
}
