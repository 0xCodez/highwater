import {Matrix4} from 'three';
import {FINISH as F,RANGE} from './city-works.js';

// The forum is two existing structures on one plinth. The two rows of
// concourse columns are 5.445 m apart. The narrower pier under the armillary
// is solid on all four faces. Leave the covered street and all exits clear.
const HANDS=[-1,1];
const pitch=5.445;
const springLevel=9.53;
const endOffset=21.698;
const endRadius=12.017;
const sideOffset=20.739;
const stoneCourse=['facade','quartz','facade','tag','chalk','facade'];

function face(kit,x,y,z,turn,extent,up) {
  const matrix=new Matrix4().makeRotationY(turn).setPosition(x,y,z);
  kit.set(matrix,0,up,0,extent);
  kit.reach(RANGE.terrace);
}

// Individual tangent stones meet at the intrados. The darker stone behind
// them is continuous, with a thin opening left at each joint in the front.
function arc(kit,x,y,z,radius,halfAngle,steps,ink,width,depth,stone=false) {
  const angle=2*halfAngle/steps;
  const span=2*Math.tan(angle*.5)*(radius+(stone?-.51:.52)*width);
  for(let i=0;i<steps;i++) {
    const turn=(i+.5)*angle-halfAngle;
    const tint=stone?stoneCourse[i%stoneCourse.length]:ink;
    kit.box(tint,x+radius*Math.sin(turn),y+radius*Math.cos(turn),z,
      span,width,depth,stone?F.stone:F.alloy,0,0,-turn);
  }
}
function keystone(kit,x,y,z,scale) {
  const {box}=kit;
  box('tarnish',x,y,z,.84*scale,1.45*scale,.181,F.alloy);
  box('brass',x,y+.051*scale,z+.097,.724*scale,1.39*scale,.102,F.cityPanel);
  for(const side of HANDS) {
    box('inlay',x+side*.399*scale,y+.113*scale,z+.078,.098*scale,1.23*scale,.124);
    box('tarnish',x+side*.502*scale,y+.213*scale,z+.067,.11*scale,.99*scale,.107);
  }
}

// The stained glass is a backing sheet, cut to the inner edge of a real
// layered voussoir. Keep the lowest mouldings within the existing plinth.
function niche(kit,x,sill,spring,radius,depth,tint,scale=1) {
  const {box,panel}=kit;
  const span=2*radius,run=spring-sill,head=Math.PI*.5;
  const steps=radius>2.35?27:15;
  const wall=depth;
  const breadth=.42*scale;
  panel(tint,x,sill+(run+radius)*.5,wall+.014,span+.018,run+radius+.009,F.fanlight);
  for(const hand of HANDS) {
    const foot=x+hand*(radius+breadth*.5);
    box('pupil',x+hand*radius,sill+run*.5,wall+.018,.071*scale,run,.031);
    box('chalk',foot,sill+run*.5,wall+.027,breadth,run,.054,F.stone);
    box('tarnish',foot-hand*breadth*.296,sill+run*.5,wall+.059,.083*scale,run,.021);
    box('inlay',foot-hand*breadth*.326,sill+run*.5,wall+.077,.045*scale,run,.026);
    box('brass',foot+hand*breadth*.345,sill+run*.5,wall+.063,.035*scale,run,.023);
    box('tarnish',foot,spring-.106*scale,wall+.134,breadth+.24*scale,.174*scale,.267);
    box('inlay',foot,spring-.033*scale,wall+.163,breadth+.312*scale,.066*scale,.351);
    box('facade',foot,sill+.096*scale,wall+.036,breadth+.16*scale,.192*scale,.078,F.stone);
  }
  box('bronze',x,sill-.035*scale,wall+.038,span+2*breadth,.098*scale,.082);
  box('smoked',x,sill-.129*scale,wall+.037,span+2*breadth+.082,.095*scale,.072);
  arc(kit,x,spring,wall+.047,radius+breadth*.51,head,steps,'tarnish',breadth+.023,.126);
  arc(kit,x,spring,wall+.125,radius+breadth*.56,head,steps,'facade',breadth*.82,.235,true);
  arc(kit,x,spring,wall+.212,radius+.045*scale,head,steps,'bronze',.139*scale,.262);
  arc(kit,x,spring,wall+.309,radius+.061*scale,head,steps,'inlay',.042*scale,.134);
  arc(kit,x,spring,wall+.165,radius+breadth,head,steps,'brass',.062*scale,.171);
  keystone(kit,x,spring+radius+breadth*.68,wall+.371,scale*.839);
  // The visible iron mullions cast a structural rhythm across the pane.
  for(let j=-1;j<=1;j++) {
    const u=x+j*radius*.5;
    box('smoked',u,sill+run*.5,wall+.029,.043*scale,run,.043);
    box('tarnish',u,sill+run*.5,wall+.052,.018*scale,run,.018);
  }
  box('tarnish',x,spring,wall+.075,span,.101*scale,.134);
  box('inlay',x,spring+.025*scale,wall+.139,span,.04*scale,.028);
}

