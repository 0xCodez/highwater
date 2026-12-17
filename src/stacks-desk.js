import {TAU} from './field.js';
import {Bench,M,SIDES} from './stacks-joinery.js';
import {PRINT} from './stacks-print.js';
import {deskLight,fieldGuide,pen,glasses,stems} from './stacks-furniture.js';
import {folio} from './stacks-bindery.js';

const LEVEL=.668,WRITING_SURFACE=1.478;
const CLOCK={height:4.233,z:6.235,phase:9*3600+17*60+31,swing:2.18};

// The shallow stairs, desk carcass and planters in the bank are solids.
// These veneers stop on the original nosings. The handset's foot is 1 mm
// above the slab and its full travel to the ear stays free on the west side.
function dais(g) {
  for(let j=0;j<4;j++) {
    const z=3.187+j*.347,y=(j+1)*.167;
    g.box('pavement',0,y-.083,z-.003,5.484,.167,.014,M.stone);
    g.box('tag',0,y+.002,z+.173,5.491,.003,.345,M.stone);
    g.box('bronze',0,y-.009,z-.012,5.494,.025,.028,M.gilt);
    g.box('flag',0,y+.006,z+.169,2.458,.006,.346,M.wool);
    g.box('signal',0,y-.084,z-.019,2.458,.167,.006,M.wool);
    for(const side of SIDES)for(const margin of [1.094,1.163]) {
      g.box('flax',margin*side,y+.01,z+.169,.021,.002,.346,M.wool);
      g.box('inlay',margin*side,y-.084,z-.024,.021,.167,.002,M.wool);
    }
    g.rod('brass',[-1.27,y-.139,z-.031],[1.27,y-.139,z-.031],.012);
  }
  g.box('cork',0,LEVEL+.001,5.559,5.469,.004,2.021,M.stone);
  g.box('flag',0,LEVEL+.006,4.947,2.458,.005,.746,M.wool);
  for(const s of SIDES) {
    g.lathe('lake',s*2.335,LEVEL,5.766,[[.303,.001],[.31,.049],[.335,.096],
      [.359,.326],[.403,.513],[.423,.658],[.43,.702],[.405,.74],[.001,.727]],M.porcelain,24);
    for(const [h,r] of [[.056,.316],[.523,.405],[.661,.431],[.718,.43]])g.ring('brass',s*2.335,h+LEVEL,5.766,r,.013);
    for(let j=0;j<24;j++) {
      const a=j*2.4,h=.63+.34*Math.sin(j*13.53),spread=.38+.234*Math.sin(j*5.372);
      g.patch(['pine','patina','larch','willow'][j%4],M.linen,4,8,(u,v)=>{
        const w=(u-.5)*.225*Math.sin(v*Math.PI)**.66,r=.073+v*v*spread;
        return [s*2.335+Math.cos(a)*r-Math.sin(a)*w,1.397+h*v+.363*Math.sin(v*Math.PI)-.092*v*v+Math.abs(w)*.38,
          5.766+Math.sin(a)*r+Math.cos(a)*w,.66+.26*v+.24*Math.abs(Math.cos(u*TAU))];
      });
    }
  }
}
function counter(g) {
  g.at(0,LEVEL,5.72,Math.PI,()=>{
    g.board('hide',0,.377,0,3.752,.733,.985,.135,M.wood,8);
    g.board('hair',0,.033,0,3.872,.065,1.053,.153);
    for(const [key,y,h,w,d] of [['bronze',.083,.036,3.83,1.037],['mill',.136,.069,3.828,1.028],
      ['bronze',.662,.037,3.801,1.05],['inlay',.716,.074,3.929,1.146],['hair',.769,.017,3.951,1.142]])
      g.board(key,0,y,0,w,h,d,.103,key==='hair'||key==='mill'?M.wood:M.gilt);
    for(let i=-2;i<=2;i++){
      const x=i*.718;
      g.box('seam',x,.414,.494,.576,.412,.023);
      g.box('smoked',x,.414,.513,.541,.368,.018,M.enamel);
      for(const s of SIDES){
        g.box('inlay',x+s*.255,.414,.524,.008,.338,.009,M.gilt);
        g.box('inlay',x,.414+s*.165,.524,.518,.008,.009,M.gilt);
      }
      if(i!==0) {
        for(let k=0;k<6;k++) {
          const a=TAU*k/6;
          g.tube('brass',12,t=>{
            const r=.061*(1-Math.cos(t*TAU)),w=.022*Math.sin(t*TAU);
            return [x+1.23*(r*Math.cos(a)+w*Math.sin(a)),.414+r*Math.sin(a)-w*Math.cos(a),.535];
          },.005,M.gilt,4);
        }
        g.bead('inlay',x,.414,.541,.023,.023,.016);
      }
    }
    for(let j=0;j<6;j++){
      const x=(j-2.5)*.718;
      g.lathe('bronze',x,.133,.5,[[.064,0],[.069,.042],[.046,.071],[.047,.103],[.055,.123],[.04,.155],
        [.04,.429],[.063,.47],[.049,.493],[.068,.518],[.069,.54]],M.gilt,11);
      for(let k=-2;k<=2;k++)g.rod('inlay',[x+.016*k,.28,.538],[x+.016*k,.571,.538],.004);
    }
    g.box('bronze',0,.414,.54,1.084,.231,.045,M.gilt);
    g.label(PRINT.title(1),0,.414,.565,1.066,.207);
  });
}
function readingTable(g) {
  g.at(0,0,-.277,0,()=>{
    g.lathe('hide',0,0,0,[[.5,.024],[.524,.057],[.488,.083],[.439,.092],[.374,.221],
      [.349,.38],[.53,.411],[1.02,.429],[1.084,.438],[1.093,.482],[1.089,.509]],M.wood,54);
    g.lathe('hair',0,0,0,[[1.071,.498],[1.098,.514],[1.082,.541],[.948,.541],[.941,.535],[.001,.535]],M.wood,64);
    for(const [r,h] of [[.516,.069],[1.083,.455],[1.096,.489],[1.089,.533],[.972,.541]])g.ring('brass',0,h,0,r,.0065,M.gilt,60);
    g.lathe('pine',0,0,0,[[.94,.539],[.0001,.539]],M.hide,60);
    for(const r of [.91,.895])g.ring('inlay',0,.541,0,r,.0026,M.gilt,54);
    g.at(0,.54,0,Math.PI,()=>{
      g.at(-.071,0,.106,.113,()=>{
        g.top(PRINT.map,0,.002,0,1.071,.808);
      });
      fieldGuide(g,.074,.003,.263,-.109,1.22);
      deskLight(g,.55,.001,-.241,.183,1.025);
      folio(g,'flag',-.461,0,-.264,.407,.299,.079,.128);
      folio(g,'smoked',-.436,.08,-.227,.353,.253,.071,.331,true);
      glasses(g,-.467,.003,.272,-.418,1.26);
      pen(g,.453,.003,.246,.936,1.42);
      g.at(.063,.003,-.316,.12,()=>g.top(PRINT.ticket,0,.001,0,.258,.093));
    });
  });
}

