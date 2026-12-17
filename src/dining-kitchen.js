import {M,Ware,BOTH,HALF,points,pull,outline,shade} from './dining-craft.js';
import {ART,plaque} from './dining-print.js';
import {FLOOR,medallion,planter} from './dining-rooms.js';
import {bread,croissant,fruit,stack,stew,placeSetting} from './dining-dishes.js';
import {mulberry32} from './field.js';

// The pass is aligned with the interactive meal marker on the Meridian grid.
// Front: z=69.12. Tray: x=632.436, z=69.39, y=13.721. Clear behind to 70.82.
const PASS={z:3.743,d:.814,w:9.362,height:1.01};
const BACK={z:5.464,d:.812,w:11.294,top:.917};
const WELLS=[-2.743,2.743];
export function kitchenContacts(h){
  h.box('Marble',0,PASS.height/2,PASS.z,PASS.w,PASS.height,PASS.d);
  h.box('Metal',0,.458,BACK.z,BACK.w,BACK.top,BACK.d);
  h.box('Metal',0,2.524,PASS.z,PASS.w,.519,.856);
  for(const x of WELLS)h.box('Glass',x,1.302,PASS.z,3.519,.59,.618);
  for(const x of [-4.395,-1.114,1.114,4.395])h.box('Brass',x,1.648,3.886,.073,1.282,.073);
  for(const s of BOTH){
    h.box('Metal',s*4.814,1.403,5.537,1.437,2.809,.711);
    h.box('Metal',s*2.232,1.919,5.646,2.432,1.382,.487);
  }
}

function cabinet(b,x,z,w,y=.447,h=.713,ink='lake'){
  b.front(M.paint,'smoked',x,y,z,w,h,.067,.043,.008);
  b.front(M.paint,ink,x,y,z-.036,w-.074,h-.066,.031,.037,.006);
  b.front(M.etch,ink,x,y,z-.059,w-.139,h-.166,.016,.03,.004);
  pull(b,x,y+h*.279,z-.071,w*.362);
}

