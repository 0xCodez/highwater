// Fitted pieces are scheduled once. The walking hull, lamp placement, contact
// shadows and the detailed near model all read this same bill of furniture.
import {LOFT,SIDES} from './village-plan.js';
import {floorAt} from './village-build.js';
import {mulberry32,DEG} from './field.js';
const RIGHT=Math.PI*.5;
const SERVICE={customer:1.12,behind:1.025,offset:.526,pavement:.732};

// Same [east, south, heading, elevation] ABI as the Meridian addresses.
// Facing the customer from a slight angle keeps the till clear of the clerk.
function address(site,u,depth,hand) {
  const across=SERVICE.offset*hand;
  const turn=180-Math.atan2(across,SERVICE.customer+SERVICE.behind)/DEG;
  const gate=site.doors[0];
  site.counterDepth=depth;
  site.counter=site.at(u,depth-SERVICE.customer);
  site.keeper=site.at(u+across,depth+SERVICE.behind,turn);
  site.outside=gate.place(-gate.distance-SERVICE.pavement);
  site.outside[3]=site.street;
  site.place=site.at;
}
const LINING=['chalk','twine','conduit','cork','foam','patina','facade','riverEye','flax','mist'];
const CLOTH=['flag','ocean','pine','lilac','weave','smoked','lake','jewel','patina'];
const TIMBER=['hide','mill','seam','tarnish','cedar'];
const makeSeed=site=>site.id.split('').reduce((v,char)=>(v*31+char.charCodeAt(0))>>>0,7821);

function appointment(work) {
  const {site,hull}=work;
  const seed=makeSeed(site);
  const gen=mulberry32(seed);
  const pick=values=>values[Math.floor(gen()*values.length)];
  const style={wall:pick(LINING),textile:pick(CLOTH),oak:pick(TIMBER),
    paper:gen()>.41,brass:pick(['brass','tarnish','inlay']),seed};
  const furniture=[],lamps=[];
  work.furniture=furniture;work.lamps=lamps;work.style=style;
  function item(type,x,y,z,w,h,d,yaw=0,surface='Oak',variant='') {
    const object={type,x,y,z,w,h,d,yaw,variant,seed:Math.floor(gen()*4294967296)};
    furniture.push(object);
    if(!surface)return object;
    if(type==='chair') {
      hull.box(surface,x,y+.239,z,w,.478,d,yaw);
      hull.box(surface,x+Math.sin(yaw)*d*.445,y+h*.5,z+Math.cos(yaw)*d*.445,w,h,.082,yaw);
    } else if(type==='vat'||type==='flywheel') {
      // Tangential octagonal contact follows each round vat.
      const radius=w*.5;
      hull.box(surface,x,y+h*.5,z,w*.69,h,d*.69);
      for(let i=0;i<4;i++) {
        const angle=i*Math.PI*.25;
        hull.box(surface,x,y+h*.5,z,radius*.782,h,radius*1.867,angle);
      }
    } else {
      hull.box(surface,x,y+h*.5,z,w,h,d,yaw);
      if(type==='bed')hull.box(surface,x+Math.sin(yaw)*(d*.5-.062),y+.603,z+Math.cos(yaw)*(d*.5-.062),w,1.206,.125,yaw);
    }
    return object;
  }
  function light(x,y,z,power,kind='shade',ceiling=y+.524) {
    lamps.push({x,y,z,power,kind,ceiling});
  }
  return {site,item,light,gen,pick,style};
}

