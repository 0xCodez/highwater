import {Group,Matrix4} from 'three';
import {clamp,DEG,mix,palette,smooth,TAU} from './field.js';
import {BOTH,cutDisplay,path,pivot,printShop,vehicleContact,workshop} from './event-workshop.js';

// The two stations use identical ironwork and controls, but the brass
// indicator is geared to the actual shaft travel at each end of the line.
const SHAFT={head:6.288,parapet:1.281,gate:1.852,rise:4.792,radius:.207};
const gauge=[0,-1.798,2.842],KEY=1.591;
function printing() {
  const print=printShop(1024,512);
  const {pen,mark}=print;
  pen.textAlign='center';pen.textBaseline='middle';
  pen.save();pen.translate(249,253);
  const shade=pen.createRadialGradient(-77,-151,13,0,-183,367);
  shade.addColorStop(0,palette.patina);shade.addColorStop(.56,palette.smoked);shade.addColorStop(1,palette.pupil);
  pen.fillStyle=shade;pen.beginPath();pen.arc(0,0,246,0,TAU);pen.fill();
  for(const r of [236,228,119]) {
    pen.lineWidth=2;
    pen.strokeStyle=r===119?palette.tarnish:palette.inlay;
    pen.beginPath();pen.arc(0,0,r,0,TAU);pen.stroke();
  }
  for(let i=0;i<=30;i++) {
    const angle=(-87+i*5.8)*DEG;
    const a=Math.sin(angle),b=-Math.cos(angle);
    const start=i%5?193:167;
    pen.lineWidth=i%5?2.5:5.5;
    pen.strokeStyle=i%5?palette.twine:palette.noon;
    pen.beginPath();pen.moveTo(start*a,start*b);pen.lineTo(218*a,218*b);pen.stroke();
  }
  pen.fillStyle=palette.quartz;pen.font='bold 58px serif';
  pen.fillText('G',-168,27);pen.fillText('1',168,27);
  pen.fillStyle=palette.inlay;pen.font='bold 38px serif';pen.fillText('H W R',0,-68);
  pen.fillStyle=palette.chalk;pen.font='bold 28px sans-serif';pen.fillText('S T A T I O N',0,69);
  pen.fillText('L I F T',0,158);
  pen.restore();
  mark([0,-1.817,2.842],[.731,0,0],[0,0,.731],[0,0,502,502]);
  const text=(title,y,face,size=42)=>{
    pen.fillStyle=palette[face];pen.font='bold '+size+'px serif';
    pen.fillText(title,768,y,464);
  };
  text('H I G H W A T E R',52,'noon',43);
  text('L A K E   R A I L W A Y',126,'quartz',34);
  text('MAX   8   PERSONS',203,'inlay',39);
  text('P L A T F O R M',287,'noon',55);
  text('S T R E E T',369,'quartz',55);
  text('S T A N D   C L E A R',462,'noon',41);
  mark([0,-1.763,.687],[1.297,0,0],[0,0,.414],[512,9,512,161]);
  mark([0,-1.763,.373],[.896,0,0],[0,0,.116],[512,173,512,64]);
  mark([0,1.761,3.597],[-1.372,0,0],[0,0,.234],[512,414,512,93]);
  for(let i=0;i<2;i++) {
    mark([1.639,KEY,1.112+i*.411],[0,.284,0],[0,0,.054],[512,i?245:329,512,79]);
  }
  return print;
}
function controls(parts) {
  const {panel,cap,hoop,pipe,ball}=parts;
  panel('gold',[1.843,KEY,1.46],[.328,.493,1.134],0,.144,.034,5);
  panel('jade',[1.697,KEY,1.46],[.083,.447,1.081],0,.139,.024,5);
  panel('ink',[1.66,KEY,1.46],[.036,.388,.973],0,.113,.014,4);
  for(let i=0;i<2;i++) {
    const z=1.262+i*.411;
    cap('aged',[1.638,KEY,z],0,.127,.039,18);
    hoop('gold',[1.613,KEY,z],0,.108,.015,24,6);
    cap('steel',[1.606,KEY,z],0,.092,.057,18);
    cap('jade',[1.571,KEY,z],0,.08,.019,18);
    for(const side of BOTH) {
      const reach=side*.043;
      const direction=i?1:-1;
      pipe(i?'lamp':'ice',[1.556,KEY+reach,z-.021*direction],[1.556,KEY,z+.022*direction],.009,6);
    }
  }
  for(const side of BOTH)for(const level of BOTH)cap('gold',[1.633,KEY+side*.143,1.46+level*.412],0,.019,.026,6);
  // Alarm button beneath the brass cover. The manual stop is not a
  // second use command. The player operates the illuminated floor pair.
  cap('gold',[1.634,KEY,1.868],0,.049,.036,11);
  ball('red',[1.608,KEY,1.868],[.026,.04,.04],10,6);
  pipe('steel',[1.855,KEY,.084],[1.855,KEY,.963],.055,7);
  for(let i=0;i<5;i++)cap('aged',[1.855,KEY,.171+.159*i],2,.065,.066,8);
  for(const [size,material,r] of [[.113,'ink',.456],[.111,'brass',.406],[.088,'jade',.374]])
    cap(material,[0,-1.895,2.842],1,r,size,32);
  for(const [z,r] of [[-1.836,.418],[-1.831,.373]])hoop('gold',[0,z,2.842],1,r,.024,32,6);
  for(let i=0;i<8;i++) {
    const a=TAU*(i+.5)/8;
    cap('aged',[.417*Math.cos(a),-1.807,2.842+.417*Math.sin(a)],1,.018,.034,6);
  }
}
function cabin(parts) {
  const {box,panel,pipe,cord,cap,hoop,surface}=parts;
  // A bevelled footplate, woven centre field and inlaid compass rose.
  panel('aged',[0,0,.008],[4.032,3.884,.023],2,.161,.01,4);
  panel('walnut',[0,0,.021],[3.922,3.729,.023],2,.171,.01,4);
  panel('brass',[0,-.047,.033],[3.237,3.254,.014],2,.234,.006,4);
  panel('carpet',[0,-.047,.041],[3.176,3.193,.013],2,.21,.006,4);
  panel('padding',[0,-.047,.048],[2.931,2.926,.012],2,.144,.005,3);
  panel('gold',[0,-.047,.054],[2.839,2.841,.008],2,.139,.003,3);
  panel('fabric',[0,-.047,.059],[2.797,2.798,.009],2,.122,.003,3);
  for(const r of [.124,.687,.796])hoop('gold',[0,0,.066],2,r,.009,36,4);
  for(let i=0;i<16;i++) {
    const angle=i*TAU/16;
    const p=(d,a,z=.067)=>[d*Math.cos(a),d*Math.sin(a),z];
    const end=i%4===0?1.087:i%2?.44:.633;
    for(const sign of BOTH)surface(sign>0?'brass':'ivory',1,1,(u,v)=>{
      const a=angle+.143*sign*(1-u);
      const point=p(mix(.175,end,v),mix(a,angle,v),.067+.008*u*(1-v));
      return [point,[0,0,1],u,v];
    });
  }
  for(let i=0;i<5;i++)pipe('steel',[-1.674,1.707+.054*i,.043],[1.674,1.707+.054*i,.043],.016,5);
  // Tall etched windows keep the sweep of both landscapes visible.
  for(const side of BOTH) {
    const at=(y,z,x=1.893)=>[side*x,y,z];
    for(const end of BOTH) {
      const x=1.966*side,y=1.925*end;
      cap('jade',[x,y,2.349],2,.174,4.671,12);
      for(const z of [.161,.288,1.096,1.211,3.418,3.633,4.442,4.606])
        cap(z===3.418?'steel':'brass',[x,y,z],2,.19,.076,12);
      for(let i=0;i<6;i++) {
        const theta=i*TAU/6;
        const p=z=>[x+.176*Math.cos(theta),y+.176*Math.sin(theta),z];
        pipe('gold',p(1.184),p(3.427),.014,6);
      }
      // Polished vertical light tube and a small wrought corner brace.
      const stem=height=>[side*1.829,end*1.78,height];
      pipe('aged',stem(1.275),stem(3.376),.045);
      pipe('sun',stem(1.397),stem(3.296),.042,9);
      for(const z of [1.335,3.33])cap('gold',stem(z),2,.073,.119,9);
      cord('brass',path(12,t=>at(end*(1.868-.534*(1-Math.cos(t*Math.PI*.5))),3.122+.536*Math.sin(t*Math.PI*.5))),.033,6);
    }
    surface('pane',2,2,(u,v)=>[at((u-.5)*3.733,.834+v*2.763,1.977),[side,0,0],u*1.93,v*2.81]);
    for(const y of [-1.177,0,1.177]) {
      panel('aged',at(y,.449,1.961),[.088,1.116,.639],0,.118,.031);
      panel('walnut',at(y,.449,1.907),[.064,1.05,.572],0,.086,.019);
      panel('jade',at(y,.449,1.868),[.031,.946,.488],0,.086,.012);
      for(const j of BOTH)for(const k of BOTH)cap('gold',at(y+.397*j,.448+k*.181,1.839),0,.018,.029,6);
    }
    for(const h of [.083,.819,3.609,4.512])pipe('brass',at(-1.925,h,1.931),at(1.925,h,1.931),.039);
    pipe('gold',at(-1.821,1.079,1.797),at(1.892,1.079,1.797),.045,11);
    for(let i=0;i<5;i++) {
      const y=-1.547+i*.727;
      cord('brass',[at(y,.742,1.919),at(y,.766,1.847),at(y,.891,1.797),at(y,1.09,1.797)],.027,6);
    }
    for(const y of [-.628,.628]) {
      pipe('aged',at(y,.816,1.971),at(y,3.661,1.971),.031,6);
      pipe('silver',at(y,.847,1.938),at(y,3.617,1.938),.009,5);
    }
  }
  // Rear wall. The dial occupies a solid brass mounting between two panes.
  surface('pane',2,2,(u,v)=>[[(u-.5)*3.876,-1.923,1.229+2.473*v],[0,-1,0],u*3.5,v*2.2]);
  panel('walnut',[0,-1.871,.663],[3.751,.094,1.099],1,.117,.027,4);
  panel('brass',[0,-1.826,.649],[1.626,.037,.897],1,.229,.016,4);
  panel('jade',[0,-1.801,.649],[1.546,.037,.839],1,.193,.015,4);
  panel('ink',[0,-1.779,.649],[1.481,.016,.791],1,.177,.005,5);
  for(const side of BOTH) {
    for(let i=0;i<4;i++) {
      const x=side*(.913+.223*i);
      panel('aged',[x,-1.796,.662],[.176,.038,.918],1,.086,.015,3);
      panel('ink',[x,-1.762,.661],[.106,.046,.855],1,.051,.019,3);
    }
    for(const x of [.342,1.217]) {
      pipe('brass',[x*side,-1.951,1.253],[x*side,-1.951,4.612],.028,7);
      cap('gold',[x*side,-1.951,3.611],2,.048,.093);
    }
    const to=t=>[side*(1.763-.785*(1-Math.cos(Math.PI*t*.5))),-1.918,2.838+.759*Math.sin(Math.PI*t*.5)];
    cord('gold',path(16,to),.036,7);
  }
  surface('pane',2,1,(u,v)=>[[(u-.5)*3.876,-1.923,3.589+.933*v],[0,-1,0],u*3.82,v]);
  for(const side of BOTH)for(let i=0;i<7;i++) {
    const x=(.12+i*.26)*side;
    pipe('aged',[x,-1.925,4.541],[x*1.06,-1.925,4.173-.274*Math.sin(i*.48)],.018,6);
    cap('brass',[x*1.06,-1.925,4.161-.274*Math.sin(i*.48)],2,.031,.071,6);
  }
  pipe('gold',[-1.926,-1.762,1.194],[1.926,-1.762,1.194],.041,9);
  for(const z of [1.25,3.594])pipe('brass',[-1.92,-1.922,z],[1.92,-1.922,z],.047);
  for(let i=0;i<5;i++) {
    const x=-1.68+i*.84;
    pipe('aged',[x,-1.958,1.189],[x,-1.772,1.189],.031,6);
  }
  // A coffered ceiling surrounds a frosted glass skylight.
  panel('jade',[0,0,4.659],[4.141,4.008,.122],2,.311,.037,5);
  panel('gold',[0,0,4.537],[3.844,3.679,.163],2,.426,.057,6);
  panel('walnut',[0,0,4.427],[3.673,3.523,.117],2,.391,.033,5);
  for(const r of [.711,.833,1.251])hoop('brass',[0,0,4.363],2,r,.037,36);
  cap('sun',[0,0,4.332],2,.711,.059,36);
  for(let i=0;i<12;i++) {
    const angle=i*TAU/12;
    const p=d=>[d*Math.cos(angle),d*Math.sin(angle),4.289];
    pipe('aged',p(.052),p(.734),.018,6);
  }
  cap('brass',[0,0,4.247],2,.157,.078,16);
  panel('aged',[0,1.867,3.598],[3.872,.151,.417],1,.128,.047,3);
  panel('jade',[0,1.783,3.598],[3.728,.041,.341],1,.091,.016);
  for(const side of BOTH)for(let i=0;i<5;i++) {
    const x=side*(.819+i*.178);
    box('gold',[x,1.752,3.604],[.074,.035,.238-i*.039]);
  }
  controls(parts);
}
function runningGear(world,root,parts) {
  const {cap,pipe,panel}=parts;
  const sheave=workshop(world);
  const drum=workshop(world);
  const origin=[0,0,0];
  sheave.cap('ink',origin,0,SHAFT.radius,.143,16);
  sheave.cap('aged',origin,0,.168,.179,16);
  sheave.cap('steel',origin,0,.057,.201,9);
  for(let i=0;i<7;i++) {
    const angle=i*TAU/7;
    sheave.cap('gold',[0,.113*Math.cos(angle),.113*Math.sin(angle)],0,.016,.192,6);
  }
  drum.pipe('steel',[0,0,0],[0,0,1],.027,7);
  const cable=drum.build('Lift · steel hawsers',root,8);
  const rolls=sheave.build('Lift · guide rollers',root,8);
  const rollers=[],hooks=[];
  for(const side of BOTH)for(const end of BOTH) {
    const x=side*1.515,y=end*1.491;
    panel('ink',[x,y,4.885],[.774,.53,.161],2,.111,.034);
    for(const sign of BOTH) {
      const axis=x+sign*.164;
      hooks.push([axis,y,5.023]);
      cap('brass',[axis,y,4.993],2,.089,.162,8);
      const post=sign<0?.173:4.609;
      cap('steel',[side*2.091,end*1.695,post],0,.082,.292,9);
      rollers.push([side*2.162,end*1.695,post]);
    }
    pipe('steel',[x,y,4.932],[side*.421,end*.537,4.917],.062,7);
  }
  const matrix=new Matrix4();
  return (height,upper)=>{
    const scale=Math.max(.01,upper+SHAFT.head-.246-height-hooks[0][2]);
    matrix.makeScale(1,scale,1);
    for(let i=0;i<hooks.length;i++) {
      const [x,y,z]=hooks[i];
      cable.setMatrixAt(i,matrix.setPosition(x,z,y));
      pivot(rolls,i,rollers[i],0,height/SHAFT.radius*Math.sign(y));
    }
    cable.instanceMatrix.needsUpdate=true;
  };
}
// A lazy-tong gate. Every crossed pair has two pivots and a fixed link
// length. As the leaves extend, the top edge descends by the lost rise.
function gate(world,root) {
  const columns=6,rows=4,length=.731,base=.145,outer=1.757;
  const link=workshop(world);
  link.panel('brass',[0,0,0],[length+.039,.02,.041],1,.02,.006,2);
  link.cap('aged',[0,0,0],1,.033,.076,9);
  link.cap('gold',[0,0,0],1,.017,.084,7);
  const network=link.build('Lift · folding grilles',root,4*columns*rows);
  const join=workshop(world);
  join.panel('jade',[0,0,1.627],[.068,.131,3.239],2,.026,.013,2);
  join.panel('gold',[0,0,1.627],[.029,.144,3.118],1,.013,.007,2);
  join.cord('silver',[[0,0,1.084],[0,-.116,1.177],[0,-.116,1.653],[0,0,1.766]],.021);
  const uprights=join.build('Lift · gate handles',root,2);
  const point=[0,0,0];
  return lock=>{
    const stride=mix(.031,(outer-.041)/columns,lock);
    const rise=Math.sqrt(length*length-stride*stride);
    const angle=Math.acos(stride/length);
    let index=0;
    for(const side of BOTH) {
      point[0]=side*(outer-stride*columns);
      point[1]=SHAFT.gate;
      point[2]=.013;
      pivot(uprights,side<0?0:1,point,1,0);
      for(let i=0;i<columns;i++)for(let j=0;j<rows;j++) {
        point[0]=side*(outer-(i+.5)*stride);
        point[2]=base+(j+.5)*rise;
        for(const facing of BOTH) {
          point[1]=SHAFT.gate+facing*.014;
          pivot(network,index++,point,1,angle*facing);
        }
      }
    }
  };
}
export function liftCabins(world,stops) {
  const {upper,liftY}=world.app.data.localLine;
  const root=new Group();
  root.visible=false;world.scene.add(root);
  const base=workshop(world),needle=workshop(world),light=workshop(world);
  cabin(base);
  const hoist=runningGear(world,root,base);
  const gateTravel=gate(world,root);
  const fittings=base.build('Lift · passenger cabin',root);
  const bodies=vehicleContact(world,fittings,'LiftCabin','HWLiftCabin',stops.length);
  const previous=stops.map(()=>-Infinity);
  const transform=new Matrix4();
  const artwork=printing().mount('Lift · engraved brass plaques',root);
  needle.pipe('gold',[0,0,-.089],[0,0,.307],.023,7,.009);
  needle.cap('brass',[0,0,0],1,.042,.059);
  needle.cap('red',[0,.041,0],1,.028,.026);
  const hand=needle.build('Lift · station hand',root);
  light.hoop('lamp',[0,0,0],0,.091,.009,18,5);
  const indicator=light.build('Lift · direction light',root);
  for(const key of ['MillHoist','MeridianHoist'])
    cutDisplay(world,key,(x,y,z)=>x>1.531&&y>1.388&&y<1.76&&z>1.013&&z<1.782);
  let station=-1,y=-Infinity,locked=-1;
  return ()=>{
    for(let i=0;i<stops.length;i++) {
      const {x,height}=stops[i];
      if(height!==previous[i]) {
        world.scenery.contact.update(bodies[i],transform.makeTranslation(x,height,liftY));
        previous[i]=height;
      }
    }
    const {pos}=world.actor;
    const index=Math.abs(pos.x-stops[0].x)<Math.abs(pos.x-stops[1].x)?0:1;
    const stop=stops[index];
    const distance=Math.hypot(pos.x-stop.x,pos.z-liftY,pos.y-stop.height);
    root.visible=distance<83;
    if(!root.visible)return;
    artwork.visible=distance<58;
    const moving=stop.age>=0;
    const amount=moving?smooth(Math.min(stop.age,stop.duration-stop.age),0,.487):0;
    if(amount!==locked) {
      gateTravel(amount);
      locked=amount;
    }
    if(station===index&&y===stop.height)return;
    station=index;y=stop.height;
    const progress=clamp((y-stop.low)/(upper-stop.low));
    root.position.set(stop.x,y,liftY);
    hoist(y,upper);
    pivot(hand,0,gauge,1,(.5-progress)*174*DEG);
    const rise=moving?stop.goal>stop.start:!stop.top;
    indicator.position.set(1.583,rise?1.673:1.262,KEY);
  };
}