function counter(room) {
  const {b,glass}=room;
  const {w,z,d,height:y}=PASS;
  b.shadow(0,FLOOR,z,w+.51,d+.68,.72,0,.054);
  b.slab(M.wood,'hair',0,.124,z,w-.239,.248,d-.144,.119,.012);
  b.slab(M.paint,'smoked',0,.547,z,w-.086,.804,d-.076,.224,.028);
  b.slab(M.metal,'inlay',0,.157,z,w-.074,.038,d-.062,.221,.009);
  b.slab(M.metal,'bronze',0,y-.087,z,w-.016,.043,d-.019,.183,.01);
  b.slab(M.stone,'facade',0,y-.035,z,w,.07,d,.189,.012,0,0,0,5);
  b.welt(M.metal,'inlay',0,y-.023,z,w+.002,d+.001,.192,.005);
  for(let j=-5;j<=5;j++){
    const x=j*.795;
    cabinet(b,x,z-.364,.771,.534,.649,j?'lake':'patina');
  }
  for(let j=-5;j<=5;j++){
    const x=j*.837;
    b.pipe(M.metal,'brass',[x,.2,3.414],[x,.219,3.214],.021,.028,7);
    b.drum(M.metal,'bronze',x,.111,3.214,.021,.213,.019,7);
  }
  b.pipe(M.metal,'inlay',[-4.238,.217,3.214],[4.238,.217,3.214],.027,.027,12);
  // A stepped fascia hangs on four stanchions. The glass cheeks curve back
  // above hot and cold food, leaving the middle place completely open.
  for(const x of [-4.395,-1.114,1.114,4.395]){
    b.drum(M.metal,'brass',x,1.972,3.886,.029,1.925,.029,12);
    for(const h of [1.041,1.647,2.296,2.879])
      b.drum(M.metal,'inlay',x,h,3.886,.052,.068,.052,11);
    b.pipe(M.metal,'brass',[x,2.946,3.887],[x,3.711,5.855],.032,.032,9);
  }
  for(const x of WELLS){
    const sweep=(x,t)=>[x,1.17+.375*Math.sin(HALF*t)+.044*t,3.435+.441*(1-Math.cos(t*HALF))];
    for(const side of BOTH)b.tube(M.metal,'inlay',points(12,t=>sweep(x+1.64*side,t)),.014,7);
    for(const t of [0,1])b.pipe(M.metal,'bronze',sweep(x-1.64,t),sweep(x+1.64,t),.013,.013,7);
    glass.sheet('Glass','mist',1,11,(u,v)=>[...sweep(x+(u-.5)*3.28,v),0,Math.sin(v*HALF),-Math.cos(v*HALF),u,v]);
    b.slab(M.metal,'tarnish',x,1.028,3.779,3.142,.036,.598,.062);
    b.slab(M.wood,'hide',x,1.047,3.779,3.036,.02,.553,.051);
  }
  b.slab(M.wood,'hair',0,2.562,z,9.51,.494,.852,.329,.025);
  for(const y of [2.326,2.801,2.886]){
    b.slab(M.metal,'inlay',0,y,z,9.567,.033,.899,.341,.009);
    if(y<2.86)b.welt(M.globe,'flax',0,y-.023,z,9.513,.878,.342,.011);
  }
  b.slab(M.paint,'lake',0,2.576,z,9.548,.382,.896,.332,.016);
  b.slab(M.paint,'smoked',0,2.847,z,9.539,.064,.871,.336,.006);
  for(const x of BOTH)for(let i=0;i<5;i++){
    b.front(M.metal,'inlay',x*3.012,2.568+.061*(i-2),3.289,2.264-.178*Math.abs(i-2),.018,.019,.009,.004);
  }
  b.front(M.metal,'bronze',0,2.593,3.262,3.581,.741,.171,.139,.018);
  b.front(M.paint,'smoked',0,2.593,3.154,3.474,.643,.078,.094);
  plaque(b,ART.house,0,2.593,3.107,3.387,.609);
  for(let j=-4;j<=4;j++){
    if(!j)continue;
    const x=j*1.012;
    b.drum(M.metal,'brass',x,2.232,3.597,.016,.218,.016,7);
    b.lathe(M.metal,'inlay',x,2.144,3.597,[[.041,.029],[.072,0],[.119,-.056],[.134,-.124]],15);
    b.lathe(M.light,'noon',x,2.017,3.597,[[.125,0],[.063,-.032],[0,-.035]],16);
  }
  b.place(placeSetting(0,true),0,y,3.606);
  b.slab(M.linen,'tag',-.426,y+.002,3.541,.158,.004,.089,.007,.002,0,0,0,1);
  b.sheet(M.print+ART.voucher,'tag',1,1,(u,v)=>[-.426+(.5-u)*.15,y+.0056,3.541+(v-.5)*.083,0,1,0,u,v]);
  // Desk bell. The descending brass rim is open over the striker.
  b.lathe(M.metal,'inlay',.461,y,3.516,[[.076,0],[.082,.016],[.063,.028],[.079,.036],
    [.068,.066],[.037,.086],[.011,.092],[.01,.113],[.019,.114],[0,.121]],20);
  b.shadow(.461,y,3.516,.211,.211,.691,0,1);
  stack(b,.771,y,3.798,6);stack(b,-.772,y,3.741,4);
}

function baskets(room) {
  const {b}=room,rng=mulberry32(744);
  const piles=[[],[],[],[]];
  for(let i=0;i<3;i++){
    const x=1.763+i*.962;
    b.slab(M.wood,'seam',x,1.082,3.769,.858,.05,.47,.119,.012);
    for(let j=0;j<=3;j++)b.welt(M.wood,j%2?'cord':'honey',x,1.101+j*.021,3.769,.85,.465,.117,.012);
    for(let j=0;j<5;j++)for(let k=0;k<3;k++){
      const dx=(j-2)*.142+.03*rng(),dz=(k-1)*.119+.02*rng();
      if(i===2){
        piles[j%3].push([x+dx,1.108,3.769+dz,j+k,1.22]);
        if(k<2&&j<4)piles[(j+1)%3].push([x+dx+.067,1.184,3.769+dz+.048,k,1.07]);
      }else if(i===1){
        piles[3].push([x+dx,1.106,3.769+dz,rng()*.5-.25,.963]);
        if(j>0&&j<4&&k<2)piles[3].push([x+dx,1.176,3.816+dz,rng()*.617,.899]);
      }
    }
  }
  for(let i=0;i<3;i++){
    const fruitPiece=new Ware();
    fruit(fruitPiece,0,0,0,['poppy','willow','pollen'][i],i+1,.046);
    room.batch('Orchard harvest '+i,fruitPiece,piles[i]);
  }
  const bun=new Ware();bread(bun,0,0,0);
  room.batch('Fresh rolls',bun,piles[3]);
  const pastry=new Ware();croissant(pastry,0,0,0);
  room.batch('Pastries',pastry,Array.from({length:8},(_,i)=>[1.763+((i%4)-1.5)*.185,1.11,3.663+Math.floor(i/4)*.178,.197,1.143]));
  for(let i=0;i<5;i++){
    const x=-1.532-i*.567;
    if(i===1||i===2){
      b.lathe(M.metal,'silver',x,1.057,3.77,[[.139,0],[.185,.021],[.186,.147],[.201,.164],[.193,.174]],18);
      for(const s of BOTH)b.tube(M.metal,'brass',points(8,t=>[x+s*(.18+.064*Math.sin(t*Math.PI)),1.168,3.77+.071*Math.cos(t*Math.PI)]),.011,6);
      b.drum(M.tea,'wax',x,1.21,3.77,.181,.012,.181,18);
      b.pipe(M.metal,'silver',[x-.06,1.187,3.73],[x+.16,1.419,3.804],.012,.012,6);
      b.steam(x,1.215,3.77);b.steam(x-.073,1.215,3.709);
    }else{
      stew(b,x,1.057,3.698,18,.111,i+84);
      bread(b,x+.159,1.058,3.768,.75,1.19);
    }
  }
}

