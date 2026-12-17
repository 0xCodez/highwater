// Fit around the surveyed tap, mirror, drain and towel rails. Coordinates are
// relative to the original tiled-room threshold; the room batch is centred
// 3.36 m farther in so that the reflected lens sees the real entrance.
import {M,BOTH,HALF,Ware,points} from './dining-craft.js';
import {ART,plaque} from './dining-print.js';
import {doorFrame} from './dining-rooms.js';
import {garment,folded} from './dining-linen.js';
import {TAU} from './field.js';

const FLOOR=.008;
export const HALF_BATH=3.36;
export function bathContacts(h) {
  for(const s of BOTH){
    h.box('Oak',s*2.574,1.314,5.928-HALF_BATH,1.302,2.628,.74);
    h.box('Brass',s*2.386,.972,.376-HALF_BATH,1.985,1.944,.243);
    h.drum('Oak',s*3.257,.369,2.108-HALF_BATH,.343,.738,16);
  }
  h.box('Oak',2.425,.235,.846-HALF_BATH,1.878,.47,.581);
  h.box('Cloth',-2.247,1.462,.605-HALF_BATH,1.494,1.632,.291);
}

function spaVault(b){
  const shape=(u,z,drop=0)=>[-4.082*Math.cos(u*Math.PI),2.846+.661*Math.sin(u*Math.PI)-drop,z];
  b.sheet(M.pane,'foam',36,4,(u,v)=>[...shape(u,6.663*v),.144*Math.cos(u*Math.PI),-Math.sin(u*Math.PI),0,u,v]);
  for(let i=0;i<6;i++){
    const z=.196+1.251*i;
    b.tube(M.metal,'brass',points(32,u=>shape(u,z,.032)),.038,7);
    for(const s of BOTH)b.tube(M.metal,'inlay',points(26,u=>shape(u,z+s*.056,.031)),.008,5);
  }
  for(let i=1;i<14;i++){
    const [x,y]=shape(i/14,0,.019);
    b.box(M.paint,'lake',x,y,3.369,.033,.054,6.568);
  }
  for(const s of BOTH){
    b.box(M.metal,'bronze',s*3.912,2.948,3.348,.113,.073,6.561);
    b.box(M.light,'tag',s*3.894,2.899,3.348,.071,.032,6.561);
  }
  const halo=(r,y)=>{
    const w=r*1.724;
    b.loop(M.metal,'brass',0,y,3.157,r,w,.038,42);
    b.loop(M.globe,'noon',0,y-.043,3.157,r,w,.023,42);
  };
  halo(1.089,3.198);halo(.959,3.194);
  for(const i of BOTH)for(const s of BOTH)b.drum(M.metal,'brass',i*.733,3.331,3.157+s*1.381,.011,.253,.011,6);
}

