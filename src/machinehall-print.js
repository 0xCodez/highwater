import {CanvasTexture,FrontSide,ShaderMaterial,SRGBColorSpace} from 'three';
import {TOKENS} from './runtime/tokens.js';
import {color,mulberry32,palette as ink,TAU,two} from './field.js';

// One permanent atlas. Its small status lights, sweep and oscilloscope beam
// are driven by shader time, without painting or uploading canvases in play.
const SIZE=2048;
const PAPER=0,FACE=1,SCOPE=2,MONITOR=3,LIT=4,INDICATOR=5,FILTER=6,DIAL=7;
const VERTEX=/*glsl*/`
attribute vec4 legend; // normalised panel XY, finish, instrument phase
varying vec2 tile;
varying vec4 page;
varying vec3 point;
void main(){
  point=(modelMatrix*vec4(position,1.)).xyz;
  tile=uv;
  page=legend;
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}`;
const FRAGMENT=/*glsl*/`
uniform sampler2D sheets; // sRGB silk screen and engraved anodised metal
uniform float uClock;     // shared game time
uniform vec3 trace;       // scope phosphor
uniform vec3 pilot;       // warm incandescent lamp
uniform vec3 green;       // green status diode
uniform vec3 uTraveller;  // current boarding location
uniform vec3 arena;       // launch centre and pad radius
varying vec2 tile;
varying vec4 page;
varying vec3 point;
void main(){
  vec3 paint=texture(sheets,tile).rgb;
  vec2 p=page.xy;
  float kind=page.z;
  float t=uClock;
  vec3 normal=normalize(cross(dFdx(point),dFdy(point)));
  vec3 view=normalize(cameraPosition-point);
  float incidence=abs(dot(normal,view));
  float glass=pow(1.-incidence,4.);
  float light=clamp(.85+.21*p.y,.55,1.);
  if(kind<1.5){
    paint*=light*(.56+.18*incidence);
    paint+=vec3(.027)*glass;
  } else if(kind<3.5){
    float scan=fract(t*.391+page.w)-.5*p.x-.5;
    float wave=.18*sin(p.x*15.+t*3.)+.078*sin(p.x*31.-t*4.)+.033*sin(p.x*44.+t*3.);
    float signal=1.-smoothstep(.006,.017+fwidth(p.y)*.76,abs(p.y+.071-wave));
    float viewport=(1.-smoothstep(.82,.86,abs(p.x)))*(1.-smoothstep(.48,.5,abs(p.y)));
    if(kind<2.5)paint+=trace*signal*viewport*(.52+.83*fract(-scan));
    paint*=1.08+.23*exp(-abs(scan)*31.);
    paint+=trace*(.014+.21*exp(-abs(scan)*110.)*viewport);
    paint+=vec3(.04)*glass;
  } else if(kind<4.5){
    paint*=1.04+.29*light;
    if(page.w>199.){
      float angle=(page.w-200.+.5)*6.2831853/48.-1.5707963;
      vec2 disc=arena.xy+arena.z*vec2(cos(angle),sin(angle));
      float activeStation=1.-smoothstep(1.32,2.8,distance(disc,uTraveller.xz));
      paint+=pilot*activeStation*(.18+.93*step(.92,abs(p.y)));
    }
  } else if(kind<5.5){
    vec2 bulb=p*vec2(5.,1.);
    float phase=floor(bulb.x)*25.123+page.w*83.;
    bulb.x=fract(bulb.x)*2.-1.;
    float d=length(bulb*vec2(1.,.6));
    float blink=smoothstep(-.45,.52,sin(phase+t*5.)+.62*sin(phase*7.+t*12.));
    vec3 tint=mix(green,pilot,step(.76,fract(phase)));
    paint+=tint*(.23+1.91*blink)*(exp(-5.8*d)+1.-smoothstep(.18,.31,d));
  } else {
    if(kind>6.5&&length(p)>.993)discard;
    paint*=.61+.18*light;
  }
  gl_FragColor=vec4(paint,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function machinePrint(world) {
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=SIZE;
  const pen=sheet.getContext('2d',{alpha:false});
  const gen=mulberry32(721430);
  const tiles={};
  const dye=key=>ink[key]??key;
  const rect=(key,x,y,w,h)=>{pen.fillStyle=dye(key);pen.fillRect(x,y,w,h)};
  const round=(key,x,y,w,h,r=4)=>{
    pen.fillStyle=dye(key);pen.beginPath();pen.roundRect(x,y,w,h,r);pen.fill();
  };
  const dot=(key,x,y,r)=>{
    pen.fillStyle=dye(key);pen.beginPath();pen.arc(x,y,r,0,TAU);pen.fill();
  };
  function line(key,width,...points){
    pen.strokeStyle=dye(key);pen.lineWidth=width;
    pen.beginPath();pen.moveTo(...points[0]);
    for(const point of points.slice(1))pen.lineTo(...point);
    pen.stroke();
  }
  function text(string,x,y,size,key='mist',width=SIZE,align='left'){
    pen.fillStyle=dye(key);
    pen.font='bold '+size+'px '+TOKENS.font.display;
    pen.textAlign=align;pen.textBaseline='middle';
    pen.fillText(string,x,y,width);
  }
  const panel=(w,h,keys=['iron','soot','coal'])=>{
    const gradient=pen.createLinearGradient(0,0,0,h);
    keys.forEach((key,i)=>gradient.addColorStop(i/(keys.length-1),dye(key)));
    rect(gradient,0,0,w,h);
    rect('pupil',0,h-3,w,3);
    rect('slate',0,0,w,2);
    for(let i=0;i<h;i++){
      pen.globalAlpha=.012+.036*gen();
      rect(gen()<.6?'pupil':'silver',0,i,w,1);
    }
    pen.globalAlpha=1;
  };
  const screw=(x,y,r=5)=>{
    dot('pupil',x,y+1,r+2);dot('slate',x,y,r);
    dot('binding',x-1,y-1,r*.76);
    line('coal',r*.42,[x-r*.6,y+r*.33],[x+r*.6,y-r*.33]);
  };
  function tile(name,x,y,w,h,mode,draw) {
    tiles[name]=[(x+2)/SIZE,1-(y+h-2)/SIZE,(w-4)/SIZE,(h-4)/SIZE,mode];
    pen.save();pen.translate(x,y);pen.beginPath();pen.rect(0,0,w,h);pen.clip();
    rect('pupil',0,0,w,h);
    draw(w,h);
    pen.restore();
  }
  function grille(x,y,columns,rows,pitch=9) {
    for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
      const u=x+(col+row%2*.5)*pitch,v=y+row*pitch*.88;
      dot('slate',u,v+1,pitch*.37);
      dot('pupil',u,v,pitch*.37);
    }
  }
  function terminal(title,mode) {
    return (w,h)=>{
      const glow=pen.createRadialGradient(298,132,2,286,144,324);
      glow.addColorStop(0,ink.lake);glow.addColorStop(1,ink.pupil);
      pen.globalAlpha=.46;rect(glow,0,0,w,h);pen.globalAlpha=1;
      for(let y=54;y<h-54;y+=23)line('smoked',1,[24,y],[w-24,y]);
      for(let x=25;x<w-16;x+=24)line('smoked',1,[x,51],[x,h-57]);
      rect('inlet',24,23,11,19);
      text(title,47,33,22,'foam');
      text('HW  /  48',w-25,33,18,'inlay',140,'right');
      if(mode===0) {
        for(let i=0;i<15;i++)rect('summer',40+37*i,h*.54,2,9);
        text('AC    5 V       2 ms',30,h-31,19,'foam');
        text('CH 1    50 Hz',w-26,h-31,19,'noon',200,'right');
      }else if(mode===1) {
        for(let j=0;j<3;j++){
          const base=102+j*72;
          text(['A   SUPPLY','B   RETURN','C   LOAD'][j],24,base-19,16,'foam');
          const lit=[12,15,18][j];
          for(let i=0;i<25;i++)rect(i>=lit?'smoked':i>13?'worklight':'foam',28+14*i,base,9,18);
          text(['18.4°','23.6°','72 %'][j],w-38,base-3,43,'glint',160,'right');
        }
        text('CLOSED LOOP      /      PUMP  02',24,h-28,17,'summer');
      }else{
        for(let i=0;i<48;i++){
          const angle=TAU*(i+.5)/48;
          pen.save();pen.translate(158,190);pen.rotate(angle);
          round(i%6?'foam':'worklight',92,-3,21,7,2);pen.restore();
        }
        text('48',158,175,65,'glint',140,'center');
        text('CHANNELS',158,219,17,'summer',140,'center');
        for(let i=0;i<8;i++){
          const y=84+i*30;
          text('BANK '+String.fromCharCode(i+65),316,y,16,'foam');
          for(let j=0;j<6;j++)rect(j===0?'noon':'inlet',429+22*j,y-6,16,13);
        }
        text('CARRIER STABLE',w-28,h-26,15,'inlay',280,'right');
      }
      pen.globalAlpha=.096;
      for(let j=0;j<h;j+=4)rect('pupil',0,j,w,2);
    };
  }
  tile('scan',0,0,608,352,SCOPE,terminal('LINE TEST   /   PHASE A',0));
  tile('temp',608,0,608,352,MONITOR,terminal('COOLING CIRCUIT',1));
  tile('ring',1216,0,608,352,MONITOR,terminal('LAUNCH ARRAY',2));
  tile('pulse',1824,0,224,28,INDICATOR,()=>{});
  tile('keypad',1824,32,224,320,FACE,(w,h)=>{
    panel(w,h);
    for(let j=0;j<5;j++)for(let i=0;i<3;i++){
      const x=14+i*68,y=14+j*59;
      round('pupil',x,y,60,52);round(j===4?'signal':'iron',x+3,y+3,54,43);
      text(['1','2','3','4','5','6','7','8','9','−','0','+','R','S','OK'][i+j*3],x+30,y+26,21,'cloud',45,'center');
    }
  });
  tile('drives',0,352,672,240,FACE,(w,h)=>{
    panel(w,h);
    for(let i=0;i<6;i++){
      const x=7+110*i;
      round('pupil',x,7,106,223,7);
      round('iron',x+4,10,98,213,6);
      rect('soot',x+6,13,94,204);
      grille(x+12,21,8,9,10);
      rect('pupil',x+10,107,85,44);
      text('SAS   '+two(1+i),x+17,120,13,'mist',73);
      for(let k=0;k<24;k++)rect('chalk',x+14+3.12*k,134,.6+gen()*1.8,9);
      round('coal',x+11,159,83,46,4);
      round(i===3?'poppy':'slate',x+14,162,76,39);
      rect('pupil',x+24,174,55,7);rect('iron',x+24,184,55,5);
      dot('foam',x+15,213,3);dot(i===1?'pollen':'inlet',x+27,213,3);
    }
  });
  tile('switch',672,352,672,240,FACE,(w,h)=>{
    panel(w,h,['slate','iron','soot']);
    text('NETWORK SWITCH',27,27,17,'thread');
    text('UPLINK     A  /  B',w-29,27,14,'noon',200,'right');
    for(let i=0;i<12;i++)for(let j=0;j<2;j++){
      const x=22+i*53,y=60+86*j;
      rect('pupil',x-3,y-3,51,50);
      rect('silver',x,y,45,43);
      rect('pupil',x+4,y+4,37,30);rect('pupil',x+15,y+27,15,12);
      for(let tooth=0;tooth<8;tooth++)rect('brass',x+8+4*tooth,y+6,2,10);
      dot((j+i)%3?'foam':'worklight',x+5,y+55,4);
      text(two(1+i+12*j),x+15,y+56,13,'thread');
    }
    for(const x of [11,w-11])for(const y of [18,h-15])screw(x,y,4);
  });
  tile('board',1344,352,704,240,FACE,(w,h)=>{
    panel(w,h,['enamel','smoked','lake']);
    for(let i=0;i<31;i++){
      const x=28+i*21,y=16+gen()*90;
      line(i%5?'patina':'inlay',2,[x,8],[x,y],[x-17,y+17],[x-17,h-12]);
      dot('twine',x,y,3);
    }
    for(let i=0;i<9;i++){
      const x=95+i*57;
      for(let j=0;j<12;j++)rect('inlay',x-4,48+j*10,50,5);
      rect('pupil',x,39,42,134);rect('coal',x+1,42,39,127);
      dot('mist',x+9,52,3);
    }
    for(const x of [17,w-17])for(const y of [14,h-15])screw(x,y,6);
    text('LINE DRIVER   /   12 V     REV. 04',421,213,16,'foam',256);
  });
  tile('perforated',0,592,416,240,FILTER,(w,h)=>{
    panel(w,h,['iron','soot','soot']);grille(7,6,60,40,6.8);
  });
  tile('audio',416,592,528,240,FACE,(w,h)=>{
    pen.scale(w/600,1);
    panel(600,h,['binding','distant','slate']);
    for(let i=0;i<2;i++){
      const x=74+i*284;
      round('coal',x-28,27,224,136,12);
      round('tag',x-22,32,212,123,10);
      for(let tick=0;tick<27;tick++){
        const a=(tick-13)*.048,r=tick%5?117:102;
        const point=d=>[x+84+d*Math.sin(a),186-d*Math.cos(a)];
        line(tick>21?'flag':'pupil',3,point(r),point(130));
      }
      line('signal',3,[x+84,151],[x+64+i*61,56]);
      text(i?'RETURN':'INPUT',x+85,198,20,'pupil',170,'center');
    }
    for(const x of [16,584])for(const y of [15,h-14])screw(x,y);
  });
  // The two manifolds read differential pressure. The centre ammeter
  // on the DC board sits between supply and return voltmeters.
  const dials=[['volts','VOLTS',10,48],['amps','AMPS',1,3.3],
    ['flow','BAR',1,4.8],['return','BAR',1,3.6]];
  dials.forEach(([name,unit,step,value],i)=>tile(name,944+i*184,592,184,184,DIAL,w=>{
    pen.scale(w/240,w/240);
    const pale=i%2,tick=pale?'undershirt':'glint';
    dot(pale?'tag':'smoked',120,120,118);
    const mark=(divisions,r)=>{
      const angle=(divisions-4)*.575;
      return [120+Math.sin(angle)*r,120-Math.cos(angle)*r];
    };
    for(let j=0;j<=40;j++) {
      line(j>34?'poppy':tick,j%5?2:4,mark(j/5,j%5?92:83),mark(j/5,102));
      if(j%5===0)text(String(j/5*step),...mark(j/5,68),16,tick,24,'center');
    }
    text(unit,120,157,14,tick,92,'center');
    text('H W',120,189,12,pale?'seam':'inlay',74,'center');
    line('poppy',4,[120,120],mark(value/step,87));dot('brass',120,120,10);
  }));
  tile('relay',944,776,736,56,LIT,(w,h)=>{
    rect('soot',0,0,w,h);
    text('LAUNCH RELAY    /    LINE STATUS',w/2,h/2,29,'summer',w-32,'center');
  });
  tile('serial',1680,592,368,240,FACE,(w,h)=>{
    panel(w,h,['tag','chalk','twine']);
    text('HIGHWATER',26,42,33,'pupil');
    text('DATA SYSTEMS    /    RACK  48 U',27,81,17,'soot');
    line('tarnish',3,[26,102],[w-24,102]);
    for(let i=0;i<100;i++)rect('pupil',31+i*3,124,.5+gen()*2,44);
    text('HW   0428    R   2130    16 A',26,198,18,'pupil');
  });
  const signs=[
    ['grove','BLUE HATCH','FLOWER GROVE','ocean'],['launch','LAUNCH HALL','DISCS  01 – 48','lake'],
    ['service','SERVICE','BLUE HATCH    /    CONTROL','lake'],['repair','REPAIR BENCH','LINE TEST    /    02','signal'],
    ['supply','DISTRIBUTION','48 V    /    DIRECT CURRENT','smoked'],['cool','AIR HANDLING','RETURN    /    02','ocean'],
    ['control','RELAY CONTROL','LAUNCH  CIRCUIT','smoked'],['pump','COOLANT','SUPPLY    /    RETURN','lake']
  ];
  signs.forEach(([name,title,small,base],i)=>{
    tile(name,i%2*1024,832+Math.floor(i/2)*144,1024,144,LIT,(w,h)=>{
      rect(base,0,0,w,h);
      rect('pupil',6,6,w-12,h-12);
      rect(base,14,14,119,116);
      if(i<3){
        line('glint',10,[40,66],[74,35],[107,66]);
        line('glint',10,[74,37],[74,108]);
      }else{
        for(let k=0;k<3;k++)line('glint',9,[32+25*k,94],[56+25*k,47]);
      }
      text(title,163,77,63,'glint',533);
      line('enamel',3,[723,32],[723,h-32]);
      for(const [j,phrase] of small.split(/\s+\/\s+|  (?=\d)/).entries())
        text(phrase,748,small.includes('  ')?52+j*41:74,25,'inlay',246);
    });
  });
  tile('key',0,1408,640,256,FACE,(w,h)=>{
    panel(w,h,['smoked','soot','pupil']);
    for(let j=0;j<5;j++)for(let i=0;i<14;i++){
      if(j===4&&i>2&&i<10)continue;
      const x=11+i*44,y=12+j*47;
      round('coal',x,y,42,45);
      round(i===13&&j===2?'signal':'slate',x+2,y+2,38,36);
      tiles['cap'+(j*14+i)]=[(x+2)/SIZE,1-(1408+y+38)/SIZE,38/SIZE,36/SIZE,FACE];
      text(j===4?'':('1234567890+-  QWERTYUIOP[]  ASDFGHJKL;    ZXCVBNM,./    '[i+j*14]??''),x+13,y+11,13,'cloud',30,'center');
    }
    round('iron',144,202,302,37);
  });
  tile('schema',640,1408,640,256,PAPER,(w,h)=>{
    panel(w,h,['facade','tag','chalk']);
    for(let i=0;i<64;i++)rect('nylon',i*10,3,1,h);
    for(let i=0;i<26;i++)rect('nylon',3,i*10,w,1);
    for(let j=0;j<5;j++){
      const y=35+j*37;
      line('lake',3,[31,y],[297,y],[317,y+14],[513,y+14]);
      for(let i=0;i<6;i++){
        const x=52+i*64;
        dot('smoked',x,y,8);dot('tag',x,y,5);
        if((i+j)%4===0)line('poppy',3,[x,y],[x,y+17],[x+62,y+17]);
      }
      text('R'+two(10+j),548,y+4,15,'smoked');
    }
    text('LAUNCH ARRAY    /    LINE ASSIGNMENTS',26,229,17,'lake');
    text('04 / B',537,229,17,'signal');
  });
  tile('slats',1280,1408,512,256,FILTER,(w,h)=>{
    panel(w,h);
    for(let j=0;j<13;j++){
      round('pupil',19,14+j*18,w-38,12,5);
      rect('slate',28,25+j*18,w-56,2);
    }
  });
  tile('hazard',1792,1408,256,256,PAPER,(w,h)=>{
    panel(w,h,['noon','inlay','pollen']);
    line('pupil',13,[126,36],[210,178],[42,178],[126,36]);
    line('pupil',11,[136,80],[111,123],[141,117],[117,157]);
    text('ISOLATE',128,218,24,'pupil',196,'center');
  });
  for(let i=0;i<48;i++)tile('n'+i,i%16*128,1664+Math.floor(i/16)*128,128,128,LIT,()=>{
    rect('pupil',0,0,128,128);
    text(two(i+1),64,68,89,i%6===0?'noon':'glint',103,'center');
    rect('soot',4,64,120,2);
  });
  const map=new CanvasTexture(sheet);
  map.colorSpace=SRGBColorSpace;
  map.anisotropy=4;
  const {x,y,launch}=world.app.data.arena;
  const material=new ShaderMaterial({
    vertexShader:VERTEX,fragmentShader:FRAGMENT,side:FrontSide,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    uniforms:{sheets:{value:map},uClock:world.lights.state.uClock,
      uTraveller:world.lights.state.uTraveller,arena:{value:[x,y,launch]},
      trace:{value:color('foam')},pilot:{value:color('worklight')},green:{value:color('inlet').lerp(color('foam'),.49)}}
  });
  return {tiles,material};
}
