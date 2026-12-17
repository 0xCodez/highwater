// The two existing wheelsets have the same gauge and slightly different
// tyre datums. All dimensions below are in metres from the viaduct centre.
import {mulberry32,mix,TAU} from './field.js';
import {tinted,glaze} from './village-geometry.js';
import {SIDES,run,sleeper} from './railworks-iron.js';

export const SPANS=24,SPAN=43.8;
export const DECK=47.5,AXIS=-61;
export const TIES=60,SPACING=SPAN/TIES;
const TRACK=2.18,GAUGE=1.238;
const TOP=[.18,.188];
const PLATE=.042,SURFACE=.016;
const LENGTH=3.521;
const GRAIN=542817;
const SLEEPER_COUNT=6;
const JOINT=SPAN/3;
const HEIGHT=6.08,SAG=.51;
const STAGGER=.154;
const PROJECTION=.021;
// Six sides on each 22 mm radius collector strip put a flat against the
// contact wire. Account for its apothem in the running ordinate.
const STRIP_OFFSET=.022*(1-Math.cos(Math.PI/6));

function eachRail(action) {
  for(const side of SIDES)for(const hand of SIDES)
    action(TRACK*side+GAUGE*hand,TOP[side===1?1:0],side,hand);
}

// Each rail has a broad foot, an oxidised waist and a rolled crown. Only the
// running table is polished. Keep the wear strip directly below the tyre.
function rails(g) {
  eachRail((z,head)=>{
    const section=[
      [.093,PLATE,'iron'],[.093,.056,'flue'],[.024,.071,'flue'],
      [.015,.083,'mill'],[.014,head-.057,'seam'],[.042,head-.049,'tarnish'],
      [.049,head-.039,'iron'],[.049,head-.012,'iron'],
      [.04,head-.003,'mist'],[.025,head,'silver']
    ];
    for(const sign of SIDES)for(let i=1;i<section.length;i++){
      const [x0,y0]=section[i-1],[x1,y1,ink]=section[i];
      const length=Math.hypot(y1-y0,x1-x0);
      g.sheet(i>=8?'Polish':'Metal',ink,1,1,(u,v)=>[
        u*SPAN,mix(y0,y1,v),z+sign*mix(x0,x1,v),
        0,(x0-x1)/length,sign*(y1-y0)/length,u*SPAN*.299,v*length+.077*i
      ]);
    }
    g.sheet('Polish','silver',1,1,(u,v)=>[u*SPAN,head,z+(v-.5)*.05,0,1,0,u*SPAN*.33,v*.065]);
  });
  // A ballast shoulder falls towards the service walk. Grease and rain
  // darken the stone along the line beneath each gearcase.
  for(const side of SIDES) {
    const cross=[[-1.95,-.047,'iron'],[-1.702,-.022,'granite'],[-1.33,-.014,'slate'],
      [-1.16,-.014,'flue'],[-.68,-.016,'granite'],[-.402,-.016,'soot'],
      [.297,-.016,'soot'],[.663,-.016,'granite'],[1.201,-.014,'flue'],
      [1.394,-.014,'granite'],[1.717,-.023,'slate'],[1.956,-.047,'iron']];
    g.sheet('Grit','flue',6,cross.length-1,(u,v,i,j)=>{
      const [depth,level,ink]=cross[j];
      const s=depth+side*TRACK;
      return [u*SPAN,level,s,0,1,0,u*SPAN*1.562+s*.437,s*1.46-u*SPAN*.501,tinted(ink,.791)];
    });
    g.box('Metal','soot',SPAN*.5,-.007,side*4.168,SPAN,.078,.238);
    g.box('Metal','iron',SPAN*.5,.033,side*4.114,SPAN,.026,.073);
    g.box('Metal','tarnish',SPAN*.5,.038,side*4.241,SPAN,.018,.076);
  }
  g.box('Metal','flue',SPAN*.5,-.01,0,SPAN,.062,.415);
  for(const side of SIDES)g.box('Metal','iron',SPAN*.5,.019,side*.214,SPAN,.024,.04);
}

