// Fitted dress forms are cut from the same hip, waist and shoulder stations.
// The top layer has its own bias, fold pitch, scalloped hem and rolled edges.
import {Bench,V,part,line,sides,silk,fabric,finish as m,FIGURED} from './atelier-craft.js';
import {FORMS,RAILS} from './atelier-layout.js';
import {TAU,mix,clamp,mulberry32} from './field.js';

const rose=silk('flag',1.23),plum=silk('jewel',.73),pearl=silk('quartz'),oyster=silk('flax');
const ocean=silk('lake',1.35),turquoise=silk('inlet',1.12);
const muslin=fabric('tag',.82),stitch=fabric('seam');
const brocade=key=>part(key,.38,.047,FIGURED,1.06);
const styles=[
  {outer:rose,panel:brocade('flag'),lining:plum,sash:oyster,seam:m.gold},
  {outer:pearl,panel:brocade('lake'),lining:turquoise,sash:ocean,seam:m.gilt},
  {outer:silk('lilac'),panel:brocade('jewel'),lining:plum,sash:oyster,seam:m.gilt}
];

function mannequin(form) {
  form.turn(m.ebony,V(),'y',[[.002,.018],[.34,.018],[.361,.038],[.361,.062],
    [.33,.074],[.201,.078],[.124,.115],[.089,.155],[.035,.208],[.03,.878]],28);
  form.hoop(m.gold,V(0,.064,0),'y',.345,.009,28,5);
  form.turn(m.gold,V(),'y',[[.095,.139],[.094,.166],[.066,.184],[.046,.215],[.039,.764]],14);
  // Linen torso, turned walnut neck and brass ball finial.
  const torso=[[.746,.159,.127],[.889,.188,.135],[1.014,.143,.107],[1.095,.123,.101],
    [1.19,.136,.113],[1.283,.173,.132],[1.367,.181,.137],[1.428,.178,.112],
    [1.474,.209,.101],[1.511,.177,.093],[1.532,.092,.078],[1.557,.066,.065],[1.642,.063,.064]];
  const shape=(a,level)=>{
    const [y,w,d]=torso[level];
    return V(w*Math.sin(a),y,d*Math.cos(a));
  };
  form.sheet(muslin,32,torso.length-1,(u,v,i,j)=>shape(u*TAU,j),
    (u,v)=>.76+.19*Math.cos(TAU*u)**2+.13*v);
  for(const theta of [0,Math.PI,.79,-.79]){
    const seam=torso.map((_,j)=>shape(theta,j));
    form.tube(stitch,seam,.0017,4);
  }
  for(const side of sides) {
    form.disc(m.walnut,V(side*.185,1.427,0),'x',.073,.024,14);
    form.disc(m.brass,V(side*.202,1.427,0),'x',.035,.016,11);
  }
  form.turn(m.walnut,V(),'y',[[.068,1.584],[.071,1.605],[.073,1.645],
    [.082,1.654],[.081,1.674],[.042,1.688],[.029,1.714],[0,1.719]],22);
  for(const y of [1.599,1.65])form.hoop(m.gilt,V(0,y,0),'y',.074,.006,19,5);
  form.oval(m.gold,V(0,1.741,0),.041,.046,.041,14);
}

