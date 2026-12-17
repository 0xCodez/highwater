import {BOTH,path} from './event-workshop.js';
import {TAU} from './field.js';
import {bezier,center,curve,offset,turn} from './machinehall-fit.js';
import {rotorFrames} from './machinehall-racks.js';

const TOP=.974;
function striker({box,panel,cap,print,cord,pipe},x,z) {
  // Bench oscilloscope, recessed screen and two physical BNC leads.
  panel('ivory',[x,.56,z],[1.023,.695,.597],1,.052,.02,3);
  panel('steel',[x,.19,z],[.98,.057,.547],1,.04,.011,2);
  panel('ink',[x+.123,.143,z+.02],[.659,.079,.427],1,.06,.013,3);
  print('scan',[x+.123,.099,z+.02],.581,.335);
  for(const side of BOTH){
    box('dark',[x+side*.382,.512,TOP+.034],[.124,.57,.068]);
    for(let i=0;i<3;i++) {
      const u=x-.341+side*.056,v=z+.177-.123*i;
      cap('ink',[u,.122,v],1,.048,.07,14);
      cap(i===0?'ivory':'cool',[u,.079,v],1,.036,.049,14);
      box('ink',[u+.012,.051,v+.016],[.007,.007,.015]);
    }
    const port=[x-.341+side*.067,.085,z-.177];
    cap('silver',port,1,.027,.112,12);
    pipe(side===1?'signal':'dark',port,[port[0],-.034,port[2]],.024,9);
    const insulated=side===1?'signal':'dark';
    const end=[.31+side*.089,.131,TOP+.077];
    cord(insulated,bezier([port[0],-.034,port[2]],[port[0]+.035,-.161,TOP-.213],[.524,-.142,TOP+.061],end,17),.008,6);
    const grip=[end[0]-.059,.269,TOP+.109],contact=[end[0]-.077,.313,TOP+.096];
    pipe(insulated,end,grip,.016,9,.012);
    pipe('steel',grip,contact,.007,7,.003);
    cap('brass',[contact[0],contact[1],TOP+.085],2,.017,.024,8);
  }
}
function toolWall(parts) {
  const {panel,box,print,pipe,hoop,cap,cord}=parts;
  panel('aged',[0,1.018,2.073],[3.866,.113,1.58],1,.062,.026);
  for(const sign of BOTH)print('perforated',[sign*.947,.953,2.072],1.877,1.483);
  for(let i=0;i<6;i++){
    const x=1.685-i*.178,y=.873,z=2.512;
    const r=.045-.0027*i,length=.587-i*.041;
    // Graduated ring spanners. Their split lower jaws lie against the board.
    cap('brass',[x,y+.021,z+r*.43],1,.016,.148,8);
    hoop('silver',[x,y,z],1,r,.012,15,5);
    pipe('silver',[x,y,z-r],[x,y,z-length+r],.018,6,.021);
    for(const side of BOTH){
      cord('silver',[[x,y,z-length+r],[x+side*r*.97,y,z-length+r*.39],
        [x+side*r*1.026,y,z-length-r*.815]],.015,6);
    }
  }
  box('steel',[.167,.867,2.165],[.796,.151,.056]);
  for(let i=0;i<5;i++) {
    const x=-.102+i*.14,z=2.166;
    pipe('silver',[x,.84,z-.31-i*.027],[x,.84,z+.112],.009,6);
    pipe(i%2?'ocean':'signal',[x,.84,z+.014],[x,.84,z+.266],.033,8,.044);
    cap('ink',[x,.84,z+.259],2,.042,.021,8);
    cap('aged',[x,.84,z+.073],2,.037,.044,8);
  }
  for(const side of BOTH) {
    const x=-.506;
    cap('aged',[x+side*.069,.902,2.259],1,.018,.164,8);
    cord('signal',bezier([x+side*.073,.851,1.945],[x+side*.112,.851,2.077],
      [x+side*.073,.851,2.159],[x,.851,2.283]),.027,7);
    pipe('silver',[x,.851,2.283],[x-side*.054,.851,2.416],.029,7,.013);
    cap('steel',[x,.861,2.28],1,.048,.067,12);
    cap('silver',[x,.826,2.28],1,.024,.02,8);
  }
  for(const i of [0,1,2]){
    const x=-1.332+.035*i;
    hoop(i?'strap':'signal',[x,.864-.025*i,2.139],1,.277+.009*i,.014,25,6);
    cap('aged',[x,.908,2.411],1,.016,.144,7);
    cord('strap',curve([x-.276,.846,2.182],[x-.347,.84,1.69],[x-.184,.86,1.542]),.013);
  }
  print('schema',[-.216,.913,1.516],.872,.34);
  for(const side of BOTH)cap('brass',[-.216+side*.388,.899,1.666],1,.025,.05,8);
}

