import {Bench,V,line,sides,finish as m,part,fabric,ringAt,falloff} from './atelier-craft.js';
import {mix,TAU} from './field.js';
import {TIER,CAMERAS} from './atelier-layout.js';
import {desks} from './atelier-desk.js';
import {cameras} from './atelier-camera.js';
import {PRINT} from './atelier-print.js';

const DEPTH=14.294,CENTRE=V(0,0,TIER.centre);
const oxblood=fabric('flag',.58),night=fabric('smoked',.42);
const darkTeal=part('lake',.37,.19,0,.46);
const ceilingPaint=part('smoked',.44,.09,0,.8);

function podium(stage) {
  const surfaceY=.139;
  const carpet=V(0,surfaceY,TIER.centre);
  stage.sheet(m.floor,62,58,(u,v)=>V((u-.5)*14.32,.005,14.32*v),(u,v,p)=>{
    const edge=7.16-Math.abs(p.x);
    const radius=Math.hypot(p.x,p.z-TIER.centre);
    let value=.96+.15*falloff(p.x,p.z-TIER.centre,2.8,2.6)
      -.54*Math.exp(-(((radius-1.76)/.21)**2))-.51*Math.exp(-edge*2)-.43*Math.exp(-p.z*.97);
    for(const [x,,z] of CAMERAS)value-=.77*falloff(p.x-x,p.z-z,.5,.5);
    return value;
  });
  for(let i=-4;i<=4;i++)stage.block(m.steel,i*1.55,.006,3.021,.007,.002,6.025);
  for(const r of [1.83,1.906,2.427])stage.hoop(m.brass,V(0,.008,TIER.centre),'y',r,.009,72,4);
  stage.turn(m.walnut,CENTRE,'y',[[1.731,.007],[1.746,.028],[1.746,.113],[1.718,.139],[1.68,.14]],68);
  stage.hoop(m.gilt,V(0,.116,TIER.centre),'y',1.729,.018,68,5);
  stage.hoop(m.tube,V(0,.052,TIER.centre),'y',1.747,.007,68,4);
  stage.disc(m.velour,carpet,'y',1.706,.009,68);
  for(const radius of [1.591,1.518,1.172,.524,.453])
    stage.hoop(m.gold,V(0,.147,TIER.centre),'y',radius,.008,64,4);
  for(let i=0;i<32;i++){
    const angle=i*TAU/32;
    const tip=(r,a)=>ringAt(r,a,.147,TIER.centre);
    stage.strip(i%2?m.bronze:m.gold,[[tip(.54,angle-.027),tip(.54,angle+.026)],
      [tip(i%2?1.:1.166,angle-.006),tip(i%2?1.:1.166,angle+.006)]],false);
    stage.pipe(m.cord,tip(1.273,angle),tip(1.432,angle),.009,4);
  }
  // The Art Deco station motif returns in brass on the speaker's mark.
  for(const side of sides)for(let i=0;i<3;i++){
    const pos=V(side*(.196-.024*i),.151,TIER.centre-.076+.074*i);
    stage.press(m.gold,pos,'y',.287-.067*i,.043,.008,.011);
  }
  stage.disc(m.gilt,V(0,.153,TIER.centre),'y',.073,.005,13);
}

