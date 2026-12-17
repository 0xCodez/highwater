import {TAU,color,mix,mulberry32} from './field.js';
import {Stamp,part,V,line,sides} from './motor-shapes.js';

const patina=part('lake',.269,.387,1,.79),recess=part('smoked',.387,.562,0,.532);
const lip=part('inlay',.238,.857,1),bronze=part('bronze',.332,.792,0,.84);
const old=part('tarnish',.397,.624,0,.876),soil=part('hair',.828,0,2,.658);
const bark=part('cedar',.794,.011,2,.726),husk=part('cork',.655,.019,2,.782);
const moss=part('larch',.737,.014,3),sprig=part('leaf',.643,.018,3);
const stem=part('willow',.528,.031,3,.916);
const gold=part('pollen',.401,.011,5,1.187);
const petals=['poppy','quartz','noon','jewel','lilac'].map(c=>part(c,.392,0,5,1.29));
const goldenAngle=Math.PI*(3-Math.sqrt(5));
const polar=(radius,angle,y)=>V(radius*Math.cos(angle),y,radius*Math.sin(angle));
const degrees=Math.PI/180;

function urn(k) {
  const {fine}=k;
  const sectors=fine?40:20;
  // Stone plinth, staggered bead, hollow fluted bowl, darkened undercut.
  k.turn(old,V(),'y',[
    [.324,.002,.61],[.341,.011],[.341,.052],[.311,.074],
    [.272,.076],[.236,.115],[.239,.157],[.281,.179]
  ],sectors);
  k.turn(recess,V(),'y',[
    [.262,.168],[.298,.208],[.394,.622],[.413,.656],[.417,.737],[.391,.802],[.351,.786],[.339,.721,.42]
  ],sectors);
  k.turn(patina,V(),'y',[
    [.396,.578],[.413,.619],[.423,.641],[.424,.738],[.399,.777]
  ],sectors);
  const points=fine?80:40;
  const lower=.221,upper=.605;
  k.sheet(bronze,points,fine?6:2,(s,t)=>{
    const flute=Math.cos(TAU*s*20);
    const edge=Math.sin(Math.PI*t)**.47;
    const radius=.301+.098*t+(.015+.011*flute)*edge;
    return polar(radius,TAU*s,mix(lower,upper,t));
  },(s,t)=>.825+.153*Math.cos(TAU*s*20)+.073*Math.sin(Math.PI*t));
  for(const [height,r,gauge,surface] of [
    [.062,.323,.014,lip],[.168,.263,.02,bronze],[.209,.301,.018,lip],
    [.601,.403,.019,bronze],[.63,.419,.012,lip],[.74,.421,.012,lip],
    [.771,.424,.024,bronze],[.791,.413,.009,lip]
  ])if(fine||gauge>=.018)k.hoop(surface,V(0,height,0),'y',r,gauge,sectors,fine?5:3);
  k.disc(soil,V(0,.736,0),'y',.37,.02,fine?26:16);
  // In relief, a linked chain of laurel lozenges echoes the dial's hour marks.
  for(let j=0;j<20;j++){
    const a=j*TAU/20;
    k.cap(j%5===0?lip:bronze,[
      polar(.43,a,.735),polar(.427,a-.092,.681),polar(.43,a,.636),polar(.427,a+.092,.681)
    ]);
    if(fine&&j%5===0)k.oval(groundGlass,polar(.4316,a,.684),.016,.017,.016,6);
  }
  if(!fine)return;
  for(const sign of sides) {
    const theta=sign*.5*Math.PI;
    k.disc(bronze,polar(.43,theta,.688),'z',.062,.063,12);
    k.hoop(lip,polar(.464,theta,.618),'z',.077,.012,19,4);
  }
}