function stove(room){
  const {b}=room;
  const hob=.938;
  for(let i=0;i<3;i++){
    const x=(i-1)*.816;
    b.front(M.paint,'smoked',x,.49,5.041,.788,.787,.08,.048);
    b.front(M.metal,'silver',x,.403,4.984,.727,.456,.037,.039);
    b.front(M.paint,'pupil',x,.403,4.957,.621,.351,.021,.041);
    b.front(M.metal,'tarnish',x,.394,4.936,.542,.28,.018,.044);
    for(let j=0;j<5;j++)b.box(M.metal,'coal',x,.318+.039*j,4.921,.478,.016,.016);
    pull(b,x,.642,4.988,.581,'silver');
    for(let j=-2;j<=2;j++){
      const dx=x+.145*j;
      b.pipe(M.paint,'pupil',[dx,.786,4.991],[dx,.786,4.937],.044,.039,10);
      b.pipe(M.metal,'inlay',[dx,.786,4.941],[dx,.786,4.927],.03,.031,10);
      b.box(M.paint,'hair',dx,.794,4.917,.008,.03,.012,0,0,j*.38);
    }
    b.slab(M.metal,'soot',x,hob-.011,5.474,.802,.023,.702,.042);
    for(const side of BOTH){
      const dx=x+.183*side,z=5.394;
      b.drum(M.metal,'coal',dx,hob+.014,z,.161,.026,.161,14);
      b.shadow(dx,hob+.001,z,.383,.365,.698,0,1);
      b.loop(M.light,i===1?'summer':'poppy',dx,hob+.037,z,.117,.117,.007,15);
      b.lathe(M.metal,i%2?'silver':'honey',dx,hob+.032,z,[[.138,0],[.147,.021],[.147,.171],[.151,.184],[.142,.189],[.131,.069]],16);
      b.pipe(M.metal,'brass',[dx,1.103,z-.11],[dx+.047,1.132,z-.306],.019,.015,6);
      b.drum(M.tea,'honey',dx,1.131,z,.14,.009,.14,14);
      if(side<0)b.steam(dx,1.138,z);
      else {
        b.oval(M.metal,'silver',dx,1.154,z,.314,.063,.314,0,0,0,12);
        b.drum(M.wood,'hair',dx,1.192,z,.027,.029,.032,9);
      }
    }
  }
  // Pressed range hood, warm bulb strip and baffle filters.
  b.front(M.metal,'tarnish',0,1.682,5.789,2.548,1.647,.072,.043);
  b.slab(M.metal,'silver',0,2.185,5.349,2.817,.212,1.078,.147,.031);
  b.slab(M.light,'noon',0,2.068,5.028,2.577,.031,.106,.049);
  for(let i=0;i<13;i++)b.box(M.metal,'iron',(i-6)*.188,2.068,5.478,.127,.034,.592,.032);
  for(const side of BOTH){
    b.box(M.metal,'brass',side*.818,2.674,5.446,.971,.926,.817,0,0,side*.391);
    b.box(M.metal,'tarnish',side*.414,3.594,5.471,.819,1.701,.756);
  }
  b.box(M.metal,'inlay',0,2.668,5.406,1.694,.914,.718,.114);
  b.pipe(M.metal,'brass',[-1.294,1.957,5.606],[1.29,1.957,5.606],.022,.022,8);
  for(let i=0;i<7;i++){
    const x=(i-3)*.353,y=1.482+.039*Math.cos(i*3);
    b.wallShadow(x+.019,y-.038,5.751,.356,.339,.737,0,1);
    b.wallShadow(x+.019,y+.241,5.751,.074,.523,.552);
    b.tube(M.metal,'silver',[[x,1.92,5.64],[x,1.993,5.625],[x,1.983,5.554],[x,1.902,5.541]],.011,5);
    b.pipe(M.wood,'hide',[x,1.925,5.543],[x,y,5.543],.022,.015,8);
    b.pipe(M.metal,i%2?'silver':'honey',[x,y,5.606],[x,y,5.51],.131,.113,16);
    b.loop(M.metal,'inlay',x,y,5.501,.091,.091,.009,18,HALF);
  }
}