function hamper(b,x,z,seed) {
  b.shadow(x,FLOOR,z,.824,.851,.719,0,1);
  b.lathe(M.wood,'honey',x,FLOOR,z,[[.189,0],[.25,.016],[.286,.323],[.321,.641],[.291,.669],[.268,.534],[0,.52]],24);
  for(let j=0;j<14;j++){
    const y=.038+j*.046,r=.246+y*.119;
    b.loop(M.linen,j%2?'cord':'honey',x,y,z,r,r,.011,20,0,0,4);
  }
  for(let i=0;i<22;i++){
    const a=i*TAU/22,c=Math.cos(a),s=Math.sin(a);
    b.pipe(M.wood,'cedar',[x+.266*c,.029,z+.266*s],[x+.328*c,.656,z+.328*s],.011,.011,5);
  }
  b.loop(M.wood,'cord',x,.668,z,.317,.317,.018,20);
  b.puff(M.linen,seed>0?'tag':'foam',x,.641,z,.533,.163,.479,.534,.052);
  b.sheet(M.stitch,'patina',16,16,(u,v)=>{
    const a=v*2.721;
    const f=.023*Math.cos(25.34*u+v);
    return [x+(u-.5)*.364,.706+Math.sin(a)*.104-v*v*.414+f,
      z-.163-.229*Math.sin(v*1.943),.426*Math.sin(25*u),1-v,-v,u,v];
  });
}
function shelves(b,s){
  const x=s*2.574;
  b.shadow(x,FLOOR,5.924,1.563,1.102,.66,0,.097);
  b.front(M.wood,'seam',x,1.338,6.348,1.296,2.647,.124,.189,.024);
  b.front(M.paint,'smoked',x,1.334,6.261,1.159,2.497,.047,.112);
  for(const side of BOTH)b.box(M.wood,'hide',x+side*.592,1.263,5.989,.088,2.502,.736);
  for(const h of [.084,.838,1.276,1.677,2.165,2.493]){
    b.slab(M.wood,'cedar',x,h,5.964,1.29,.056,.746,.066);
    b.box(M.metal,'inlay',x,h,5.587,1.225,.017,.015);
    if(h>.9)b.box(M.globe,'flax',x,h-.034,5.742,1.092,.021,.061);
  }
  for(const side of BOTH){
    b.front(M.paint,'lake',x+side*.283,.467,5.616,.544,.676,.072,.031);
    b.drum(M.metal,'inlay',x+side*.115,.434,5.52,.014,.189,.014,8);
    folded(b,x+side*.259,.866,5.99,side>0?'patina':'quartz',side>0?4:5);
    for(let j=0;j<3;j++){
      const y=side>0?1.371:1.762,dx=x+(j-1)*.302;
      b.pipe(M.linen,j%2?'tag':'quartz',[dx,y+.054,5.796],[dx,y+.054,6.217],.123,.124,13);
      for(let i=0;i<3;i++)b.loop(M.linen,i===1?'patina':'chalk',dx,y+.054,5.788,.028+i*.03,.028+i*.03,.006,14,HALF);
    }
  }
  for(let i=0;i<6;i++){
    const dx=x+(i-2.5)*.163,y=2.194;
    b.lathe(M.china,['inlet','flax','quartz','enamel'][i%4],dx,y,5.823,[[.049,0],[.061,.016],[.061,.169],[.033,.195],[.031,.229]],12);
    b.drum(M.metal,'brass',dx,y+.233,5.823,.034,.026,.034,9);
    b.shadow(dx,y,5.823,.149,.135,.635,0,1);
    b.front(M.linen,'tag',dx,y+.096,5.761,.088,.073,.008,.008);
    plaque(b,ART.soap,dx,y+.096,5.754,.085,.066);
  }
}

