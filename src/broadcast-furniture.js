import {mix,smooth} from './field.js';
import {Shop,V,ink,pose,line,sides,deck,audienceSeats} from './broadcast-kit.js';
import {plate} from './broadcast-print.js';

// A single bent plywood blank cradles a separately sprung seat and a
// channel-stitched back. Both the arms and the back lean away from the sitter.
function clubChair(){
  const chair=new Shop(false);
  chair.turn(ink.aged,V(),'y',[[.001,.004],[.39,.004],[.41,.016],[.397,.037],[.223,.064],[.092,.124],[.073,.21]],32);
  chair.turn(ink.gold,V(),'y',[[.073,.099],[.085,.105],[.073,.193],[.14,.239],[.235,.272]],28);
  chair.turn(ink.walnut,V(),'y',[[.203,.246],[.393,.275],[.502,.326],[.529,.377],[.498,.435],[0,.436]],32);
  chair.hoop(ink.brass,V(0,.331,0),'y',.506,.013,34,5);
  const channels=15;
  function wrap(u,v,inside) {
    const a=(u-.5)*4.527;
    const r=.504+.078*v+.024*Math.sin(Math.PI*v);
    const height=.734+.537*(1-smooth(Math.abs(a),.38,2.12))+.045*Math.cos(a*1.376);
    const pad=.114+.057*Math.sqrt(Math.abs(Math.sin(u*Math.PI*channels)))*Math.sin(v*Math.PI)**.46;
    const radius=r-(inside?pad:0);
    return V(Math.sin(a)*radius,mix(.346,height,v),.887*Math.cos(a)*radius+.091*v);
  }
  chair.sheet(ink.walnut,39,5,(u,v)=>wrap(u,v,false),(u,v)=>.66+.34*v);
  chair.sheet(ink.honey,channels*6,8,(u,v)=>wrap(u,v,true),
    (u,v)=>(.58+.42*Math.abs(Math.sin(u*channels*Math.PI))**.36)*(.69+.31*v));
  for(const end of [0,1]){
    const outer=line(8,t=>wrap(end,t,false)),inner=line(8,t=>wrap(end,t,true));
    chair.strip(ink.leather,[outer,inner],false);
    chair.tube(ink.gold,outer,.012,5);
    const roll=line(8,v=>wrap(end,v,false).lerp(wrap(end,v,true),.52));
    chair.tube(ink.leather,roll,.061,7);
    chair.oval(ink.honey,roll.at(-1),.061,.062,.059,10);
  }
  const purl=(u,v,t)=>wrap(u,v,false).lerp(wrap(u,v,true),t);
  chair.strip(ink.leather,[line(46,u=>purl(u,1,0)),line(46,u=>purl(u,1,1))],false);
  chair.tube(ink.honey,line(46,u=>purl(u,1,.5)),.064,7);
  chair.tube(ink.gold,line(46,u=>purl(u,.964,-.036)),.012,5);
  chair.tube(ink.leather,line(46,u=>purl(u,.96,1.09)),.011,5);
  chair.cushion(ink.leather,V(0,.455,-.072),.961,.829,.289,
    [[.076,-.083],[.022,-.068],[0,-.026],[0,.032],[.017,.067],[.049,.086],[.135,.104]],5);
  chair.cushion(ink.honey,V(0,.456,-.072),.971,.839,.289,[[0,-.006],[0,.006]],5);
  for(let i=4;i<=11;i++) {
    const button=wrap(i/channels,.529,true);
    chair.oval(ink.leather,button,.018,.02,.018,6);
  }
  return chair;
}
function microphone(side,batch,shadow){
  const foot=V(side*2.508,deck.height+.004,9.861);
  const pivot=V(foot.x,foot.y+1.061,foot.z);
  const tip=V(side*1.596,foot.y+1.003,9.542);
  const tail=pivot.clone().lerp(tip,-.251);
  batch.turn(ink.black,foot,'y',[[.217,0],[.218,.025],[.193,.052],[.065,.071],[.043,.133]],21);
  batch.hoop(ink.brass,foot.clone().add(V(0,.034,0)),'y',.207,.007,22,5);
  batch.pipe(ink.chrome,foot,pivot,.015,10);
  batch.pipe(ink.graphite,foot,foot.clone().lerp(pivot,.623),.021,10);
  for(const t of [.122,.563,.611,.946])batch.disc(ink.brass,foot.clone().lerp(pivot,t),'y',.029,.032,10);
  batch.disc(ink.graphite,pivot,'z',.064,.061,12);
  batch.disc(ink.gold,pivot.clone().add(V(0,0,-.037)),'z',.032,.02,12);
  batch.pipe(ink.graphite,tail,tip,.014,8);
  batch.pipe(ink.black,tail,tail.clone().lerp(pivot,.573),.033,9);
  batch.place(pose(tip.x,tip.y,tip.z,side*.287,0,-.077*side),()=>{
    // A side-address ribbon capsule with a slotted grille and yoke.
    for(const hand of sides) {
      batch.pipe(ink.silver,V(0,0,0),V(hand*.094,.053,0),.012,7);
      batch.pipe(ink.silver,V(hand*.094,.053,0),V(hand*.094,.181,0),.012,7);
      batch.disc(ink.brass,V(hand*.08,.179,0),'x',.023,.052,10);
    }
    batch.press(ink.silver,V(0,.19,0),'z',.145,.222,.107,.053,.019);
    for(const hand of sides) {
      batch.press(ink.speaker,V(0,.213,hand*.051),'z',.124,.147,.023,.041,.006);
      for(let j=-3;j<=3;j++) {
        const span=.059-.012*(Math.abs(j)/3)**3;
        batch.pipe(ink.chrome,V(-span,.211+j*.018,hand*.064),V(span,.211+j*.018,hand*.064),.0039,6);
      }
      batch.pipe(ink.silver,V(0,.144,hand*.066),V(0,.286,hand*.066),.007,6);
    }
    batch.print(ink.instrument,plate.mic,V(0,.119,-.055),.088,.035);
    batch.disc(ink.black,V(0,.07,0),'y',.028,.051,10);
  });
  const slack=tip.clone().lerp(pivot,.317);slack.y-=.091;
  batch.cord(ink.rubber,[tip,slack,pivot.clone().add(V(0,-.074,.014)),
    V(side*2.435,foot.y+.831,9.899),V(side*2.506,foot.y+.439,9.893),
    V(side*2.541,foot.y+.092,9.87),V(side*2.749,foot.y+.01,9.923),
    V(side*2.889,foot.y+.009,10.342),V(side*2.796,foot.y+.009,10.72)],.008,31);
  batch.disc(ink.aged,V(side*2.796,foot.y,10.72),'y',.053,.014,12);
  shadow(foot.x,foot.y,foot.z,.341,.329,.76);
}