function sink(b) {
  const {z,d,w}=BACK,centre=2.238,half=.572;
  // Cut both the worktop and its carcass. The stainless bowl descends 22 cm
  // below the lip, terminating in an inset drain, with no stone across it.
  for(const side of BOTH){
    const inner=centre+side*half,outer=side*w*.5,span=Math.abs(outer-inner),mid=(inner+outer)*.5;
    b.slab(M.metal,'silver',mid,.457,z,span,.889,d-.085,.031);
    b.slab(M.stone,'chalk',mid,.886,z,span,.062,d,.023);
    b.box(M.metal,'silver',centre,.451,z+side*.337,half*2,.892,.051);
  }
  b.box(M.metal,'tarnish',centre,.347,z,half*2,.68,.681);
  const rings=[
    [1.162,d,.006,.917,1,1],[1.076,.694,.087,.927,.936,1.08],
    [1.042,.658,.087,.937,.935,1.16],[.964,.548,.138,.933,.726,.944],
    [.931,.516,.132,.901,.165,.8],[.87,.467,.132,.752,.13,.649],
    [.792,.397,.127,.722,.872,.737],[.747,.351,.085,.713,1,.811],
    [.161,.149,.074,.704,1,.656],[.106,.106,.052,.703,1,.602]
  ];
  const edges=rings.map(([w,d,r])=>outline(w,d,r,5));
  const segments=edges[0].length;
  b.sheet(M.metal,'silver',segments,rings.length-1,(u,v,i,j)=>{
    const [x,dz,nx,nz]=edges[j][i%segments];
    const [,,,height,up,light]=rings[j];
    const inward=-Math.sqrt(1-up*up);
    return [centre+x,height,z+dz,nx*inward,up,nz*inward,u,v,shade('silver',light)];
  });
  b.drum(M.metal,'soot',centre,.698,z,.056,.009,.057,18);
  b.loop(M.metal,'silver',centre,.705,z,.046,.046,.006,18);
  for(let i=-1;i<=1;i++)b.box(M.metal,'silver',centre+i*.017,.704,z,.004,.004,.079);
  b.pipe(M.metal,'brass',[centre,1.111,z+.061],[centre,1.065,z+.061],.019,.022,9);
  b.drum(M.metal,'silver',centre,.938,z+.31,.041,.039,.037,12);
  for(const side of BOTH){
    b.pipe(M.metal,'tarnish',[2.962,.948,z+.141*side],[3.904,.948,z+.141*side],.009,.009,8);
    b.drum(M.china,'silver',centre+.154*side,.946,z+.302,.034,.034,.028,9);
  }
  b.shadow(3.431,.917,z,.926,.456,.396,0,.17);
  b.shadow(-2.439,.917,5.383,1.66,.648,.458,0,.128);
}

