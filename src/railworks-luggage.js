import {Ironwork,SIDES,run,collision} from './railworks-iron.js';
import {LEVEL} from './railworks-roofs.js';
import {tinted} from './village-geometry.js';
import {TAU,mulberry32} from './field.js';

const TRUCK={x:-4.472,z:-69.168,top:LEVEL+.563};
const DEPOT=-67.81;
const COFFER_TOP=LEVEL+.704;
const CASE_HEIGHT=.558;

// One curved shell per valise. The two pressed faces are joined by welting.
// Carry the paper label round with the case, including the oblique ones.
export function suitcase({g,stamp},x,y,z,w,yaw,leather,label=0){
  const bag=new Ironwork(g.slots);
  const lift=CASE_HEIGHT*.5;
  const shade=tinted(leather,.79);
  bag.mould('Leather',leather,0,lift,0,1,CASE_HEIGHT,.392,.079,.045,2,4);
  bag.mould('Leather',shade,0,lift,0,1.014,CASE_HEIGHT+.008,.034,.079,.011);
  for(const hand of SIDES) {
    const u=hand*.327;
    bag.mould('Leather','hide',u,lift,0,.059,CASE_HEIGHT+.014,.408,.047,.006,0,3);
    bag.mould('Brass','brass',u,.389,.214,.088,.098,.021,.023,.006,2,2);
    bag.mould('Leather','seam',u,.384,.225,.061,.068,.014,.017,.003,2,1);
    bag.box('Brass','inlay',u,.392,.237,.015,.058,.012);
    const catchX=hand*.171;
    bag.mould('Brass','bronze',catchX,.552,0,.092,.049,.131,.029,.008,1,2);
    bag.pipe('Brass','tarnish',[catchX,.586,-.051],[catchX,.586,.051],.021,.021,8);
    // Folded brass guards wrap down over both corners of the front lid.
    for(const top of SIDES) {
      const corner=run(5,u=>{
        const a=u*Math.PI*.5;
        return [hand*(.413+.071*Math.cos(a)),lift+top*(.19+.075*Math.sin(a)),.18];
      });
      bag.tube('Brass','tarnish',corner,.018,5);
      bag.pipe('Brass','brass',[hand*.444,lift+top*.204,.188],[hand*.444,lift+top*.204,.207],.012,.011,6);
    }
  }
  bag.tube('Leather','hair',[[-.17,.573,0],[-.166,.619,0],[-.138,.643,0],[-.107,.647,0],
    [.098,.647,0],[.135,.642,0],[.16,.625,0],[.17,.578,0]],.024,7);
  bag.pipe('Leather','seam',[-.098,.649,0],[.097,.649,0],.029,.029,9);
  bag.mould('Brass','tarnish',0,.464,.197,.142,.092,.027,.027,.006,2,2);
  bag.pipe('Metal','soot',[0,.469,.209],[0,.469,.217],.014,.014,7);
  bag.box('Metal','soot',0,.447,.214,.011,.026,.006);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  g.put(bag,x,y,z,yaw,w);
  stamp('label'+label,x+w*(.206*s-.104*c),y+.229*w,z+w*(.206*c+.104*s),w*.276,w*.087,yaw);
}

function packet({g,stamp},x,y,z,width,h,depth,ink='twine',label=1){
  const mid=y+h*.5;
  g.mould('Cloth',ink,x,mid,z,width,h,depth,.04,.014,1,2);
  for(const hand of SIDES) {
    const cx=x+hand*width*.324;
    g.mould('Cloth','hide',cx,mid,z,.011,h+.012,depth+.011,.027,.003,0,2);
    const side=x+hand*width*.501;
    for(const top of SIDES) {
      g.triangle('Cloth',tinted(ink,.924),[side,mid,z],
        [side,mid+top*(h*.49-.012),z+depth*.46],[side,mid+top*(h*.49-.012),z-depth*.46]);
    }
  }
  g.mould('Cloth','seam',x,mid,z,width+.012,h+.011,.013,.024,.003,2,2);
  g.ring('Cloth','hide',x+width*.328,y+h+.021,z,.025,.005,Math.PI*.32,0,9);
  stamp('label'+label,x-.054,mid,z+depth*.5+.004,width*.474,Math.min(h*.45,width*.14),0);
  stamp('stamp',x+width*.181,y+h+.002,z+.067,.083,.083,0,true);
}