function repair(parts) {
  const {box,print,panel,pipe,cap,hoop,cord}=parts;
  toolWall(parts);
  for(const side of BOTH){
    const x=side*1.47;
    panel('jade',[x,.569,.453],[.858,1.049,.898],1,.051,.017,2);
    for(let i=0;i<4;i++){
      const z=.191+i*.196;
      panel('steel',[x,.012,z],[.787,.067,.178],1,.023,.01,1);
      box('ink',[x,-.021,z+.029],[.374,.024,.052]);
      cord('silver',[[x-.173,-.022,z+.032],[x-.173,-.076,z+.032],
        [x+.173,-.076,z+.032],[x+.173,-.022,z+.032]],.014,6);
      cap('gold',[x+.319,-.029,z],1,.023,.033,8);
    }
  }
  box('dark',[0,1.02,.411],[3.818,.192,.807]);
  for(const x of [-.939,.939])pipe('steel',[x,.191,.154],[x,1,.154],.048,9);
  pipe('cool',[-.939,.191,.154],[.939,.191,.154],.045,9);
  panel('oak',[0,.506,TOP-.054],[3.943,1.172,.108],2,.083,.012,3);
  panel('ocean',[0,.41,TOP+.01],[1.433,.896,.018],2,.041,.005,2);
  panel('dark',[.058,.445,TOP+.044],[.882,.564,.054],2,.02,.004,1);
  print('board',[.058,.445,TOP+.074],[-.853,0,0],[0,.538,0]);
  for(let i=0;i<11;i++)box('cool',[-.156+i*.021,.379,TOP+.137],[.01,.211,.127]);
  for(let i=0;i<4;i++){
    const x=.168+i*.069;
    box('ink',[x,.438,TOP+.097],[.05,.174,.046]);
    cap('silver',[x,.677,TOP+.123],2,.022,.097,9);
    cap('ocean',[x,.677,TOP+.133],2,.024,.066,9);
  }
  for(const d of [0,.053])cord('brass',[[d-.226,.548,1.058],[d-.223,.524,1.103],
    [d-.176,.52,1.161],[d+.021,.52,1.161],[d+.087,.489,1.106],[d+.097,.446,1.056]],.011,6);
  for(const sign of BOTH)for(const side of BOTH){
    cap('brass',[.059+sign*.393,.447+side*.248,TOP+.077],2,.012,.008,6);
    cap('steel',[sign*1.885,.523+side*.466,TOP],2,.029,.014,7);
  }
  // Shallow closing strip across the end grain and a power outlet above it.
  box('walnut',[0,-.082,TOP-.059],[3.804,.016,.086]);
  box('brass',[0,-.096,TOP-.028],[3.781,.014,.016]);
  box('steel',[0,1.058,1.163],[3.695,.107,.27]);
  for(const side of BOTH) {
    panel('ink',[side*1.161,.989,1.153],[.358,.054,.167],1,.022,.004,2);
    const socket=side*1.076,plug=side*1.244;
    cap('ivory',[socket,.952,1.158],1,.057,.053,12);
    for(const dx of [-.023,.023])cap('ink',[socket+dx,.924,1.161],1,.007,.008,8);
    cap('ivory',[plug,.952,1.158],1,.057,.053,12);
    cap('dark',[plug,.903,1.158],1,.046,.076,12);
    cap('strap',[plug,.858,1.158],1,.021,.058,9);
  }
  striker(parts,1.291,TOP+.36);
  // Fine solder on a plastic bobbin, iron stand, routed mains lead and notebook.
  for(const z of [TOP+.018,TOP+.231])cap('red',[-.925,.669,z],2,.136,.028,18);
  for(let j=0;j<16;j++)hoop('silver',[-.925,.669,TOP+.039+j*.012],2,.092,.008,15,4);
  cord('silver',bezier([-.97,.59,TOP+.125],[-1,.267,1.057],[-.773,.213,1.13],[-.497,.318,1.003]),.005,5);
  panel('dark',[-1.461,.588,TOP+.064],[.451,.296,.123],2,.039,.01,2);
  cord('steel',path(84,t=>[-1.461+.245*t,.588+.061*Math.sin(t*TAU*8),1.139+.279*t+.052*Math.cos(t*TAU*8)]),.011,5);
  pipe('steel',[-1.471,.588,1.138],[-1.176,.59,1.488],.022,9);
  pipe('signal',[-1.176,.589,1.488],[-1.041,.587,1.692],.046,10,.033);
  cord('strap',bezier([-1.041,.588,1.688],[-.94,.67,1.599],[-1.251,.58,1.118],[-1.244,.838,1.158],14),.013,6);
  panel('linen',[-1.288,.172,TOP+.017],[.67,.321,.032],2,.013,.004,1);
  print('schema',[-1.288,.172,TOP+.036],[-.657,0,0],[0,.313,0]);
  // Pivoted work light and enamel reflector, turned down towards the card.
  cap('dark',[-1.783,.651,1.027],2,.115,.1,14);
  const pivots=[[-1.783,.651,1.023],[-1.953,.612,1.817],[-1.318,.236,2.167]];
  for(let i=0;i<3;i++){
    const p=pivots[i];
    cap('steel',p,1,.058,.137,12);cap('gold',p,1,.031,.152,8);
    if(!i)continue;
    for(const dy of [-.044,.044]){
      const b=pivots[i-1];
      pipe('jade',[p[0],p[1]+dy,p[2]],[b[0],b[1]+dy,b[2]],.023,8);
    }
  }
  pipe('signal',pivots[2],[-1.26,.22,2.003],.088,16,.189);
  pipe('ivory',[-1.26,.22,2.003],[-1.252,.22,1.989],.188,16,.194);
  cap('lamp',[-1.251,.219,1.98],2,.142,.023,18);
}
function airHandler({panel,box,cap,pipe,hoop,print}) {
  panel('jade',[0,.531,1.632],[4.086,.557,2.967],1,.263,.056,4);
  for(const side of BOTH){
    const x=side*.964,z=1.788;
    panel('jade',[x,.225,z],[1.851,.229,2.181],1,.326,.038,4);
    cap('aged',[x,.114,z],1,.831,.125,44);
    cap('ink',[x,.05,z],1,.756,.103,44);
    hoop('cool',[x,-.004,z],1,.762,.044,40,6);
    for(let j=0;j<12;j++){
      const a=TAU*j/12;
      const point=(r,y)=>[x+r*Math.cos(a),y,z+r*Math.sin(a)];
      pipe('steel',point(.086,-.234),point(.761,-.224),.012,6);
      cap('gold',point(.806,.039),1,.026,.061,6);
    }
    for(let j=0;j<7;j++)hoop('cool',[x,-.229,z],1,.134+.099*j,.009,40,5);
    hoop('aged',[x,-.212,z],1,.766,.031,42,5);
    cap('steel',[x,-.233,z],1,.163,.059,24);
    cap('brass',[x,-.269,z],1,.095,.027,16);
    for(const dx of [-.72,.72])pipe('steel',[x+dx,-.227,z],[x+dx,.028,z],.024,7);
    print('slats',[x,.248,.446],1.61,.325);
    print('pulse',[x,.101,2.678],.579,.037);
    box('jade',[x,.51,.173],[1.934,.72,.342]);
  }
}