function table(batch){
  const base=V(0,deck.height+.004,9.674),width=.547;
  batch.turn(ink.brass,base,'y',[[0,.002],[.342,.002],[.344,.021],[.276,.047],
    [.12,.073],[.059,.156],[.058,.28],[.152,.342],[.284,.359]],28);
  batch.disc(ink.walnut,base.clone().add(V(0,.364,0)),'y',width,.076,38);
  batch.hoop(ink.gold,base.clone().add(V(0,.39,0)),'y',width,.018,38,6);
  batch.disc(ink.enamel,base.clone().add(V(0,.409,0)),'y',width-.016,.021,42);
  for(const side of sides) {
    const cup=base.clone().add(V(.312*side,.42,-.064));
    batch.turn(ink.cream,cup,'y',[[.01,0],[.097,.002],[.11,.016],[.076,.011],[.036,.017],[.063,.029],[.073,.126],
      [.067,.127],[.058,.036]],20);
    batch.hoop(ink.brass,cup.clone().add(V(0,.114,0)),'y',.072,.004,20,5);
    batch.disc(ink.darkWood,cup.clone().add(V(0,.101,0)),'y',.063,.004,20);
    batch.tube(ink.cream,line(10,t=>cup.clone().add(V(side*(.057+.049*Math.sin(Math.PI*t)),.077+.036*Math.cos(Math.PI*t),0))),.009,6);
  }
  batch.print(ink.instrument,plate.cue,base.clone().add(V(.012,.421,.041)),.286,.145,Math.PI,-Math.PI*.5,.143);
  batch.pipe(ink.brass,base.clone().add(V(-.077,.426,-.066)),base.clone().add(V(.11,.426,-.037)),.006,7);
}