function catalogue(group,material,g) {
  g.at(0,0,6.652,Math.PI,()=>{
    g.box('hide',0,2.083,0,5.304,2.846,.123);
    for(let row=0;row<3;row++) {
      for(const [key,y,h,d] of [['hair',0,.09,.268],['brass',.069,.024,.284],['mill',.106,.054,.293]])
        g.box(key,0,1.519+row*.88+y,.081,5.117,h,d,key==='brass'?M.gilt:M.wood);
    }
    for(const side of SIDES)for(const offset of [.983,2.387]){
      const x=side*offset;
      g.box('hair',x,2.215,.146,.183,3.06,.24);
      g.box('mill',x,2.228,.246,.128,3.062,.076);
      for(const s of SIDES)g.rod('brass',[x+s*.058,1.341,.297],[x+s*.058,3.614,.294],.013);
      g.box('honey',x,3.622,.192,.249,.131,.241);
      g.bead('inlay',x,3.738,.202,.082,.115,.082);
    }
    g.box('hair',0,3.079,.159,1.98,2.459,.273);
    g.box('seam',0,3.079,.282,1.839,2.459,.064);
    g.box('hair',0,2.284,.326,1.762,.775,.034);
    g.box('pupil',0,2.284,.348,.701,.728,.025,M.enamel);
    for(const side of SIDES) {
      const x=.601*side;
      g.box('bronze',x,2.284,.352,.423,.688,.021,M.gilt);
      g.box('lake',x,2.284,.375,.396,.652,.031,M.enamel);
      for(let i=-3;i<=3;i++)g.rod('bronze',[x+i*.049,1.993,.395],[x+i*.049,2.586,.395],.01);
      g.hoop('inlay',x,2.274,.409,.137,.226,.009);
      g.bead('bronze',x,2.274,.412,.054,.085,.023);
    }
    g.box('brass',0,2.912,.351,2.156,.461,.121,M.gilt);
    g.label(PRINT.title(0),0,2.912,.414,2.116,.402);
    for(const s of SIDES) {
      const x=s*1.689;
      g.box('brass',x,3.467,.26,1.079,.214,.098,M.gilt);
      g.label(PRINT.title(s<0?5:6),x,3.467,.312,1.053,.19);
      g.rod('inlay',[s*.911,1.542,.329],[s*.911,4.299,.33],.034);
    }
    for(const [r,finish,z,diam] of [[.968,'hair',.192,.136],[.931,'bronze',.253,.091],
      [.861,'mill',.317,.088],[.783,'inlay',.355,.062],[.729,'hair',.373,.024]]) {
      const kind=finish==='bronze'||finish==='inlay'?M.gilt:M.wood;
      g.hoop(finish,0,CLOCK.height,z,r,r,diam,kind,64);
    }
    g.disk(PRINT.dial,0,CLOCK.height,.4,.723);
    g.bead('inlay',0,CLOCK.height,.47,.063,.063,.044);
    g.bead('inlay',0,5.316,.237,.112,.158,.112);
    g.tube('brass',18,t=>[(t-.5)*4.496,3.741+1.336*Math.sin(t*Math.PI)**2,.18],.037);
  });
  const drawer=new Bench(3.67),slots=[];
  drawer.box('hair',0,0,-.042,.293,.169,.139);
  drawer.box('seam',0,0,.021,.281,.155,.042);
  drawer.box('brass',0,.025,.047,.169,.068,.015,M.gilt);
  drawer.box('twine',0,.026,.055,.129,.047,.003,M.paper);
  drawer.tube('bronze',6,t=>[(t-.5)*.118,-.028-.016*Math.sin(t*Math.PI),.045+.047*Math.sin(t*Math.PI)],.007,M.gilt,5);
  for(const s of SIDES)drawer.box('inlay',s*.061,-.028,.047,.018,.018,.011,M.gilt);
  for(let row=0;row<8;row++)for(let col=0;col<16;col++){
    if(row>0&&col>=5&&col<11)continue;
    const ajar=(col===12&&row===6)||(col===4&&row===2);
    const pose=[(col-7.5)*.296,1.746+row*.176+(row>3?.17:0),6.45-(ajar?.079:0),Math.PI];
    slots.push(pose);
    g.at(...pose,()=>g.label(PRINT.slip((row*5+col)%6),0,.026,.058,.124,.033));
  }
  drawer.build(group,material,'Index · brass label pulls',slots);
  const hands=[.36,.526,.594].map((length,i)=>{
    const g=new Bench(),shade=i===2?'flag':'hair',r=[.027,.018,.006][i];
    g.rod(shade,[0,-.113,0],[0,length,0],r,M.wood);
    if(i<2)g.hoop(shade,0,length-.063,0,r*1.63,r*2.19,.009,M.wood,11);
    else g.bead('signal',0,-.14,0,.037,.037,.009,M.wood);
    const mesh=g.build(group,material,'Library clock '+i);
    mesh.userData.sweep=length+.15;
    mesh.position.set(0,CLOCK.height,CLOCK.z-.009*i);return mesh;
  });
  const bob=new Bench();
  for(const side of SIDES)bob.rod('inlay',[side*.019,0,0],[side*.019,-.482,0],.008);
  bob.bead('bronze',0,-.523,0,.146,.146,.043,M.gilt,22,11);
  bob.hoop('inlay',0,-.523,-.024,.13,.13,.011);
  bob.bead('inlay',0,-.523,-.043,.039,.039,.009);
  const movement=bob.build(group,material,'Clock · pendulum');
  movement.position.set(0,2.694,6.261);movement.userData.sweep=.188;
  return t=>{
    movement.rotation.z=.239*Math.sin(TAU*t/CLOCK.swing);
    const seconds=CLOCK.phase+t;
    hands[0].rotation.z=TAU*seconds/43200;hands[1].rotation.z=TAU*seconds/3600;
    hands[2].rotation.z=TAU*Math.floor(seconds)/60;
  };
}
function writing(g) {
  // Fine stamped border on the survey's original leather telephone pad.
  // Leave the plug, flex and both switch plungers entirely unobstructed.
  g.at(-.8161,1.4848,5.4633,.074,()=>{
    for(const side of SIDES)for(const inset of [.009,.014]) {
      const width=.2173-inset,depth=.1324-inset;
      g.rod('bronze',[-width,0,side*depth],[width,0,side*depth],.00083,M.gilt,4);
      g.rod('bronze',[side*width,0,-depth],[side*width,0,depth],.00083,M.gilt,4);
    }
    for(const sx of SIDES)for(const sz of SIDES) {
      const x=sx*.182,z=sz*.097;
      g.ring('inlay',x,.0002,z,.009,.001,M.gilt,12);
      g.face('brass',M.gilt,[x-.018,0,z],[x,0,z+.006],[x+.018,0,z],[x,0,z-.006]);
    }
  });
  g.at(0,WRITING_SURFACE,5.703,Math.PI,()=>{
    for(const s of SIDES)deskLight(g,s*1.342,0,.147,s*.29,.945);
    stems(g,-1.645,.002,-.196);
    folio(g,'seam',1.018,0,-.173,.317,.244,.061,-.098);
    folio(g,'signal',1.011,.062,-.168,.289,.206,.058,.087,true);
    folio(g,'lake',-.989,0,-.175,.298,.249,.079,.178);
    g.board('pine',-.04,.004,.062,.929,.008,.776,.036,M.hide);
    fieldGuide(g,-.028,.009,.119,-.059,1.13);
    glasses(g,.077,.012,-.162,.178,1.15);
    pen(g,.347,.013,.184,-1.305,1.27);
    g.at(-.671,.003,.198,-.083,()=>{
      g.box('tag',0,.014,0,.328,.031,.235,M.paper);
      g.top(PRINT.ticket,0,.031,0,.292,.11);
      g.rod('signal',[-.144,.033,.102],[.142,.033,.102],.003,M.wool);
    });
    g.lathe('bronze',-.977,0,.232,[[.103,.002],[.103,.023],[.091,.036],[.083,.057],
      [.072,.089],[.05,.111],[.013,.118],[.012,.151],[.021,.153],[.02,.163],[.001,.164]],M.gilt,27);
    g.ring('hair',-.977,.036,.232,.095,.009,M.enamel,21);
  });
}

export function circulation(group,material) {
  const daisFinish=new Bench(6.71),papers=new Bench(4.37);
  dais(daisFinish);counter(daisFinish);readingTable(daisFinish);
  const update=catalogue(group,material,daisFinish);
  daisFinish.build(group,material,'Meridian · gold desk and field table');
  writing(papers);
  papers.build(group,material,'Lending ledger, bell and lamps');
  return update;
}
