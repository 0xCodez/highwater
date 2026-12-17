import {BOTH} from './event-workshop.js';
import {mix,TAU} from './field.js';
import {bezier,center,offset,turn} from './machinehall-fit.js';

const FACE=1.715;
const PITCH=.758;
const UNITS=[
  ['air','disk','patch','ring','disk'],
  ['disk','disk','air','disk','disk'],
  ['air','patch','temp','patch','patch'],
  ['meter','air','disk','scan','patch']
];
const metal=['steel','jade','steel','jade'];
const jackets=['ocean','tan','signal','jade','brass','strap'];
const height=row=>.486+row*.478;
const column=i=>(i-1)*PITCH;

// A proper swept impeller, with turned blades and wrapped roots. Shared by
// the equipment supplies, the return-air wall and the command room condenser.
export function impeller({surface,pipe,cap},radius,style='cool',count=8) {
  for(let blade=0;blade<count;blade++){
    const start=TAU*blade/count;
    surface(style,3,2,(u,v)=>{
      const angle=start+u*u*.364+(v-.5)*mix(.91,.48,u)*8/count;
      const r=radius*mix(.16,1-.076*(v-.5)**2,u);
      const sin=Math.sin(angle),cos=Math.cos(angle);
      return [[r*cos,radius*(v-.5)*mix(.26,.104,u),r*sin],
        [-.47*sin,-.88,.47*cos],u*radius*1.39,v*radius*.48,.57+.47*u];
    });
  }
  pipe('steel',[0,.021,0],[0,-radius*.115,0],radius*.243,16,radius*.198);
  cap('brass',[0,-radius*.123,0],1,radius*.083,radius*.044,12);
}
export function rotorFrames(factory,name,frames,radius,range,speed,style='cool') {
  const rotation=frames[0].clone();
  factory.batch(name,frames,parts=>impeller(parts,radius,style),
    {range,move:(matrix,t,i)=>matrix.multiply(rotation.makeRotationZ((.91+.026*(i%7))*speed*t+i))});
}

function frame({panel,box,pipe,print,cord}) {
  panel('ink',[0,.017,1.556],[2.339,.158,3.073],1,.081,.013,3);
  panel('dark',[0,.798,.107],[2.363,1.915,.214],2,.09,.017,2);
  panel('jade',[0,.803,2.996],[2.373,1.872,.201],2,.093,.024,3);
  box('ink',[0,.82,2.92],[2.326,1.762,.075]);
  for(const x of [-1.148,-.379,.379,1.148]){
    box('steel',[x,-.103,1.549],[.062,.118,2.712]);
    box('silver',[x-.018,-.158,1.548],[.009,.014,2.705]);
    box('dark',[x+.014,-.166,1.548],[.023,.015,2.703]);
  }
  for(const side of BOTH){
    const x=side*1.166;
    box('jade',[x,.82,1.537],[.049,1.856,2.833]);
    panel('steel',[x+side*.023,.86,1.546],[.047,1.595,2.514],0,.076,.012,2);
    for(const z of [.546,2.509]){
      box('ink',[x+side*.041,.803,z],[.038,1.221,.417]);
      print('slats',[x+side*.062,.803,z],[0,-side*1.171,0],.385);
    }
    print('serial',[x+side*.05,.365,1.797],[0,-side*.465,0],.303);
    for(const y of [.086,1.658]){
      pipe('steel',[x,y,.12],[x,y,2.948],.063,9);
      for(const z of [.256,2.807])box('aged',[x,y,z],[.164,.157,.051]);
    }
    for(const z of [.219,2.884]) {
      box('cool',[x,.752,z],[.132,1.748,.051]);
      box('ink',[0,-.114,z],[2.282,.069,.072]);
    }
    const riser=side*.77;
    for(let i=0;i<4;i++){
      const dx=(i-1.5)*.083;
      cord(jackets[i],bezier([riser+dx,.29,3.058],[riser+dx,.28,3.731],
        [riser*.657+dx,.035,3.532],[riser*.599+dx,-.194,4.128],7),.036,6);
    }
    box('dark',[riser,.285,3.124],[.427,.172,.085]);
    panel('steel',[riser*.82,.132,3.626],[.368,.146,.059],2,.037,.008,2);
    panel('dark',[riser*.649,-.079,3.919],[.371,.14,.049],2,.039,.009,2);
  }
  box('dark',[0,-.133,2.993],[2.228,.051,.096]);
  for(let i=0;i<3;i++)box(i===1?'live':'ice',[column(i),-.162,3.004],[.576,.014,.026]);
}