// A stone corbel, bronze cap and pierced diamonds between open spindles.
// No rail or ledge intrudes at walking level. Cornice returns tie the long
// horizontal gallery to the columns and the short returns at either end.
function loggia(kit,x,y,z,width,flowers) {
  const {box,panel,reach}=kit;
  const half=width*.5;
  const top=y+1.146;
  const plane=z+1.072;
  reach(RANGE.balcony);
  for(const [dy,w,h,d,tint,kind] of [
    [-.472,-.392,.172,.713,'pavement',F.stone],[-.28,-.163,.285,.954,'chalk',F.stone],
    [-.138,-.084,.091,1.129,'tarnish'],[-.032,.062,.179,1.211,'facade',F.stone],
    [.068,.115,.056,1.249,'inlay'],
  ])box(tint,x,y+dy,z+d*.458,width+w,h,d,kind);
  for(const side of HANDS) {
    box('bronze',x+side*(half-.048),y+.612,z+.532,.115,1.103,1.081,F.cityPanel);
    box('inlay',x+side*(half-.062),top,z+.533,.173,.068,1.092);
  }
  box('tarnish',x,y+.211,plane,width,.15,.142);
  box('brass',x,top-.054,plane,width+.098,.127,.171);
  box('inlay',x,top+.017,plane,width+.156,.047,.205);
  const count=Math.max(3,Math.round(width/1.254));
  for(let j=0;j<=count;j++) {
    const u=x-half+width*(j/count);
    box('smoked',u,y+.667,plane,.139,.965,.151);
    box('brass',u,top+.079,plane,.177,.102,.18);
    box('brass',u,y-.652,z+.329,.17,.387,.67);
    if(j<count&&flowers&&(j%2===0||count===3)) {
      const mid=u+.5*width/count;
      box('patina',mid,y+.346,plane-.244,width/count-.16,.342,.307,F.cityPanel);
      panel('moss',mid,y+.811,plane-.141,width/count+.136,1.103,F.bloom+j%4);
    }
  }
  reach(RANGE.shop);
  for(let j=0;j<count;j++) {
    const u=x-half+width*((j+.5)/count);
    const size=width/count;
    for(const side of HANDS) {
      box('tarnish',u+side*.35*size,y+.642,plane,.046,.845,.062);
      for(const up of HANDS) {
        box('brass',u+side*.147*size,y+.663+up*.192,plane+.011,
          .046,Math.hypot(.298*size,.391),.069,F.alloy,0,0,side*up*Math.atan(.763*size));
      }
    }
    box('inlay',u,y+.664,plane,.069,.788,.071);
  }
  reach(RANGE.terrace);
}

function frieze(kit,width,y,z,s=1) {
  for(const [up,w,d,h,tint,kind] of [
    [-.591,-.023,.233,.143,'brass'],[-.409,.028,.389,.244,'chalk',F.stone],
    [-.241,.115,.435,.08,'tarnish'],[0,.069,.408,.416,'smoked'],
    [.266,.152,.509,.118,'inlay'],[.447,.244,.67,.246,'facade',F.stone],
    [.596,.311,.774,.067,'brass']
  ])kit.box(tint,0,y+up*s,z+d*s*.421,width+w*s,h*s,d*s,kind);
  const count=Math.floor(width/(.52*s));
  kit.reach(RANGE.balcony);
  for(let j=0;j<count;j++) {
    const x=((j+.5)/count-.5)*width;
    kit.box(j%2?'brass':'patina',x,y,z+.386*s,s*.208,.367*s,.142*s,F.cityPanel);
  }
  kit.reach(RANGE.terrace);
}