// One continuous cut over the bust. Neckline dips over the centre seam,
// then follows the raised side of the second, asymmetric evening gown.
function corsage(form,spec,style) {
  const {outer,panel,lining,seam}=spec;
  const bodice=(u,v)=>{
    const angle=TAU*u;
    const x=Math.sin(angle),z=Math.cos(angle);
    const neck=(style===1?.041*x:.047*Math.sin(3*angle)**2)-.087*Math.max(z,0)**8;
    const y=1.061+v*(.36+neck);
    const chest=clamp((y-1.091)/.247);
    const hip=.14+.053*chest**1.5;
    const pleat=.006*Math.cos(17*angle+v*1.6);
    const bust=.03*Math.exp(-(((y-1.323)/.092)**2))*Math.max(0,z);
    return V((hip+pleat)*x,y,(.118+.032*chest+pleat)*z+bust);
  };
  form.sheet(outer,64,9,bodice,(u,v)=>.79+.25*v+.085*Math.cos(34*Math.PI*u+v*1.6));
  for(const sign of sides) {
    form.sheet(panel,8,7,(u,v)=>{
      const p=bodice(sign*(.022+.079*u+.012*v),v);
      return p.add(V(.003*sign,.001,.002));
    });
    for(const edge of [.023,.104]){
      form.tube(seam,line(10,v=>bodice(sign*(edge+.012*v),v)),.0034,5);
    }
    const collar=(u,v)=>{
      const a=sign*(.008+u*.444);
      const shoulder=Math.sin(Math.PI*u)**1.65;
      const p=bodice(a,1.);
      p.y+=.034*v+shoulder*(style===1?.099*sign:.028);
      p.x+=sign*(.009+.075*shoulder)*v;
      p.z+=.029*Math.cos(a*TAU)*v;
      return p;
    };
    form.sheet(lining,32,3,collar,(u,v)=>.68+.43*v);
    form.tube(seam,line(32,u=>collar(u,1)),.006,5);
  }
  form.tube(m.cord,line(64,u=>bodice(u,1)),.0055,5);
  // Necklace, pendant and a loop of seed pearls on the neckline.
  const necklace=u=>V(.119*Math.sin(TAU*u),1.534-.104*Math.max(0,Math.cos(TAU*u))**3,
    .139*Math.cos(TAU*u));
  form.tube(m.gold,line(32,necklace),.0038,4);
  for(let i=0;i<30;i++){
    const p=necklace(i/30);
    form.oval(m.enamel,p,.008,.008,.008,5);
  }
  form.oval(m.gold,V(0,1.403,.153),.019,.033,.008,8);
  form.oval(lining,V(0,1.404,.161),.012,.023,.006,8);
}

function skirt(form,spec,style) {
  const {outer,panel,lining,sash,seam}=spec;
  const full=style===0,tailored=style===2;
  const drops=full?18:tailored?12:15;
  const width=full?.397:tailored?.168:.318;
  const cut=(u,v,extra=0)=>{
    const angle=u*TAU,x=Math.sin(angle),z=Math.cos(angle);
    const fold=angle*drops+.62*v+.49*Math.sin(angle*4+v*2.4);
    const flute=(.046*Math.cos(fold)+.012*Math.cos(2*fold))*(.149+.851*v);
    const bustle=.025*Math.sin(Math.PI*v);
    const amp=full?.78:1.28;
    const r=.147+width*v**amp+flute+bustle+extra;
    const hem=.989-.045*Math.cos(angle)-.018*Math.cos(6*angle+v);
    return V(x*r,1.095-v*hem,z*(r*.885-.005)-.048*v*v);
  };
  const steps=full?126:100;
  form.sheet(outer,steps,15,(u,v)=>cut(u,v),(u,v)=>.78+.25*Math.cos(TAU*drops*u+.63*v)+.12*v);
  // Alternating embroidered gores follow the pleats all the way to the hem.
  for(const sign of sides) {
    const flare=(u,v)=>{
      const a=sign*(.022+.14*v+u*(.19+.11*v));
      const y=v*(.92+.058*Math.sin(3*Math.PI*u));
      return cut(a,y,.025+.029*Math.sin(u*Math.PI)+.041*v);
    };
    form.sheet(panel,48,18,flare,(u,v)=>.79+.21*Math.sin(Math.PI*u)+.08*v);
    for(const edge of [0,1])form.tube(seam,line(18,v=>flare(edge,v)),.0055,5);
    form.tube(seam,line(48,u=>flare(u,1)),.006,4);
    const valance=(u,v)=>{
      const a=sign*(.008+.488*u);
      const level=.118+.354*Math.sin(2*Math.PI*u)**2+.157*u;
      return cut(a,(.061+level*v),.036+.038*v+.036*Math.sin(Math.PI*u));
    };
    if(!tailored) {
      form.sheet(lining,60,9,valance,(u,v)=>.51+.53*v+.14*Math.sin(34*Math.PI*u));
      form.tube(seam,line(60,u=>valance(u,1)),.008,5);
      for(let j=1;j<18;j++) {
        const p=valance(j/18,1);
        form.oval(m.enamel,p,.008,.009,.008,5);
      }
    }
    const sashEnd=(u,v)=>cut(sign*(.024+.029*(u-.5)+.027*v),v*(.495+sign*.061),
      .025+.017*Math.sin(v*Math.PI));
    form.sheet(sash,4,14,sashEnd);
    form.tube(m.cord,line(14,v=>sashEnd(1,v)),.003,4);
    // Embroidered climbing stems are sewn through the outer layer only.
    for(let j=0;j<8;j++) {
      const top=tailored?.115+.101*j:.412+.074*j;
      const p=flare(.192+.058*Math.sin(top*16),top);
      const q=flare(.226+.058*Math.sin(top*16),top+.038);
      form.pipe(seam,p,q,.0037,4,.0022);
      form.oval(j%2?m.gold:m.ivory,q,.008,.01,.008,5);
    }
  }
  for(const v of [.919,.967,.999])form.tube(v===.919?sash:seam,line(steps,u=>cut(u,v,.003)),v===.999?.01:.005,4);
  form.sheet(sash,48,4,(u,v)=>V(.166*Math.sin(u*TAU),1.038+.09*v,.15*Math.cos(u*TAU)),
    (u,v)=>.7+.34*Math.sin(v*Math.PI));
  form.oval(m.gold,V(0,1.071,.156),.057,.044,.021,12);
  form.oval(lining,V(0,1.071,.178),.037,.026,.013,9);
}