// Strain relief, numbered side shields, return flanges and a flexible conduit
// make the long view along the side of each cabinet read as a real assembly.
function returns({box,pipe,cap,cord,print}) {
  for(const side of BOTH){
    const x=side*1.228;
    for(const y of [.176,1.511])for(const z of [.384,1.5,2.708])
      cap('silver',[x,y,z],0,.022,.022,6);
    for(let j=0;j<3;j++){
      const y=1.114+j*.086;
      box('dark',[x,y,1.184],[.075,.078,.148]);
      cord(jackets[j+1],bezier([x,y,1.184],[side*1.431,y,.764],[side*1.347,y-.426,.974],[x,y-.328,1.376]),.014,5);
      cap('aged',[x,y-.328,1.376],0,.037,.085,8);
    }
    for(const z of [1.692,2.011]){
      pipe('ink',[x,1.234,z],[x,1.456,z],.038,8);
      box('steel',[x,1.342,z],[.11,.061,.115]);
    }
    print('hazard',[x,.42,1.411],[0,-side*.197,0],.197);
  }
  for(let i=0;i<3;i++){
    const x=column(i);
    for(const side of BOTH) {
      for(let slot=0;slot<24;slot++) {
        const z=.311+slot*.109;
        box('ink',[x+side*.342,-.148,z],[.014,.01,.019]);
      }
    }
  }
}

function cartridge(parts,kind){
  const {box,panel,print,pipe}=parts;
  const bank=UNITS[kind];
  bank.forEach((type,row)=>{
    const z=height(row);
    box(metal[kind],[0,-.075,z],[.681,.085,.451]);
    box('ink',[0,-.109,z-.225],[.668,.064,.018]);
    if(type==='disk'||type==='patch'){
      for(const side of BOTH){
        const level=z+side*.11;
        print(type==='disk'?'drives':'switch',[0,-.12,level],.592,.201);
        box('dark',[0,-.132,level-.103],[.606,.043,.017]);
        print('pulse',[0,-.157,level-.101],.47,.021,row+side);
      }
    }else if(type==='air'){
      print('perforated',[0,-.122,z],.622,.403);
      for(const side of BOTH){
        const x=side*.154;
        pipe('steel',[x,-.12,z],[x,-.142,z],.149,20,.137);
        pipe('ink',[x,-.142,z],[x,-.146,z],.125,20);
      }
      print('pulse',[0,-.124,z+.173],.353,.022,row);
    }else if(type==='meter'){
      print('audio',[0,-.121,z+.059],.61,.244);
      print('slats',[0,-.121,z-.127],.398,.109);
    }else{
      panel('ink',[0,-.141,z+.019],[.616,.063,.366],1,.023,.009,2);
      print(type,[0,-.175,z+.019],.56,.317,row);
      print('pulse',[.113,-.126,z-.194],.233,.018,row);
      box('brass',[-.192,-.139,z-.19],[.124,.041,.013]);
    }
  });
  box('dark',[0,-.088,2.733],[.678,.074,.173]);
  print('slats',[.038,-.129,2.739],.428,.132);
  for(const side of BOTH)box('silver',[side*.314,-.147,1.56],[.012,.036,2.576]);
}

function fanCover({hoop,pipe,cap},x,z) {
  for(const r of [.052,.092,.127])hoop('steel',[x,-.214,z],1,r,.0038,18,4);
  for(const tilt of BOTH)
    pipe('silver',[x-.094,-.21,z-.094*tilt],[x+.094,-.21,z+.094*tilt],.0047,5,.0047,false);
  cap('aged',[x,-.213,z],1,.022,.014,10);
}