function shoulder(kit,x,y,z,width) {
  const {box}=kit;
  box('smoked',x,y,z+.039,width,1.428,.076,F.cityPanel);
  for(const hand of HANDS) {
    box('inlay',x+hand*width*.48,y,z+.065,.029,1.489,.036);
    box('tarnish',x,y+hand*.743,z+.044,width+.088,.067,.063);
  }
}

function facePier(kit,x,y,z,turn,wide) {
  face(kit,x,y,z,turn,7.23,3.83);
  const {box,panel}=kit;
  const width=wide?10.29:6.25;
  const span=width-.22;
  // Stone toe and patinated footing lie inside the gold foot block.
  for(const [height,alt,d,ink,finish] of [
    [.312,.159,.466,'granite',F.stone],[.187,.403,.418,'smoked'],
    [.206,.608,.364,'patina'],[.103,.747,.39,'brass'],
    [.204,.911,.219,'chalk',F.stone],[.056,1.05,.15,'inlay'],
  ]) {
    const foot=alt<.809;
    // Wrap the original 11.250 × 6.819 m footing without extending it.
    const limit=wide?.285:.480;
    const edge=foot?limit+.009+d*.012:d;
    const across=foot?(wide?11.256:6.831):width+.302;
    box(ink,0,alt,edge-.5*d,across,height,d,finish);
  }
  if(wide) {
    for(const hand of HANDS) {
      const centre=3.085*hand;
      niche(kit,centre,1.268,4.538,1.124,.003,'enamel',.817);
      for(const side of HANDS) {
        const rib=centre+side*1.618;
        box('facade',rib,3.817,.035,.28,5.507,.073,F.stone);
        box('tarnish',rib,3.793,.082,.067,5.227,.019);
        box('inlay',rib,3.783,.095,.029,4.88,.015);
      }
    }
    niche(kit,0,1.268,4.372,1.217,.003,'lake',.862);
  } else {
    niche(kit,0,1.298,4.108,1.778,.003,'smoked',.958);
    for(const side of HANDS) {
      const rib=side*2.567;
      box('tag',rib,3.707,.032,.529,5.349,.066,F.stone);
      shoulder(kit,rib,2.238,.027,.331);
      box('brass',rib,4.564,.073,.102,2.76,.051);
    }
    // A recessed clock clear of the transverse glazing bar.
    panel('quartz',0,3.014,.121,1.622,1.622,F.clock);
    const half=Math.PI;
    arc(kit,0,3.014,.097,.839,half,32,'tarnish',.086,.101);
    arc(kit,0,3.014,.151,.825,half,32,'inlay',.035,.044);
  }
  frieze(kit,span+.157,7.007,-.024,.798);
  box('quartz',0,7.538,-.031,width+.034,.182,.44,F.stone);
}


// Bronze screens on the outer hall were originally straight to the lintel.
// Finish the seven grilles at the new springing course. Their deep sides
// previously stuck 45 cm past the actual window contact and clipped the
// player's elbow. Recess them to within 8 cm of the original glass plane.
function seatScreens(transom,brassSlot) {
  if(!transom)return;
  for(const mesh of transom.models) {
    const {position,materialId}=mesh.geometry.attributes;
    for(let i=0;i<position.count;i++) {
      const z=Math.abs(position.getZ(i));
      if(materialId.getX(i)!==brassSlot||position.getX(i)>-21.1||z<=13.5||z>=21.1)continue;
      if(Math.abs(position.getY(i)-14.074)<.011)position.setY(i,8.83);
      else if(Math.abs(position.getY(i)-1.226)>.011)continue;
      position.setX(i,Math.max(position.getX(i),-21.384));
    }
    position.needsUpdate=true;
  }
}

