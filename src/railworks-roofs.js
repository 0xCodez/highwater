// All three canopies are ruled surfaces. The lower works keeps its original
// timber transverse beams. Meridian's slender brass roof ties stay below a
// higher glazed train shed with deep, open spandrels and a copper ridge.
import {mix,TAU} from './field.js';
import {Ironwork,SIDES,run,collision} from './railworks-iron.js';

export const LEVEL=48.465;
export const COVERS=[
  {name:'Mill',a:.445,b:32.555,z:-67.81,half:2.791,rise:1.047,seat:54.044,
    posts:[2.5,8.5,24.5,30.5],setback:1.874,bays:21,ink:'signal',roof:'patina',light:.382},
  {name:'Mail',a:-13.495,b:.446,z:-67.81,half:2.661,rise:.786,seat:53.869,
    posts:[-12.54,-6.992,-1.112],setback:2.216,bays:12,ink:'smoked',roof:'smoked',light:.334},
  {name:'Meridian',a:511.63,b:583.97,z:-61,half:11.488,rise:3.374,seat:58.359,
    posts:run(8,t=>515+65.6*t),setback:8.45,bays:40,ink:'lake',roof:'patina',light:.718,city:true}
];
const summit=(bay,s)=>bay.seat+bay.rise*(1-(s/bay.half)**2);
const intrados=(bay,s)=>bay.city?58.977-3.648*(s/bay.setback)**2:summit(bay,s)-.148;

// Cut the straight fascia across the curved direction into closed ribs.
// Smooth upper normals preserve a glint along the entire sweep.
function rib(g,bay,x,profile,extent,height,width,ink,n=22) {
  const f=s=>profile(bay,s);
  for(const sign of SIDES) {
    g.sheet('Metal',ink,n,1,(u,v)=>{
      const s=(2*u-1)*extent;
      return [x+sign*width*.5,f(s)+(v-.5)*height,bay.z+s,sign,0,0,s*.48,v*height];
    });
    g.sheet('Metal',ink,n,1,(u,v)=>{
      const s=(2*u-1)*extent,slope=(f(s+.01)-f(s-.01))*50;
      const normal=sign/Math.hypot(1,slope);
      return [x+(v-.5)*width,f(s)+sign*.5*height,bay.z+s,
        0,normal,-normal*slope,s*.48,v*width];
    });
  }
}

function skin(g,bay,from,to,glazed) {
  const {a,b,z,rise,half,roof,city}=bay;
  const divisions=glazed?24:8;
  g.sheet(glazed?'Glass':'Pipe',glazed?'summer':roof,4,divisions,(u,v)=>{
    const s=mix(from,to,v);
    const slope=2*rise*s/(half*half),ny=1/Math.hypot(1,slope);
    return [mix(a,b,u),summit(bay,s),z+s,0,ny,ny*slope,
      mix(a,b,u)*(city?.36:.49),s*.42];
  });
}

function cap(g,bay) {
  const {a,b,half,z,seat,city,light,ink}=bay;
  const mid=(a+b)*.5,span=b-a;
  for(const hand of SIDES) {
    skin(g,bay,hand*half,hand*half*light,false);
    for(const p of [1,light]) {
      const at=p*half*hand,y=summit(bay,at);
      g.box('Metal','smoked',mid,y-.113,z+at,span,.24,.155);
      g.box('Brass','bronze',mid,y-.043,z+at,span,.057,.191);
    }
    const edge=z+half*hand;
    g.box('BlueIron',ink,mid,seat-.243,edge,span,.321,.142);
    g.box('Metal','iron',mid,seat-.42,edge,span,.098,.208);
    // A rolled gutter. The cut side is open to the slope, not a closed pipe.
    g.sheet('Metal','patina',1,7,(u,v)=>{
      const phi=-(.04+v*.96)*Math.PI;
      const ny=Math.sin(phi),nz=Math.cos(phi)*hand;
      return [mix(a,b,u),seat-.069+ny*.128,edge+.174*hand+nz*.128,0,ny,nz,u*span*.361,v*.528];
    });
    g.tube('Brass','tarnish',[[a,seat-.068,edge+.302*hand],[b,seat-.068,edge+.302*hand]],.029);
  }
  // A ventilated raised ridge and a narrow seam on each roof edge.
  const high=summit(bay,0);
  const ridge=city?.572:.282;
  g.box('Metal','smoked',mid,high+.077,z,span+.084,.181,ridge);
  g.tube('Metal','patina',[[a-.121,high+.152,z],[b+.121,high+.152,z]],ridge*.407,10);
  for(const end of [a,b]) {
    rib(g,bay,end,summit,half,.317,.179,ink);
    rib(g,bay,end,summit,half,.108,.256,'bronze');
    g.turned('Brass','tarnish',end,high,z,[[0,.103],[.27,.132],[.371,.071],[.549,.032]],9);
    g.oval('Brass','inlay',end,high+.55,z,.167,.227,.167);
  }
  if(!city)return;
  for(const hand of SIDES) {
    const at=z+hand*bay.setback;
    g.box('Metal','smoked',mid,55.332,at,span,.461,.424);
    g.box('Brass','bronze',mid,55.011,at,span,.105,.571);
    g.box('Metal','patina',mid,57.344,at,span,.551,.636);
    g.box('Metal','smoked',mid,57.709,at,span,.244,.71);
  }
}