function blocks(g) {
  const rand=mulberry32(GRAIN);
  for(let i=0;i<SLEEPER_COUNT;i++){
    const x=(i+.5)*SPACING;
    for(const hand of SIDES) {
      const length=LENGTH+rand()*.031;
      const z=TRACK*hand+(rand()-.5)*.021;
      const shade=tinted(glaze('flue','cedar',rand()*.67),.81+.329*rand());
      sleeper(g,x,SURFACE,z,.248+rand()*.019,length,shade,rand()*5.37);
    }
    eachRail(z=>g.box('Metal','soot',x,(PLATE+SURFACE)*.5,z,.23,PLATE-SURFACE,.433));
    // Traction return duct with independently removable cast covers.
    g.box('BlueIron','iron',x,.022,0,SPACING-.012,.021,.375);
    if(i%3===0)for(const hand of SIDES)g.box('Metal','tarnish',x,.048,hand*4.17,.129,.034,.239);
  }
}

function clips(g) {
  // The short leg is captive in the raised shoulder, the spring then
  // doubles back onto the foot. The square seat keeps the nut captive.
  for(const sign of SIDES) {
    const toe=sign*.061,neck=sign*.136;
    g.box('Metal','granite',0,.056,neck,.146,.038,.04);
    const spring=[
      [-.071,.063,neck],[-.092,.062,sign*.157],[-.092,.077,sign*.181],
      [-.072,.093,sign*.187],[-.039,.103,sign*.17],[-.026,.099,sign*.133],
      [-.03,.081,sign*.08],[-.02,.078,toe],[.02,.078,toe],[.035,.083,sign*.081],
      [.032,.102,sign*.137],[.042,.106,sign*.166],[.071,.096,sign*.184],
      [.089,.074,sign*.178],[.08,.061,neck]
    ];
    g.tube('Metal',glaze('flue',sign>0?'mill':'seam',.58),spring,.0112,5);
    for(const dir of SIDES){
      g.drum('Metal','tarnish',.085*dir,.048,.106*sign,.024,.011,.024,7);
      g.drum('Metal','iron',.085*dir,.064,.106*sign,.019,.023,.018,6);
    }
  }
}

function ballast(g,relief) {
  // Angular aggregate is interlocked in a staggered bed. The dark undersides
  // meet the service shoulder. Each crown has its own fracture plane and
  // bevel normals, so light breaks up even on the nearest inspection view.
  const rand=mulberry32(GRAIN+23);
  const chips=['granite','slate','iron','pavement','flue','slate'];
  const columns=9,rows=68;
  const width=SPACING-.217,depth=3.854;
  for(let i=0;i<rows;i++)for(let j=0;j<columns;j++){
    const x=((j+.5+(i%2?-.214:.214)+.533*(rand()-.5))/columns-.5)*width;
    const z=((i+.5+.548*(rand()-.5))/rows-.5)*depth;
    const distance=Math.abs(z),shoulder=Math.max(0,distance-1.612)*.086;
    const h=-.003+rand()*.014-shoulder;
    const r=.024+rand()*.027,along=.696+rand()*.607;
    const sides=rand()<.62?5:4,azimuth=rand()*TAU;
    const nx=(rand()-.5)*.711,nz=(rand()-.5)*.711;
    const ny=Math.sqrt(1-nx*nx-nz*nz);
    const stain=Math.abs(distance-GAUGE)<.132?.734:distance<.36?.822:1;
    const hue=chips[Math.floor(rand()*chips.length)];
    const ink=tinted(hue,(.817+rand()*.372)*stain);
    const base=g.ids.length;
    const tilt=.513+.266*rand();
    for(let k=0;k<sides;k++){
      const a=azimuth+(k+(rand()-.5)*.456)*TAU/sides;
      const c=Math.cos(a),s=Math.sin(a);
      const rx=r*c,rz=r*s*along;
      const y=h-(rx*nx+rz*nz)*tilt/ny;
      if(!relief){
        // Preserve the fracture field as the bevels become subpixel. Keep
        // the exact same random sequence and angular extent in both LODs.
        g.use('Grit',tinted(ink,.869));
        g.vertex(x+rx*.887,y-.008,z+rz*.887,nx,ny,nz,x+rx,z+rz);
        if(k>1)g.indices.push(base,base+k,base+k-1);
        continue;
      }
      g.use('Grit',tinted(ink,.449));
      g.vertex(x+rx,-.019-shoulder,z+rz,c*.877,.481,s*.877,x+rx,z+rz);
      g.use('Grit',tinted(ink,.825));
      g.vertex(x+rx*tilt,y,z+rz*tilt,c*.686,.728,s*.686,x+rx*tilt,z+rz*tilt);
      g.use('Grit',ink);
      g.vertex(x+rx*tilt,y,z+rz*tilt,nx,ny,nz,x+rx*tilt,z+rz*tilt);
      const p=base+k*3,q=base+(k+1)%sides*3;
      g.indices.push(p,p+1,q+1,p,q+1,q);
      if(k>0&&k<sides-1)g.indices.push(base+2,q+2,p+2);
    }
  }
}