function patch({cord,box,pipe},z,kind,row){
  // The plug centres follow the 12-column, two-line patch strip in the print.
  const reverse=row%2?1:-1;
  for(let j=0;j<7;j++){
    const colour=jackets[(j<3?kind:kind+2)%jackets.length];
    const loom=j<3;
    const rank=loom?j-1:j-4.5;
    const from=reverse*((loom?-4.5:3)+rank)*.0466;
    const to=reverse*(loom?1.5+rank:3-rank)*.0466;
    const top=z+.108+(loom?.034:-.039);
    const low=z-.111+(loom?-.039:.034);
    const reach=loom?-.276+rank*.014:-.224-.022*(j%4);
    for(const [x,level] of [[from,top],[to,low]]){
      box('steel',[x,-.145,level],[.032,.049,.029]);
      box(colour,[x,-.17,level],[.027,.024,.025]);
      pipe(colour,[x,-.166,level],[x,-.195,level],.012,5,.008,false);
    }
    if(loom){
      const neck=[reverse*(-.085+rank*.014),reach-.012,z];
      const lead=bezier([from,-.193,top],[from,reach,top],[neck[0]-reverse*.089,neck[1],z+.044],neck,6);
      const tail=bezier(neck,[neck[0]+reverse*.089,neck[1],z-.044],[to,reach,low-.083],[to,-.193,low],7);
      cord(colour,[...lead,...tail.slice(1)],.0072,5);
      if(rank===0)pipe('steel',[neck[0]-.013*reverse,neck[1],z+.007],[neck[0]+.013*reverse,neck[1],z-.007],.027,7);
    }else cord(colour,bezier([from,-.193,top],[from,reach-.045,top-.071],
      [to,reach-.031,low-.064],[to,-.193,low],12),.0072,5);
  }
}

function trim(parts,kind){
  const {pipe,cap,cord,box}=parts;
  UNITS[kind].forEach((type,row)=>{
    const z=height(row);
    for(const side of BOTH){
      const x=side*.318;
      for(const dz of [-.167,.167])cap('cool',[x,-.17,z+dz],1,.013,.013,6);
      if(type!=='patch'){
        const handle=[[x,-.14,z-.083],[x,-.193,z-.083],[x,-.204,z-.069],
          [x,-.204,z+.069],[x,-.193,z+.083],[x,-.14,z+.083]];
        cord('steel',handle,.009,5);
      }
    }
    if(type==='patch')patch(parts,z,kind,row);
    else if(type==='air')for(const side of BOTH)fanCover(parts,side*.154,z);
    else if(type==='disk'){
      for(const side of BOTH)for(let i=0;i<6;i++){
        const x=(i-2.5)*.097;
        box(i===2?'signal':'steel',[x,-.132,z+side*.11-.056],[.071,.021,.026]);
        box('ink',[x,-.144,z+side*.11-.055],[.05,.009,.009]);
      }
    }else if(type==='meter'){
      for(const side of BOTH){
        pipe('dark',[side*.25,-.12,z-.118],[side*.25,-.181,z-.118],.043,12,.037);
        box('gold',[side*.25,-.184,z-.102],[.007,.009,.024]);
      }
    }else for(let i=0;i<5;i++){
      const x=-.058-.031*i;
      cap(i?'silver':'signal',[x,-.161,z-.194],1,.012,.026,6);
    }
  });
}

export function racks(factory,axis) {
  const cabinets=[],fans=[];
  const columns=UNITS.map(()=>[]);
  for(let j=0;j<10;j++){
    if(j===2||j===6)continue;
    for(const side of BOTH){
      const station=offset(axis,center(j),side*FACE,0,turn(side));
      cabinets.push(station);
      factory.block('ServiceTunnel · rack face',station,[0,.777,1.561],[2.46,2.069,3.122]);
      for(const sign of BOTH)
        factory.block('ServiceTunnel · cable shield',station,[sign*1.271,.978,1.156],[.206,.796,.537]);
      for(let i=0;i<3;i++){
        const kind=(j+i+(side<0?2:0))%UNITS.length;
        const position=offset(station,column(i));
        columns[kind].push(position);
        UNITS[kind].forEach((type,row)=>{
          if(type==='air')for(const sign of BOTH)fans.push(offset(position,sign*.154,-.174,height(row)));
        });
      }
    }
  }
  factory.batch('rack spine',cabinets,frame);
  factory.batch('rack returns',cabinets,returns,{range:5.3});
  columns.forEach((placements,kind)=>{
    factory.batch('file '+kind,placements,parts=>cartridge(parts,kind),{range:32});
    factory.batch('leads '+kind,placements,parts=>trim(parts,kind),{range:4.8});
  });
  rotorFrames(factory,'power supply fans',fans,.119,7.5,3.93);
  // Individual tags are a single batch, including the reversed file.
  factory.batch('machine numbers',[axis],({print})=>{
    let serial=0;
    for(let j=0;j<10;j++)if(j!==2&&j!==6)for(const side of BOTH) {
      for(let i=0;i<3;i++)print('n'+serial++,[center(j)+side*(column(i)-.243),side*(FACE-.141),2.73],
        [-side*.151,0,0],.15);
    }
  },{printOnly:true});
}
