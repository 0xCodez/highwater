// All positions are local Three xyz, in metres above the procession deck.
// The jets, rim wells and brass finial match walk/parade.js. No new launcher
// geometry and no spawn timers: the entire score is sampled by absolute age.
import {color,mulberry32,TAU} from './field.js';

export const TIMELINE={
  duration:13,repeat:24,release:12.4,
  // fan, first mortar, breaks (left to right, then centre), reduced-motion pose
  phrases:[
    {fan:.06,lift:.74,breaks:[1.92,2.16],pose:2.72},
    {fan:3.05,lift:3.52,breaks:[4.96],pose:5.68},
    {fan:6,lift:6.43,breaks:[7.56,7.93],pose:8.46},
    {fan:8.92,lift:9.32,breaks:[10.36,10.54,10.92],pose:11.52}
  ]
};
const BASIN={jets:26,radius:12.479,nozzle:.524,finial:7.955,
  inner:24,crestRadius:5.929,crestTurn:.048,crestHeight:11.61,ripple:4.747};
const RIM={pits:28,radius:49.397,offset:.473,mouth:.119,gate:.33,offsetTime:.11,sweep:.64};
const FLIGHT={drag:1.38,lift:.72,fan:.61,spin:1.96};
export const AIR={gravity:9.81,east:.91,south:.27};
export const STRIDE=15;
const TIERS=5;
const SEED=5169421;
const GOLDEN_ANGLE=Math.PI*(3-Math.sqrt(5));
const gold=color('worklight'),straw=color('noon'),copper=color('wax').multiplyScalar(2.25);
const scarlet=color('flag').multiplyScalar(3.6),rose=color('jewel').multiplyScalar(2.65);
const aqua=color('inlet').multiplyScalar(3.96),blue=color('ocean').multiplyScalar(3.26);
const silver=color('glint'),ice=color('summer').multiplyScalar(1.6);
const spray=[gold,copper,straw],carmine=[scarlet,rose,gold],lagoon=[aqua,blue,ice];

// Exact solution of dv/dt = k(wind - v) - g. Use the same equation in
// the vertex program and when sampling the burning tail to shed sparks.
function travel(seconds,drag) {return -Math.expm1(-drag*seconds)/drag}
function positionAt(from,speed,drag,seconds,point=[0,0,0]) {
  const d=travel(seconds,drag),air=seconds-d;
  point[0]=from[0]+speed[0]*d+AIR.east*air;
  point[1]=from[1]+speed[1]*d-AIR.gravity/drag*air;
  point[2]=from[2]+speed[2]*d+AIR.south*air;
  return point;
}
function aimed(from,to,drag,seconds) {
  const d=travel(seconds,drag),air=seconds-d;
  return [(to[0]-from[0]-AIR.east*air)/d,(to[1]-from[1]+AIR.gravity/drag*air)/d,
    (to[2]-from[2]-AIR.south*air)/d];
}
function nozzle(index) {
  const angle=TAU*index/BASIN.jets;
  return [BASIN.radius*Math.cos(angle),BASIN.nozzle,BASIN.radius*Math.sin(angle)];
}
// Leave the entrance and the rostrum stair clear. The wave reverses on
// each phrase and the shorter tangential shots use the same sockets.
function rim(at,part,fire) {
  for(let i=0;i<RIM.pits;i++) {
    const angle=TAU*(i+RIM.offset)/RIM.pits;
    const x=Math.cos(angle),z=Math.sin(angle);
    if(Math.abs(x)<RIM.gate)continue;
    const beat=at+RIM.offsetTime+RIM.sweep*(1+(part%2?z:-z));
    fire([x*RIM.radius,RIM.mouth,z*RIM.radius],beat,x,z,i);
  }
}