function proscenium(stage) {
  // Fluted velvet changes width at the tie, with a woven border that follows
  // each valley and crest. The entire 3.68 m doorway remains clear below.
  for(const side of sides){
    const drape=(u,v)=>{
      const tuck=.628*Math.exp(-(((v-.368)*4.63)**2));
      const x=side*(1.886+u*5.22+(1-u)*tuck);
      const fold=TAU*(u*16+.71*tuck*(1-u));
      const z=.56+.116*Math.cos(fold)+.052*Math.cos(2*fold+.31)+.086*Math.sin(Math.PI*v);
      return V(x,.04+v*6.371+.054*Math.sin(fold)*(1-v),z);
    };
    stage.sheet(oxblood,104,14,drape,(u,v,p)=>.46+2*(p.z-.419)-.22*v);
    for(const u of [.005,.022])stage.tube(m.cord,line(16,v=>drape(u,v)),.016,5);
    for(const v of [.042,.059])stage.tube(m.cord,line(80,u=>drape(u,v)),.017,4);
    // Weighted cord follows the gather instead of cutting across the screen.
    for(const offset of [-.03,.03]) {
      stage.tube(m.gilt,line(12,u=>V(side*(2.515+.731*u),2.368-.157*Math.sin(u*Math.PI)+offset,.902-.31*u)),.02,6);
    }
    const knot=V(side*2.582,2.328,.93);
    stage.oval(m.cord,knot,.092,.091,.072,10);
    stage.turn(m.gold,V(side*2.582,0,.93),'y',[[.111,1.927],[.092,2.091],[.035,2.214],[.056,2.263]],14);
    for(let tier=0;tier<3;tier++) {
      const scallop=(u,v)=>V(side*(1.866+5.19*u),6.44-tier*.291-
        (1.448-.126*tier)*Math.sin(Math.PI*u)**.67-v*.315,.724+.119*v+.026*tier);
      stage.sheet(oxblood,40,3,scallop,(u,v)=>.56+.52*v);
      stage.tube(m.gilt,line(40,u=>scallop(u,1)),.018,5);
    }
    // A stepped grille, set in front of the curtain like an organ stop.
    for(let i=-6;i<=6;i++){
      const x=side*(5.271+i*.148);
      const h=2.398-1.182*(Math.abs(i)/6)**1.13;
      stage.turn(i%2?m.brass:m.gold,V(x,0,.97),'y',[[.048,1.74],[.061,1.824],
        [.05,1.865],[.05,1.76+h],[.043,1.779+h],[0,1.779+h]],8);
      stage.pipe(m.lamp,V(x,1.86+h*.437,1.025),V(x,1.46+h,1.025),.012,5);
    }
    for(const y of [1.771,2.021])stage.block(m.brass,side*5.271,y,.971,2.02,.103,.167);
    const x=side*1.849;
    stage.block(m.walnut,x,1.39,.406,.164,2.78,.439);
    stage.block(m.gold,x,1.387,.637,.074,2.749,.037);
    stage.block(m.lamp,x-side*.073,1.387,.638,.031,2.749,.038);
    stage.press(m.frame,V(side*1.891,.321,.434),'y',.334,.487,.638,.067,.039);
    stage.block(m.brass,side*1.89,.643,.446,.344,.041,.516);
  }
  const arch=(u,v)=>{
    const a=(u-.5)*Math.PI;
    return V(Math.sin(a)*1.85,mix(2.758+.782*Math.cos(a),4.321,v),.498);
  };
  stage.sheet(m.frame,36,2,arch);
  for(const [raise,depth,r,surface] of [[0,.611,.07,m.gold],[.132,.571,.055,m.rail],
    [.26,.579,.057,m.brass],[-.063,.55,.019,m.lamp]]) {
    stage.tube(surface,line(36,u=>{
      const p=arch(u,0);return V(p.x,p.y+raise,depth);
    }),r,6);
  }
  // Panoramic silver screen. The matching top and bottom mouldings are
  // rolled to the same radius rather than outlining a flat rectangular sign.
  const map=(u,v,depth=0)=>{
    const a=(u-.5)*1.14;
    return V(7.547*Math.sin(a),3.604+2.353*v,1.12+7.547*(1-Math.cos(a))+depth);
  };
  stage.sheet(m.black,44,1,(u,v)=>map(u,v,-.028));
  stage.transfer(m.map,PRINT.map,(u,v)=>map(u,v),44,1);
  for(const edge of [0,1]) {
    const curve=depth=>line(44,u=>map(u,edge,depth));
    stage.tube(m.black,curve(-.051),.137,10);
    stage.tube(m.brass,curve(.056),.067,8);
    stage.tube(m.gilt,curve(.115),.024,6);
    stage.tube(m.gold,line(8,v=>map(edge,v,.024)),.076,8);
  }
  stage.press(m.ebony,V(0,3.528,1.146),'z',2.274,.379,.133,.087,.022);
  stage.transfer(m.backlit,PRINT.studio,(u,v)=>V((u-.5)*1.97,3.528+(v-.5)*.324,1.215));
}