function switchboard(parts){
  const {box,pipe,cap,panel,print,cord}=parts;
  panel('jade',[0,.487,1.648],[3.976,.598,3.281],1,.141,.021,3);
  for(const sign of BOTH) {
    const x=sign*1.49;
    panel('jade',[x,.143,1.548],[.876,.198,2.804],1,.069,.019,3);
    print('audio',[x,.039,2.459],.743,.296);
    for(let j=0;j<5;j++){
      const z=.543+.356*j;
      box('dark',[x,.006,z],[.692,.148,.321]);
      for(let i=0;i<4;i++){
        const u=x-.225+i*.151;
        box('cool',[u,-.077,z],[.126,.029,.234]);
        const high=(i+3*j)%7!==0;
        box(high?'jade':'red',[u,-.102,z+.058],[.09,.031,.051]);
        pipe('ink',[u,-.108,z-.022],[u,-.171,z+(high?.06:-.073)],.023,7);
        cap('ivory',[u,-.164,z+(high?.056:-.07)],0,.027,.094,8);
      }
    }
  }
  print('slats',[0,.182,.335],1.849,.381);
  for(let i=0;i<3;i++){
    const x=.58*(i-1);
    panel('ink',[x,.123,2.421],[.562,.212,.623],1,.067,.015,2);
    print(i===1?'amps':'volts',[x,.007,2.414],.473,.473);
    cap('gold',[x,-.009,2.416],1,.029,.053,9);
    for(const u of [-.128,.128]){
      pipe('brass',[x+u,.073,2.736],[x+u,.073,3.316],.037,8);
      box('aged',[x+u,.076,1.305],[.073,.053,1.346]);
      for(const z of [.739,1.862]) {
        cap('ivory',[x+u,.056,z],1,.083,.231,10);
        cap('brass',[x+u,-.064,z],1,.051,.113,9);
        for(let j=0;j<3;j++)cap('ivory',[x+u,-.083,.831+j*.083+(z-.739)*.691],2,.068,.038,8);
      }
      pipe('signal',[x+u,-.077,.79],[x+u,-.077,1.781],.034,8);
    }
    const p=[x,-.154,1.157];
    for(const u of [-.128,.128])pipe('steel',[x+u,-.077,1.174],p,.023,7);
    pipe('dark',[x-.163,-.174,1.157],[x+.163,-.174,1.157],.043,9);
    cord('strap',bezier([x-.128,.065,.697],[x-.128,.089,.341],[x+.128,.042,.405],[x+.128,.038,.719]),.017,6);
  }
  print('hazard',[-.877,.181,1.306],.211,.211);
  panel('ink',[.896,.12,1.343],[.246,.143,.345],1,.026,.008,2);
  print('keypad',[.896,.043,1.343],.209,.299);
}