function sack({g,stamp},x,y,z,size,ink,angle=0){
  const canvas=new Ironwork(g.slots);
  const sections=[[0,.229],[.048,.286],[.196,.317],[.418,.294],[.607,.229],
    [.711,.127],[.778,.102],[.827,.14],[.897,.165],[.923,.125]];
  canvas.sheet('Cloth',ink,26,sections.length-1,(u,v,i,j)=>{
    const theta=TAU*u,c=Math.cos(theta),s=Math.sin(theta);
    const [h,r]=sections[j];
    const rib=Math.sin(8*theta+h*.91)+.46*Math.sin(14*theta-h*2.7);
    const crease=.011+.014*v;
    const dr=1+.086*Math.cos(3*theta+.28)+.341*crease*Math.sin(theta*17);
    const radius=r*dr+rib*crease;
    const fall=j===0?-.77:j===1?-.326:j===5?.442:j===4?.351:j===6?.13:j===7?-.551:.067;
    const dx=c+.136*crease*Math.cos(theta),dz=s;
    const gain=1/Math.hypot(dx,fall,dz);
    return [c*radius+.072*h*h,h+(j===9?.043* Math.sin(theta*3):0),s*radius*.886,
      dx*gain,fall*gain,dz*gain,u*2,h*1.19,tinted(ink,.895+.078*rib+.046*Math.cos(theta))];
  });
  canvas.drum('Cloth','hide',.057,.857,0,.099,.011,.104,10);
  for(let i=0;i<3;i++)canvas.tube('Cloth','cord',run(17,t=>[.047+.136*Math.cos(t*TAU),.754+i*.016,.111*Math.sin(t*TAU)]),.012,5);
  for(const hand of SIDES)canvas.tube('Cloth','twine',[[.062,.772,.111],
    [.116*hand,.717,.148],[.187*hand,.593,.173],[.211*hand,.466,.179]],.009,5);
  canvas.mould('Cloth','signal',0,.42,.27,.337,.105,.062,.022,.005,2,2);
  for(const side of SIDES)canvas.tube('Cloth','cord',[[side*.15,.483,.161],
    [side*.15,.466,.304],[side*.15,.376,.304],[side*.15,.348,.164]],.0045,4);
  g.put(canvas,x,y,z,angle,size);
  stamp('mail',x+size*.307*Math.sin(angle),y+.422*size,z+size*.307*Math.cos(angle),
    size*.271,size*.065,angle);
}

function trolley(kit) {
  const {g}=kit;
  const {x,z,top}=TRUCK;
  // Returned steel handles and spoked hubs wrap the existing timber truck.
  for(const end of SIDES) {
    const at=x+end*.871;
    g.tube('Metal','smoked',[[at,LEVEL+.391,z-.487],[at,LEVEL+1.557,z-.487],
      [at,LEVEL+1.633,z-.476],[at,LEVEL+1.674,z-.423],[at,LEVEL+1.697,z-.348],
      [at,LEVEL+1.697,z+.348],[at,LEVEL+1.674,z+.423],[at,LEVEL+1.633,z+.476],
      [at,LEVEL+1.557,z+.487],[at,LEVEL+.391,z+.487]],.034,8);
    g.pipe('Leather','seam',[at,LEVEL+1.697,z-.271],[at,LEVEL+1.697,z+.271],.041,.041,10);
    for(const side of SIDES) {
      const edge=z+.584*side;
      const center=LEVEL+.207;
      const near=edge+side*.007;
      g.ring('Metal','soot',at,center,edge,.177,.026,0,0,18);
      g.ring('Brass','brass',at,center,near,.141,.012,0,0,16);
      for(let i=0;i<8;i++) {
        const theta=i*TAU/8;
        g.beam('Metal','slate',[at,center,near],[at+.155*Math.cos(theta),center+.155*Math.sin(theta),near],.018);
      }
      g.pipe('Brass','bronze',[at,center,edge],[at,center,edge+.056*side],.068,.047,7);
      for(const h of [.594,1.528,1.574])g.drum('Brass','brass',at,LEVEL+h,z+side*.487,.041,.041,.044,8);
      g.box('Metal','iron',x,LEVEL+.483,z+side*.569,2.233,.081,.022);
    }
  }
  // The rear row is taller than the mixed bundles along the aisle.
  sack(kit,x-.408,top,z-.199,.962,'twine',-.26);
  sack(kit,x+.229,top,z-.194,.869,'cord',.27);
  packet(kit,x-.609,top,z+.239,.661,.248,.423);
  packet(kit,x-.584,top+.254,z+.226,.571,.191,.381,'cork',0);
  suitcase(kit,x+.027,top,z+.224,.548,-.073,'weave',2);
  suitcase(kit,x+.603,top,z+.194,.533,.064,'mill',0);
}