function frames(g,bay) {
  const {a,b,z,seat,city,posts,half,setback,ink}=bay;
  for(const x of posts) {
    if(city) {
      rib(g,bay,x,intrados,setback,.33,.283,'smoked');
      for(const h of [-.19,.187])rib(g,bay,x,(p,d)=>intrados(p,d)+h,setback,.071,.403,h>0?'patina':'bronze');
      // A king post and mirrored diagonals carry the two lines of purlins.
      for(const side of SIDES){
        const top=i=>[x,summit(bay,side*i*setback/8)-.122,z+side*i*setback/8];
        const bottom=i=>[x,intrados(bay,side*i*setback/8)+.096,z+side*i*setback/8];
        for(let i=0;i<8;i++){
          g.beam('Metal','iron',top(i),bottom(i+1),.103,.104);
          if(i||side>0)g.beam('Metal','patina',top(i),bottom(i),.114,.073);
        }
        const column=z+side*setback;
        g.beam('Metal','smoked',bottom(8),top(8),.276,.283);
        g.beam('Metal','patina',[x,56.004,column],[x,seat-.206,z+side*half],.197);
        g.beam('Metal','smoked',[x,57.328,column],[x,seat-.186,z+side*(half-.309)],.117);
      }
    }
    rib(g,bay,x,summit,half,.201,.193,'smoked');
    for(const hand of SIDES) {
      const at=z+setback*hand;
      if(city) {
        // The northern capitals already have the city's lamp and gilt inlay.
        if(hand>0) {
          g.box('Metal','smoked',x,48.692,at,1.112,.421,1.183);
          for(const y of [48.936,55.16,55.852])g.box('Brass','bronze',x,y,at,1.122,.104,1.206);
          for(const end of SIDES)g.box('Metal','iron',x+end*.397,52.044,at-.534,.113,6.128,.089);
          g.box('Metal','smoked',x,51.984,at-.537,.635,6.077,.053);
          g.mould('Brass','bronze',x,50.363,at-.629,.514,1.236,.173,.204);
          g.mould('Lamp','noon',x,50.363,at-.714,.379,.913,.112,.111);
        }
      } else {
        g.turned('Metal','smoked',x,LEVEL,at,[[0,.234],[.173,.234],[.234,.187],[.354,.175],
          [.397,.196],[.482,.171],[3.334,.171],[3.438,.194],[3.566,.219],[3.677,.203],[4.386,.208]],10);
        for(const h of [.217,.411,3.363,3.598])g.drum('Brass','tarnish',x,LEVEL+h,at,.214,.055,.214,10);
        for(const side of SIDES) {
          g.box('Metal',ink,x+side*.143,LEVEL+1.899,at,.042,2.851,.225);
          g.box('Brass','tarnish',x+side*.166,LEVEL+1.893,at,.035,2.734,.061);
        }
        const high=summit(bay,hand*setback);
        g.box('Metal',ink,x,(high+seat-.539)*.5,at,.273,high-seat+.548,.241);
      }
      for(const end of SIDES) {
        // The curved knees die into the columns, below the springing beam.
        const eave=city?55.131:seat-.42;
        const w=Math.min(end>0?b-x:x-a,city?2.142:1.486);
        const h=city?2.204:1.388;
        const curve=run(10,t=>[x+end*w*(1-Math.cos(t*Math.PI*.5)),eave-h*(1-Math.sin(t*Math.PI*.5)),0]);
        g.arc('Metal',ink,at,curve,city?.15:.113,city?.195:.112);
        if(!city)g.tube('Brass','bronze',curve.map(([cx,cy])=>[cx,cy,at-hand*.063]),.016,5);
        for(let j=1;j<4;j++){
          const theta=(j+.6)*Math.PI/10;
          const px=x+end*w*(1-Math.cos(theta)),py=eave-h*(1-Math.sin(theta));
          if(eave-py>.053)g.box('Metal','smoked',px,(eave+py)*.5,at,.054,eave-py,.073);
        }
      }
    }
  }
  if(!city)for(const hand of SIDES){
    const at=z+hand*setback;
    g.box('Metal','smoked',(a+b)*.5,seat-.392,at,b-a,.217,.177);
    g.box('Brass','bronze',(a+b)*.5,seat-.511,at,b-a,.042,.189);
  }
}