function coolant({pipe,hoop,cap,panel,print,cord,box}) {
  panel('jade',[0,.832,1.647],[4.34,.16,3.279],1,.166,.023);
  for(const side of BOTH){
    const x=1.264*side;
    const material=side>0?'ocean':'signal';
    const run=curve([x,.367,2.619],[x,.367,3.214],[x+side*.473,.367,3.214],8);
    cord(material,[[x,.367,.03],...run,[side*2.232,.367,3.214]],.187,16);
    for(const z of [.161,.768,1.093,1.851,2.551]){
      cap('steel',[x,.367,z],2,.25,.141,16);
      cap('brass',[x,.367,z],2,.256,.032,16);
      for(const dx of [-.201,.201])cap('silver',[x+dx,.279,z],2,.023,.179,6);
    }
    pipe('brass',[x,.358,1.387],[x,.011,1.387],.163,12,.087);
    pipe('steel',[x,.118,1.387],[x,-.174,1.387],.039,10);
    hoop('signal',[x,-.154,1.387],1,.351,.039,32,8);
    for(let j=0;j<6;j++){
      const angle=j*TAU/6;
      pipe('signal',[x,-.154,1.387],[x+.346*Math.cos(angle),-.154,1.387+.346*Math.sin(angle)],.027,7);
    }
    cap('aged',[x,-.158,1.387],1,.086,.094,10);
    cap('silver',[x,-.218,1.387],1,.044,.069,6);
    const gauge=x*.604;
    pipe('brass',[x,.366,2.186],[gauge,.366,2.186],.054,8);
    cap('steel',[gauge,.184,2.186],1,.237,.378,24);
    print(side===1?'flow':'return',[gauge,-.012,2.186],.419,.419);
    hoop('gold',[gauge,-.022,2.186],1,.211,.019,24,5);
    const elbow=side*1.982;
    pipe('aged',[elbow,.589,.033],[elbow,.589,3.061],.071,9);
    for(let i=0;i<4;i++)cap('cool',[elbow,.589,.53+i*.58],2,.094,.095,8);
    box('dark',[x,.426,.079],[.782,.775,.158]);
  }
  panel('jade',[0,.437,1.241],[1.241,.654,2.42],1,.097,.042,3);
  panel('ink',[0,.081,1.541],[1.086,.174,.676],1,.061,.027);
  print('temp',[0,-.011,1.542],.948,.538);
  print('slats',[0,.103,.522],.976,.666);
  print('pulse',[.012,.092,.967],.59,.062);
}