// A four-hole fishplate and a bonding jumper at each electrical joint.
// The gap is shorter than a tyre contact patch.
function splice(g) {
  eachRail((z,head)=>{
    g.box('Metal','pupil',0,head+.0003,z,.008,.0017,.081);
    for(const hand of SIDES) {
      const at=z+hand*.035,mid=(head+.02)*.5;
      g.mould('Metal','flue',0,mid,at,.628,.061,.037,.025,.006);
      for(const x of [-.237,-.091,.091,.237]){
        g.pipe('Metal','iron',[x,mid,at],[x,mid,at+hand*.041],.023,.023,6);
      }
      if(hand===1)g.tube('Brass','tarnish',[[-.399,mid,z+.011],[-.312,.074,z+.122],
        [-.148,.049,z+.167],[.218,.045,z+.15],[.312,.074,z+.122],[.399,mid,z+.011]],.009,5);
    }
  });
}

function farTies(g) {
  for(let i=0;i<SLEEPER_COUNT;i++)for(const hand of SIDES){
    const x=(i+.5)*SPACING,z=hand*TRACK;
    const ink=tinted('flue',.81+(i*23%17)*.023);
    g.sheet('DarkWood',ink,1,1,(u,v)=>[x+(u-.5)*.254,SURFACE-.007,z+(v-.5)*LENGTH,0,1,0,u*.16,v*2]);
  }
}

function porcelain(g,x,y,z,scale=1) {
  const base=[[-.187,.043],[-.137,.041],[-.129,.083],[-.102,.052],
    [-.086,.043],[-.065,.09],[-.036,.051],[-.023,.042],[.007,.091],
    [.032,.051],[.058,.044],[.076,.089],[.103,.052],[.113,.038],[.171,.04]];
  g.turned('Enamel','haze',x,y,z,base.map(([h,r])=>[h*scale,r*scale]),9);
}

function gantry(g,detail) {
  // The entire train (including the projecting door sill) passes inside
  // the posts. The chords run high enough to allow for the diamond collector.
  const post=4.566,cap=7.94,lower=7.325;
  if(!detail) {
    for(const hand of SIDES){
      g.box('Metal','smoked',0,4.032,hand*post,.181,8.137,.114);
      g.beam('Metal','smoked',[0,5.95,hand*post],[0,lower,hand*(post-1.18)],.102);
      g.beam('Metal','iron',[0,lower,hand*3.867],[0,HEIGHT+.089,hand*TRACK],.057);
      g.drum('Metal','iron',0,(7.22+lower)*.5,hand*TRACK,.077,lower-7.22);
    }
    for(const y of [lower,cap])g.box('Metal','iron',0,y,0,.194,.091,post*2+.14);
    const count=16;
    for(let i=0;i<count;i++){
      const point=k=>[0,k%2?cap:lower,post*(k*2/count-1)];
      g.beam('Metal','smoked',point(i),point(i+1),.048);
    }
    return;
  }
  for(const hand of SIDES){
    const z=post*hand;
    for(const sign of SIDES) {
      g.box('Metal','iron',.082*sign,4.037,z,.044,8.213,.16);
      for(const y of [1.123,5.957,7.327,7.961]){
        g.box('Metal','tarnish',.112*sign,y,z,.026,.205,.176);
        g.pipe('Metal','silver',[.124*sign,y,z],[.144*sign,y,z],.035,.033,6);
      }
    }
    const anchor=TRACK*hand;
    // Split tension and registration arms, ceramic strain stacks and a
    // steady arm hinged at the contact height, outside the shoe's sweep.
    g.beam('Metal','iron',[0,lower,z],[0,6.339,hand*3.386],.075);
    g.tube('Metal','tarnish',[[0,6.339,hand*3.386],[0,6.153,hand*2.76],
      [0,6.126,anchor]],.027,6);
    g.beam('Metal','soot',[0,6.357,hand*3.382],[0,6.886,hand*3.382],.059);
    porcelain(g,0,6.62,hand*3.382);
    g.drum('Metal','iron',0,7.378,anchor,.038,.286);
    porcelain(g,0,7.492,anchor);
    g.box('Metal','tarnish',0,7.236,anchor,.164,.054,.454);
    g.mould('Enamel','tag',0,2.732,z,.062,.521,.158,.024,.008,0);
    g.box('Enamel','flag',0,2.87,z,.079,.087,.163);
    g.box('Enamel','signal',0,2.796,z,.079,.031,.163);
  }
}

