// Enamel plaques, menus, scenic friezes and printed matter. All marks are
// drawn once at the scale of their frames. No per-frame text texture upload.
import {CanvasTexture,SRGBColorSpace} from 'three';
import {TOKENS} from './runtime/tokens.js';
import {palette as P,TAU,mulberry32} from './field.js';
import {merchandise} from './life-ledger.js';
import {M} from './dining-craft.js';

export const ART={house:0,menu:1,dawn:2,evening:3,train:4,tools:5,plan:6,coffee:7,
  voucher:8,clock:9,news:10,salon:11,suite:12,bench:13,soap:14,fern:15};
export function plaque(b,id,x,y,z,w,h,yaw=Math.PI) {
  b.panel(M.print+id,'quartz',x,y,z,w,h,yaw);
}
export function sheet(){
  const canvas=document.createElement('canvas'),cell=384;
  canvas.width=canvas.height=cell*4;
  const p=canvas.getContext('2d'),random=mulberry32(603271);
  const display=TOKENS.font.display,serif=TOKENS.font.serif;
  function page(id,w,h,bg) {
    p.setTransform(cell/w,0,0,cell/h,id%4*cell,Math.floor(id/4)*cell);
    p.fillStyle=P[bg];p.fillRect(0,0,w,h);
    p.beginPath();p.rect(0,0,w,h);p.save();p.clip();
  }
  function end(){p.restore()}
  function text(value,x,y,size,ink='tag',font=display,style='600',align='center'){
    p.fillStyle=P[ink];p.font=style+' '+size+'px '+font;p.textAlign=align;p.textBaseline='middle';p.fillText(value,x,y);
  }
  function line(ink,width,...path){
    p.strokeStyle=P[ink];p.lineWidth=width;p.lineJoin='round';p.beginPath();
    path.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.stroke();
  }
  function disc(x,y,r,ink,width=0){
    p.beginPath();p.arc(x,y,r,0,TAU);
    if(width){p.strokeStyle=P[ink];p.lineWidth=width;p.stroke()}
    else {p.fillStyle=P[ink];p.fill()}
  }
  function fill(ink,...path){
    p.beginPath();for(const [x,y] of path)p.lineTo(x,y);
    p.closePath();p.fillStyle=P[ink];p.fill();
  }
  function frame(w,h,ink='inlay'){
    for(const s of [8,13]){p.strokeStyle=P[ink];p.lineWidth=s===8?2:.8;p.strokeRect(s,s,w-2*s,h-2*s)}
    for(const x of [19,w-19])for(const y of [19,h-19])disc(x,y,1.9,ink);
  }
  // A silver fish recurs on the pass, chalkboard and the paper meal ticket.
  function fish(x,y,r,ink) {
    p.save();p.translate(x,y);p.scale(r,r);
    p.beginPath();p.moveTo(-51,0);p.quadraticCurveTo(-16,-34,34,0);
    p.quadraticCurveTo(-16,34,-51,0);p.lineWidth=3;p.strokeStyle=P[ink];p.stroke();
    line(ink,3,[29,0],[49,-14],[46,0],[49,14],[29,0]);
    disc(-33,-1,3,ink);
    for(let i=-2;i<=1;i++)line(ink,1.7,[i*10,-8],[i*10+5,0],[i*10,8]);
    p.restore();
  }
  for(const [id,title,bg,ink] of [[ART.house,'REED  CANTEEN','smoked','noon'],[ART.salon,'B R E A K F A S T','signal','tag'],
    [ART.suite,'P R I V A T E   S U I T E','smoked','tag'],[ART.bench,'W O R K S H O P','lake','quartz']]){
    page(id,768,144,bg);frame(768,144);
    text(title,384,77,id===ART.suite?47:id===ART.house?56:55,ink,display,'600');
    if(id===ART.house)for(const x of [97,671])fish(x,73,.95,'inlay');
    end();
  }
  page(ART.menu,434,514,'pupil');frame(434,514);
  text('REED  CANTEEN',217,56,22,'inlay');
  fish(217,113,1.14,'tag');
  for(const x of [56,288])line('bronze',2,[x,111],[x+90,111]);
  // Use the same items and coin amounts as Ivor's live order book.
  for(const [i,item] of merchandise.galley.entries()){
    const y=[204,328,391][i];
    text(item.title,43,y,i===0?41:38,'quartz',serif,i?'400':'italic','left');
    disc(364,y,22,'inlay',2);disc(364,y,18,'bronze',1);
    text(String(item.price),364,y+1,26,'noon',serif,'600');
  }
  text('with herbs & potatoes',43,252,25,'tag',serif,'400','left');
  line('inlay',1,[67,431],[367,431]);text('F R E S H   T O D A Y',217,464,18,'inlay');end();

  function valley(id,w,h,afterglow){
    const sky=p.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,P[afterglow?'lilac':'lake']);sky.addColorStop(.61,P[afterglow?'poppy':'flax']);sky.addColorStop(1,P.noon);
    p.fillStyle=sky;p.fillRect(0,0,w,h);
    const cx=w*(afterglow?.39:.61),cy=h*.381;
    for(let i=0;i<48;i++){
      const a=i*TAU/48,c=Math.cos(a),s=Math.sin(a);
      line('inlay',i%3===0?1.8:.68,[cx+c*h*.161,cy+s*h*.161],[cx+c*w,cy+s*w]);
    }
    disc(cx,cy,h*.14,'noon');disc(cx,cy,h*.154,'tag',1.6);
    for(let j=0;j<3;j++){
      const ridge=[];
      for(let i=0;i<=32;i++) {
        const u=i/32;
        const v=.36+j*.117+.098*Math.sin(u*7.3+j*6.41)+.114*random();
        ridge.push([u*w,h*v]);
      }
      fill([afterglow?'jewel':'cornflower','patina','smoked'][j],...ridge,[w,h],[0,h]);
      if(j===0)for(let i=1;i<31;i++){
        const [x,y]=ridge[i];
        if(y<ridge[i-1][1]&&y<ridge[i+1][1])fill('tag',[x-w*.019,y+h*.05],[x,y],[x+w*.028,y+h*.077],[x,y+h*.035]);
      }
    }
    fill('inlet',[0,.713*h],[w,.713*h],[w,h],[0,h]);
    for(let i=0;i<124;i++){
      const y=h*(.725+.272*random()),x=random()*w;
      line(Math.abs(x-cx)<w*.116?'flax':i%2?'patina':'mist',.75+random(),[x,y],[x+random()*.11*w,y]);
    }
    if(id===ART.train) {
      // An arched viaduct across the lake and a tiny night train.
      for(let i=0;i<10;i++){
        const x=i*w*.1;
        p.beginPath();p.arc(x+w*.05,.762*h,w*.05,Math.PI,TAU);
        p.lineWidth=8;p.strokeStyle=P.hair;p.stroke();
        line('hair',10,[x,h*.758],[x,h*.852]);
      }
      line('hair',11,[0,h*.62],[w,h*.62]);line('inlay',1,[0,h*.614],[w,h*.614]);
      for(let j=0;j<6;j++){
        const x=w*.219+j*54;
        p.fillStyle=P.flag;p.fillRect(x,h*.62-24,52,16);
        for(let k=0;k<5;k++){p.fillStyle=P.noon;p.fillRect(x+3+k*10,h*.62-21,6,7)}
      }
    }
    for(const side of [-1,1])for(let i=0;i<18;i++){
      const t=random(),x=w*((side<0?0:1)-side*t*.33),height=h*(.61-.53*t)*(.49+random()*.55);
      const y=h*(1.07-t*.064);
      for(let j=0;j<4;j++){
        const b=y-height*(.021+j*.183),r=height*(.146-j*.021);
        fill(i%3?'oil':'pine',[x-r,b],[x,b-height*.419],[x+r,b]);
      }
    }
    for(let i=0;i<4;i++){
      const x=w*.5+(i-1.5)*24,y=h*.275+Math.sin(i*4)*11;
      line('pupil',2,[x-9,y-5],[x-4,y-4],[x,y],[x+5,y-5],[x+10,y-5]);
    }
  }
  for(const id of [ART.dawn,ART.evening,ART.train]){
    const w=id===ART.train?864:480;
    page(id,w,480,'enamel');valley(id,w,480,id===ART.evening);end();
  }
  page(ART.tools,640,286,'smoked');frame(640,286);
  text('THE RELAY',320,64,26,'inlay');
  text('Instrument repairs',320,142,55,'quartz',serif,'400');
  text('W I N D I N G    •    C A L I B R A T I O N',320,224,18,'tag');end();
  page(ART.plan,564,386,'smoked');frame(564,386,'silver');
  for(let i=0;i<28;i++)line('conduit',.72,[20+i*19,18],[20+i*19,365]);
  for(let i=0;i<18;i++)line('conduit',.72,[18,24+i*19],[544,24+i*19]);
  for(const [x,y,r] of [[163,183,114],[318,208,46],[420,124,76]]){
    for(const ratio of [1,.928,.38,.213,.113])disc(x,y,r*ratio,'cloud',ratio===1?2.1:1.35);
    const teeth=Math.round(r/2);
    for(let i=0;i<teeth;i++){
      const a=i*TAU/teeth,c=Math.cos(a)*r,s=Math.sin(a)*r;
      line('thread',2,[x+.98*c,y+.98*s],[x+1.06*c,y+1.06*s]);
      if(i%5===0)line('tag',2,[x+.38*c,y+.38*s],[x+.93*c,y+.93*s]);
    }
    line('silver',1,[x-r*1.1,y],[x+r*1.1,y]);line('silver',1,[x,y-r*1.1],[x,y+r*1.1]);
  }
  text('WINDING TRAIN    /    03',398,331,19,'quartz');end();
  page(ART.coffee,512,512,'signal');frame(512,512);
  text('THE  RELAY',256,90,30);disc(256,227,82,'inlay',2);
  for(const x of [212,256,300])line('noon',4,[x,270],[x-14,247],[x+12,219],[x,182]);
  text('Coffee',256,379,78,'quartz',serif,'italic');text('F R E S H   M I L K',256,454,21,'inlay');end();
  page(ART.voucher,440,240,'facade');frame(440,240,'flag');fish(221,65,.94,'flag');
  text('MEAL TICKET',220,127,35,'signal');text('THE RELAY   •   044',220,187,22,'smoked');end();
  page(ART.clock,512,512,'facade');
  for(let i=0;i<60;i++){
    const a=TAU*i/60,c=Math.cos(a),s=Math.sin(a),inner=i%5===0?197:216;
    line('pupil',i%5?2:7,[256+c*inner,256+s*inner],[256+c*229,256+s*229]);
    if(i%5===0)text(String(i/5||12),256+160*s,256-160*c,39,'pupil',serif);
  }
  text('RELAY',256,182,21,'seam');
  for(const [ang,len,width] of [[-1.19,114,15],[1.05,157,11]])
    line('pupil',width,[256,256],[256+len*Math.sin(ang),256-len*Math.cos(ang)]);
  disc(256,256,14,'brass');end();
  page(ART.news,425,524,'tag');
  text('The Lake Post',212,55,48,'pupil',serif,'700');
  line('pupil',2,[16,94],[409,94]);text('A train for the valley',212,128,32,'smoked',serif,'400');
  p.save();p.translate(21,164);p.scale(.442,.325);p.beginPath();p.rect(0,0,864,480);p.clip();valley(ART.train,864,480,false);p.restore();
  for(let i=0;i<18;i++)for(let j=0;j<3;j++)line('flue',2,[21+j*131,342+i*9],[115+j*131+random()*23,342+i*9]);end();
  page(ART.soap,354,245,'tag');frame(354,245,'patina');text('Juniper',177,101,65,'lake',serif,'italic');
  text('S O A P',177,178,28,'pine');end();
  page(ART.fern,512,512,'tag');frame(512,512,'inlay');
  for(let i=0;i<7;i++){
    const x=256+(i-3)*57,y=72+Math.abs(i-3)*48;
    line('pine',3,[256,451],[x,y]);
    for(let j=0;j<13;j++){
      const u=j/13;
      for(const s of [-1,1]){
        const start=256+(x-256)*u,h=451+(y-451)*u;
        fill(j%2?'lake':'clover',[start,h],[start+15*s,h-25],[start+32*s,h-32],[start+17*s,h-6]);
      }
    }
  }
  end();
  const map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;map.anisotropy=4;map.name='Dining · enamel, prints and landscape panels';
  return map;
}