function canopy(parts,sign) {
  const {box,panel,pipe,print,cord}=parts;
  const line=sign==='pump'?.109:.376;
  panel('jade',[0,.674,3.233],[4.56,1.136,.441],1,.113,.019,2);
  panel('ink',[0,.078,3.241],[2.714,.078,.407],1,.048,.011,2);
  print(sign,[0,.034,3.247],2.571,.36);
  for(const side of BOTH){
    const x=side*2.169;
    pipe('steel',[x,.517,.035],[x,.517,3.548],.095,9);
    pipe('aged',[x,.421,.408],[x,.421,2.847],.032,7);
    box('steel',[x,.565,.138],[.268,.632,.276]);
    box('dark',[x,.491,3.452],[.361,.361,.254]);
    cord('dark',curve([x,.491,3.456],[x,.49,4.106],[x,.012,4.106]),.057,7);
    for(const ratio of [.283,.642])pipe('steel',[x*ratio,.532,3.396],[x*ratio,.532,4.44],.027,7);
    pipe('lamp',[.063*side,line,2.961],[side*1.949,line,2.961],.044,8);
    box('brass',[side*1.992,line,2.997],[.099,.14,.187]);
  }
  box('steel',[0,line,2.997],[.139,.14,.187]);
}

export function benches(factory,axis) {
  const cooling=[];
  for(const [name,bay,side,front,draw] of [['repair',2,1,2.153,repair],['cool',2,-1,2.55,airHandler],
    ['pump',6,1,2.362,coolant],['supply',6,-1,2.549,switchboard]]) {
    const base=offset(axis,center(bay),side*front,0,turn(side));
    factory.batch(name+' bench',[base],parts=>{canopy(parts,name);draw(parts)},{range:21});
    const block=(pos,size)=>factory.block('ServiceTunnel · '+name,base,pos,size);
    if(draw===repair){
      block([0,.527,TOP*.5],[3.954,1.242,TOP]);
      block([0,1.018,1.962],[3.871,.382,1.975]);
      block([1.327,.467,1.297],[1.051,.793,.653]);
      block([.059,.434,1.074],[.917,.586,.201]);
      block([-.923,.667,1.087],[.264,.269,.232]);
      block([-1.756,.633,1.529],[.231,.227,1.014]);
      block([-1.496,.565,1.391],[.94,.551,.829]);
      block([-1.347,.213,2.04],[.465,.418,.294]);
    }else if(draw===coolant){
      block([0,.433,1.23],[1.226,.902,2.462]);
      for(const sign of BOTH){
        block([sign*1.26,.366,1.479],[.451,.527,2.957]);
        block([sign*1.26,-.016,1.387],[.775,.441,.771]);
        block([sign*.764,.255,2.184],[.498,.549,.487]);
      }
    }else{
      block([0,.422,1.529],[4.06,.746,3.057]);
      if(draw===airHandler)for(const sign of BOTH){
        cooling.push(offset(base,.964*sign,-.099,1.788));
        block([.964*sign,-.089,1.788],[1.517,.367,1.547]);
      }
      else block([0,-.069,1.452],[3.744,.285,2.153]);
    }
    for(const sign of BOTH)block([sign*2.169,.517,1.742],[.212,.225,3.484]);
    block([0,.599,3.199],[4.556,1.106,.466]);
  }
  rotorFrames(factory,'return air',cooling,.725,20,2.19,'cool');
}
