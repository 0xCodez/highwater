import {Group} from 'three';
import {mix,palette,TAU} from './field.js';
import {BOTH,cutDisplay,path,pivot,printShop,workshop} from './event-workshop.js';
import {locomotive} from './event-locomotive.js';

const AIM=[0,0,0],POST=-13.661,COACH=1.786,WHEEL=.443;
const AXLES=[-16.659,-15.229,-11.871,-8,-6.548,6.548,8,11.329,12.773,17.238,18.732];
const EXPRESS={track:-58.82,datum:47.71,spacing:18.5,cars:5};

function lettering() {
  const print=printShop(1024,512);
  const {pen}=print;
  const tags={
    lounge:['L A K E    L I M I T E D',0,0,716,126],
    power:['E L   ·   0 7',716,0,308,126],
    mail:['P A R C E L S',0,126,513,114],
    parcelId:['V A N   2 4',513,126,286,114],
    number:['01',799,126,225,114],
    termini:['LOWER WORKS    •    MERIDIAN',0,240,824,93],
    lock:['BOARD',824,240,200,93],
    carriage:['D I N I N G     C A R',0,333,620,89],
    door:['M I N D    T H E    S T E P',0,422,620,90],
    mailId:['H W R    /    0 4 4',620,333,404,89],
    weight:['TARE  14.3 T     CAP  9 T',620,422,404,90]
  };
  for(const [key,[text,x,y,w,h]] of Object.entries(tags)) {
    const fine=key==='weight'||key==='door'||key==='lock';
    const single=key==='number';
    pen.save();pen.translate(x+w*.5,y+h*.5);
    pen.fillStyle=fine?palette.chalk:palette.noon;
    pen.textAlign='center';pen.textBaseline='middle';
    pen.font=(single?'bold 85px ':fine?'bold 28px ':'bold 48px ')+(fine?'monospace':'serif');
    pen.fillText(text,0,0,w-27);
    if(!fine&&!single) {
      pen.strokeStyle=palette.inlay;
      for(const side of BOTH) {
        pen.lineWidth=2;
        pen.beginPath();pen.moveTo(14-w*.5,side*(h*.5-11));pen.lineTo(w*.5-14,side*(h*.5-11));pen.stroke();
        pen.fillRect(-15,side*(h*.5-11)-2,30,4);
      }
    }
    pen.restore();
  }
  const label=(key,center,side,width,height)=>{
    const [,x,y,w,h]=tags[key];
    print.mark(center,[side*width,0,0],[0,0,height],[x,y,w,h]);
  };
  return {...print,label};
}
function axleSet(world) {
  const {cap,pipe,hoop,build}=workshop(world);
  // Actual wheel sets with separate steel running tyres and a brake drum.
  cap('ink',AIM,1,.094,2.749,9);
  for(const side of BOTH) {
    const p=(d,r=0,phi=0)=>[r*Math.cos(phi),side*d,r*Math.sin(phi)];
    cap('dark',p(1.249),1,.401,.288,18);
    cap('steel',p(1.212),1,WHEEL,.151,24);
    cap('silver',p(1.311),1,WHEEL-.009,.083,24);
    cap('ink',p(1.401),1,.369,.059,18);
    hoop('steel',p(1.419),1,.344,.027,18,5);
    for(let i=0;i<9;i++) {
      const phi=i*TAU/9;
      pipe(i===0?'brass':'cool',p(1.45,.119,phi),p(1.44,.33,phi),.034,5,.023,false);
    }
    cap('steel',p(1.461),1,.159,.133,12);
    cap('aged',p(1.528),1,.116,.057,11);
    cap('gold',p(1.573),1,.073,.041,6);
  }
  return build;
}
function bogies(builder) {
  const {cap,panel,pipe,cord}=builder;
  for(const side of BOTH) {
    for(const x of [-15.944,-7.274,7.274,12.051,17.985]) {
      const y=1.554*side;
      panel('ink',[x,y,-.391],[2.356,.089,.193],1,.076,.022,2);
      for(const end of BOTH) {
        pipe('steel',[x,y,-.363],[x+.729*end,y,-.587],.056,6);
        cap('brass',[x+end*.755,y+side*.052,-.404],1,.041,.039,7);
        const center=x+end*.294;
        const spring=path(26,t=>[center+.089*Math.cos(t*TAU*3.62),y+.064*Math.sin(t*TAU*3.62),-.558+t*.301]);
        cord('steel',spring,.019,4);
      }
      pipe('steel',[x-.551,y,-.557],[x+.551,y,-.557],.034,6);
    }
    for(const x of [-13.494,0,14.367]) {
      const span=x===0?9.314:1.884;
      panel('blued',[x,side*1.29,-.463],[span,.421,.471],1,.101,.038,2);
      pipe('aged',[x-span*.48,side*1.514,-.393],[x+span*.48,side*1.514,-.393],.021,5);
    }
  }
}
function carriageRoof(builder,x,length,width,deck,height,ribs) {
  const {surface,pipe,cord}=builder;
  const cross=(px,t,k=0)=>[px,(width+k)*Math.sin(Math.PI*(t-.5)),deck+(height+k)*Math.sin(Math.PI*t)];
  surface('jade',4,20,(u,v)=>{
    const angle=(v-.5)*Math.PI;
    return [cross(x+(u-.5)*length,v),[0,.72*Math.sin(angle),Math.cos(angle)],u*length*.39,v*2];
  });
  for(const side of BOTH) {
    const end=x+side*length*.5;
    surface('ocean',20,1,(u,v)=>{
      const p=cross(end,u);
      p[2]=mix(deck,p[2],v);
      return [p,[side,0,0],u*2.4,v];
    });
    for(const [offset,material,radius] of [[.783,'aged',.029],[.894,'steel',.018]]) {
      const t=.5+(offset-.5)*side;
      pipe(material,cross(x-length*.497,t,.029),cross(x+length*.497,t,.029),radius,6);
    }
  }
  for(let i=0;i<ribs;i++) {
    const center=x+(i/(ribs-1)-.5)*(length-.169);
    const rib=path(20,t=>cross(center,t,.016));
    cord(i%2===0?'aged':'steel',rib,.029,5);
  }
}
function mailCoach(parts,art) {
  const {pipe,box,panel,cap,hoop}=parts;
  carriageRoof(parts,POST,7.813,1.826,2.946,.493,9);
  for(const x of [-16.215,-13.68,-11.219]) {
    panel('ink',[x,0,3.427],[1.366,.813,.121],2,.117,.032,2);
    for(let i=0;i<7;i++)box('steel',[x-.523+i*.174,0,3.494],[.086,.714,.019]);
  }
  for(const side of BOTH) {
    const point=(x,z,y=1.805)=>[x,side*y,z];
    for(const z of [-.123,.744,.893,2.496,2.817,2.933])
      pipe(z===.744||z===2.817?'gold':'brass',point(-17.59,z),point(-9.835,z),z===.744?.042:.029,7);
    for(const x of [-17.507,-15.703,-14.313,-12.936,-9.963]) {
      pipe('steel',point(x,-.115),point(x,2.977),.059,7);
      for(const z of [.023,.701,1.103,2.272,2.698])cap('brass',point(x,z,1.87),1,.026,.016,6);
    }
    // Four inset lambrissages, a barred window and an external sliding door.
    for(let i=0;i<4;i++) {
      const p=point(-16.658+i*1.913,.298,1.799);
      panel('blued',p,[1.698,.063,.637],1,.102,.021,3);
      const x=p[0];
      panel('ocean',point(x,.293,1.831),[1.551,.031,.497],1,.084,.012);
      for(const k of BOTH)for(const j of BOTH)
        cap('brass',point(x+k*.756,.301+j*.237,1.849),1,.018,.026,6);
      if(i===0||i===3)art.label(i?'weight':'mailId',point(x,.296,1.856),side,1.104,.249);
    }
    panel('ink',point(-16.632,1.671,1.823),[1.471,.091,1.459],1,.131,.029,4);
    panel('jade',point(-16.632,1.671,1.866),[1.38,.034,1.366],1,.097,.014,3);
    for(let i=0;i<6;i++)box('steel',point(-16.63,1.821+i*.075,1.889),[1.147,.044,.029]);
    panel('aged',point(-16.632,1.362,1.889),[1.169,.045,.446],1,.056,.017);
    panel('ink',point(-16.632,1.362,1.916),[1.119,.021,.399],1,.051,.009);
    art.label('parcelId',point(-16.632,1.362,1.937),side,.91,.321);
    for(const half of BOTH) {
      const win=-14.313+half*.668;
      for(const z of [1.023,2.398])pipe('brass',point(win-.585,z),point(win+.585,z),.039);
      for(const k of BOTH)pipe('aged',point(win+k*.591,1.026),point(win+k*.591,2.412),.033);
      for(let j=0;j<4;j++)pipe('steel',point(win-.633,1.147+j*.341),point(win+.633,1.147+j*.341),.019,5);
    }
    for(const k of BOTH) {
      const x=-11.465+k*.66;
      panel('ocean',point(x,1.712,1.79),[1.273,.094,1.464],1,.09,.031);
      panel('jade',point(x,1.711,1.842),[1.159,.036,1.341],1,.069,.014);
      for(let i=0;i<4;i++)pipe('blued',point(x-.389+i*.261,1.066,1.854),point(x-.389+i*.261,2.364,1.854),.019,5);
      for(const z of [1.174,2.223])cap('gold',point(x+.542*k,z,1.872),2,.039,.173,7);
      const grabX=x-k*.443;
      parts.cord('silver',[point(grabX,1.246,1.844),point(grabX,1.306,1.946),point(grabX,1.645,1.946),point(grabX,1.696,1.844)],.022);
      cap('brass',point(grabX,1.225,1.886),1,.058,.061,12);
    }
    panel('aged',point(-11.462,2.036,1.894),[2.141,.057,.406],1,.165,.016,5);
    panel('ink',point(-11.462,2.036,1.927),[2.047,.041,.349],1,.149,.018,4);
    art.label('mail',point(-11.462,2.035,1.956),side,1.49,.319);
    for(const x of [-17.582,-9.922]) {
      const anchor=point(x,2.69,1.84);
      cap('ink',anchor,1,.106,.127,13);
      cap('lamp',point(x,2.691,1.919),1,.074,.056,11);
      hoop('brass',point(x,2.691,1.952),1,.087,.011,13,5);
    }
    // Rear end lights and a pair of brass ladder rails follow the underframe.
    const aftY=side*1.356;
    for(const z of [.388,2.377]) {
      cap('ink',[-17.712,aftY,z],0,.161,.147,13);
      cap('brass',[-17.794,aftY,z],0,.149,.051,13);
      cap('stop',[-17.827,aftY,z],0,.119,.031,12);
    }
    for(const y of [.79,1.055])pipe('brass',[-17.78,y*side,.232],[-17.78,y*side,2.707],.03);
    for(let i=0;i<7;i++)pipe('silver',[-17.78,.793*side,.343+i*.356],[-17.78,1.052*side,.343+i*.356],.022,5);
    // Protective brass and an overhead cable run inside the sorting aisle.
    pipe('brass',[-17.29,side*.678,2.551],[-10.123,side*.678,2.551],.031);
    for(const x of [-16.884,-12.462,-10.316]) {
      pipe('brass',[x,side*.678,2.55],[x,side*.678,2.805],.021);
      cap('aged',[x,side*.678,2.832],2,.065,.047);
    }
  }
}
function lounge(world,root,parts,art) {
  const {pipe,panel,cap,cord,surface}=parts;
  for(const side of BOTH) {
    // Twin pinstripes are proud of the enamel. Each window has one pane,
    // with a rounded external drip moulding mounted over the original return.
    const face=(x,z,d=.131)=>[x,(COACH+d)*side,z];
    const runs=side>0?[[-9.7,9.7,9]]:[[-9.7,-1.25,4],[1.25,9.7,4]];
    for(const [a,b,n] of runs) {
      const span=(b-a)/n;
      for(const z of [.061,.502,2.726,3.002])pipe(z===3.002?'aged':'gold',face(a,z),face(b,z),.013,5);
      for(let i=0;i<n;i++) {
        const x=a+span*(i+.5);
        const half=span*.5;
        surface('pane',1,1,(u,v)=>[face(x+span*(u-.5),.787+v*1.602,.01),[0,side,0],u*span,v*1.62]);
        const arch=path(27,t=>face(x+Math.cos(TAU*t)*half*.925,
          1.582+.711*Math.sign(Math.sin(TAU*t))*Math.abs(Math.sin(TAU*t))**.354,.081));
        // Keep the vertical portion of the surround square against the sill.
        for(let j=0;j<arch.length;j++) {
          const c=Math.cos(TAU*j/(arch.length-1));
          arch[j][0]=x+Math.sign(c)*Math.abs(c)**.354*half*.927;
        }
        cord('aged',arch,.032,6);
        panel('jade',face(x,.281,.091),[span-.153,.049,.378],1,.081,.013,2);
        for(const end of BOTH) {
          const post=x+end*(half-.086);
          pipe('gold',face(post,.875,.103),face(post,2.364,.103),.021,5);
          for(const z of [.163,.402,2.968])cap('gold',face(post-end*.074,z,.124),1,.017,.029,6);
        }
      }
    }
    const signX=side<0?0:1.029;
    panel('gold',face(signX,2.724,.163),[3.844,.114,.563],1,.256,.036,5);
    panel('jade',face(signX,2.724,.214),[3.743,.047,.471],1,.221,.017,5);
    art.label('lounge',face(signX,2.72,.245),side,2.724,.459);
    for(const dir of BOTH) {
      const x=signX+dir*1.633;
      cap('brass',face(x,2.725,.248),1,.121,.064,18);
      cap('ice',face(x,2.725,.282),1,.073,.029,13);
      const glyph=dir*7.756;
      panel('blued',face(glyph,2.887,.108),[2.874,.071,.32],1,.142,.026,4);
      art.label('termini',face(glyph,2.887,.149),side,2.488,.272);
    }
    for(const end of BOTH) {
      const x=end*9.367;
      cap('gold',face(x,2.609,.142),1,.197,.088,18);
      cap('ink',face(x,2.609,.194),1,.171,.041,18);
      art.label('number',face(x,2.609,.224),side,.383,.218);
    }
    // A velvet pelmet, window latches and a continuous shelf below the ceiling.
    for(const dir of BOTH) {
      const x=dir*5.429;
      panel('walnut',[x,side*1.468,2.496],[7.959,.291,.091],2,.078,.023);
      pipe('gold',[x-3.914,side*1.328,2.547],[x+3.914,side*1.328,2.547],.022,5);
      for(let i=0;i<4;i++) {
        const post=x-3.573+i*2.27;
        parts.cord('brass',[[post,side*1.637,2.198],[post,side*1.588,2.281],[post,side*1.332,2.506]],.021);
        pipe('brass',[post,side*1.332,2.498],[post,side*1.332,2.629],.017);
      }
    }
  }
  for(const dir of BOTH) {
    const x=dir*1.296;
    const grab=[[x,-1.812,.73],[x,-1.991,.792],[x,-2.031,.89],[x,-2.031,1.788],[x,-1.991,1.872],[x,-1.812,1.936]];
    cord('brass',grab,.036,8);
    pipe('leather',grab[2],grab[3],.043,9);
    for(const end of [2,3])cap('gold',grab[end],2,.048,.066,9);
    const rear=dir<0?-1.589:1.589;
    for(const z of [1.294,1.494])pipe('brass',[x,-2.031,z],[rear,-2.051,z],.022,6);
    panel('brass',[rear,-2.048,1.392],[.331,.063,.556],1,.131,.023,4);
    panel('ink',[rear,-2.071,1.392],[.31,.076,.525],1,.121,.023,4);
    cap('brass',[rear,-2.123,1.437],1,.093,.068,13);
    cap('live',[rear,-2.168,1.437],1,.064,.041,13);
    art.label('lock',[rear,-2.116,1.256],-1,.262,.126);
  }
  panel('brass',[0,-1.502,2.532],[2.19,.098,.347],1,.142,.033,4);
  panel('jade',[0,-1.432,2.532],[2.071,.046,.288],1,.122,.02);
  art.label('carriage',[0,-1.404,2.532],1,1.726,.261);
  panel('ink',[0,-2.14,.014],[2.378,.234,.023],2,.041,.009);
  for(const y of [-2.223,-2.057])pipe('brass',[-1.106,y,.033],[1.106,y,.033],.011,5);
  art.mark([0,-2.139,.032],[-.992,0,0],[0,.149,0],[0,422,620,90]);
  // Wrap a cushioned shell around each booth and add welt seams and studs.
  const trim=workshop(world);
  trim.panel('plum',[.024,0,.922],[.184,.961,1.011],0,.133,.053,4);
  trim.panel('leather',[.098,0,.918],[.064,.87,.826],0,.093,.022,4);
  trim.panel('suede',[.131,0,.931],[.036,.741,.734],0,.084,.014,4);
  trim.panel('plum',[-.297,0,.514],[.656,.876,.179],2,.134,.071,4);
  for(const side of BOTH) {
    trim.pipe('gold',[.147,side*.339,.672],[.147,side*.339,1.185],.009,5);
    for(const z of [.611,1.232])trim.cap('brass',[.147,side*.338,z],0,.023,.021,7);
    trim.panel('walnut',[-.262,side*.448,.713],[.727,.118,.136],2,.058,.026,3);
    trim.panel('leather',[-.262,side*.448,.782],[.641,.111,.053],2,.042,.021,3);
    trim.pipe('brass',[-.547,side*.448,.204],[-.547,side*.448,.664],.023,7);
    trim.cord('gold',[[.128,side*.411,.472],[.128,side*.46,.531],[.128,side*.46,1.283],[.128,side*.412,1.337]],.008,5);
  }
  for(let i=0;i<4;i++) {
    const y=(i-1.5)*.18;
    trim.cap('gold',[.153,y,.931],0,.018,.019,7);
    trim.cord('tan',[[.154,y-.083,.62],[.156,y,.927],[.154,y-.083,1.226]],.005,4);
    trim.cord('tan',[[.154,y+.083,.62],[.156,y,.927],[.154,y+.083,1.226]],.005,4);
  }
  const {saloon}=world.app.data.localLine;
  const chairs=trim.build('Coach · buttoned booths',root,saloon.length*2);
  let count=0;
  for(const [x,y] of saloon)for(const facing of BOTH)pivot(chairs,count++,[x+facing*1.314,y,0],2,facing<0?Math.PI:0);
}
function doors(world,parent) {
  const trim=workshop(world);
  const point=(x,z,y=.071)=>[x,-1.844-y,z];
  for(const dir of BOTH) {
    const x=dir*.588;
    trim.panel('gold',point(x,.442),[1.075,.05,.686],1,.113,.02);
    trim.panel('jade',point(x,.442,.103),[1.014,.031,.617],1,.084,.012);
    trim.panel('ocean',point(x,.442,.124),[.889,.022,.492],1,.068,.008);
    trim.surface('pane',1,1,(u,v)=>[point(x+1.152*(u-.5),.877+v*1.229,0),[0,-1,0]]);
    trim.cord('brass',[[x,-1.906,1.143],[x,-1.991,1.177],[x,-1.991,1.636],[x,-1.906,1.679]],.021);
    for(const z of [1.146,1.68])trim.cap('gold',point(x,z,.047),1,.051,.058);
    for(let i=0;i<4;i++)trim.box('steel',point(x,.316+i*.069,.143),[.626,.042,.018]);
  }
  return trim.build('Coach · sliding door',parent);
}
function expressTrim(world,axles) {
  const line=new Group();
  world.scene.add(line);
  const {spacing,cars,datum,track}=EXPRESS;
  const profile=workshop(world);
  carriageRoof(profile,0,spacing-.196,1.661,3.162,.571,8);
  const ends=workshop(world);
  const pivots=[];
  for(const side of BOTH) {
    const at=(x,z,d=.046)=>[x,side*(1.663+d),z];
    for(const z of [.819,1.116,1.803,2.956,3.13])profile.pipe(z===.819?'silver':'gold',at(-9.074,z),at(9.074,z),.021,5);
    for(let j=0;j<10;j++) {
      const x=8.25-j*1.751;
      for(const edge of BOTH)profile.box('aged',at(x+edge*.728,2.42),[.037,.032,.941]);
      for(const z of [1.944,2.864])profile.box('brass',at(x,z),[1.476,.032,.028]);
      profile.panel('red',at(x,1.424,.021),[1.491,.048,.439],1,.084,.017,2);
    }
    for(const end of BOTH)profile.pipe('steel',at(end*9.008,.756),at(end*9.008,3.213),.045,6);
    for(const x of [-6.85,6.97]) {
      profile.panel('ink',[x,1.558*side,.649],[2.844,.179,.376],1,.116,.013,2);
      profile.pipe('steel',[x-.863,1.642*side,.412],[x+.863,1.642*side,.412],.052,7);
    }
  }
  const fittings=profile.build('Coach · evening express',line,cars);
  for(let i=0;i<cars;i++) {
    const x=spacing*(.5-i);
    pivot(fittings,i,[x,0,0],2,0);
    for(const dx of [-6.85,6.97])for(const end of BOTH)pivots.push([x+dx+end*.86,0,.421]);
  }
  for(const sign of BOTH) {
    const x=sign<0?-spacing*4:spacing;
    for(const side of BOTH) {
      const rim=(t,z=0)=>[x+sign*(3.758*Math.sin(t*Math.PI*.5)),side*1.659*Math.cos(t*Math.PI*.5),1.501+z];
      ends.cord('brass',path(14,t=>rim(t,.224)),.054,6);
      ends.cord('gold',path(14,t=>rim(t,.049)),.023,6);
      ends.cord('silver',path(14,t=>rim(t,-.164)),.019,6);
      const lamp=[x+sign*3.499,side*.64,1.247];
      ends.cap('ink',lamp,0,.239,.211,12);
      ends.cap('brass',[lamp[0]+sign*.134,lamp[1],lamp[2]],0,.188,.072,12);
      ends.cap(sign>0?'lamp':'stop',[lamp[0]+sign*.179,lamp[1],lamp[2]],0,.143,.061,13);
    }
  }
  ends.build('Coach · express leading lamps',line);
  const wheels=axles('Coach · express running gear',line,pivots.length);
  return x=>{
    const actor=world.actor.pos;
    const gap=Math.hypot(x-28-actor.x,track-actor.z,datum-actor.y);
    line.visible=gap<234;
    if(!line.visible)return;
    line.position.set(x,datum,track);
    wheels.visible=gap<103;
    if(!wheels.visible)return;
    const angle=-x/WHEEL;
    for(let i=0;i<pivots.length;i++)pivot(wheels,i,pivots[i],1,angle);
  };
}
export function rollingStock(world,travel) {
  const train=new Group(),close=new Group();
  train.add(close);world.scene.add(train);
  const art=lettering(),parts=workshop(world);
  const motor=locomotive(world,train,art);
  bogies(parts);mailCoach(parts,art);lounge(world,close,parts,art);
  parts.build('Coach · brass and enamel',train);
  art.mount('Coach · silk-screen signs',close);
  const panel=doors(world,train);
  const axles=axleSet(world);
  const wheels=axles('Coach · spoked wheel sets',train,AXLES.length);
  const express=expressTrim(world,axles);
  const {doorY,floorZ}=world.app.data.localLine;
  const wheelBases=AXLES.map(offset=>[offset,0,-.529]);
  let previous=-Infinity;
  cutDisplay(world,'Ornament',(x,y,z)=>z<-.38&&Math.abs(y)>1.041&&Math.abs(y)<1.512);
  return (x,open,expressX,t)=>{
    express(expressX);
    const p=world.actor.pos;
    const distance=Math.hypot(p.x-x,p.y-floorZ,p.z-doorY);
    train.visible=distance<176;
    close.visible=distance<58;
    train.position.set(x,floorZ,doorY);
    panel.position.x=open*travel;
    motor(x,t,close.visible);
    wheels.visible=distance<82;
    if(wheels.visible&&previous!==x) {
      previous=x;
      for(let i=0;i<wheelBases.length;i++)pivot(wheels,i,wheelBases[i],1,-x/WHEEL);
    }
  };
}