const groundGlass=part('pollen',.227,.417,6,1.14);
const crown=V(.104,2.618,-.036);
function bole(k) {
  const core=t=>V(crown.x*t+.052*Math.sin(Math.PI*t),mix(.722,crown.y,t),crown.z*t);
  const diameter=t=>.082+.038*(1-t)**3+.022*t**4;
  k.tube(bark,line(9,core),line(9,diameter),k.fine?12:8);
  if(!k.fine)return;
  // Persistent diamond-shaped leaf bases spiral up the palm. Each scar
  // has a recessed lower point and a pale, upturned cut across its crown.
  for(let j=0;j<122;j++){
    const t=(j+.5)/122;
    const axis=core(t),r=diameter(t),a=goldenAngle*j;
    const place=(offset,dy,lift)=>polar(r+lift,a+offset,dy).add(axis);
    const left=place(-.687,.035,.009),right=place(.687,.035,.009);
    k.cap(j%4===0?husk:bark,[place(0,-.097,.006),right,place(0,.065,.035),left]);
    k.cap(husk,[left,place(0,.065,.035),right,place(0,.083,.032)]);
  }
}
function blade(k,origin,heading,rise,span,length,droop,skin,seed) {
  const rays=k.fine?14:9;
  const sections=k.fine?4:3;
  const radial=polar(1,heading,0);
  const forward=radial.clone().multiplyScalar(Math.cos(rise));
  forward.y=Math.sin(rise);
  const side=polar(1,heading+.5*Math.PI,0);
  const normal=forward.clone().cross(side).normalize().negate();
  const folded=mulberry32(seed);
  const twist=(folded()-.5)*.519;
  const roll=(folded()-.5)*.271;
  const separation=.364+.215*folded();
  const ribLength=length*.19;
  // Palm blades share a pleated base. Their terminal segments separate
  // at different lengths, curling under their own weight as they taper.
  for(let i=0;i<rays;i++) {
    const bearing=2*(i+.5)/rays-1;
    const taper=1-.18*bearing*bearing;
    const cut=separation+folded()*.153;
    const split=.026+folded()*.184;
    const short=folded()<.13?.245:.039;
    const dip=.035+folded()*.175;
    const kink=(folded()-.5)*.124;
    const tip=(folded()-.5)*.13;
    const saturation=.876+folded()*.197;
    const strips=k.fine?2:1;
    k.sheet(skin,strips,sections,(s,v)=>{
      const t=.006+v*.994;
      const free=Math.max(0,(t-cut)/(1-cut));
      const foldedWidth=1-(1-split)*free**1.429;
      const a=bearing+2*(s-.5)*foldedWidth/rays;
      const theta=a*span+kink*free*free;
      const baseLength=length*(1-.18*a*a);
      const size=t*baseLength*(1-short*free);
      const depth=Math.cos(theta)*size+ribLength*t;
      const sweep=Math.sin(theta)*size;
      const ridge=(.021-.036*Math.abs(2*s-1))*t**.56*(1-.72*free);
      const curl=sweep*twist+t*t*roll-ridge+t*t*tip*free;
      const p=origin.clone().addScaledVector(forward,depth)
        .addScaledVector(side,sweep).addScaledVector(normal,curl);
      p.y-=length*t*t*(droop+dip*free)*taper;
      return p;
    },(s,t)=>saturation*(.496+.462*Math.sqrt(t)+.089*(1-Math.abs(2*s-1))));
  }
}
function* palm(k) {
  const rand=mulberry32(62507);
  const count=24;
  for(let j=0;j<count;j++){
    const a=j*goldenAngle;
    const level=j/(count-1),age=1-level;
    const incline=(-3+88*level+17*(rand()-.5))*degrees;
    const spread=(57+25*rand()-level**4*39)*degrees;
    const length=.758+.258*rand()-.368*level**4;
    const stemLength=.656+rand()*.421;
    const rise=incline+.276;
    const base=crown.clone();
    base.y+=.34*(level-.5);
    const stalk=t=>{
      const reach=.053+stemLength*t*Math.cos(incline);
      const p=polar(reach,a,t*stemLength*Math.sin(rise)+Math.sin(Math.PI*t)*.087).add(base);
      return p;
    };
    const colour=part('leaf',.387+rand()*.17,.013,4);
    colour.rgb.lerp(color('larch'),.071+age*.611).lerp(color('willow'),level*.394);
    if(j===1||j===4)colour.rgb.lerp(color('straw'),.39);
    if(j%3===0)colour.rgb.lerp(color('patina'),.47);
    const weight=.298+rand()*.123;
    if(!k.fine&&j%8===2)continue;
    const steps=k.fine?4:2;
    k.tube(j<5?husk:stem,line(steps,stalk),line(steps,t=>.034-.021*t),k.fine?5:3);
    blade(k,stalk(1),a,incline,spread,length,weight,colour,10731+j*107);
    if(k.fine&&j%4===3)yield;
  }
  if(!k.fine)return;
  // Cut old pinnae make a staggered, fibrous collar. A few tall young
  // leaves remain tightly folded where they emerge from the heart.
  for(let i=0;i<31;i++){
    const a=goldenAngle*i;
    const length=.194+rand()*.374;
    const lean=-.32+.64*rand();
    const height=2.19+.48*i/31;
    k.sheet(i%3===0?husk:i%3===1?sprig:bark,2,4,(s,t)=>{
      const width=.487*(1-t*t)*(s-.5);
      const r=.089+length*t*.57+.035*Math.sin(TAU*t*.5)+Math.abs(width)*.074;
      return polar(r,a+t*lean+width,height+length*t*(.918-.57*t));
    },(s,t)=>.614+.421*t);
  }
  for(let j=0;j<3;j++){
    const a=goldenAngle*j;
    const length=1.435+rand()*.312;
    k.sheet(j%2===0?sprig:stem,4,8,(s,t)=>{
      const r=.076+.189*t+.186*t*t+.019*Math.sin(TAU*s);
      return polar(r,a+.497*(s-.5)*(1-t*t)+t*.449,2.635+length*t);
    },(s,t)=>.649+.221*s+.367*t);
  }
}