function endWall(kit,x,y,z,angle,screen) {
  face(kit,x,y,z,angle,10.039,8.1);
  const {box}=kit;
  const width=10.861;
  const front=screen?.258:.004;
  const radius=screen?3.974:3.474;
  const spring=screen?8.799:8.684;
  const sill=screen?1.426:1.078;
  if(screen)box('facade',0,11.434,.188,8.259,5.272,.101,F.stone);
  niche(kit,0,sill,spring,radius,front,screen?'lake':'smoked',1.405);
  if(screen) {
    box('tarnish',0,spring,.477,8.563,.276,.589);
    box('inlay',0,spring+.069,.483,8.821,.076,.698);
    box('bronze',0,sill,.173,8.284,.119,.296);
    box('smoked',0,1.268,.109,8.366,.192,.212);
    for(let i=-3;i<=3;i++) {
      const u=i*1.12;
      box('tarnish',u,5.068,.304,.111,7.346,.034);
      box('brass',u,5.128,.332,.053,7.165,.031);
      for(const alt of [1.49,4.489,5.124,8.511])box('inlay',u,alt,.321,.208,.095,.116);
    }
  }
  // A low border of green marble at foot level, then narrow flutes against
  // the returns. No opaque sheets over the centre passage to Dawn Tower.
  for(const [alt,h,tint,finish] of [
    [.139,.284,'pavement',F.stone],[.537,.533,'patina',F.cityPanel],
    [.826,.091,'inlay'],[.976,.229,'quartz',F.stone],
  ])box(tint,0,alt,.036,width-.009,h,.079,finish);
  for(const hand of HANDS) {
    const rib=hand*(screen?4.791:4.587);
    const across=screen?.623:1.097;
    box('tag',rib,7.459,.027,across,12.83,.062,F.stone);
    for(let k=-1;k<=1;k++) {
      const u=rib+across*k*.281;
      box('smoked',u,7.386,.067,across*.127,12.366,.025);
      box('inlay',u,7.29,.082,across*.067,12.081,.018);
    }
    shoulder(kit,rib,2.08,.023,across*.845);
    box('quartz',rib,9.412,.259,across+.209,8.958,.476,F.stone);
    for(let i=-1;i<=1;i++) {
      const u=rib+i*across*.297;
      box('brass',u,9.138,.498,.055,8.431,.019);
    }
    box('tarnish',rib,7.274,.559,.459,2.104,.261);
    box('noon',rib,7.345,.691,.242,1.812,.086,F.lamp);
    for(const end of HANDS)box('inlay',rib,7.274+end*1.031,.598,.601,.174,.402);
    box('smoked',rib,13.398,.332,across+.272,.889,.721,F.cityPanel);
    box('brass',rib,13.893,.382,across+.399,.104,.836);
  }
  loggia(kit,0,4.929,front,screen?8.36:8.013,true);
  frieze(kit,width-.05,14.477,.009,1.18);
  box('tag',0,15.575,.124,width+.162,.343,.692,F.stone);
  box('tarnish',0,15.756,.135,width+.305,.079,.813);
  box('patina',0,16.046,.101,width-.027,.526,.239);
  box('brass',0,16.317,.161,width+.068,.094,.381);
  for(let j=-2;j<=2;j++) {
    const h=1.173-.314*Math.abs(j);
    box('facade',j*1.36,16.31+h*.5,.079,1.352,h,.656,F.stone);
    box('inlay',j*1.36,16.32+h,.141,1.38,.088,.721);
    box('smoked',j*1.36,16.32+h*.5,.416,1.204,h-.134,.057,F.cityPanel);
  }
}

// A shallow structural arch at the existing open ends of the hall. Its
// pattern is open to the sky above the voussoirs, below the old cross beam.
function portal(kit,x,y) {
  face(kit,x,y,0,-Math.PI*.5,14.76,10.713);
  const {box}=kit;
  const rise=4.499;
  const span=endRadius;
  const spring=8.627;
  const radius=(span*span+rise*rise)/rise*.5;
  const angle=Math.asin(span/radius);
  const centre=spring+rise-radius;
  const crown=spring+rise;
  const steps=37;
  arc(kit,0,centre,0,radius,angle,steps,'smoked',.968,1.589);
  arc(kit,0,centre,0,radius-.477,angle,steps,'brass',.149,1.769);
  arc(kit,0,centre,0,radius+.493,angle,steps,'bronze',.166,1.818);
  for(const side of HANDS) {
    arc(kit,0,centre,side*.838,radius+.057,angle,steps,'quartz',.737,.309,true);
    arc(kit,0,centre,side*.962,radius-.364,angle,steps,'inlay',.093,.261);
  }
  // Metal spandrels and stiffeners fit between the arch and the stone cap.
  box('smoked',0,14.195,0,2*span+.816,.422,1.122);
  box('bronze',0,14.462,0,2*span+.874,.195,1.398);
  box('inlay',0,13.94,0,2*span+.866,.148,1.288);
  for(const hand of HANDS) {
    box('tarnish',span*hand,spring-.346,0,2.481,.619,2.411);
    box('patina',span*hand,spring+.164,0,2.594,.447,2.529,F.cityPanel);
    box('inlay',span*hand,spring+.419,0,2.662,.069,2.611);
    for(let i=1;i<=17;i++) {
      const u=hand*i*span/18;
      const altitude=centre+Math.sqrt((radius+.48)**2-u*u);
      const h=13.955-altitude;
      if(h<.175)continue;
      box(i%3===2?'smoked':'brass',u,altitude+h*.5,0,i%3===2?.216:.118,h,.652);
      if(i%3===2) {
        for(const side of HANDS)box('bronze',u,altitude+h*.5,side*.339,.053,h+.027,.089);
      }
    }
    keystone(kit,0,crown+.103,hand*1.03,1.111);
  }
}