function pantry(room) {
  const {b}=room;
  sink(b);
  b.shadow(0,FLOOR,BACK.z,BACK.w+.23,BACK.d+.29,.73,0,.033);
  for(const s of BOTH){
    const x=s*4.84;
    b.slab(M.paint,'lake',x,1.401,5.424,1.432,2.798,.765,.122,.023);
    for(const j of BOTH){
      b.front(M.metal,'silver',x+j*.331,1.453,4.989,.628,2.44,.077,.061);
      b.front(M.paint,'smoked',x+j*.331,1.54,4.936,.545,2.081,.048,.044);
      b.pipe(M.metal,'inlay',[x+j*.086,.909,4.861],[x+j*.086,1.671,4.861],.021,.021,8);
      for(const y of [.921,1.66])b.pipe(M.metal,'brass',[x+j*.086,y,4.861],[x+j*.086,y,4.922],.014,.014,6);
      for(let k=0;k<4;k++)b.box(M.metal,'iron',x+j*.331,.289+k*.044,4.934,.391,.021,.032);
    }
    for(let j=0;j<4;j++)cabinet(b,s*(1.637+.681*j),5.083,.644,.466,.744,'enamel');
    for(const y of [1.329,1.749,2.184]){
      b.slab(M.wood,'cedar',s*2.739,y,5.642,2.544,.056,.425,.047);
      b.box(M.light,'tag',s*2.74,y-.035,5.478,2.443,.022,.022);
      for(let j=0;j<7;j++){
        const xx=s*(1.709+j*.338),z=5.623,base=y+.028;
        if(y<1.4&&j%2){stack(b,xx,base,z,6,.115);continue}
        b.shadow(xx,base,z,.247,.217,.643,0,1);
        const tint=['poppy','enamel','pollen','lake','signal','bronze','quartz'][j];
        const tall=.176+.131*Math.pow(Math.cos(j*1.97+y*7),2);
        b.lathe(M.china,tint,xx,base,z,[[.079,0],[.093,.017],[.093,tall*.782],[.068,tall*.853],[.053,tall],[0,tall]],10);
        const label=base+tall*.426;
        b.lathe(M.linen,'facade',xx,label,z,[[.094,-.034],[.094,.034]],10);
        // Two raised ink lines and the merchant's seal on the facing edge.
        for(const side of BOTH)b.box(M.paint,tint,xx,label+side*.017,z-.091,.047,.004,.003);
        b.box(M.metal,'bronze',xx,label,z-.091,.018,.018,.004,0,0,.785);
        b.drum(M.metal,'bronze',xx,base+tall,z,.064,.028,.064,10);
      }
    }
    const boardX=s*3.261;
    b.front(M.wood,'seam',boardX,2.975,5.448,1.666,1.229,.071,.062);
    plaque(b,s>0?ART.menu:ART.coffee,boardX,2.975,5.404,1.511,1.122);
  }
  // Deep ceramic sink and a swan-neck faucet, with a drain rack to the side.
  // The gooseneck rises to 1.242 m. The shelf underside is at 1.301 m.
  b.tube(M.metal,'silver',[[2.238,.919,5.775],...points(13,t=>[2.238,1.117+.125*Math.sin(Math.PI*t),5.65+.125*Math.cos(Math.PI*t)]),
    [2.238,1.071,5.525]],.017,9);
  for(const s of BOTH){
    const x=2.238+s*.155;
    b.drum(M.metal,'brass',x,.971,5.768,.029,.104,.021,8);
    b.pipe(M.china,'quartz',[x,1.019,5.768],[x+s*.069,1.026,5.727],.013,.016,8);
    b.drum(M.cream,s>0?'flag':'lake',x,1.026,5.768,.015,.009,.014,8);
  }
  for(let i=0;i<9;i++){
    const x=3.059+i*.087;
    b.pipe(M.china,'facade',[x,1.021,5.48],[x+.02,1.019,5.48],.136,.134,15);
    b.loop(M.metal,'brass',x,.991,5.48,.194,.069,.007,12,HALF,HALF);
  }
  b.slab(M.wood,'cedar',-2.439,.935,5.383,1.476,.036,.547,.069);
  for(let i=0;i<4;i++)bread(b,-2.89+.233*i,.953,5.304,i*.28,1.42);
  b.slab(M.metal,'silver',-1.968,.961,5.401,.046,.01,.256,.022,.003,.441);
  b.pipe(M.wood,'brow',[-1.921,.966,5.514],[-1.86,.969,5.651],.016,.015,7);
}

export function kitchen(room){
  counter(room);pantry(room);stove(room);baskets(room);
  const {b}=room;
  b.front(M.wood,'hide',0,3.677,5.113,1.794,1.897,.168,.564,.028);
  b.front(M.paint,'lake',0,3.657,5.026,1.704,1.777,.064,.483,.018);
  for(let i=0;i<44;i++){
    const angle=i*Math.PI/22;
    b.box(M.metal,'inlay',.716*Math.sin(angle),3.679+.716*Math.cos(angle),4.994,.012,
      i%2?.121:.209,.019,0,0,-angle);
  }
  medallion(b,ART.clock,0,3.679,4.947,.527);
  const hand=new Ware();
  hand.box(M.second,'flag',0,.16,0,.014,.596,.017);
  room.batch('Kitchen clock',hand,[[0,3.679,4.903]]);
  for(const s of BOTH){
    b.front(M.metal,'brass',s*6.186,2.469,5.641,1.186,1.621,.066,.065);
    plaque(b,ART.menu,s*6.186,2.469,5.598,1.119,1.528);
    b.slab(M.wood,'hide',s*6.185,1.524,5.657,1.103,.057,.367,.046);
  }
  room.batch('Fresh herbs',planter(817,true),BOTH.map(s=>[s*5.845,1.553,5.641]));
}