function bloom(k,at,theta,petal,size,full) {
  const lobes=full?5:4;
  for(let n=0;n<lobes;n++){
    const a=TAU*n/lobes+theta;
    const shape=(s,t)=>{
      const edge=2*s-1;
      const scale=1+.164*Math.cos(theta*7+a*2);
      const angle=a+.789*edge;
      const reach=size*(.082+.918*t)*scale*(1-.293*Math.abs(edge)**3);
      const lift=size*(t*.675+.119*Math.cos(TAU*s)-.429*t*t+.149*Math.sin(3*theta+a));
      const p=polar(reach,angle,lift);
      p.y-=(.296+.241*Math.sin(4.729*theta))*(p.x*Math.cos(theta)+p.z*Math.sin(theta));
      return p.add(at);
    };
    k.sheet(petal,full?2:1,full?2:1,shape,(s,t)=>.667+t*.519);
  }
  if(full)k.oval(gold,at.clone().add(V(0,size*.249,0)),size*.368,size*.291,size*.368,6);
}
function bed(k) {
  const random=mulberry32(19518);
  for(let j=0;j<96;j++) {
    const angle=goldenAngle*j;
    const base=polar(.117+.216*random(),angle,.733);
    const length=.128+random()*.224;
    const height=.226*random()+.101;
    const width=.029+random()*.032;
    const twist=.521*(random()-.5);
    if(!k.fine&&j%3!==0)continue;
    k.sheet(j%4===0?sprig:moss,k.fine?2:1,k.fine?5:4,(s,t)=>{
      const blade=(2*s-1)*Math.sin(t*Math.PI)**.59*width;
      const place=polar(length*t,angle+twist*t,height*Math.sin(t*2.448)-t*.041+Math.abs(blade)*.427);
      return place.add(polar(blade,angle+Math.PI*.5,0)).add(base);
    },(s,t)=>.591+.442*t);
  }
  for(let i=0;i<40;i++) {
    const a=goldenAngle*i;
    const high=.958+.286*random();
    const radius=.31+.139*random();
    const size=.042+random()*.031;
    const tint=petals[[0,1,4,0,2,0,3,1][i%8]];
    const origin=polar(radius-.107,a,.74),bud=polar(radius,a+.089,high);
    if(!k.fine&&i%2)continue;
    k.pipe(sprig,origin,bud,.0057,k.fine?4:3,.0041);
    bloom(k,bud,a,tint,size,k.fine);
  }
}

// Each yield is a batch that can be prepared on approach. No timing,
// camera or LOD values enter the shape or advance its random streams.
export function* palmParts(fine) {
  const k=new Stamp(fine);
  urn(k);yield;
  bole(k);yield;
  bed(k);yield;
  yield* palm(k);
  yield;
  return k.build();
}