// Native event-locomotive samples a sine at the shoe every frame. The
// messenger takes most of the sag, with droppers between the two conductors.
// Successive supports alternate the lateral registration to spread shoe wear.
export function contactWire(u){ return HEIGHT-STRIP_OFFSET-SAG*Math.sin(Math.PI*u) }
function messenger(u){return 7.22-.924*4*u*(1-u)}
function overhead(g,direction,detail){
  for(const side of SIDES) {
    const at=(u,h)=>[SPAN*u,h,side*TRACK+direction*STAGGER*(1-2*u)];
    if(!detail) {
      g.tube('Metal','pupil',run(24,u=>at(u,contactWire(u))),PROJECTION,6);
      g.tube('Metal','soot',run(16,u=>at(u,messenger(u))),.017,5);
      for(let i=1;i<8;i++){
        const u=i/8;
        g.tube('Metal','iron',[at(u,contactWire(u)),at(u,messenger(u))],.011,4);
      }
    } else {
      const seat=at(0,HEIGHT);
      g.tube('Metal','tarnish',[[0,6.125,side*TRACK],[0,6.117,seat[2]],[0,6.081,seat[2]]],.023);
      for(let i=0;i<8;i++) {
        const u=i/8;
        g.mould('Brass','tarnish',...at(u,contactWire(u)+.023),.115,.042,.047,.014,.003,2,1);
        g.box('Metal','iron',...at(u,messenger(u)),.094,.048,.046);
      }
    }
  }
}

export function trackContacts(g) {
  eachRail((z,head)=>g.box('Metal', 'iron',SPAN*.5,(head-.038)*.5,z,SPAN,head+.038,.093));
  for(const side of SIDES) {
    g.box('Grit','granite',SPAN*.5,-.026,TRACK*side,SPAN,.043,LENGTH);
    for(let i=0;i<TIES;i++)g.box('Oak','cedar',(i+.5)*SPACING,SURFACE-.032,TRACK*side,.248,.064,LENGTH);
  }
  g.box('Metal','iron',SPAN*.5,-.008,0,SPAN,.082,.443);
}

export function gantryContacts(g) {
  for(const side of SIDES)g.box('Metal','iron',0,4,side*4.566,.206,8.14,.16);
  g.box('Metal','iron',0,7.63,0,.213,.713,9.3);
}

export function permanentWay(repeat) {
  const top=(name,build,options)=>repeat(name,build,{...options,above:true});
  top('Running rail',rails,{reach:466});
  top('Pit timbers',farTies,{pitch:SPACING*SLEEPER_COUNT,near:50.5,reach:223});
  top('Sleepers and chairs',blocks,{pitch:SPACING*SLEEPER_COUNT,reach:51,shadow:true});
  top('Fishplates',splice,{pitch:JOINT,reach:23});
  top('Spring clips',clips,{pitch:SPACING,offset:SPACING*.5,reach:11.74,rows:[
    -TRACK-GAUGE,-TRACK+GAUGE,TRACK-GAUGE,TRACK+GAUGE]});
  const bed={pitch:SPACING,rows:[-TRACK,TRACK]};
  top('Broken stone',g=>ballast(g,true),{...bed,reach:4.82});
  top('Ballast facets',g=>ballast(g,false),{...bed,near:4.78,reach:14.72});
  repeat('Portal frames',g=>gantry(g,false),{reach:762,poles:true});
  repeat('Strain insulators',g=>gantry(g,true),{reach:86,poles:true});
  for(const sign of SIDES) {
    const phase=sign>0?'outward':'inward';
    const pattern={pitch:2*SPAN,width:SPAN,offset:sign<0?SPAN:0};
    repeat('Contact wire · '+phase,g=>overhead(g,sign,false),{...pattern,reach:350});
    repeat('Cable saddles · '+phase,g=>overhead(g,sign,true),{...pattern,reach:59});
  }
}
