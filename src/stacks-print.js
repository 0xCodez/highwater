// The bindery's single plate. All lettering, pictures, carpet knots and lead
// lines are drawn locally. A recess on the curved case back takes each stamp.
import {CanvasTexture,SRGBColorSpace} from 'three';
import {TOKENS} from './runtime/tokens.js';
import {palette,mulberry32,TAU} from './field.js';
import {SHEET,SIDES,tile} from './stacks-joinery.js';
import {lakeGlass} from './stacks-glass.js';

export const SPINE_COUNT=64;
export const spine=index=>tile(index%16*64+1,Math.floor(index/16)*256+2,62,252);
export const PRINT={
  rug:tile(1027,3,1018,1018),
  oaks:tile(1026,2,122,158),score:tile(1924,2,122,158),
  seal:tile(1026,864,122,158),slip:i=>tile(1924,864+26*i,122,24),
  plate:tile(3,1539,378,506),letter:tile(387,1539,378,506),map:tile(771,1539,506,506),
  dial:tile(1282,1538,380,380),ticket:tile(1282,1922,380,124),
  title:i=>tile(1667,1539+64*i,378,58)
};
const TITLES=[
  'Birds of the Weir','The Folded Sea','First Crossing','Letters from Alder','Old Meridian',
  'A Winter Passage','House of Reeds','New Arrivals','Hammer and Bell','From the Valley',
  'North Quay','Flight Log','River Almanac','The Silent Jetty','Distant Shores','Nine Bridges',
  'A History of Steam','Rain Marks','The Last Spillway','Lake Survey','Notes on Flight',
  'The Blue Iris','Tracks in Moss','Storm Ledger','The Fourth Bell','The Rose Garden',
  'Soundings','A Paper Boat','Alder Pools','Beneath the Pier','The Long Way In','Lake Glass',
  'Songs of Calder','The Last Letter','A Higher Tide','Night Trains','A Book of Hours',
  'Take the Ferry','The Lost Orchard','High Water','Western Flows','Summer House',
  'Pilot Charts','Water and Stone','Steam Engines','A Quiet Room','Valley Flora','Winding Roads',
  'The East Landing','Civic Records','Ghost Lights','Upstream','Sailing West','The Copper Finch',
  'The Map Room','Back to the Mill','Field Studies','The Silver Wing','Reed and Rail',
  'Salt Wind','Book of Rivers','Rooks at Dusk','Collected Poems','Return to Shore'
];
const FACES=['flag','seam','smoked','pine','hair','lake','signal','hide','oil','lilac','ocean','weave','tarnish','mill','brow','enamel'];
const RUG=['flag','pupil','seam','inlay','flax','lake','cord','signal','willow','tag'];
export function plates() {
  const surface=document.createElement('canvas');
  surface.width=surface.height=SHEET;
  const c=surface.getContext('2d'),rand=mulberry32(702614);
  const paint=(colour,x,y,w,h)=>{c.fillStyle=palette[colour];c.fillRect(x,y,w,h)};
  function rule(ink,width,x,y,w,h) {
    c.strokeStyle=palette[ink];c.lineWidth=width;c.strokeRect(x,y,w,h);
  }
  function line(ink,width,...points) {
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
    c.lineWidth=width;c.strokeStyle=palette[ink];c.stroke();
  }
  function word(str,x,y,size,colour='pupil',w=384,style='500',type='serif') {
    c.font=style+' '+size+'px '+TOKENS.font[type];
    c.fillStyle=palette[colour];c.textAlign='center';c.fillText(str,x,y,w);
  }
  function oval(colour,x,y,rx,ry,turn=0,edge=0) {
    c.beginPath();c.ellipse(x,y,rx,ry,turn,0,TAU);
    if(edge){c.strokeStyle=palette[colour];c.lineWidth=edge;c.stroke()}
    else{c.fillStyle=palette[colour];c.fill()}
  }
  function petals(x,y,n,r,ink,crown) {
    c.save();c.translate(x,y);
    for(let i=0;i<n;i++){
      oval(ink,r*.6,0,r*.44,r*.2);
      c.rotate(TAU/n);
    }
    oval(crown,0,0,r*.27,r*.27);
    c.restore();
  }
  function clipped(x,y,w,h,job) {
    c.save();c.translate(x,y);
    c.beginPath();c.rect(0,0,w,h);c.clip();
    job();c.restore();
  }
  for(let i=0;i<SPINE_COUNT;i++)clipped(i%16*64,Math.floor(i/16)*256,64,256,()=>{
    const base=FACES[(i*13)%FACES.length];
    const foil=['inlay','flax','noon','cord'][i%4],badge=['hair','flag','smoked','pine'][i%4];
    const plain=i%7===1,bars=plain?[17,232]:i%2?[10,38,177,212,244]:[12,61,192,237];
    paint(base,0,0,64,256);
    c.globalAlpha=.29;
    for(let j=0;j<130;j++) {
      const x=rand()*64;
      paint(rand()>.6?'cloud':'coal',x,rand()*256,rand()*2.1,rand()*5);
    }
    c.globalAlpha=1;
    if(i%3!==0) {
      paint(badge,3,65,58,107);rule(foil,1,6,68,52,101);
    }
    if(!plain) {
      for(const y of bars) {
        paint('hair',0,y-2,64,7);
        paint(foil,2,y-2,60,2);paint('brass',1,y+1,62,1);
        paint(foil,0,y+6,64,1);
      }
      const badgeY=i%2?24:37;
      if(i%3===0)petals(32,badgeY,6,9,foil,'signal');
      else word(['I','III','II','IV'][i%4],32,badgeY+6,15,foil,50,'600');
    }
    c.save();c.translate(32,115);c.rotate(Math.PI/2);
    const title=TITLES[i];
    const rows=title.length<11?[title]:title.split(/ (?!.* )/);
    rows.forEach((row,j)=>word(row.toUpperCase(),0,6+(j-(rows.length-1)*.5)*16,15,foil,93,'600'));
    if(!plain)for(const edge of [-1,1])paint(foil,-43,edge*22,86,1);
    c.restore();
    if(i%4===0||i%9===3) {
      paint('twine',7,208,50,27);rule('tarnish',1,10,210,44,23);
      word('R '+(101+i*11),32,226,14,'hair',38,'600','display');
    } else {
      petals(32,plain?203:i%2?196:218,6,11,foil,'honey');
      for(const x of [12,52])oval(foil,x,i%2?196:218,3,1.5);
    }
    const edge=c.createLinearGradient(0,0,64,0);
    for(const [fraction,alpha] of [[0,.7],[.09,.25],[.22,0],[.78,0],[.94,.35],[1,.7]]){
      edge.addColorStop(fraction,palette.pupil+Math.floor(255*alpha).toString(16).padStart(2,'0'));
    }
    c.fillStyle=edge;c.fillRect(0,0,64,256);
    c.globalAlpha=.42;
    for(let j=0;j<43;j++){
      const x=rand()<.5?rand()*5:64-rand()*5;
      paint('cork',x,rand()*256,rand()*4,rand()*3);
    }
  });

  // A worn circular pile with three interleaved borders and a water-lily centre.
  clipped(1024,0,1024,1024,()=>{
    paint('hair',0,0,1024,1024);c.translate(512,512);
    const ring=(radius,ink,width)=>oval(ink,0,0,radius,radius,0,width);
    ring(500,'signal',0);ring(474,'pupil',46);ring(493,'flax',3);ring(487,'lake',4);
    ring(456,'cord',4);ring(442,'tarnish',6);ring(414,'hair',45);ring(414,'smoked',39);
    ring(389,'inlay',3);ring(380,'seam',5);ring(322,'flag',105);
    for(let j=0;j<48;j++){
      c.rotate(TAU/48);
      line('inlay',2,[-32,466],[0,480],[32,466]);
      oval('cord',14,476,8,3,-.45);oval('cord',-14,476,8,3,.45);
      petals(0,465,6,9,j%2?'cord':'jewel','tag');
      petals(0,414,8,17,j%2?'inlay':'jewel',j%2?'signal':'flax');
      for(const side of SIDES) {
        oval('willow',side*21,421,9,4,-side*.8);
        oval('cork',side*21,407,9,4,side*.8);
      }
      if(j%2)continue;
      line('cord',3,[-48,344],[0,287],[48,344]);
      line('smoked',4,[-28,345],[0,315],[28,345],[0,373],[-28,345]);
      petals(0,345,6,15,'flax','lake');
      for(const side of SIDES){
        oval('willow',side*17,300,15,6,side*1.09);
        oval('inlay',side*27,321,13,5,side*.88);
      }
    }
    for(let j=0;j<12;j++) {
      c.rotate(TAU/12);
      oval('hair',0,191,49,107);oval('lake',0,190,45,103);
      oval('brass',0,213,32,70,0,2.7);
      line('cord',3,[0,132],[0,216]);petals(0,239,7,26,'jewel','flax');
      for(let i=0;i<4;i++)for(const side of SIDES)oval('cord',side*10,161+i*16,14,5,side*.91);
    }
    ring(129,'cord',8);ring(121,'pupil',6);ring(111,'flax',2);
    petals(0,0,12,102,'smoked','inlay');
    c.globalAlpha=.23;
    for(let i=0;i<16000;i++)paint(RUG[i%RUG.length],1024*rand()-512,1024*rand()-512,rand()*5,rand()*1.6);
  });

  // The four corners outside the circular rug carry an illustrated insert
  // for the Raven, its pencil score and the small card-index labels.
  clipped(1024,0,126,162,()=>{
    paint('tag',0,0,126,162);
    word('The two oaks',63,21,14,'hair',98,'italic');
    rule('tarnish',.8,8,7,110,148);
    for(let j=0;j<6;j++)line('cork',.62,[18,96+j*2],[105,96+j*2]);
    for(const [x,base,mirror] of [[36,98,1],[88,98,-1]]) {
      for(let i=0;i<14;i++){
        const a=i*2.4,r=9+rand()*11;
        const dx=Math.cos(a)*r,dz=Math.sin(a)*r*.782;
        line('seam',1.2,[x,base-15],[x+mirror*4,66],[x+dx,51+dz]);
        for(let j=0;j<9;j++){
          const ink=['larch','pine','willow','smoked','moss'][j%5];
          oval(ink,x+dx+(rand()-.5)*14,51+dz+(rand()-.5)*13,1.7+rand()*3.2,1.7+rand()*1.8,a);
        }
      }
      line('seam',4.2,[x,base],[x+mirror*2,76],[x,64]);
      for(const sign of SIDES)line('hair',1.3,[x+sign*7,base+2],[x,base-5],[x+sign*2,70],[x+sign*12,62]);
    }
    oval('seam',63,86,8.1,2.7);
    for(const s of SIDES)line('seam',1.4,[63+s*5,87],[63+s*7,98]);
    word('WEST  BANK',63,121,7,'brow',104,'600');
    word('Just past the mill',63,136,9,'hair',104,'italic');
    word('—  8  —',63,149,6,'tarnish');
  });
  clipped(1922,0,126,162,()=>{
    paint('twine',0,0,126,162);
    word('In the margin',63,22,14,'seam',99,'italic');
    line('tarnish',.8,[17,30],[109,30]);
    for(let i=0;i<5;i++)line('tarnish',.57,[13,49+3*i],[112,49+3*i]);
    [3,1,0,2,-1,0,3].forEach((note,i)=>{
      const x=22+i*13,y=51+note*3;
      oval('ocean',x,y,3.7,2.55,-.27);
      line('ocean',1,[x+3,y],[x+3,y-13]);
    });
    for(const [i,str] of ['One bell at the mill,','one on the hill.','Listen for the flowers.'].entries())
      word(str,63,81+i*12,9,'hair',105,'500');
    c.translate(79,126);c.rotate(-.14);word('Mira',0,0,14,'ocean',48,'italic');
    line('ocean',.6,[-22,6],[-1,4],[25,7]);
  });
  clipped(1024,862,126,162,()=>{
    paint('tag',0,0,126,162);rule('seam',1,9,9,108,144);
    word('MERIDIAN',63,27,10,'smoked',95,'600');
    word('PRIVATE   LIBRARY',63,39,6,'hair');
    oval('lake',63,77,28,28,0,1);oval('tarnish',63,77,24,24,0,.8);
    petals(63,77,8,19,'pine','inlay');
    word('Window seat',63,124,12,'hair',97,'italic');
    word('EX   LIBRIS',63,141,6,'tarnish');
  });
  ['A – CH','CI – FO','FR – LE','LI – PI','PL – ST','SU – Z'].forEach((label,i)=>clipped(1922,862+26*i,126,26,()=>{
    paint('twine',0,0,126,26);word(label,63,19,17,'hair',114,'600');
  }));
  lakeGlass(c);
  clipped(0,1536,384,512,()=>{
    paint('tag',0,0,384,512);rule('tarnish',2,24,24,336,464);
    word('WATER BIRDS',192,62,23,'hair',318,'500');
    word('P L A T E    X V I',192,90,13,'seam');
    oval('cord',192,229,133,120,0,1.3);
    oval('honey',218,206,75,75);
    oval('twine',218,206,72,72);
    for(let j=0;j<14;j++){
      const x=71+rand()*249;
      line('enamel',1.4,[x,352+rand()*62],[x+rand()*32,352+rand()*62]);
    }
    for(const s of [-1,1])line('hair',4,[186+s*14,270],[180+s*12,331],[167+s*19,370],[184+s*19,371]);
    line('smoked',24,[178,251],[157,228],[186,184],[173,148],[154,145]);
    line('facade',13,[173,255],[153,228],[183,183],[171,150],[154,145]);
    oval('slate',201,253,76,40,.39);oval('smoked',222,248,66,34,.56);
    for(let j=0;j<8;j++){
      oval(j%2?'summer':'mist',219+j*4,219+j*7,44,4.4,.44+j*.025);
    }
    oval('hair',153,142,31,10,-.08);oval('facade',151,147,23,9);
    oval('inlay',144,145,4,4);oval('pupil',144,145,2,2);
    line('seam',4,[132,146],[72,159],[131,152]);
    for(let j=0;j<12;j++){
      const x=j<7?56+rand()*72:268+rand()*52,y=236+rand()*114;
      line('pine',1.5,[x,y],[x+10,388]);oval('seam',x,y,3.8,17,-.08);
    }
    word('The Grey Heron',192,449,29,'hair',306,'italic');
    word('ALDER  POOLS     ·     HIGHWATER',192,472,12,'tarnish',314);
  });
  clipped(384,1536,384,512,()=>{
    paint('tag',0,0,384,512);word('Field notes',192,70,33,'hair',300,'italic');
    line('tarnish',1,[31,94],[353,94]);
    const notes=[
      'West shore, just after dawn.','The lake was still dark where','the ferry lay. Then the reeds',
      'parted, very quietly, and the','long grey neck appeared.','','One foot set down so slowly',
      'that even the ring it made in','the water seemed to wait.','','The whistle sounded. It rose',
      'above the boat in three beats.'];
    notes.forEach((str,i)=>word(str,192,128+i*23,20,'hair',312,'500'));
    petals(192,419,8,12,'seam','inlay');word('—   47   —',192,466,16,'tarnish');
  });
  clipped(768,1536,512,512,()=>{
    paint('twine',0,0,512,512);rule('seam',3,14,14,484,484);rule('seam',1,22,22,468,468);
    for(let i=32;i<490;i+=29){
      line('cork',.6,[i,22],[i,490]);line('cork',.6,[22,i],[490,i]);
    }
    const coast=(a,r)=>[
      251+r*(147+34*Math.cos(3*a)+8*Math.cos(17*a)+3*rand())*Math.cos(a+.25),
      260+r*(112+32*Math.sin(6*a)+17*Math.sin(10*a)+4*rand())*Math.sin(a)];
    for(let i=10;i>=0;i--) {
      c.beginPath();
      for(let j=0;j<245;j++)c.lineTo(...coast(j*TAU/244,1+i*.047));
      c.closePath();c.strokeStyle=palette[i?'honey':'lake'];c.stroke();
      if(!i){c.fillStyle=palette.enamel;c.fill()}
    }
    for(let i=0;i<7;i++)line('tag',1.3,[152+i*5,242+i*8],[278+i*11,242+i*8]);
    word('THE LAKE',248,264,18,'facade',152,'italic');
    word('Western Soundings',256,68,31,'brow',430,'600');
    word('M E R I D I A N     S U R V E Y',256,95,14,'seam');
    for(const [str,x,y] of [['Mill',81,171],['Alder',101,324],['Quay',346,141],['Landing',417,300],['Weir',275,423]]){
      oval('signal',x,y,5,5);word(str,x,y+21,17,'pupil',88,'italic');
    }
    c.translate(421,407);
    oval('seam',0,0,37,37,0,1.5);word('N',0,-43,16);
    for(let i=0;i<8;i++){
      c.rotate(TAU/8);line('seam',2,[0,0],[-3,5],[0,i%2?23:37],[3,5],[0,0]);
    }
  });
  clipped(1280,1536,384,384,()=>{
    paint('tag',0,0,384,384);c.translate(192,192);
    for(const i of [131,137,176,181])oval('tarnish',0,0,i,i,0,1.5);
    for(let i=0;i<60;i++) {
      if(i%5===0)word(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i/5],0,-103,32,'hair',59,'600');
      paint('pupil',i%5===0?-2.5:-1,-167,i%5===0?5:2,i%5===0?27:15);c.rotate(TAU/60);
    }
    word('MERIDIAN',0,-53,17,'brow');word('No.  04',0,68,15,'tarnish',150,'italic');
    petals(0,0,12,23,'seam','inlay');
  });
  clipped(1280,1920,384,128,()=>{
    paint('tag',0,0,384,128);rule('signal',2,7,7,370,114);rule('honey',1,12,12,360,104);
    word('MERIDIAN   READING   ROOM',192,40,20,'hair',340,'600');
    line('tarnish',1,[20,52],[364,52]);
    word('Admit one reader',141,88,27,'brow',226,'italic');
    word('Nº 587',311,87,24,'signal',89,'600');
    word('V A L I D    U N T I L    D U S K',191,110,12,'seam');
  });
  ['MERIDIAN  LIBRARY','CIRCULATION','MAPS   &   CHARTS','NATURAL  HISTORY','POETRY   ·   MUSIC',
    'FLIGHT   RECORDS','VALLEY   ARCHIVE','READING  ROOM'].forEach((str,i)=>clipped(1664,1536+i*64,384,64,()=>{
    paint(i?'hair':'smoked',0,0,384,64);rule('brass',1.6,7,6,370,52);
    word(str,192,43,31,'noon',345,'500');
  }));
  const texture=new CanvasTexture(surface);
  texture.name='Meridian bindery · plates and tracery';
  texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;
  return texture;
}