function booth(hall) {
  const wall=DEPTH-.084;
  hall.block(m.ebony,0,3.472,wall,14.264,6.291,.127);
  // Telemetry control booth in smoked glass. Reflections share the angle
  // of the real clerestory. The instruments are dark against the lit slots.
  for(const side of sides) {
    const x=side*4.436;
    hall.press(m.walnut,V(x,3.766,13.995),'z',4.777,2.932,.271,.635,.073);
    hall.press(m.gold,V(x,3.766,13.844),'z',4.531,2.707,.073,.586,.027);
    hall.press(m.black,V(x,3.766,13.79),'z',4.422,2.599,.109,.533,.028);
    hall.press(part('smoked',.26,.26,0,.46),V(x,3.766,13.717),'z',4.316,2.438,.067,.483,.029);
    hall.rim(m.brass,x,3.766,13.679,4.302,2.441,.483,.014);
    for(let i=-2;i<=2;i++) {
      const bx=x+i*.756;
      hall.block(m.frame,bx,3.731,13.64,.047,2.435,.083);
      hall.block(m.gold,bx,3.731,13.59,.013,2.435,.024);
      if(i===2)continue;
      hall.block(m.lamp,bx+.37,4.703,13.658,.566,.047,.033);
      hall.press(m.iron,V(bx+.39,3.083,13.653),'z',.564,.37,.056,.051);
      hall.press(i%2?m.glass:darkTeal,V(bx+.39,3.088,13.61),'z',.481,.279,.037,.036);
      for(let j=0;j<10;j++) {
        const h=.009+.173*Math.sin(j*.756+i)**2;
        hall.block(j%3?m.ice:m.tube,bx+.191+j*.043,2.984+h*.5,13.578,.009,h,.005);
      }
    }
    for(const y of [2.635,4.541])hall.block(m.iron,x,y,13.589,4.239,.069,.087);
    hall.press(m.frame,V(x,2.331,13.62),'y',4.81,.578,.241,.146,.052);
    hall.block(m.tube,x,2.439,13.313,4.459,.027,.038);
    for(let i=0;i<20;i++){
      const x=side*(1.546+i*.278);
      hall.block(m.walnut,x,1.157,14.037,.23,2.24,.147);
      hall.block(m.rail,x,1.157,13.949,.035,2.236,.035);
      hall.block(m.walnut,x,5.684,14.037,.23,.822,.146);
    }
  }
  const face=V(0,4.655,13.571);
  for(let i=0;i<40;i++) {
    const angle=i*TAU/40;
    const spoke=(r,t=0)=>V(r*Math.sin(angle+t),face.y+r*Math.cos(angle+t),face.z+.185);
    const outer=i%2?1.184:1.47;
    hall.strip(i%2?m.gold:m.brass,[[spoke(.901,-.069),spoke(.901,.069)],
      [spoke(outer,-.009),spoke(outer,.009)]],false);
  }
  hall.disc(m.walnut,face,'z',.97,.168,56);
  hall.hoop(m.gold,V(0,face.y,13.465),'z',.903,.059,56,7);
  hall.hoop(m.lamp,V(0,face.y,13.452),'z',.982,.017,56,5);
  hall.disc(m.shade,V(0,face.y,13.448),'z',.864,.033,56);
  const clock=PRINT.clock;
  hall.sheet(m.backlit,56,1,(u,v)=>V(-v*.867*Math.sin(u*TAU),face.y+v*.867*Math.cos(u*TAU),13.425),null,
    (u,v)=>[(clock[0]+240+v*238*Math.sin(u*TAU))/2048,1-(240-v*238*Math.cos(u*TAU))/1024]);
  hall.disc(m.gold,V(0,face.y,13.361),'z',.06,.107,14);
  for(const side of sides){
    const x=side*1.485;
    hall.press(m.gold,V(x,3.052,13.712),'z',.726,.31,.089,.054);
    hall.transfer(m.backlit,side===1?PRINT.air:PRINT.channel,(u,v)=>V(x+(.5-u)*.65,3.051+(v-.5)*.224,13.659));
  }
  for(const side of sides) {
    // A shaped parapet over the old landing, retaining its two solid rails.
    hall.block(m.walnut,side*1.146,2.104,13.26,.116,1.036,1.77);
    hall.tube(m.brass,[V(side*1.146,2.26,12.245),V(side*1.146,2.582,12.25),
      V(side*1.146,2.661,12.321),V(side*1.146,2.661,14.1)],.058,9);
  }
  return V(0,face.y,13.395);
}

function walls(hall) {
  const sconce=new Bench();
  for(let i=-2;i<=2;i++){
    const length=1.442-.21*Math.abs(i);
    const x=i*.123;
    sconce.turn(m.brass,V(x,0,0),'y',[[.034,-.356],[.061,-.12],[.069,.051],
      [.054,.113],[.048,.174]],8);
    sconce.turn(i===0?m.ice:m.lamp,V(x,0,0),'y',[[.045,.155],[.045,length],
      [0,length+.021]],10);
    sconce.disc(m.gold,V(x,length,0),'y',.058,.092,10);
  }
  for(const y of [-.11,.062])sconce.press(m.gold,V(0,y,0),'y',.677,.227,.041,.071);
  for(const side of sides) {
    for(let i=0;i<8;i++) {
      const z=.949+i*1.766;
      // Sloping acoustic coves disappear behind the radial ceiling.
      const bay=(u,v)=>{
        const inset=.18*Math.sin(Math.PI*u)**2+.812*v**6;
        return V(side*(7.088-inset),.033+6.322*v,z+(u-.5)*1.761);
      };
      hall.sheet(i%2?night:darkTeal,9,10,bay,(u,v)=>.52+.38*Math.sin(Math.PI*u)+.24*v);
      for(const at of [.04,.96]){
        hall.tube(m.walnut,line(13,v=>bay(at,v)),.077,7);
        hall.tube(m.gilt,line(13,v=>bay(at,v).add(V(-side*.078,0,0))),.017,5);
      }
      for(let j=0;j<7;j++){
        const u=.146+j*.118;
        const lower=.74-.067*Math.abs(j-3);
        hall.tube(m.rail,line(6,t=>bay(u,mix(lower,1,t))),.019,5);
      }
      hall.place(sconce,side*6.76,2.346+1.628*i/7,z,-side*Math.PI*.5);
      hall.block(m.walnut,side*6.931,1.023,z,.097,1.953,1.691);
      hall.block(m.brass,side*6.853,1.982,z,.098,.083,1.707);
    }
  }
}