function baggage(kit){
  const {g,stamp}=kit;
  for(let i=0;i<3;i++){
    const x=-9.784+.051*i,z=DEPOT+(i-1)*1.238;
    const y=LEVEL+.016;
    // Leave the original locks and timber runners visible. Add raised
    // corner caps, punched case numbers and a folded shipping label.
    for(const side of SIDES) {
      const front=x+1.067*side;
      for(const hand of SIDES) {
        g.mould('Brass','tarnish',front,y+.42,z+hand*.354,.041,.414,.098,.034,.008,0,2);
        for(const h of [.261,.577])g.pipe('Brass','inlay',[front,y+h,z+hand*.354],
          [front+side*.039,y+h,z+hand*.354],.018,.014,7);
      }
    }
    stamp('label'+i,x+1.023,y+.263,z+.224,.137,.056,Math.PI*.5);
    stamp('stamp',x+.189,y+.666,z+.196,.169,.163,Math.PI*.5,true);
  }
  suitcase(kit,-9.382,COFFER_TOP,DEPOT-1.238,1.019,1.381,'signal',0);
  suitcase(kit,-10.034,COFFER_TOP,DEPOT-1.206,.944,1.739,'hide',1);
  packet(kit,-9.86,COFFER_TOP,DEPOT,.769,.267,.526,'cord');
  packet(kit,-9.867,COFFER_TOP+.271,DEPOT,.657,.174,.503,'twine',2);
  sack(kit,-9.827,COFFER_TOP,DEPOT+1.246,1.082,'twine',1.41);
  sack(kit,-9.217,COFFER_TOP,DEPOT+1.226,.855,'weave',1.744);
}

