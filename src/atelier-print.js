// The reservoir charts, marked-up cue sheets and enamel badges share one
// typographic plate. Nothing is fetched or redrawn on the animation tick.
import {CanvasTexture,SRGBColorSpace} from 'three';
import {TOKENS} from './runtime/tokens.js';
import {mulberry32,palette,TAU} from './field.js';

export const PRINT={
  map:[0,0,1536,480],clock:[1536,0,480,480],
  notes:[[0,488,280,376],[288,488,280,376],[576,488,280,376],[864,488,280,376]],
  badge:[1152,488,408,148],air:[1568,488,472,148],ward:[1152,646,888,206],
  serial:[0,878,364,144],studio:[374,878,742,144],
  channel:[1126,878,442,144]
};
export function printRoom(small) {
  const canvas=document.createElement('canvas');
  const factor=small?.75:1;
  canvas.width=2048*factor;canvas.height=1024*factor;
  const pen=canvas.getContext('2d');
  pen.scale(factor,factor);
  const random=mulberry32(94587);
  const ink=key=>palette[key];
  function card([x,y,w,h],fill,draw) {
    pen.save();
    pen.translate(x,y);
    pen.beginPath();pen.rect(0,0,w,h);pen.clip();
    pen.fillStyle=ink(fill);pen.fillRect(0,0,w,h);
    pen.textAlign='center';pen.textBaseline='middle';
    draw(w,h);
    pen.restore();
  }
  function title(line,x,y,size,key,width,style='600',face='display') {
    pen.fillStyle=ink(key);
    pen.font=style+' '+size+'px '+TOKENS.font[face];
    pen.fillText(line,x,y,width);
  }
  function path(key,width,points,fill=false) {
    pen.lineJoin=pen.lineCap='round';pen.beginPath();
    for(const [x,y] of points)pen.lineTo(x,y);
    if(fill){pen.fillStyle=ink(key);pen.fill()}
    if(width){pen.lineWidth=width;pen.strokeStyle=ink(key);pen.stroke()}
  }
  function circle(x,y,r,key,width=0) {
    pen.beginPath();pen.arc(x,y,r,0,TAU);
    if(width){pen.strokeStyle=ink(key);pen.lineWidth=width;pen.stroke()}
    else {pen.fillStyle=ink(key);pen.fill()}
  }
  function border(w,h,key,margin=7,weight=3) {
    pen.lineWidth=weight;pen.strokeStyle=ink(key);
    pen.strokeRect(margin,margin,w-margin*2,h-margin*2);
  }
  function banner(line,x,y,size,key,width) {
    title(line,x,y,size,key,width,'600','serif');
    for(const side of [-1,1])for(let i=0;i<3;i++) {
      const outer=(width*.6-i*size*.175);
      path(key,size*.033,[[x+side*(width*.52-i*.5),y+(i-1)*size*.12],
        [x+side*outer,y+(i-1)*size*.12]]);
    }
  }
  // A cut-paper survey map. The contours bend around the same river and
  // silhouettes as the railway timetable on each writing desk.
  function chart() {
    const water=t=>253+52*Math.cos(t*.007+1.2)-37*Math.cos(t*.012);
    for(let j=0;j<46;j++) {
      const sx=random()*1550,sy=random()*500;
      const r=25+random()*130;
      pen.globalAlpha=.26;
      for(let i=0;i<7;i++) {
        const points=[];
        for(let k=0;k<53;k++) {
          const a=k/52*TAU;
          const radius=(r-i*7)*(1+.12*Math.sin(4*a+j)+.14*Math.cos(3*a+j));
          points.push([sx+Math.cos(a)*radius,sy+Math.sin(a)*radius*.69]);
        }
        path('inlet',1.5,points);
      }
    }
    pen.globalAlpha=1;
    const bank=side=>Array.from({length:97},(_,j)=>{
      const x=j*16;
      return [x,water(x)+side*(27+14*Math.sin(.017*x)+9*Math.cos(.012*x))+random()*6];
    });
    const lake=[...bank(-1),...bank(1).reverse()];
    path('inlet',1,lake,true);path('summer',3,lake);
    pen.globalAlpha=.23;
    for(let i=1;i<26;i++)path('foam',1,[[i*60,0],[i*60,480]]);
    for(let i=1;i<8;i++)path('foam',1,[[0,i*60],[1536,i*60]]);
    pen.globalAlpha=1;
    // Stylised ridge hatching and three small tower clusters.
    for(let i=0;i<91;i++) {
      const x=31+random()*1487,y=16+random()*435;
      if(Math.abs(y-water(x))<94||x<505&&y<130)continue;
      const h=6+random()*15;
      path('patina',2,[[x-h,y+h*.7],[x,y-h*.43],[x+h*.83,y+h*.48]]);
      path('patina',0,[[x,y-h*.43],[x+h*.83,y+h*.48],[x+h*.14,y+h*.18]],true);
    }
    const stations=[[136,255,'LOWER WORKS'],[417,296,'WESTBANK'],[703,193,'THE FORUM'],[1019,244,'MERIDIAN'],[1338,150,'KESTREL']];
    const route=stations.map(([x,y])=>[x,y]);
    path('pupil',13,route);path('flax',6,route);
    for(const [i,[x,y,name]] of stations.entries()) {
      const hand=i===2?-1:1;
      path('tag',2,[[x,y],[x,y+hand*46]]);
      circle(x,y,21,'pupil');circle(x,y,19,'flax',3);circle(x,y,10,'noon');
      pen.fillStyle=ink('pupil');pen.fillRect(x-123,y+hand*69-20,246,40);
      title(name,x,y+hand*69,25,'quartz',230,'700');
      if(i===3)for(let k=-3;k<=3;k++){
        const h=31-4*Math.abs(k)+11*Math.cos(k*2.1);
        pen.fillStyle=ink('tag');pen.fillRect(x+11*k-4,y-25-h,8,h);
      }
    }
    pen.fillStyle=ink('pupil');pen.fillRect(23,20,508,109);
    title('THE  RELAY',275,63,66,'noon',481,'500','serif');
    title('M O R N I N G    D E S P A T C H     /     0 4',275,108,18,'foam',454);
    title('H I G H W A T E R     •     R A I L W A Y    S U R V E Y',1097,423,22,'foam',650);
    for(const r of [32,40])circle(1456,77,r,'tag',2);
    for(let i=0;i<8;i++){
      const a=TAU*i/8,r=i%2?28:51;
      path('flax',0,[[1456+7*Math.cos(a),77-7*Math.sin(a)],[1456+Math.sin(a)*r,77+Math.cos(a)*r],[1456,77]],true);
    }
    border(1536,480,'inlay',8,3);
  }
  card(PRINT.map,'smoked',chart);
  card(PRINT.clock,'pupil',()=>{
    for(const r of [178,228])circle(240,240,r,'inlay',4);
    for(let i=0;i<60;i++){
      const a=i*TAU/60;
      const loc=r=>[240+Math.sin(a)*r,240-Math.cos(a)*r];
      path('noon',i%5?2:6,[loc(i%5?204:188),loc(217)]);
      if(!(i%5))title(String(i/5||12),...loc(148),33,'quartz',54,'500','serif');
    }
    title('T H E   R E L A Y',240,180,18,'inlay',170);
    title('M E R I D I A N',240,304,12,'inlay',132);
  });
  for(const [i,rect] of PRINT.notes.entries())card(rect,i===2?'tag':'quartz',(w,h)=>{
    const titleText=['Running order','Camera notes','Costume fitting','Lake crossing'][i];
    border(w,h,'twine',12,2);
    title('H I G H W A T E R    /    '+(i+1),140,34,13,'seam',248);
    title(titleText,140,67,29,'pupil',237,'italic 600','serif');
    path('wax',2,[[28,90],[251,90]]);
    pen.textAlign='left';
    const names=['Stage call   08.45','Check the lamps','Overture','The night ferry','Return to shore','Close at the bell'];
    for(let k=0;k<9;k++){
      const y=112+k*26;
      path('binding',.95,[[28,y+9],[250,y+9]]);
      if(k===3||k===5||k===1)title(names[(i+k)%6],32,y,15,'smoked',213,'italic 500','serif');
      else {
        let x=30;
        for(let j=0;j<3+random()*4;j++){
          const steps=8+Math.round(random()*14);
          const points=[];
          for(let p=0;p<steps&&x<241;p++,x+=2)points.push([x,y+3-Math.sin(p*2)*random()*7-10*random()**6]);
          if(points.length)path('smoked',1.6,points);
          x+=7;
        }
      }
    }
    pen.beginPath();pen.ellipse(99,190,75,15,-.055,0,TAU);
    pen.strokeStyle=ink('signal');pen.lineWidth=2;pen.stroke();
    title('✓',207,296,31,'signal',39);
  });
  card(PRINT.badge,'lake',(w,h)=>{
    border(w,h,'inlay');title('A L D E R',204,59,57,'quartz',362,'600','serif');
    title('T E L E V I S I O N    /    0 3',204,112,21,'flax',338);
  });
  card(PRINT.air,'flag',(w,h)=>{border(w,h,'flax');title('ON   AIR',236,78,94,'noon',415)});
  card(PRINT.ward,'lake',(w,h)=>{
    border(w,h,'inlay',7,4);title('THE  WARDROBE',444,91,84,'quartz',770,'500','serif');
    title('C U T T I N G    &    F I T T I N G S',444,162,24,'noon',680);
  });
  card(PRINT.serial,'pupil',(w,h)=>{
    border(w,h,'silver',6,2);title('TV   ZOOM',182,47,38,'glint',317);
    title('1   :   2.8      25 — 140',182,104,27,'flax',323);
  });
  card(PRINT.studio,'smoked',()=>banner('BRIEFING   THEATRE',371,74,56,'noon',568));
  card(PRINT.channel,'pupil',(w,h)=>{border(w,h,'flax');title('STUDIO   3',221,76,65,'noon',385)});
  const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;
  texture.anisotropy=small?2:4;texture.name='Atelier · transfers';
  return texture;
}
