import {run,SIDES} from './railworks-iron.js';
import {SPAN} from './railworks-track.js';

// The paired masonry arches and the fluted piers are the original bridge.
// Follow the extrados with a continuous steel chord. Use vertical hangers
// and diagonals only where there is a real opening below the deck.
const RISE=18.42;
const CROWN=-3.85;
const PANEL=SPAN/16;
const SPRING=CROWN-RISE;
const ordinate=x=>SPRING+RISE*Math.sqrt(Math.max(0,1-(2*x/SPAN-1)**2));

// Each bow terminates on a pair of shoes above the fluted pier. Cut the
// ellipse off at the bearing seat, before its tangent becomes vertical.
const FOOT=1.886;
const IMPOST=ordinate(FOOT);
const CUT=Math.acos(1-2*FOOT/SPAN);
const angleAt=u=>CUT+(Math.PI-2*CUT)*u;

function girders(g) {
  const curve=run(36,u=>[SPAN*.5*(1-Math.cos(angleAt(u))),SPRING+RISE*Math.sin(angleAt(u)),0]);
  for(const hand of SIDES) {
    const face=hand*4.772;
    for(const [y,h,d,ink] of [[-1.026,1.42,.107,'smoked'],[-.299,.126,.394,'patina'],
      [-1.738,.152,.391,'soot'],[-1.617,.085,.241,'iron'],[-.391,.054,.255,'enamel']])
      g.box('Metal',ink,SPAN*.5,y,face,SPAN,h,d);
    for(let i=0;i<16;i++) {
      const x=i*PANEL;
      g.box('Metal','iron',x,-1.026,face+hand*.095,.169,1.286,.153);
      g.box('Metal','smoked',x,-1.026,face+hand*.177,.269,1.302,.045);
    }
    // A deep curved I-section, with a thinner weather lip on the outer edge.
    g.arc('Metal','smoked',hand*4.536,curve,.902,.256);
    for(const sign of SIDES) {
      const ribbon=curve.map(([x,y],i)=>{
        const theta=angleAt(i/(curve.length-1));
        return [x-.442*sign*Math.cos(theta),y+.442*sign*Math.sin(theta),0];
      });
      g.arc('Metal',sign>0?'patina':'iron',hand*4.501,ribbon,.136,.592);
    }
    // Bridging block and opposing knee braces over the crown.
    const mid=SPAN*.5,z=hand*4.347;
    g.box('Metal','smoked',mid,-2.534,z,.484,1.758,.394);
    for(const end of SIDES){
      g.beam('Metal','iron',[mid,CROWN+.426,z],[mid+end*1.805,-1.696,z],.154,.226);
      g.box('Metal','patina',mid+end*.196,-2.49,z+hand*.229,.079,1.657,.115);
    }
    for(let i=1;i<8;i++){
      for(const end of SIDES) {
        const at=k=>end===1?k*PANEL:SPAN-k*PANEL;
        const x=at(i),y=ordinate(x)+.32;
        const spine=hand*4.285;
        g.beam('Metal','iron',[x,y,spine],[x,-1.687,spine],.24,.286);
        if(i<7)g.beam('Metal','patina',[x,y,spine],[at(i+1),-1.811,spine],.163,.186);
        g.beam('Metal','smoked',[x,Math.max(y,-4.883),spine],[x,-1.724,face],.214,.218);
      }
    }
  }
  for(let i=1;i<8;i++) {
    const x=i*2*PANEL;
    g.box('Metal','smoked',x,-2.697,0,.28,.524,8.98);
    g.box('Metal','iron',x,-2.976,0,.494,.118,8.97);
    if(i===7)continue;
    for(const hand of SIDES)g.beam('Metal','patina',
      [x,-2.692,hand*1.948],[x+2*PANEL,-2.692,-hand*1.948],.104,.122);
  }
}