function passageFace(kit,x,y,hand) {
  face(kit,x,y,hand*11.886,hand>0?Math.PI:0,8.721,7.582);
  const {box}=kit;
  const width=4.037;
  box('smoked',0,.417,.034,width,.793,.078,F.cityPanel);
  box('brass',0,.842,.043,width,.085,.098);
  box('tag',0,1.008,.029,width,.239,.061,F.stone);
  niche(kit,0,1.197,6.416,1.163,.004,'patina',.804);
  loggia(kit,0,8.663,.015,3.97,false);
  for(let i=-1;i<=1;i++)box('smoked',i*1.059,11.741,.067,.915,3.066,.194,F.cityPanel);
  frieze(kit,width,14.299,.015,.987);
}

// A narrow mezzanine held by the existing row of columns. The wall behind
// it is partly shared with an occupied tower. The balcony is open, so the
// tower's actual windows remain visible through the colonnade.
function arcade(kit,x,y,hand) {
  const half=pitch*.5;
  const rise=2.72;
  const frame=hand>0?Math.PI:0;
  face(kit,x,y,hand*sideOffset,frame,6.9,8.77);
  const {box,reach}=kit;
  const count=13;
  const centre=springLevel;
  arc(kit,0,centre,0,half,Math.PI*.5,count,'tarnish',.521,.878);
  arc(kit,0,centre,.432,half+.054,Math.PI*.5,count,'chalk',.391,.137,true);
  arc(kit,0,centre,.451,half-.198,Math.PI*.5,count,'brass',.112,.211);
  box('smoked',0,centre+rise+.324,.142,pitch+.033,.379,1.033);
  box('inlay',0,centre+rise+.566,.153,pitch+.036,.112,1.09);
  keystone(kit,0,centre+rise+.043,.625,.641);
  loggia(kit,0,5.159,-.819,pitch,false);
  reach(RANGE.shop);
  for(const hand of HANDS) {
    const u=hand*(half-.921);
    box('patina',u,centre+.565,.212,.326,1.153,.629,F.cityPanel);
    box('brass',u,centre+.599,.542,.109,1.061,.052);
    box('inlay',u,centre+.063,.317,.351,.073,.577);
  }
}

export function forum(kit,scenery) {
  const [gate,hall,transom]=['Meridian','Concourse','Transom'].map(key=>scenery.rows.find(row=>row.key===key));
  if(!gate||!hall)return;
  const [anchor,,y]=gate.placements;
  const x=hall.placements[0];
  seatScreens(transom,scenery.slots.indexOf('Brass'));
  for(const hand of HANDS) {
    facePier(kit,anchor,y,hand*14.095,hand>0?Math.PI:0,true);
    facePier(kit,anchor,y,hand*20.345,hand<0?Math.PI:0,true);
    for(const side of HANDS) {
      facePier(kit,anchor+side*5.145,y,hand*17.22,side*Math.PI*.5,false);
      endWall(kit,x+side*17.039,y,hand*17.317,-side*Math.PI*.5,false);
      passageFace(kit,x+side*19.058,y,hand);
    }
    endWall(kit,x-21.076,y,hand*17.317,-Math.PI*.5,true);
    portal(kit,x+hand*endOffset,y);
    for(let bay=-3;bay<=3;bay++)arcade(kit,x+bay*pitch,y,hand);
  }
}