function pigeonholes({g,glass,stamp}) {
  const rand=mulberry32(2711);
  const x=-13.118,z=DEPOT;
  const y=LEVEL+2.616;
  // Wired glazing and a row of narrow sorting bins form an end wall without
  // closing off the view up the wooded cutting.
  const windowY=LEVEL+3.074;
  glass.panel('Glass','summer',x,windowY,z,4.283,3.722,Math.PI*.5);
  for(let i=-4;i<=4;i++)
    g.box('Metal','smoked',x,windowY,z+i*.537,.151,3.799,i%2?.053:.091);
  for(let i=0;i<4;i++)
    g.box('Metal','iron',x,windowY-1.879+i*1.266,z,.173,.074,4.346);
  for(const hand of SIDES){
    const shelf=z+hand*1.361;
    g.mould('DarkWood','hide',x+.171,LEVEL+1.426,shelf,.287,1.311,1.357,.048,.021,0,2);
    for(let j=0;j<4;j++){
      const bottom=LEVEL+.778+j*.311;
      g.box('Oak','cedar',x+.348,bottom,shelf,.284,.053,1.371);
      for(let i=0;i<3;i++){
        const near=shelf+(i-1)*.454;
        const n=1+Math.floor(rand()*4);
        if((i+2*j+hand)%3===0) {
          // A sealed mailer leans into each open bin. The triangular flap
          // and wax button face the sorting aisle.
          const face=x+.452,top=bottom+.226,span=.168;
          g.box('Cloth','twine',face-.016,top-.095,near,.031,.19,2*span);
          g.triangle('Cloth','tag',[face,top,near-span],[face,top,near+span],[face,top-.119,near]);
          g.pipe('Enamel','signal',[face,top-.114,near],[face+.012,top-.114,near],.022,.021,7);
        } else for(let k=0;k<n;k++){
          const ink=['twine','tag','chalk','cord'][Math.floor(rand()*4)];
          const px=x+.347+rand()*.022;
          const py=bottom+.057+k*.052;
          g.box('Cloth',ink,px,py,near,.227,.049,.252+rand()*.106,rand()*.126-.063);
          if(n>1)g.box('Cloth','hide',px+.115,py,near-.038,.01,.054,.011);
        }
      }
      g.box('Brass','bronze',x+.501,bottom,shelf,.026,.045,1.371);
    }
    for(let i=0;i<=3;i++)g.box('Oak','cedar',x+.321,LEVEL+1.357,shelf+(i-1.5)*.454,.334,1.25,.047);
    g.box('Oak','cedar',x+.347,LEVEL+2.012,shelf,.406,.064,1.387);
    g.drum('Brass','tarnish',x+.314,y+1.513,z+hand*1.391,.026,2.384);
  }
  g.mould('Brass','bronze',x+.314,y,z,.191,.791,3.854,.221,.03,0,4);
  g.mould('Enamel','smoked',x+.416,y,z,.066,.714,3.725,.201,.02,0,4);
  stamp('parcels',x+.455,y,z,3.612,.621,Math.PI*.5);
  g.mould('BlueIron','patina',x+.281,LEVEL+.685,z,.448,1.298,1.315,.068,.016,0,3);
  stamp('crest',x+.512,LEVEL+.772,z,.783,.599,Math.PI*.5);
  for(const hand of SIDES){
    const base=z+hand*2.193;
    g.box('DarkWood','hide',-6.101,LEVEL+.219,base,14.211,.359,.097);
    g.box('Brass','tarnish',-6.101,LEVEL+.389,base-hand*.064,14.211,.061,.047);
    g.tube('Oak','cedar',[[-13.184,LEVEL+1.122,base],[1.127,LEVEL+1.122,base]],.069,8);
  }
}

function depotContacts(scenery){
  const body=new Ironwork(scenery.slots);
  body.box('Metal','iron',-13.03,LEVEL+2.496,DEPOT,.211,5.015,4.372);
  for(const hand of SIDES)
    body.box('Oak','hide',-12.804,LEVEL+1.428,DEPOT+hand*1.361,.426,1.308,1.386);
  const {x,z,top}=TRUCK;
  body.box('Cloth','twine',x,top+.241,z+.204,1.976,.482,.472);
  body.box('Cloth','twine',x-.094,top+.399,z-.181,1.231,.798,.512);
  for(const hand of SIDES)body.box('Metal','iron',x+hand*.871,LEVEL+1.696,z,.072,.072,.934);
  body.box('Leather','hide',-9.699,COFFER_TOP+.283,DEPOT-1.224,1.198,.567,.974);
  body.box('Cloth','twine',-9.861,COFFER_TOP+.224,DEPOT,.776,.448,.51);
  for(const [cx,r,h] of [[-9.827,.336,.987],[-9.217,.269,.761]])
    body.drum('Cloth','twine',cx,COFFER_TOP+h*.5,DEPOT+1.235,r,h,.159,10);
  collision(scenery,'Mail',body);
}

export function parcels(layer,scenery) {
  depotContacts(scenery);
  layer('Mail','sorting room',[-13.42,LEVEL,-70.34,1.24,54,-65.27],69,pigeonholes);
  layer('Mail','luggage',[-11,LEVEL,-69.86,-3.264,50.384,-65.94],44,kit=>{
    trolley(kit);
    baggage(kit);
  });
}
