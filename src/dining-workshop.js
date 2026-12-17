// Instrument bench on the east wall. The winding train occupies a separate
// clear strip from the meal pass and faces the original workshop landmark.
import {M,BOTH,HALF,Ware,points,pull,local} from './dining-craft.js';
import {ART,plaque} from './dining-print.js';
import {FLOOR} from './dining-rooms.js';
import {cup} from './dining-dishes.js';
import {TAU} from './field.js';

const BENCH={x:6.676,z:-.754,w:5.473,d:.817,height:.984};
export function workshopContacts(h){
  const {x,z,d,w,height}=BENCH;
  h.box('Oak',x,height*.5,z,d,height,w);
  h.box('Metal',x+.291,1.73,z,.173,1.493,w);
  h.box('Metal',x+.04,2.483,z,.591,.122,w);
  h.box('Metal',x-.014,1.232,z-1.386,.53,.511,.752);
}

function eyeKey(b,x,y,z,l,index){
  const large=index>3;
  b.wallShadow(x+.018,y-l*.52,.246,.096,l+.122,.6);
  const r=large?.043:.032;
  b.pipe(M.metal,'brass',[x,y+r-.007,z-.018],[x,y+r+.022,z+.071],.01,.01,7);
  b.loop(M.metal,'silver',x,y,z,r,r,.012,13,HALF);
  b.pipe(M.metal,'tarnish',[x,y-r,z],[x,y-l+.134,z],.012,.009,7);
  const tint=index%2?'wax':index%3?'honey':'flag';
  b.lathe(M.wood,tint,x,y-l,z,[[0,.002],[.022,.008],[.023,.022],[.018,.042],[.021,.113],
    [.026,.139],[.021,.155],[.014,.166]],10);
  for(const h of [.021,.146,.163])b.drum(M.metal,'inlay',x,y-l+h,z,.023,.006,.024,8);
}
function tools(b){
  for(let j=0;j<8;j++)eyeKey(b,.142+j*.142,2.161,.179,.439+.026*j,j);
  for(let j=0;j<6;j++){
    const x=1.413+.194*j,y=2.12-.017*Math.sin(j);
    const h=.252+.036*j;
    b.wallShadow(x+.016,y-h*.53,.246,.11,h+.16,.595);
    b.pipe(M.metal,'brass',[x,y+.03,.147],[x,y+.03,.249],.009,.011,7);
    b.loop(M.metal,'silver',x,y,.178,.039,.039,.013,13,HALF);
    b.front(M.metal,'silver',x,y-h*.5,.179,.043,h-.015,.021,.018,.003);
    b.front(M.metal,'iron',x,y-h*.5,.166,.021,h-.085,.008,.009,.002);
    b.tube(M.metal,'silver',points(10,t=>[x+.048*Math.cos(-.65+4.44*t),y-h+.055*Math.sin(-.65+4.44*t),.18]),.017,6);
  }
  for(let i=0;i<4;i++){
    const x=-2.297+i*.254;
    b.wallShadow(x+.033,1.714,.246,.143,.714,.542);
    b.pipe(M.wood,i%2?'honey':'seam',[x,1.498,.157],[x+.018,2.096,.157],.029,.018,9);
    b.pipe(M.metal,'soot',[x-.094,2.071,.157],[x+.123,2.071,.157],.032,.051,9);
    b.box(M.metal,'brass',x,1.963,.187,.118,.027,.091);
    b.drum(M.metal,'brass',x,1.526,.157,.031,.039,.033,9);
  }
  for(let k=0;k<3;k++){
    const x=-1.166+k*.351,y=1.858;
    b.wallShadow(x+.022,y-.037,.246,.334,.329,.648,0,1);
    for(let i=0;i<4;i++)b.loop(M.metal,k===1?'inlay':'honey',x,y,.214-i*.015,.121-i*.006,.129-i*.007,.008,18,HALF);
    b.pipe(M.wood,'cedar',[x,y+.117,.144],[x,y+.117,.288],.012,.012,7);
    b.tube(M.paint,'hair',points(14,t=>[x+.118+.018*Math.sin(t*7),y-.443*t,.181-.074*t]),.006,5);
  }
  b.front(M.wood,'seam',-1.57,1.331,.174,1.704,.087,.132,.018,.003);
  for(let j=0;j<9;j++){
    const x=-2.273+j*.172;
    b.pipe(M.metal,'silver',[x,1.261,.093],[x,1.435,.093],.009,.007,6);
    b.drum(M.paint,j%3?'lake':'poppy',x,1.46,.096,.022,.097,.017,8);
  }
  b.front(M.wood,'seam',.648,1.258,.149,.934,.234,.049,.013,.004);
  for(let j=0;j<6;j++){
    const x=.272+j*.15;
    b.front(M.paint,'smoked',x,1.278,.107,.132,.151,.033,.011);
    b.pipe(M.metal,'inlay',[x,1.278,.09],[x,1.278,.068],.012,.011,6);
  }
}
function windingWheel(){
  const b=new Ware();
  for(const r of [.049,.134,.154])b.loop(M.winder,'brass',0,0,0,r,r,.008,24,HALF);
  for(let i=0;i<30;i++){
    const a=TAU*i/30,c=Math.cos(a),s=Math.sin(a);
    b.box(M.winder,'inlay',c*.158,.158*s,0,.021,.013,.028,0,0,a);
    if(i%5===0)b.pipe(M.winder,'inlay',[.034*c,.034*s,0],[.137*c,.137*s,0],.009,.009,6);
  }
  b.pipe(M.winder,'tarnish',[0,0,.02],[0,0,-.018],.037,.031,14);
  b.pipe(M.winder,'silver',[.118,0,0],[.118,0,-.053],.009,.009,6);
  return b;
}
function wire(b,x,y,z,ink){
  for(const h of [.014,.169])b.drum(M.wood,'cedar',x,y+h,z,.089,.024,.089,14);
  b.drum(M.metal,ink,x,y+.087,z,.061,.132,.061,13);
  b.drum(M.metal,'pupil',x,y+.184,z,.021,.008,.021,8);
  b.tube(M.metal,ink,points(81,t=>[x+.062*Math.sin(t*TAU*8),y+.029+.124*t,z+.062*Math.cos(t*TAU*8)]),.0056,4);
  b.shadow(x,y,z,.203,.202,.76);
}