export function score() {
  const random=mulberry32(SEED);
  const signed=()=>2*random()-1;
  const pick=palette=>palette[Math.floor(random()*palette.length)];
  const detail=()=>Math.floor(TIERS*random()**1.55);
  const grain=[0,0,0],fly=[0,0,0];
  // Reserve typed scratch storage once instead of growing half a million
  // boxed numbers and tens of thousands of short-lived point arrays.
  const columns=(base,extra)=>Array.from({length:TIERS},(_,tier)=>({
    data:new Float32Array(STRIDE*(tier?extra:base)),end:0
  }));
  const trails=columns(1024,544),stars=columns(10240,9216),smoke=columns(128,96);
  const trim=batch=>batch.map(({data,end})=>data.subarray(0,end));
  // Buckets are cumulative. Reducing quality shortens a draw, never changing
  // the PRNG stream, the timing or the flight of any surviving grain.
  function emit(batch,tier,p,v,k,t,life,tag,tint,size) {
    const column=batch[tier];
    let n=column.end;
    if(n===column.data.length) {
      const larger=new Float32Array(2*n);
      larger.set(column.data);
      column.data=larger;
    }
    const data=column.data;
    data[n++]=p[0];data[n++]=p[1];data[n++]=p[2];
    data[n++]=v[0];data[n++]=v[1];data[n++]=v[2];data[n++]=k;
    data[n++]=t;data[n++]=life;data[n++]=tag;data[n++]=random()*TAU;
    data[n++]=tint.r;data[n++]=tint.g;data[n++]=tint.b;data[n++]=size;
    column.end=n;
  }
  function puff(at,t,life,diameter,tint,blast,velocity,tier=0) {
    emit(smoke,tier,at,velocity,1.07,t,life,blast,tint,diameter);
  }
  function bloom(at,t,life,diameter,tint) {
    emit(stars,0,at,[0,0,0],3,t,life,2,tint,diameter);
  }
  function comet(from,speed,drag,t,life,tail,width,tint,grains,tier=0) {
    emit(trails,tier,from,speed,drag,t,life,tail,tint,width);
    emit(stars,tier,from,speed,drag,t,life,1,tint,width*3.3);
    // Grains detach at different points. They inherit some momentum, burn
    // out individually and fall away from the hot head in a crosswind.
    for(let i=0;i<grains;i++) {
      const elapsed=life*(i+random())/grains;
      const at=positionAt(from,speed,drag,elapsed,grain);
      const pull=(.06+.26*random())*Math.exp(-drag*elapsed);
      const scatter=.31+width*.95;
      fly[0]=speed[0]*pull+signed()*scatter;
      fly[1]=speed[1]*pull+signed()*scatter;
      fly[2]=speed[2]*pull+signed()*scatter;
      const hue=random()<.42?tint:pick(spray);
      emit(stars,Math.max(tier,detail()),at,fly,1.48,t+elapsed,.28+.64*random(),0,hue,.127+.188*random());
    }
  }
  function fans(at,phrase,crest) {
    const final=phrase===3;
    for(const side of [-1,1]) {
      // A staggered harp of arcs just clear of the water. Two opposing
      // sweeps frame the central mast from both the rostrum and the gate.
      const count=final?9:7;
      const socket=(side>0?0:13)+(phrase===1?-1:phrase===2?1:0);
      const base=nozzle(socket);
      for(let i=0;i<count;i++) {
        const f=i/(count-1),sweep=phrase%2?1-f:f;
        const beat=at+sweep*(final?.43:.71);
        const angle=.08+f*1.02;
        const power=(final?26.7:23.8)-f*2.7;
        const velocity=[side*power*Math.sin(angle),power*Math.cos(angle),2.7*Math.cos(i*2.82)];
        const tint=i%3===0?straw:gold;
        comet(base,velocity,FLIGHT.fan,beat,1.56-f*.32,1.12,.48,tint,63);
        for(let j=0;j<14;j++) {
          const charge=.57+.42*random();
          const v=velocity.map(value=>charge*value+signed()*1.26);
          emit(stars,detail(),base,v,.93,beat+random()*.29,.47+.42*random(),0,pick(spray),.21+random()*.19);
        }
      }
      bloom(base,at,.92,4.4,gold);
      puff(base,at,1.74,5.45,gold,.64,[side*2.6,2.4,.2]);
      // The low, later volley opens underneath the shell. Its outer jets
      // roll over in the air while the inner pair stay almost upright.
      const lower=nozzle(socket+side*2);
      for(let i=0;i<6;i++) {
        const f=i/5;
        const v=[side*(2+13*f),17.5-6.9*f,1.3*Math.cos(i*2.6)];
        const beat=crest-.47-.24*f;
        comet(lower,v,.61,beat,1.61-.21*f,1.13,.44,i%2?gold:straw,47);
      }
      bloom(lower,crest-.67,.91,4.3,gold);
      puff(lower,crest-.63,1.37,5.7,straw,.87,[side*1.26,2.16,.3]);
    }
    rim(at,phrase,(place,beat,x,z,i)=>{
      const high=final||i%2===0;
      const velocity=[-x*1.21,high?16.7:12.6,-z*1.21];
      comet(place,velocity,.91,beat,.87,.71,.285,gold,25);
      for(let j=0;j<16;j++) {
        const v=[signed()*1.38,velocity[1]*(.48+.52*random()),signed()*1.38];
        emit(stars,detail(),place,v,.92,beat+random()*.19,.53+.38*random(),0,pick(spray),.18+random()*.21);
      }
    });
  }
  function launch(from,to,t,open,tint,turn=0) {
    const life=open-t,velocity=aimed(from,to,FLIGHT.lift,life);
    comet(from,velocity,FLIGHT.lift,t,life,.91,.61,tint,114);
    bloom(from,t,.43,4.7,straw);
    for(let i=0;i<9;i++) {
      const age=i*life/9;
      const at=positionAt(from,velocity,FLIGHT.lift,age);
      puff(at,t+age,1.09+random()*.46,2.2+random()*1.55,tint,.38,[signed(),1.14,signed()],i%2);
    }
    if(!turn)return;
    // Two burning ports spin around each rising girandole. Tangential
    // ejection leaves a spiral of individually ballistic streamers.
    for(let i=0;i<34;i++) {
      const age=life*(i+.5)/34;
      const hub=positionAt(from,velocity,FLIGHT.lift,age);
      for(const side of [-1,1]) {
        const theta=turn*TAU*1.64*age;
        const x=side*Math.cos(theta),y=side*Math.sin(theta);
        const place=[hub[0]+x*.54,hub[1]+y*.54,hub[2]+.24*y];
        const v=[x*11-turn*y*15,y*11+turn*x*15+6,y*2+signed()];
        comet(place,v,FLIGHT.spin,t+age,.45,.445,.238,side>0?gold:ice,6,i%2);
      }
    }
  }
  // The gate and the close portrait view both frame the brass ball but
  // clip the side batteries. Carry their two cues through the finial too.
  function medallion(lift,at,blueHour) {
    const target=[0,blueHour?22.1:20.7,-1.7];
    launch([0,BASIN.finial,0],target,lift,at,straw,blueHour?0:1);
    const hue=blueHour?gold:ice;
    bloom(target,at,.44,5.7,hue);
    puff(target,at,1.55,7.6,hue,.9,[.32,1.47,-.1]);
    if(blueHour) {
      // A compact golden palm on the blue pair's second downbeat.
      for(let i=0;i<26;i++) {
        const azimuth=i*TAU/26;
        const speed=[13*Math.cos(azimuth),9+signed()*5,12*Math.sin(azimuth)];
        comet(target,speed,1.31,at+random()*.072,1.29,.74,.29,pick(spray),16,i%3===0?detail():0);
      }
    } else {
      burst(target,at,5.95,58,lagoon,'ring');
      burst(target,at+.09,3.62,38,spray,'heart');
    }
  }
  function accents({fan,breaks},part) {
    // Close to the track the small alternating countershots are visible
    // between the horses. Keep the tangent parallel to the lane edge.
    rim(fan,part,(place,at,x,z,i)=>{
      for(const side of [-1,1]) {
        const v=[side*3.28*z,13.2+random()*1.73,-side*3.28*x];
        comet(place,v,.98,at+.44+.071*side,.93,.68,.255,side>0?gold:straw,10,i%2);
      }
      bloom(place,at,.74,1.76,gold);
    });
    // Brief warm backscatter in the mist on the inner crown. Its position
    // follows uFlow, the same water level used by the actual fountain.
    const at=breaks.at(-1);
    for(let i=0;i<BASIN.inner;i+=2) {
      const angle=i*TAU/BASIN.inner;
      const x=BASIN.crestRadius*Math.cos(angle+BASIN.crestTurn);
      const z=BASIN.crestRadius*Math.sin(angle+BASIN.crestTurn);
      const height=BASIN.crestHeight+BASIN.ripple*Math.cos(4*angle);
      const hue=part===2?ice:part===3&&i%4?rose:straw;
      puff([x,height-.36,z],at+.047*random(),1.31,6.25,hue,-1,[0,.11,0],i%4===0?0:1);
    }
  }
  function burst(place,at,radius,count,palette,style) {
    const willow=style==='willow',ring=style==='ring',heart=style==='heart',brocade=style==='brocade';
    const phase=random()*TAU;
    const drag=willow?1.71:FLIGHT.drag;
    const speed=radius/travel(.76,drag);
    for(let i=0;i<count;i++) {
      // Even coverage in solid angle with a small manufacturing spread,
      // plus a canted ring on selected shells, legible in the reverse view.
      const azimuth=phase+(ring?TAU*i/count:GOLDEN_ANGLE*i)+signed()*(ring?.014:.07);
      const z=ring?.047*signed():(i+random())*2/count-1;
      const planar=Math.sqrt(1-z*z);
      const x=Math.cos(azimuth)*planar,y=Math.sin(azimuth)*planar;
      const force=speed*(1+signed()*(ring?.038:.135));
      const v=[x*force,(y+(willow?.163:.112))*force,z*force];
      if(ring) {v[2]+=.32*v[0]-.16*v[1];v[0]*=.94}
      const life=(willow?1.81:heart?1.03:brocade?1.66:1.45)*(.8+.39*random());
      const width=(willow?.396:ring?.32:heart?.28:.403)*(.68+.59*random());
      const delay=random()*.062;
      const hue=pick(palette);
      comet(place,v,drag,at+delay,life,willow?.86:ring?.184:brocade?.88:heart?.4:.617,width,hue,
        willow?28:heart?7:brocade?23:15,detail());
      // Timed stars at the tips form a second, broken circle of fire.
      if(!heart&&i%4===0) {
        const time=.62+.25*random(),tip=positionAt(place,v,drag,time);
        const split=at+delay+time;
        for(let j=0;j<6;j++) {
          const spraySpeed=[signed()*4.7,signed()*4.82+1.4,signed()*4.3];
          emit(stars,detail(),tip,spraySpeed,2.24,split,.29+.31*random(),0,j%3?straw:silver,.34);
        }
      }
    }
    if(heart||ring)return;
    bloom(place,at,.64,10.86,straw);
    for(let i=0;i<12;i++) {
      const speed=[signed()*7,1.9+signed()*6.2,signed()*6.51];
      puff(place,at+.1*random(),1.95+random()*.92,9.4+5.6*random(),pick(palette),1,speed,i%3);
    }
  }
  for(const [part,{fan,lift,breaks}] of TIMELINE.phrases.entries()) {
    fans(fan,part,breaks.at(-1));
    const final=part===3;
    if(part!==1) {
      for(const side of [-1,1]) {
        const left=side<0,at=breaks[left?0:1];
        const turn=part===2?side:0;
        const target=[side*(final?21:turn?15.6:17.8),final?22.4:turn?24.2:left?21.7:23.7,side*(turn?-7:4)];
        const hues=final?carmine:turn?lagoon:left?carmine:spray;
        launch(nozzle(left?13:0),target,lift+(left?0:.147),at,turn?ice:gold,turn);
        burst(target,at,final?9.6:10.4,94,hues,final?'brocade':'peony');
        burst(target,at+(final?.365:.222),4.54,44,turn?carmine:final?spray:lagoon,'heart');
      }
    }
    if(part===1||final) {
      const target=[0,final?28.8:26.8,0],at=breaks.at(-1);
      launch([0,BASIN.finial,0],target,lift+(final?.241:0),at,straw,final?0:1);
      burst(target,at,final?13.54:12.32,138,spray,'willow');
      burst(target,at+.158,final?9.9:9.3,64,final?lagoon:carmine,'ring');
      burst(target,at+.26,4.1,55,final?carmine:lagoon,'heart');
    }
  }
  // Score small counterpoints last so their density never changes the
  // seeded paths or colours of the main shells.
  for(const [part,phrase] of TIMELINE.phrases.entries()) {
    if(part===0||part===2)medallion(phrase.lift,phrase.breaks.at(-1),part===2);
    accents(phrase,part);
  }
  return {trails:trim(trails),stars:trim(stars),smoke:trim(smoke)};
}