function home({site,item,light,gen,pick}) {
  const {doors,w,d,levels,trade,stair}=site;
  const hand=Math.sign(doors[0].u);
  const half=w*.5,side=half-.206;
  const aisle=stair?stair.edge-.143:side;
  const ceiling=levels>1?LOFT.rise-LOFT.slab:site.roof;
  const snug=gen()>.49;
  const door=doors[0].u;
  const direction=hand>0?-RIGHT:RIGHT;
  const kitchen=d-.648;
  item('mat',door,.003,.751,1.12,.011,.806,0,null);
  const mid=(side-aisle)*.5;
  const rug=trade?2.14:d*.557;
  item('runner',mid*hand,.004,rug,Math.min(3.47,(side+aisle)*.715),.014,trade?1.779:d*.451,0,null);
  if(trade) {
    const width=Math.min(4.26,side+aisle-1.75);
    const u=(side-aisle-.56)*.5*hand;
    const depth=d*.572;
    address(site,u,depth,hand);
    item('counter',u,0,depth,width,1.005,.782,0,'Oak',trade);
    item('stock',0,0,d-.474,Math.min(2.342,w*.32),2.54,.56,0,'Oak',trade);
    // Goods on the narrow end wall leave room to pass behind the counter.
    const rackZ=Math.min(d-1.658,depth+1.54);
    item('bench',hand*(side-.32),0,rackZ,1.44,.946,.635,-direction,'Oak',trade);
    if(!stair) {
      item('bed',-hand*(side-.797),0,d-1.516,1.321,.623,2.24,0,'Oak','work');
      item('screen',-hand*(side-1.61),0,d-1.402,.101,1.716,1.981);
      item('chest',-hand*(side-.42),0,1.632,1.337,.726,.744,direction);
    } else {
      const standX=hand*(side-.382);
      if(Math.abs(standX-door)>1.23)item('stand',standX,0,2.697,.568,.826,.568,0,'Oak',trade);
    }
    for(const sign of SIDES)light(u+sign*width*.312,ceiling-.769,depth-.07,3.65,'pendant',ceiling);
    light(door*.37,ceiling-.447,1.56,2.21,'opal',ceiling);
  } else {
    const hearth=snug?'range':'hearth';
    item(hearth,0,0,kitchen,snug?1.289:1.93,snug?1.258:2.493,.967,0,'Fired');
    light(0,snug?.652:.41,kitchen-.528,snug?.805:1.48,'fire');
    const tableZ=d*.557;
    const tableX=hand*(gen()>.5?.375:.06);
    const tableWidth=snug?1.373:1.767;
    item('table',tableX,0,tableZ,tableWidth,.81,.906,(gen()-.5)*.097,'Oak',pick(['supper','books','tea','fruit']));
    item('chair',tableX+hand*(tableWidth*.5+.353),0,tableZ+.038,.498,.959,.534,hand*RIGHT+(gen()-.5)*.311);
    item('chair',tableX+.247*hand,0,tableZ+.797,.486,.959,.533,(gen()-.5)*.378);
    if(!stair) {
      item('bed',-hand*(side-.855),0,d-1.54,1.438,.62,2.36);
      item('chest',-hand*(side-.416),0,1.501,1.67,.727,.777,direction);
    } else if(aisle>1.945) {
      item('chair',tableX-hand*(tableWidth*.5+.364),0,tableZ-.051,.489,.956,.54,-hand*RIGHT);
    }
    const hutch=gen()>.54?'stock':'cupboard';
    item(hutch,hand*(side-.313),0,d-1.565,1.829,2.144,.587,-direction,'Oak',pick(['pots','books','bottles']));
    if(Math.abs(door)<side-1.576)
      item('chest',hand*(side-.364),0,1.376,1.262,.744,.677,-direction);
    light(tableX,ceiling-.836,tableZ,4.16,'shade',ceiling);
    light(-.661*hand,ceiling-.521,1.328,1.85,'opal',ceiling);
    item('mantel',0,0,kitchen,1,1,1,0,null,hearth);
  }
  if(!stair)return;
  const y=LOFT.rise;
  // Half the sleeping rooms look onto the street. Keep the approach along
  // the top landing, including the span between the stair post and desk.
  const streetEnd=(site.style*3+site.index)%4<2;
  const zOf=z=>streetEnd?d-z:z;
  const turn=streetEnd?Math.PI:0;
  const bedX=hand*(side-1.047),bedZ=zOf(d-1.657);
  item('bed',bedX,y,bedZ,1.755,.65,2.433,turn,'Oak',gen()>.4?'quilt':'stripe');
  item('runner',hand*.315,y+.004,d*.501,2.239,.014,3.238,0,null);
  item('chest',bedX-hand*1.307,y,zOf(d-.745),.696,.654,.61,turn,'Oak','light');
  const deskX=hand*(streetEnd?.292:.116);
  item('desk',deskX,y,zOf(.619),1.961,.852,.77,Math.PI-turn,'Oak',gen()>.48?'letters':'study');
  item('chair',deskX-.176,y,zOf(1.384),.499,.959,.536,turn-.108);
  item('cupboard',hand*(side-.371),y,zOf(1.625),1.935,2.462,.729,-direction);
  if((site.index+site.style)%3!==2)
    item('wash',hand*(side-.323),y,d*.492,.941,.834,.59,-direction,'Oak',pick(['basin','pitcher']));
  light(hand*.28,y+2.412,d*.463,3.568,'shade',site.roof);
  light(bedX-hand*1.307,y+.986,zOf(d-.715),1.16,'reading');
  light(deskX+(streetEnd?.588:-.588),y+1.19,zOf(.686),.73,'reading');
}