function feet(g) {
  for(const side of SIDES) {
    const centre=side*2.75;
    g.turned('FineStone','granite',0,IMPOST,centre,[[-2.272,2.4],[-2.118,2.776],
      [-1.929,2.872],[-1.246,3.378],[-1.066,3.475],[-.643,3.475],[-.529,3.548]],16);
    g.drum('Metal','smoked',0,IMPOST-.471,centre,3.575,.157,3.554,16);
    g.drum('Metal','patina',0,IMPOST-.998,centre,3.509,.089,3.517,16);
    for(const hand of SIDES){
      const x=hand*FOOT,z=side*4.497;
      for(const h of [-.348,.098])g.box('Metal','iron',x,IMPOST+h,z,1.526,.113,1.132);
      g.box('Metal','smoked',x,IMPOST-.111,z,1.256,.387,.902);
      g.pipe('Metal','iron',[x,IMPOST+.159,z],[x,IMPOST+.159,z+side*.544],.381,.346,12);
      g.pipe('Brass','tarnish',[x,IMPOST+.159,z+side*.517],[x,IMPOST+.159,z+side*.631],.162,.151,10);
    }
  }
}

export function pierContacts(g) {
  for(const side of SIDES)g.drum('FineStone','granite',0,IMPOST-1.325,side*2.75,2.581,1.862,3.552,16);
}

function plates(g) {
  for(const sign of SIDES) {
    const z=4.886*sign;
    for(let i=0;i<16;i++) {
      const x=i*PANEL;
      // Paired rows at lap joints. Only one vertical seam per pair of bays.
      if(i%2===0)for(const end of SIDES){
        const at=x+end*.237;
        g.box('Metal','iron',at,-1.026,z,.13,1.227,.117);
        for(let j=0;j<5;j++){
          const y=-1.503+j*.245;
          g.pipe('Metal','slate',[at,y,z+sign*.052],[at,y,z+sign*.096],.044,.035,6);
        }
      }
      for(const h of [-1.499,-.509])
        g.box('Metal','enamel',x+PANEL*.5,h,z-.047*sign,PANEL-.373,.059,.053);
    }
    // Expansion joint, sliding shoe and drip line above the stone abacus.
    g.box('Metal','soot',0,-.981,z,.949,1.453,.135);
    g.box('Metal','patina',0,-2.03,z,2.259,.372,.688);
    for(const y of [-1.791,-2.235,-2.507])g.box('Metal','iron',0,y,z,2.531,.123,.794);
    for(let i=-2;i<=2;i++){
      const x=i*.394;
      g.pipe('Metal','flue',[x,-2.366,z-sign*.326],[x,-2.366,z+sign*.336],.134,.134,9);
    }
    for(const hand of SIDES){
      const end=hand*.36;
      for(const h of [-1.548,-1.274,-.727,-.468])
        g.pipe('Metal','granite',[end,h,z],[end,h,z+sign*.118],.061,.053,6);
    }
    const elbow=z-.278*sign;
    g.tube('Metal','tarnish',[[0,-.268,elbow],[.426,-.693,elbow],[.498,-.912,elbow],
      [.498,-1.312,elbow],[.768,-1.607,elbow],[1.575,-1.889,elbow],[1.733,-2.12,elbow],
      [1.733,-2.52,elbow-sign*.11]],.068);
    g.tube('Metal','iron',[[0,-2.196,sign*3.967],[SPAN,-2.196,sign*3.967]],.098,8);
    for(let i=0;i<10;i++){
      const x=(i+.5)*SPAN/10;
      g.box('Metal','patina',x,-.025,sign*4.519,.283,.128,.33);
      g.box('Metal','tarnish',x,-.125,sign*4.666,.332,.151,.141);
    }
  }
}

export function viaduct(repeat) {
  repeat('Riveted bow girders',girders,{reach:266});
  repeat('Stone imposts',feet,{reach:211,poles:true});
  repeat('Splice plates and bearings',plates,{reach:89});
}