function plume(form,spec,style) {
  // Rolled organza petals, built as curved leaves with a stitched midrib.
  const sign=style===0?-1:1;
  const count=style===2?5:9;
  for(let i=0;i<count;i++) {
    const arm=(i/(count-1)-.5)*1.93+.61;
    const size=(style===2?.199:.371)*(.835+.18*Math.cos(arm*2));
    const petal=(u,v)=>{
      const rib=(u-.5)*.123*Math.sin(Math.PI*v)**.72;
      const bow=.035*Math.cos(Math.PI*u*2)*Math.sin(Math.PI*v);
      return V(sign*(.188+Math.sin(arm)*v*size+Math.cos(arm)*rib),
        1.414+Math.cos(arm)*v*size-Math.sin(arm)*rib,-.087+.231*i/count-.093*v+bow);
    };
    form.sheet(i%2?spec.outer:spec.lining,4,9,petal,(u,v)=>.41+.71*v);
    form.tube(spec.seam,line(9,v=>petal(.5,v)),.0027,4);
    form.tube(spec.seam,line(9,v=>petal(0,v)),.002,4);
  }
  for(let i=0;i<17;i++){
    const theta=i*2.4;
    const r=.062*Math.sqrt(i/17);
    form.oval(i%2?m.gold:spec.sash,V(sign*.204+r*Math.sin(theta),1.426+r*Math.cos(theta),
      .118+.013*Math.cos(theta*1.5)),.018,.019,.021,6);
  }
}

function gown(spec,style) {
  const form=new Bench();
  mannequin(form);
  corsage(form,spec,style);
  skirt(form,spec,style);
  plume(form,spec,style);
  return form;
}

function rail() {
  const rack=new Bench(false);
  const frame=[V(-1.284,.132,0),V(-1.284,1.738,0),V(-1.273,1.804,0),V(-1.24,1.861,0),
    V(-1.178,1.888,0),V(1.178,1.888,0),V(1.24,1.861,0),V(1.273,1.804,0),
    V(1.284,1.738,0),V(1.284,.132,0)];
  rack.tube(m.gold,frame,.027,8);
  for(const side of sides) {
    const x=side*1.284;
    rack.tube(m.iron,[V(x,.095,-.329),V(x,.149,-.239),V(x,.149,.239),V(x,.095,.329)],.032,8);
    rack.pipe(m.steel,V(-1.28,.151,side*.197),V(1.28,.151,side*.197),.012,6);
    rack.turn(m.iron,V(x,0,0),'y',[[.052,.119],[.058,.18],[.035,.236],[.034,.711],[.049,.728],[.043,.756]],12);
    for(const y of [.174,.719,1.673])rack.disc(m.gold,V(x,y,0),'y',.046,.042,10);
    for(const end of sides) {
      const p=V(x,.068,end*.307);
      rack.disc(m.rubber,p,'x',.064,.039,11);
      rack.disc(m.brass,p,'x',.039,.049,10);
      rack.disc(m.black,p,'x',.013,.055,7);
    }
    rack.hoop(m.brass,V(side*1.135,1.887,0),'x',.039,.012,10,4);
  }
  return rack;
}