function furnishing(b){
  doorFrame(b,.316,1.211,2.814,'lake');
  b.box(M.wall,'patina',0,3.172,.242,2.438,.741,.061);
  b.box(M.metal,'brass',0,3.058,.287,2.406,.024,.037);
  for(let j=-4;j<=4;j++)b.box(M.metal,'inlay',j*.158,3.119,.284,.026,.399-.067*Math.abs(j),.031);
  for(const s of BOTH){
    b.box(M.wall,'patina',s*2.624,1.769,.242,2.824,3.538,.061);
    b.wallShadow(s*2.469,2.078,.274,2.186,.196,.382,0,.081);
    if(s<0)for(const dx of [-2.883,-2.054])b.wallShadow(dx,1.372,.274,.686,1.377,.582);
    b.box(M.wood,'hide',s*2.603,.121,.287,2.794,.239,.066);
    b.box(M.metal,'brass',s*2.591,2.713,.297,2.761,.051,.071);
    b.box(M.metal,'inlay',s*2.591,1.761,.285,2.761,.029,.039);
    b.front(M.wood,'seam',s*2.469,2.133,.361,2.16,.137,.115,.047);
    for(let i=-2;i<=2;i++){
      const x=s*2.469+i*.429;
      b.tube(M.metal,'inlay',[[x,2.139,.412],[x,2.016,.517],[x,2.058,.595],[x,2.123,.598]],.014,7);
      b.oval(M.metal,'brass',x,2.124,.595,.053,.049,.053,0,0,0,8);
    }
    for(const y of [1.18,2.311]){
      b.loop(M.metal,'inlay',s*1.575,y,6.301,.086,.086,.009,16);
    }
    for(const i of BOTH)b.drum(M.metal,'brass',s*1.575+i*.072,1.751,6.241,.007,1.156,.007,6);
    hamper(b,s*3.257,2.108,s);
    shelves(b,s);
  }
  b.place(garment('facade',true,'lake',.1),-2.899,2.135,.594,Math.PI-.076);
  b.place(garment('inlet',true,'tag',2),-2.041,2.135,.594,Math.PI+.13);
  b.slab(M.wood,'hide',2.425,.397,.846,1.878,.108,.581,.093,.017);
  for(const i of BOTH)for(const j of BOTH)
    b.pipe(M.wood,'seam',[2.425+i*.861,.011,.846+j*.247],[2.425+i*.793,.39,.846+j*.199],.043,.039,8);
  for(let i=0;i<6;i++)b.slab(M.wood,'honey',2.425,.463,.621+i*.09,1.841,.037,.073,.025);
  b.shadow(2.425,FLOOR,.846,2.117,.966,.713,0,.156);
  folded(b,2.941,.483,.823,'patina',3);
  folded(b,2.326,.483,.855,'quartz',2);
  b.slab(M.linen,'facade',0,.012,4.663,2.468,.011,1.302,.164,.004);
  b.sheet(M.pattern,'lake',1,1,(u,v)=>[(u-.5)*2.297,.019,4.663+(v-.5)*1.132,0,1,0,u,v]);
  b.shadow(0,FLOOR,5.949,3.811,1.018,.698,0,.084);
  b.welt(M.metal,'inlay',0,1.762,6.407,2.785,1.669,.137,.012,HALF,0,6);
  b.welt(M.metal,'bronze',0,1.762,6.418,2.863,1.746,.168,.021,HALF,0,6);
  // A toothbrush tumbler stays clear of the tap, the mirror pane, soap dish
  // and original articulated cross handles.
  b.shadow(-1.289,.871,5.948,.723,.529,.47,0,.146);
  b.shadow(.892,.872,5.763,.322,.221,.413,0,1);
  b.shadow(1.149,.872,6.154,.941,.38,.435,0,.34);
  for(const s of BOTH){
    b.shadow(s*.246,.872,6.314,.184,.191,.514,0,1);
    b.shadow(s*1.666,.872,6.201,.162,.177,.532,0,1);
  }
  // Dress the original towel forms with scalloped edges and a cotton welt.
  for(let k=0;k<3;k++){
    const height=.899+k*.065;
    b.slab(M.linen,k===1?'tag':'patina',-1.289,height,5.942,.694,k===2?.079:.069,.551,.041,.008);
    b.welt(M.linen,k===1?'cord':'lake',-1.289,height-.019,5.942,.695,.549,.041,.004,0,0,3);
    for(const s of BOTH){
      const x=-1.289+.232*s;
      b.box(M.linen,'flax',x,height,5.665,.026,.063,.006);
      b.box(M.linen,'flax',x,height+.039,5.942,.026,.004,.546);
    }
  }
  const x=-.669,z=6.219;
  b.shadow(x,.872,z,.145,.152,.612,0,1);
  b.lathe(M.china,'facade',x,.869,z,[[.053,0],[.054,.111],[.061,.136],[.053,.136],[.044,.029],[0,.024]],16);
  for(const s of BOTH){
    b.pipe(M.paint,s>0?'poppy':'lake',[x,.882,z],[x+.053*s,1.114,z],.007,.008,7);
    b.box(M.linen,'tag',x+.051*s,1.098,z-.011,.014,.039,.011,0,0,-s*.219);
  }
  for(const sign of BOTH){
    const x=sign*1.666;
    b.drum(M.china,'lake',x,.941,6.201,.062,.149,.061,15);
    b.drum(M.metal,'brass',x,1.024,6.201,.053,.026,.052,12);
    b.drum(M.metal,'silver',x,1.054,6.201,.01,.045,.011,8);
    b.pipe(M.metal,'brass',[x,1.075,6.204],[x-.053*sign,1.068,6.156],.011,.01,7);
  }
}

export function bath(room){
  const b=new Ware();
  spaVault(b);furnishing(b);
  room.b.place(b,0,0,-HALF_BATH);
}