function canopy(hall) {
  hall.block(ceilingPaint,0,6.526,7.247,14.342,.162,14.32);
  for(let i=0;i<6;i++){
    const r=1.824+i*1.697;
    const width=Math.min(1.61,11.4-r);
    const extent=r<4.9?Math.PI*.5:Math.asin(Math.min(.999,6.718/(r+width)));
    const count=[7,11,13,13,13,13][i];
    const ring=(surface,profile)=>hall.arc(surface,CENTRE,profile,-extent,extent,count*4);
    ring(m.walnut,[[r,6.479],[r+.02,6.192],[r+.088,6.097],[r+.172,6.091],[r+.208,6.433]]);
    ring(m.gold,[[r+.021,6.185],[r+.066,6.113],[r+.165,6.085],[r+.168,6.156]]);
    ring(m.tube,[[r+.069,6.099],[r+.135,6.083]]);
    for(let j=0;j<count;j++){
      const low=extent*(2*j/count-1),high=extent*(2*(j+1)/count-1);
      const sail=(u,v,dy=0)=>{
        const angle=mix(low,high,.059+.882*u);
        const radius=r+.278+(width-.348)*v;
        return ringAt(radius,angle,6.273+.124*Math.cos(2*Math.PI*u)+dy,TIER.centre);
      };
      hall.sheet(i%2?m.walnut:m.frame,9,2,(u,v)=>sail(u,v),(u,v)=>.48+.59*Math.sin(Math.PI*u));
      hall.sheet((i+j)%3?m.lamp:m.ice,6,2,(u,v)=>sail(.243+.514*u,.082+.853*v,-.023));
      for(const edge of [.222,.778])hall.pipe(m.gold,sail(edge,.078,-.008),sail(edge,.946,-.008),.025,5);
      hall.pipe(m.gilt,ringAt(r,low,6.177,TIER.centre),ringAt(r+width+.094,low,6.365,TIER.centre),.027,6);
    }
  }
  // A shallow acoustic rose above the speaker leaves the screen clear.
  for(const [i,r] of [1.77,1.528,1.32,.954,.613,.394].entries()) {
    const y=6.23-.079*i;
    hall.disc(i%2?m.gold:m.walnut,V(0,y,TIER.centre),'y',r,.112,48);
    hall.hoop(i%2?m.lamp:m.brass,V(0,y-.057,TIER.centre),'y',r-.043,.024,52,5);
  }
  hall.oval(m.lamp,V(0,5.766,TIER.centre),.374,.129,.374,23);
}

export function* theatre(room,world) {
  const stage=new Bench(),hall=new Bench(),screen=new Bench(),control=new Bench();
  podium(stage);room.add('Speaker’s mark',stage);
  yield;
  proscenium(screen);room.add('Proscenium and panorama',screen);
  yield;
  walls(hall);
  yield;
  canopy(hall);room.add('Acoustic canopy',hall);
  yield;
  const pivot=booth(control);
  room.add('Meridian control gallery',control);
  const hands=[.394,.629,.798].map((length,i)=>{
    const pointer=new Bench();
    pointer.press(i===2?m.copper:m.gilt,V(0,length*.431,0),'z',i===2?.019:.052,length*1.15,.017,.009);
    const mesh=room.add('Studio clock '+i,pointer);
    mesh.position.copy(pivot);mesh.position.z-=i*.012;
    return mesh;
  });
  yield;
  yield* desks(room);
  yield;
  const direct=cameras(room,world);
  return t=>{
    direct();
    const time=8*3600+12*60+31+t;
    hands[0].rotation.z=TAU*time/43200;
    hands[1].rotation.z=TAU*time/3600;
    hands[2].rotation.z=TAU*time/60;
  };
}