function theatreSeat(fine=true){
  const seat=new Shop(false);
  if(!fine){
    for(const hand of sides){
      const x=.326*hand;
      seat.pipe(ink.graphite,V(x,0,-.097),V(x,.616,-.163),.047,5);
      seat.pipe(ink.walnut,V(x,.614,-.223),V(x,.614,.219),.052,6);
    }
    seat.press(ink.walnut,V(0,.67,-.261),'z',.625,.694,.066,.073);
    seat.press(ink.garnet,V(0,.695,-.184),'z',.598,.63,.161,.105,.041);
    seat.cushion(ink.chenille,V(0,.441,.073),.627,.581,.108,
      [[.023,-.064],[0,.021],[.049,.062]],1);
    return seat;
  }
  // Cast folding arms, side pivots and through-bolted floor shoes.
  for(const hand of sides) {
    const x=hand*.329;
    seat.press(ink.graphite,V(x,.012,-.031),'y',.083,.339,.026,.021);
    seat.disc(ink.brass,V(x,.029,.092),'y',.017,.011,7);
    seat.pipe(ink.graphite,V(x,0,-.097),V(x,.633,-.163),.043,5);
    seat.pipe(ink.tin,V(x,.179,-.099),V(x,.591,.174),.023,5);
    seat.disc(ink.brass,V(x,.418,-.127),'x',.056,.083,8);
    seat.press(ink.walnut,V(x,.614,0),'y',.099,.489,.079,.046,.012);
    seat.pipe(ink.brass,V(x,.591,-.198),V(x,.591,.201),.024,5);
  }
  // The rear spreads and curves in both axes. Two narrow welt lines outline
  // the seat pad and the upper back against the dark walnut shell.
  const rear=(u,v,front)=>{
    const a=u*2-1;
    const x=a*(.312-.035*v);
    const y=.345+.702*v-.058*a**6;
    const z=-.218-.118*v+.057*a*a;
    const plump=Math.max(.0,(1-a**4)*(1-(2*v-1)**4));
    return V(x,y,front?z+.052+.138*plump**.53:z);
  };
  seat.sheet(ink.walnut,6,3,(u,v)=>rear(u,v,false));
  seat.sheet(ink.garnet,9,6,(u,v)=>rear(u,v,true),(u,v)=>.63+.39*Math.sin(v*2.31));
  for(const side of [0,1]){
    seat.strip(ink.chenille,[line(6,u=>rear(u,side,false)),line(6,u=>rear(u,side,true))],false);
    seat.strip(ink.walnut,[line(5,v=>rear(side,v,false)),line(5,v=>rear(side,v,true))],false);
  }
  seat.tube(ink.chenille,line(10,u=>rear(u,1,true)),.026,5);
  for(const end of [0,1])seat.tube(ink.chenille,line(6,v=>rear(end,v,true)),.017,4);
  for(const u of [.334,.667]){
    const button=rear(u,.63,true);
    seat.oval(ink.chenille,button,.013,.013,.012,6);
  }
  seat.cushion(ink.walnut,V(0,.377,.067),.625,.586,.102,[[.022,-.04],[0,.011]],1);
  seat.cushion(ink.chenille,V(0,.447,.069),.633,.584,.114,
    [[.019,-.061],[0,-.031],[0,.022],[.037,.061],[.097,.077]],2);
  seat.press(ink.brass,V(0,.876,-.313),'z',.124,.044,.012,.01);
  return seat;
}

export function furnishings(set){
  const lounge=[],audience=[],props=new Shop(false),aisle=new Shop(false);
  for(const side of sides) {
    lounge.push(pose(side*deck.seat,deck.height+.003,deck.back,side*.587));
    set.shadow(side*deck.seat,deck.height+.004,deck.back,.857,.708,.62);
    set.shadow(side*deck.seat,deck.height+.005,deck.back,.509,.501,.71);
    microphone(side,props,set.shadow);
    for(let row=0;row<4;row++){
      const foot=(row+1)*.223,z=5.172-1.097*row;
      aisle.press(ink.aged,V(side*2.179,foot-.105,z),'x',.392,.098,.021,.036);
      aisle.press(ink.glow,V(side*2.165,foot-.105,z),'x',.321,.039,.009,.017);
    }
  }
  audienceSeats((x,y,z,yaw)=>{
    audience.push(pose(x,y,z,yaw));
    set.shadow(x,y+.002,z,.485,.519,.67);
  });
  set.shadow(0,deck.height+.004,9.674,.794,.71,.58);
  table(props);
  set.mesh('Interview table and ribbon microphones',props,30,set.stage);
  set.copies('The Relay · swivel chairs',clubChair(),lounge,49,set.stage);
  set.copies('Theatre stalls · sprung seating',theatreSeat(),audience,47,set.house,theatreSeat(false));
  set.mesh('Aisle studs',aisle,21);
}