export function workshop(room){
  const {x,z,w,d,height:y}=BENCH;
  const b=new Ware();
  b.shadow(0,FLOOR,0,w+.106,d+.383,.52,0,.049);
  b.slab(M.wood,'hide',0,y-.082,0,w,.099,d,.077,.018);
  b.slab(M.wood,'cedar',0,y-.025,0,w,.05,d,.066,.009);
  for(const s of BOTH){
    const dx=s*2.107;
    b.slab(M.paint,'smoked',dx,.436,.017,1.071,.863,.733,.055,.011);
    for(let i=0;i<5;i++){
      const h=.133+i*.158;
      b.front(M.paint,'lake',dx,h,-.354,1.011,.139,.052,.014,.005);
      pull(b,dx,h,-.38,.228,'inlay');
      b.front(M.metal,'bronze',dx+.331,h,-.381,.164,.071,.013,.009,.003);
      b.box(M.linen,'tag',dx+.331,h,-.391,.131,.048,.004);
      for(let j=0;j<4;j++)b.box(M.paint,'hair',dx+.281+j*.025,h,-.394,.009,.006,.003);
    }
  }
  b.front(M.wood,'hide',0,1.74,.348,w,1.529,.119,.068);
  b.front(M.peg,'smoked',0,1.741,.272,w-.198,1.393,.049,.055);
  b.slab(M.paint,'lake',0,2.496,.039,w,.084,.683,.064,.012);
  b.slab(M.light,'tag',0,2.447,-.057,w-.286,.027,.217,.073);
  b.front(M.wood,'hide',0,2.927,.207,1.858,.799,.08,.079);
  plaque(b,ART.tools,0,2.927,.158,1.769,.724);
  tools(b);

  // Bench vise, winding spindle with a toothed wheel and adjustable tension.
  const gearX=1.379,gearY=1.251;
  b.slab(M.paint,'smoked',gearX,1.013,-.042,.679,.057,.514,.058);
  b.shadow(gearX,y,-.023,.777,.542,.68);
  for(const t of BOTH){
    b.front(M.paint,'lake',gearX,1.169,t*.146,.15,.356,.049,.046);
    b.drum(M.metal,'brass',gearX-.231*t,1.074,-.081,.044,.102,.038,8);
  }
  b.pipe(M.metal,'silver',[gearX,gearY,-.288],[gearX,gearY,.182],.027,.027,12);
  b.pipe(M.metal,'honey',[gearX,gearY,-.101],[gearX,gearY,.097],.092,.092,16);
  b.tube(M.metal,'inlay',points(81,t=>[gearX+.096*Math.sin(t*TAU*8),gearY+.096*Math.cos(t*TAU*8),-.104+.213*t]),.007,4);
  const [gx,gz]=local(x,z,HALF,gearX,-.231);
  room.batch('Winding train',windingWheel(),[[gx,gearY,gz,HALF]]);
  for(const side of BOTH){
    const base=side<0?-1.937:1.966;
    for(let i=0;i<3;i++)wire(b,base+i*.212,y,-.031-.081*(i%2),['inlay','silver','honey'][i]);
  }
  for(const side of BOTH){
    b.tube(M.paint,side<0?'flag':'coal',points(32,t=>[side*(.733+.389*t+.124*Math.cos(t*12)),y+.01+.013*Math.sin(t*TAU)**2,-.084+.17*Math.sin(t*12)]),.005,5);
  }
  // Swivel lamp with a spring-loaded knuckle and a porcelain bulb.
  b.drum(M.metal,'brass',-.606,1.016,.014,.11,.061,.089,15);
  b.shadow(-.606,y,.014,.281,.262,.608,0,1);
  const pivot=[-.747,1.583,.067],head=[-.201,1.73,-.184];
  for(const j of BOTH){
    b.pipe(M.metal,'brass',[-.603,1.044,.014],[-.747+j*.021,1.583,.067],.011,.011,7);
    b.pipe(M.metal,'brass',[-.747,1.583+j*.026,.067],head,.012,.012,7);
  }
  b.oval(M.metal,'tarnish',...pivot,.083,.081,.077);
  b.lathe(M.paint,'lake',...head,[[.039,.013],[.064,-.017],[.089,-.118],[.165,-.189],[.165,-.206]],20);
  b.loop(M.metal,'inlay',head[0],1.527,head[2],.164,.164,.005,20);
  b.oval(M.light,'noon',head[0],1.522,head[2],.301,.074,.301);
  b.slab(M.velvet,'pine',.036,y+.007,-.08,.926,.014,.569,.013);
  b.slab(M.linen,'chalk',.013,y+.019,-.082,.57,.01,.422,.008,.004,-.12);
  b.sheet(M.print+ART.plan,'quartz',1,1,(u,v)=>{
    const [a,c]=local(.013,-.082,-.12,(.5-u)*.561,(v-.5)*.413);
    return [a,y+.0261,c,0,1,0,u,v];
  });
  b.pipe(M.wood,'pollen',[-.358,1.014,-.19],[-.322,1.013,.024],.006,.006,7);
  b.pipe(M.wood,'tag',[-.322,1.013,.024],[-.319,1.012,.045],.006,.0009,7);
  b.loop(M.metal,'inlay',.247,1.019,-.169,.058,.058,.005,16);
  b.pipe(M.wood,'hide',[.29,1.019,-.197],[.396,1.01,-.318],.01,.011,7);
  cup(b,-.771,y,-.234,false,'tag');
  // Swivelling cast-iron vise at the near edge. Its lead screw has a loose
  // sliding handle held by a pair of captive balls.
  const vx=-1.414;
  b.drum(M.metal,'iron',vx,y+.023,-.194,.137,.046,.146,16);
  b.slab(M.paint,'lake',vx,y+.072,-.242,.191,.073,.291,.032);
  for(const end of [-.332,-.174]){
    b.front(M.paint,'smoked',vx,y+.119,end,.229,.151,.053,.02);
    b.front(M.metal,'silver',vx,y+.183,end,.245,.037,.062,.009,.002);
  }
  b.pipe(M.metal,'silver',[vx,y+.083,-.138],[vx,y+.083,-.467],.018,.019,9);
  b.pipe(M.metal,'inlay',[vx,y+.083,-.427],[vx,y+.083,-.478],.03,.032,8);
  b.pipe(M.metal,'silver',[vx-.092,y-.044,-.456],[vx+.051,y+.157,-.456],.008,.008,7);
  for(const [dx,up] of [[-.092,-.044],[.051,.157]])b.oval(M.metal,'brass',vx+dx,y+up,-.456,.027,.027,.027);
  b.shadow(vx,y,-.234,.381,.429,.72);
  room.b.place(b,x,0,z,HALF);
}