function mill({site,item,light}) {
  const {style,w,d,roof}=site;
  const h=z=>floorAt(site,z);
  if(style===0) {
    // Long loom beds and a continuous centre aisle behind the first rise.
    for(const x of [-12.5,-8.32,-4.18,0,4.18,8.32,12.5]) {
      item('loom',x,h(7.837),7.837,3.094,1.73,1.876,0,'Metal');
      if(Math.abs(x)>2)item('bales',x,h(15.4),15.4,2.931,1.447,1.813);
    }
    for(const x of [-12.43,0,12.44])item('bench',x,0,1.796,3.274,.94,1.062,Math.PI,'Oak','loom');
    item('flywheel',-14.46,0,3.07,2.13,3.128,2.13,0,'Metal');
  } else if(style===1) {
    for(const x of [-8.412,-4.219,0,4.211,8.447])
      item('press',x,h(7.55),7.557,2.33,3.01,1.752,0,'Metal');
    for(const x of [-4.28,1.46,7.32]) {
      item('furnace',x,h(15),15.698,3.793,4.455,2.655,0,'Fired');
      light(x,h(15)+1.23,14.15,4.56,'fire');
    }
    for(const x of [-10.72,.681,10.803])item('bench',x,0,1.913,2.71,.934,1.132,Math.PI,'Metal','tools');
  } else {
    for(const x of [-9.734,-5.854,-1.916,2.04,6.123,9.985])for(const z of [5.5,9.722]) {
      item('vat',x,0,z,2.57,1.498,2.57,0,'Metal');
    }
    for(const x of [-8.58,4.54,9.13])item('bales',x,0,d-1.612,3.043,1.642,1.98);
    for(const x of [-8.42,-4.15,10.012])item('bench',x,0,1.814,2.88,.93,.975,Math.PI,'Oak','bottles');
  }
  for(const x of [-w*.306,w*.306])for(const z of [d*.224,d*.683])
    light(x,5.26+h(z),z,22.12,'works',roof-.219);
  light(0,4.63+h(d*.48),d*.48,15.736,'works',roof-.219);
}
function assembly({site,item,light}) {
  for(const hand of SIDES) {
    for(let row=0;row<3;row++) {
      const x=hand*(2.611+row*1.513);
      item('pew',x,0,3,3.72,1.057,.558,-hand*RIGHT);
    }
    for(const z of [1.179,4.85])item('lectern',hand*8.419,0,z,.805,1.303,.741,hand*RIGHT);
    item('standard',hand*8.588,0,3,.974,4.069,.84,hand*RIGHT,'Metal');
    light(hand*5.631,4.589,3,14.37,'works',site.roof);
  }
  light(0,5.143,3,12.172,'works',site.roof);
}
function hoist({site,item,light}) {
  item('controls',0,0,site.d-.842,3.091,1.143,1.011,0,'Metal');
  item('stool',-.927,0,site.d-1.817,.564,.65,.561,0,'Metal');
  item('locker',1.548,0,2.415,1.543,2.164,.543,RIGHT,'Metal');
  light(0,2.872,2.3,4.7,'works',site.roof);
}

export function layout(work) {
  const plan=appointment(work);
  switch(work.site.kind) {
    case 'house':home(plan);break;
    case 'mill':mill(plan);break;
    case 'hall':assembly(plan);break;
    case 'hoist':hoist(plan);break;
  }
}