// Two gates interrupt the side street. Work in the existing footprints,
// leaving the carriage way, hanging flags and the foot of the incline open.
function arcadeFoot(kit,x,y,z) {
  face(kit,x,y,z,0,4.211,2.49);
  const {box}=kit;
  const width=2.36,depth=3.114;
  for(const [up,height,extra,tint,kind] of [
    [.119,.237,.105,'granite',F.stone],[.269,.064,.122,'brass'],
    [.383,.164,.089,'smoked'],[.515,.091,.081,'tarnish'],
    [1.879,.105,.075,'bronze'],[2.016,.171,.106,'chalk',F.stone],
    [2.162,.128,.149,'smoked'],[2.311,.191,.193,'facade',F.stone],
    [2.432,.064,.172,'inlay'],[2.529,.156,-.166,'pavement',F.stone],
    [2.676,.134,-.367,'brass'],[2.796,.121,-.475,'patina'],
  ])box(tint,0,up,0,width+extra,height,depth+extra,kind);
  for(const side of HANDS) {
    box('smoked',0,1.193,side*1.566,1.805,1.176,.036,F.cityPanel);
    box('patina',0,1.193,side*1.591,.766,1.053,.037,F.cityPanel);
    for(const hand of HANDS) {
      box('brass',hand*.912,1.193,side*1.576,.071,1.202,.072);
      box('inlay',0,1.19+hand*.584,side*1.578,1.889,.047,.059);
      box('tarnish',side*1.192,1.17,hand*1.247,.043,1.192,.073);
    }
    box('patina',side*1.189,1.171,0,.041,1.08,2.274,F.cityPanel);
    for(let i=-2;i<=2;i++) {
      box('bronze',side*1.22,1.163,i*.333,.021,.811-.093*Math.abs(i),.052);
    }
    // Thin flutes carry the band's dark colour up to the metal capitals.
    box('smoked',side*.654,5.034,.047,.054,4.391,.881);
    box('bronze',side*.696,5.078,.047,.046,4.1,.168);
    box('brass',side*.684,7.53,.019,.113,.137,1.49);
  }
}

// Dress the blank side walls of the lodging house and relay hall. Their
// existing entrances are on the other elevations. No new public doorway.
function galleryFace(kit,wall,level) {
  if(!wall)return;
  const lodging=wall.key==='GalleryLodging';
  const side=lodging?-1:1;
  const x=lodging?610.21:590.54;
  const z=lodging?65.798:62.94;
  const width=lodging?12.424:14.82;
  const crest=lodging?4.638:5.947;
  face(kit,x,level,z,side*Math.PI*.5,9.21,3.211);
  const {box}=kit;
  const panes=lodging?3:4;
  const span=(width-.819)/panes;
  const spring=lodging?2.896:3.911;
  const sill=lodging?.971:1.106;
  box('pavement',0,.157,.031,width-.035,.329,.073,F.stone);
  box('smoked',0,.495,.029,width-.018,.348,.061);
  box('inlay',0,.697,.036,width-.012,.057,.079);
  for(let j=0;j<panes;j++) {
    const u=(j+.5-panes*.5)*span;
    niche(kit,u,sill,spring,lodging?1.037:1.142,.003,lodging?'iron':'enamel',.729);
    const corner=u-.5*span;
    box('facade',corner,crest*.51,.043,.253,crest,.091,F.stone);
    box('tarnish',corner,crest*.549,.099,.058,crest*.712,.024);
  }
  const corner=panes*.5*span;
  box('facade',corner,crest*.51,.043,.253,crest,.091,F.stone);
  box('tarnish',corner,crest*.549,.099,.058,crest*.712,.024);
  frieze(kit,width-.214,crest,.002,.766);
}

export function southCourt(kit,scenery) {
  const road=scenery.rows.find(r=>r.key==='Quays');
  if(!road||!scenery.rows.some(r=>r.key==='SouthArcade'))return;
  const level=road.models[0].geometry.boundingBox.max.y;
  for(const z of [38,72])for(const hand of HANDS)arcadeFoot(kit,600+hand*4.86,level,z);
  for(const name of ['RelayPavilion','GalleryLodging'])galleryFace(kit,scenery.rows.find(r=>r.key===name),level);
}
