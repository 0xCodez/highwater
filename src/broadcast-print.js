import {CanvasTexture,SRGBColorSpace} from 'three';
import {TOKENS} from './runtime/tokens.js';
import {palette,TAU,mulberry32} from './field.js';

// One atlas of original, locally typeset transfers shared by the scenery,
// the two control cameras and the listening room. Pixel units, top left.
export const plate={
  albums:[[0,0,384,512],[384,0,384,512],[768,0,384,512]],
  relay:[1152,0,896,212],live:[1152,212,448,128],hall:[1600,212,448,128],
  sound:[1152,340,448,164],reel:[1600,340,448,164],
  meters:[0,512,512,196],scale:[512,512,512,196],scope:[1024,512,320,196],
  bars:[1344,512,352,196],line:[1696,512,352,196],
  cameras:[[0,708,400,162],[400,708,400,162]],exit:[800,708,600,162],tuner:[1400,708,648,162],
  mixer:[0,870,480,154],mic:[480,870,360,154],cue:[840,870,472,154],
  filter:[1312,870,368,154],label:[1680,870,368,154]
};
export function printShop(){
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=1024;
  const pen=canvas.getContext('2d'),random=mulberry32(235678);
  const rect=(x,y,w,h,tint)=>{pen.fillStyle=palette[tint];pen.fillRect(x,y,w,h)};
  const disc=(x,y,r,tint)=>{
    pen.fillStyle=palette[tint];pen.beginPath();pen.arc(x,y,r,0,TAU);pen.fill();
  };
  const text=(str,x,y,height,ink,width,weight='700',font='display')=>{
    pen.font=weight+' '+height+'px '+TOKENS.font[font];
    pen.fillStyle=palette[ink];pen.textAlign='center';pen.textBaseline='middle';pen.fillText(str,x,y,width);
  };
  const print=(tile,tint,run)=>{
    const [x,y,w,h]=tile;
    pen.save();pen.translate(x,y);pen.beginPath();pen.rect(0,0,w,h);pen.clip();
    if(tint)rect(0,0,w,h,tint);
    run(w,h);pen.restore();
  };
  const signal=(x,y,r,tint)=>{
    disc(x,y,r*.22,tint);
    pen.lineWidth=r*.107;
    pen.strokeStyle=palette[tint];
    for(const a of [0,Math.PI])for(const size of [.48,.74,1]){
      pen.beginPath();pen.arc(x,y,r*size,a-.82,a+.82);pen.stroke();
    }
  };
  for(const [i,tile] of plate.albums.entries())print(tile,['tag','lake','flag'][i],(w,h)=>{
    const key=['pupil','quartz','noon'][i],accent=['poppy','pollen','inlet'][i];
    text(['M E R I D I A N','H I G H W A T E R','N O R T H   Q U A Y'][i],w/2,46,24,key,334);
    text(['After Dark','Low Tide','Night Train'][i],w/2,99,64,key,339,'italic 700','serif');
    rect(25,141,334,3,key);
    pen.save();pen.beginPath();pen.rect(25,154,334,283);pen.clip();
    if(i===0) {
      disc(210,293,132,accent);
      for(let j=0;j<14;j++) {
        const x=14+j*27,rise=48+168*(.5+.5*Math.cos(j*.44+1.4));
        rect(x,450-rise,25,rise,key);
        for(let n=0;n<rise/12-1;n++)rect(x+5,456-rise+12*n,15,2,'inlay');
      }
      disc(92,219,27,'quartz');
    } else if(i===1){
      disc(192,287,125,'noon');disc(192,287,94,accent);
      for(let j=0;j<12;j++) {
        pen.fillStyle=palette[j%2?'inlet':'smoked'];pen.beginPath();pen.moveTo(-2,445);
        for(let k=-2;k<=390;k+=4)pen.lineTo(k,276+14*j+21*Math.sin(k*.021+j*.42));
        pen.lineTo(390,445);pen.closePath();pen.fill();
      }
    } else {
      pen.translate(192,293);pen.rotate(-.38);
      for(let j=0;j<4;j++) {
        disc((j-1.5)*103,0,101,'pupil');
        for(let n=0;n<6;n++){
          pen.lineWidth=2;pen.strokeStyle=palette['iron'];
          pen.beginPath();pen.arc((j-1.5)*103,0,51+8*n,0,TAU);pen.stroke();
        }
        disc((j-1.5)*103,0,35,j%2?accent:key);disc((j-1.5)*103,0,6,'pupil');
      }
    }
    pen.restore();
    text(['THE ALDER QUARTET','LIVE AT THE RELAY','ORCHESTRA SERIES'][i],192,472,24,key,325);
    for(let n=0;n<2950;n++) {
      pen.globalAlpha=random()*.17;
      rect(random()*w,random()*h,1+random()*3,1,n%2?'quartz':'hair');
    }
    pen.globalAlpha=1;
  });
  print(plate.relay,null,(w,h)=>{
    for(const side of [-1,1])for(let i=-1;i<=1;i++)rect(w*.5+side*302,h*.52+i*21,side*(137-28*Math.abs(i)),6,'inlay');
    text('T H E   R E L A Y',w/2,h*.55,100,'noon',554,'600','serif');
    signal(w*.5,34,32,'inlay');
    rect(w*.5-199,183,398,4,'inlay');
  });
  print(plate.live,'flag',()=>{disc(51,64,18,'noon');text('ON AIR',253,68,83,'quartz',321)});
  print(plate.hall,'smoked',()=>{signal(63,64,39,'inlay');text('STUDIO  A',268,66,59,'quartz',302)});
  print(plate.sound,'pupil',()=>{
    text('H I G H W A T E R',224,54,38,'inlay',404);
    text('MONITOR    /    SERIES  8',224,113,25,'silver',413);
  });
  print(plate.reel,'raised',()=>{
    text('RELAY   /   MASTER',224,53,39,'quartz',402);
    text('TWO TRACK      38 cm/s',224,112,29,'inlay',374);
  });
  print(plate.meters,'pupil',()=>{
    for(const x of [128,384]){
      rect(x-117,11,234,174,'tag');
      for(let k=-12;k<=12;k++){
        pen.save();pen.translate(x,183);pen.rotate(k*.055);
        rect(-1.6,-153,3.2,k%3?8:18,k<6?'pupil':'flag');
        pen.restore();
      }
      text('−20    10    5    3    0    +3',x,70,16,'coal',209);
      text('V U',x,110,21,'coal',85);
    }
  });
  print(plate.scale,'pupil',()=>{
    for(let i=0;i<=100;i++) {
      const x=18+i*4.76;
      rect(x,73,1.67,i%5===0?34:17,'noon');
      rect(x,119,1.67,i%5===0?19:10,'inlay');
      if(i%10===0)text(String(88+i*.2),x,51,20,'noon',34);
    }
    rect(18,110,476,2,'inlay');rect(177,27,3,132,'poppy');
    text('M H z       •       F M    S T E R E O',256,166,15,'cloud',404);
  });
  print(plate.scope,'pupil',(width,height)=>{
    for(let i=0;i<11;i++)rect(12+i*29,12,1,172,'patina');
    for(let i=0;i<7;i++)rect(12,12+i*28,291,1,'patina');
    pen.strokeStyle=palette.foam;pen.lineWidth=3;pen.beginPath();
    for(let i=0;i<width;i++){
      const a=i/width*TAU;
      pen.lineTo(i,height*.5+Math.sin(5*a)*37+Math.cos(12*a)*12+Math.sin(23*a)*20);
    }
    pen.stroke();
  });
  print(plate.bars,'pupil',()=>{
    for(const [i,key] of ['cloud','pollen','inlet','moss','lilac','poppy','ocean','coal'].entries()){
      rect(i*44,0,44,128,key);if(i%2)rect(i*44,128,44,22,key);
    }
    text('LINE    1    /    BARS',176,174,19,'cloud',300);
  });
  print(plate.line,'pupil',()=>{
    for(let i=0;i<13;i++){
      const max=Math.round(5+random()*9);
      for(let j=0;j<max;j++)rect(12+i*25,152-j*10,18,7,j>11?'poppy':j>8?'pollen':'inlet');
    }
    text('L E V E L S     /     P G M',176,176,16,'cloud',289);
  });
  for(const [i,tile] of plate.cameras.entries())print(tile,'smoked',()=>{
    rect(0,0,131,162,'quartz');text(String(i+1),67,88,156,'pupil',103,'900');
    signal(266,42,38,'inlay');text('RELAY',267,98,44,'cloud',216);
    text('T E L E V I S I O N',267,137,17,'tag',228);
  });
  print(plate.exit,'smoked',()=>{
    text('DRESSING ROOM',300,83,56,'quartz',512);
  });
  print(plate.tuner,'pupil',()=>{
    text('HIGHWATER    /    FM',324,52,43,'quartz',569);
    text('S T E R E O    R E C E I V E R',324,112,27,'inlay',577);
  });
  print(plate.mixer,'pupil',()=>{
    text('S T U D I O   A',240,46,34,'quartz',420);
    text('P R O G R A M    •    12',240,109,22,'inlay',433);
  });
  print(plate.mic,'flag',()=>{text('RELAY',180,83,79,'quartz',322)});
  print(plate.cue,'quartz',()=>{
    text('ON THE AIR',236,43,39,'coal',411,'700','serif');
    for(let j=0;j<4;j++)rect(35,75+16*j,271+76*random(),4,'slate');
  });
  print(plate.filter,'pupil',()=>{
    text('F  1.8    /    ZOOM',184,48,33,'cloud',328);
    text('10   12   18   25   40   75',184,114,23,'inlay',337);
  });
  print(plate.label,'quartz',()=>{
    text('SOUND ARCHIVE',184,45,34,'flag',320);
    text('Reel     •     No. 17',184,112,30,'pupil',333);
  });
  const map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;
  map.anisotropy=4;map.name='The Relay · silkscreens and dial faces';
  return map;
}