function hanging(style,cloth,trim) {
  const garment=new Bench(false);
  const long=style%2===0;
  const shoulder=1.644,drop=long?1.166:.789;
  // Bellows fold along the side seams; the lapels have a separate facing.
  const cut=(u,v)=>{
    const a=TAU*u;
    const shoulderLine=Math.abs(Math.sin(a));
    const width=.141+.088*Math.exp(-(((v-.095)/.117)**2))+(long?.105:.068)*v*v;
    const collar=clamp(v/.072);
    const ruffle=.011*Math.cos(9*a+2*v)*(.79+v);
    const dropAtShoulder=.009*Math.max(0.,shoulderLine)*(1-v);
    return V((mix(.073,width,collar)+ruffle)*Math.sin(a),
      shoulder+.091-drop*v-dropAtShoulder+.022*v*Math.sin(4*a)-.016*Math.cos(a)*(1-collar),
      (.054+ruffle)*Math.cos(a)+.013*Math.sin(v*4));
  };
  garment.sheet(cloth,22,11,cut,(u,v)=>.75+.18*Math.sin(16*Math.PI*u)+.17*v);
  garment.tube(trim,line(22,u=>cut(u,.979)),.005,4);
  garment.sheet(trim,22,2,(u,v)=>{
    const neck=cut(u,.015*v);
    neck.y+=.021*(1-v);
    return neck;
  });
  garment.tube(trim,line(10,v=>cut(.5,v)),.0021,4);
  garment.tube(m.cord,line(12,u=>cut(u*.48+.26,.159-.039*Math.cos(TAU*u))),.002,4);
  garment.tube(m.brass,line(12,t=>V(.041*Math.cos(t*4.72),1.895+.045*Math.sin(t*4.72),0)),.006,4);
  garment.pipe(m.gold,V(0,1.853,0),V(0,1.753,0),.006,5);
  for(const side of sides) {
    garment.pipe(m.rail,V(0,1.766,0),V(side*.236,1.621,0),.018,5,.023);
    const sleeve=line(6,t=>V(side*(.184+.084*t+.023*Math.sin(Math.PI*t)),1.596-.564*t,.043*t*t));
    garment.tube(cloth,sleeve,[.063,.069,.056,.054,.048,.04,.039],7);
    garment.pipe(trim,sleeve[5],sleeve[6],.043,7,.041);
    garment.sheet(trim,3,6,(u,v)=>V(side*((.101+.059*u)*(1-v)+.012*v),
      1.705-v*.392-.091*u*(1-v),.077+.021*Math.sin(v*Math.PI)+.004*u));
    garment.pipe(trim,V(side*.101,1.706,0),V(side*.093,1.693,.084),.014,6);
    garment.pipe(trim,V(0,1.32,.085),V(side*.103,1.69,.092),.003,4);
  }
  for(let i=0;i<4;i++) {
    const pos=cut(0,(.451+i*.092)/drop);
    pos.z+=.007;
    garment.oval(m.gold,pos,.008,.008,.006,5);
  }
  if(long)garment.sheet(trim,22,1,(u,v)=>{
    const p=cut(u,.414+v*.046);p.x*=1.04;p.z*=1.14;
    return p;
  });
  return garment;
}

export function* textiles(room) {
  const random=mulberry32(334012);
  const palette=[
    [ocean,oyster],[rose,pearl],[fabric('cornflower'),m.cord],[silk('pollen'),plum],
    [fabric('thistle'),pearl],[silk('jewel'),m.cord],[fabric('quartz'),ocean],
    [silk('patina'),oyster]
  ];
  const poses=palette.map(()=>[]);
  for(const [rack,[x,y,z,angle]] of RAILS.entries()) {
    for(let i=0;i<8;i++) {
      const shift=(i-3.5)*.311;
      const yaw=angle+(rack%2?1:-1)*(1.357+.083*random());
      poses[(i*3+2*rack)%palette.length].push([x,y,z-Math.sin(angle)*shift,yaw]);
    }
  }
  room.add('Gilded rolling rails',rail(),RAILS);
  palette.forEach(([cloth,trim],i)=>room.add('Costume rail '+i,hanging(i,cloth,trim),poses[i]));
  yield;
  for(const [i,[x,y,z,yaw]] of FORMS.entries()){
    const mesh=room.add('Silk and brocade '+i,gown(styles[i],i));
    mesh.position.set(x,y,z);mesh.rotation.y=yaw;
    yield;
  }
}