function glazingBars(g,bay) {
  const {a,b,bays,half,z,city}=bay;
  for(let i=1;i<bays;i++) {
    const x=mix(a,b,i/bays);
    // Seams span the whole sheet, including the join to the glass.
    const p=run(city?20:12,u=>{
      const s=(u*2-1)*half;
      return [x,summit(bay,s)+.022,z+s];
    });
    g.tube('Metal','smoked',p,city?.062:.046,5);
    if(i%3===0&&!city)rib(g,bay,x,intrados,half,.111,.114,'iron',12);
  }
  const n=city?6:2;
  for(let i=1;i<=n;i++)for(const hand of SIDES){
    const s=i*half*bay.light/(n+1)*hand,y=summit(bay,s);
    g.box('Metal','smoked',(a+b)*.5,y-.015,z+s,b-a,.099,.071);
    if(i%2===0)g.box('Metal','patina',(a+b)*.5,y-.088,z+s,b-a,.068,.132);
  }
}

function fanlight(g,bay) {
  // A radial fan in each gable. Stay above the messenger, preserving
  // uninterrupted views of the train and the city beyond the ironwork.
  const {z,a,b,seat}=bay;
  for(const x of [a,b]){
    const depth=seat-.416,extent=bay.half-.1;
    g.box('Metal','smoked',x,depth,z,.25,.216,extent*2);
    g.box('Brass','bronze',x,depth-.166,z,.274,.083,extent*2);
    for(let i=-8;i<=8;i++) {
      const shift=i*extent/8;
      g.beam('Metal','smoked',[x,depth,z+shift*.043],[x,summit(bay,shift),z+shift],.09);
    }
    for(const h of [.31,.69])rib(g,bay,x,(p,s)=>mix(depth,summit(p,s),h),extent,.097,.111,'patina');
    for(const hand of SIDES) {
      const at=x+hand*.113;
      g.pipe('Enamel','lake',[x,depth+.24,z],[at,depth+.24,z],.736,.736,27);
      g.ring('Brass','bronze',at,depth+.24,z,.701,.057,0,Math.PI*.5,28);
      g.ring('Brass','inlay',at+.012*hand,depth+.24,z,.33,.035,0,Math.PI*.5,20);
      for(let i=0;i<8;i++){
        const phi=TAU*i/8;
        const p=r=>[at+hand*.026,depth+.24+r*Math.sin(phi),z+r*Math.cos(phi)];
        g.beam('Brass','bronze',p(.327),p(.667),.053);
      }
    }
  }
}

export function canopyContacts(scenery) {
  for(const bay of COVERS) {
    const body=new Ironwork(scenery.slots);
    const {a,b,half,z,city}=bay;
    const steps=city?22:12;
    for(let i=0;i<steps;i++){
      const s0=(2*i/steps-1)*half,s1=s0+2*half/steps;
      const y0=summit(bay,s0),y1=summit(bay,s1);
      body.box('Metal','iron',(a+b)*.5,(y0+y1)*.5,z+.5*(s0+s1),b-a,.112,
        Math.hypot(y1-y0,s1-s0),0,-Math.atan2(y1-y0,s1-s0));
    }
    if(!city)for(const x of bay.posts)for(const hand of SIDES)
      body.drum('Metal','iron',x,LEVEL+1.929,z+hand*bay.setback,.194,3.858,.194,8);
    collision(scenery,bay.name+'Canopy',body);
  }
}

export function canopies(layer) {
  for(const bay of COVERS){
    const {a,b,z,half,seat,rise,city,name}=bay;
    const box=[a,LEVEL,z-half-.36,b,seat+rise+.68,z+half+.36];
    layer(name,'roof',box,city?650:232,({g,glass})=>{
      cap(g,bay);
      skin(glass,bay,-half*bay.light,half*bay.light,true);
      if(city)fanlight(g,bay);
    });
    layer(name,'trusses',box,city?189:128,({g})=>{
      glazingBars(g,bay);
      frames(g,bay);
    });
  }
}
