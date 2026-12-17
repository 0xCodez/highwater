// Signwriting, leather stamps and contact marks. All paper, inks and line
// work are made here. One mipmapped sheet serves every fixture in the hall.
import {CanvasTexture,DataTexture,LinearFilter,LinearMipmapLinearFilter,RedFormat,SRGBColorSpace} from 'three';
import {TOKENS} from './runtime/tokens.js';
import {palette,TAU,mulberry32} from './field.js';
import {M,HALL} from './gym-kit.js';

const PAGE=256;
function sheet(width,height,readback=false){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  return canvas.getContext('2d',{willReadFrequently:readback});
}
export function transfers(small){
  const ratio=small?.75:1;
  const ctx=sheet(PAGE*4*ratio,PAGE*4*ratio);
  const texture=new CanvasTexture(ctx.canvas);
  texture.name='Movement hall · lettering';
  ctx.scale(ratio,ratio);
  texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;
  function rect(ink,x,y,w,h){ctx.fillStyle=palette[ink];ctx.fillRect(x,y,w,h)}
  function circle(ink,x,y,r,stroke=0){
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);
    if(stroke){ctx.lineWidth=stroke;ctx.strokeStyle=palette[ink];ctx.stroke()}
    else{ctx.fillStyle=palette[ink];ctx.fill()}
  }
  function word(text,y,px,ink='tag',x=128,width=230,weight=700,serif=false){
    ctx.textAlign='center';ctx.fillStyle=palette[ink];
    ctx.font=weight+' '+px+'px '+(serif?TOKENS.font.serif:TOKENS.font.display);
    ctx.fillText(text,x,y,width);
  }
  function path(ink,points,width=0){
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
    if(width){ctx.lineWidth=width;ctx.strokeStyle=palette[ink];ctx.stroke()}
    else {ctx.closePath();ctx.fillStyle=palette[ink];ctx.fill()}
  }
  function stamp(x,y,scale,ink,base){
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    for(let i=0;i<2;i++){
      ctx.scale(-1,1);
      for(let j=0;j<4;j++){
        const bottom=-19+j*10;
        path(ink,[[22,bottom+2],[96-j*13,bottom-9],[88-j*13,bottom],[23,bottom+9]]);
      }
    }
    circle(ink,0,0,27);circle(base,0,0,23);circle(ink,0,0,20,1.5);
    word('H',10,29,ink,0,33,800,true);
    ctx.restore();
  }
  function page(id,bg,paint,size=1){
    const w=size*PAGE;
    ctx.save();ctx.translate((id-16)%4*PAGE,Math.floor((id-16)/4)*PAGE);
    ctx.beginPath();ctx.rect(0,0,w,PAGE);ctx.clip();rect(bg,0,0,w,PAGE);paint();
    // The surface shader adds ink wear using the shared seeded noise.
    ctx.restore();
  }
  page(M.title,'smoked',()=>{
    rect('lake',10,8,492,240);
    for(const sign of [-1,1]) {
      const x=256+sign*231;
      rect('inlay',x-1,20,2,216);
      rect('inlay',x-5*sign,26,sign*5,203);
      rect('inlay',256+sign*92,47,sign*123,3);
      rect('inlay',256+sign*99,54,sign*108,2);
      rect('inlay',256+sign*71,205,sign*144,3);
    }
    rect('inlay',24,17,464,2);rect('inlay',24,235,464,2);
    word('T H E   R E L A Y',58,24,'tag',256,158,600);
    ctx.save();ctx.translate(256,0);ctx.scale(.805,1.49);
    word('MOVEMENT HALL',109,62,'pupil',1.45,527,900);
    word('MOVEMENT HALL',106,62,'quartz',0,527,900);
    ctx.restore();
    stamp(256,205,.723,'inlay','lake');
  },2);
  page(M.dial,'quartz',()=>{
    circle('tag',128,128,122);circle('facade',128,128,116);
    for(let j=0;j<60;j++){
      ctx.save();ctx.translate(128,128);ctx.rotate(j*TAU/60);
      rect('pupil',j%5?-1.05:-2.8,-116,j%5?2.1:5.6,j%5?7:15);ctx.restore();
      if(!(j%5))word(String(j/5||12),137-83*Math.cos(j*TAU/60),26,'pupil',128+83*Math.sin(j*TAU/60),33);
    }
    word('MERIDIAN',87,10,'smoked',128,52,600);
    circle('signal',128,128,5);
    circle('signal',128,128,99,.7);
  });
  page(M.board,'pupil',()=>{
    rect('enamel',4,4,248,248);
    rect('smoked',9,9,238,238);
    word('CLUB TIMES',39,26,'quartz');rect('inlay',21,53,214,1.5);
    const rows=[['Warm-up','06.30'],['Bag work','07.00'],['Footwork','08.15'],['Sparring','10.00'],['Open floor','13.30'],['Last bell','19.45']];
    rows.forEach(([label,hour],j)=>{
      const y=82+j*28;
      word(label,y,18,'quartz',81,134,500,true);word(hour,y,17,'tag',190);
      rect('enamel',26,y+8,204,1);
    });
  });
  // Letterpress bout poster. The two gloves have separate thumbs, cuffs and
  // cinch straps. A few copies are tucked into the lockers and noticeboard.
  page(M.poster,'tag',()=>{
    rect('signal',10,10,236,236);rect('pupil',14,14,228,225);rect('flag',14,81,228,118);
    for(let j=0;j<11;j++)path('poppy',[[124,85],[19+j*20,198],[28+j*20,198]]);
    word('GLOVE WORK',54,40,'quartz',128,207,900);
    word('I N T E R C L U B     •     M E R I D I A N',72,11,'inlay',128,190,600);
    for(const sign of [-1,1]){
      ctx.save();ctx.translate(128+sign*51,126);ctx.rotate(-sign*.45);
      path('pupil',[[-32,53],[-36,29],[-36,-4],[-25,-24],[-5,-31],[24,-27],[33,-8],[38,18],[31,42],[24,56]]);
      circle('tag',0,0,32);circle('wax',0,6,30);circle('signal',3,12,25);
      circle('tag',-sign*24,18,13);circle('hide',-sign*25,22,12);
      rect('tag',-30,41,59,18);rect('smoked',-16,44,32,12);
      ctx.restore();
    }
    word('BRIX   •   OPEN CLASS',226,20,'quartz',128,206,800);
  });
  page(M.label,'tag',()=>{
    rect('hide',8,9,240,239);rect('tag',14,15,228,225);
    stamp(128,73,1.036,'smoked','tag');
    word('RELAY',172,69,'signal',128,213,900);
    word('M E R I D I A N',207,20,'smoked');
  });
  page(M.drill,'smoked',()=>{
    word('FOOTWORK',41,29,'tag');rect('brass',24,56,208,2);
    for(const sign of [-1,1]){
      ctx.save();ctx.translate(128,128);ctx.rotate(.17);
      for(let i=0;i<2;i++){
        const x=sign*43+28*i,y=sign*23-i*38;
        circle(i?'chalk':'inlay',x,y,10);
        rect(i?'chalk':'inlay',x-6,y+9,12,12);
      }
      path('tag',[[sign*43+7,sign*23-11],[sign*43+20,sign*23-29]],2);
      ctx.restore();
    }
    word('Step   ·   Shift   ·   Return',224,18,'tag',128,206,600,true);
  });
  page(M.flag,'flag',()=>{
    for(let i=0;i<2;i++){
      ctx.save();ctx.translate(i*256,0);ctx.scale(i?-1:1,1);
      rect('inlay',8,0,7,252);rect('straw',21,0,1.5,252);
      ctx.restore();
    }
    stamp(128,54,.978,'tag','flag');
    word('16',163,89,'quartz',128,165,700,true);
    word('R E L A Y',201,21,'tag');
  });
  [3,5,8,10].forEach((weight,i)=>page(M.kg+i,'pupil',()=>{
    circle('inlay',128,128,115,5);circle('tag',128,128,104,2);
    word(String(weight),151,112,'quartz',128,154,900);
    word('K G',198,34,'inlay');
  }));
  page(M.water,'facade',()=>{
    rect('lake',7,7,242,242);
    stamp(128,74,1.09,'tag','lake');
    word('WATER',178,57,'quartz',128,219,900);word('S P R I N G   N º  4',216,19,'tag');
  });
  page(M.studio,'smoked',()=>{
    rect('inlay',16,18,224,8);rect('inlay',16,230,224,8);
    word('RELAY',96,43,'inlay',128,197,800);
    word('STUDIO',193,82,'quartz',128,206,900);
  });
  page(M.wings,'pupil',()=>stamp(128,128,1.25,'quartz','pupil'));
  page(M.programme,'tag',()=>{
    rect('flag',7,7,242,172);rect('facade',11,11,234,164);
    rect('smoked',11,11,234,38);
    word('BAG WORK',40,30,'quartz',128,211,900);
    for(let j=0;j<3;j++){
      const y=76+j*34;
      circle('flag',36,y-6,12);word(String(j+1),y,15,'tag',36,15);
      word(['Use bare fists','Step in close','Strike and slip'][j],y,18,'pupil',144,169,700);
    }
    word('T H E     R E L A Y',168,10,'signal');
    for(let j=0;j<8;j++){
      const x=j%4*64,y=188+Math.floor(j/4)*34;
      rect('brass',x,y,64,34);rect('tag',x+2,y+2,60,30);
      word(String(16+j),y+26,25,'pupil',x+32,48,800);
    }
  });
  return texture;
}

// Composite the long contact shadows and the short rubber skid marks into
// one small linear mask. In-plane lettering and lane edges stay analytic.
export function treadPrint(small){
  const ratio=small?.75:1;
  const width=640*ratio,height=512*ratio;
  const ctx=sheet(width,height,true);
  ctx.scale(ratio,ratio);
  const random=mulberry32(16274);
  ctx.fillStyle=palette.glint;ctx.fillRect(0,0,640,512);
  ctx.translate(320,256);ctx.scale(32,32);
  ctx.strokeStyle=palette.pupil;
  for(let i=0;i<560;i++){
    const r=.065+random()*.369,x=(random()-.5)*16.3,z=(random()-.5)*11.7;
    const angle=random()*TAU;
    ctx.beginPath();ctx.arc(x,z,r,angle,angle+.097+random()*.79);
    ctx.globalAlpha=.061+.192*random();ctx.lineWidth=.013+.032*random();ctx.stroke();
  }
  ctx.globalAlpha=1;
  function shade(x,z,w,d,alpha=.87){
    ctx.save();ctx.translate(x,z);ctx.scale(w,d);
    const grad=ctx.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,palette.pupil);grad.addColorStop(.64,palette.pupil+'82');grad.addColorStop(1,palette.pupil+'00');
    ctx.globalAlpha=alpha;ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  function mark(x,z,w,d,alpha){
    shade(x,z,w*.77+.27,d*.668+.35,alpha);
    const foot=.147;
    for(const side of [-1,1])for(const edge of [-1,1])shade(x+side*(w*.5-.064),z+edge*(d*.5-.069),foot,foot,.82);
  }
  // Rubbed perimeter where the shoes tend to stop at the edge of the pad.
  ctx.save();ctx.beginPath();
  ctx.arc(HALL.run,0,HALL.radius,-Math.PI*.5,Math.PI*.5);
  ctx.arc(-HALL.run,0,HALL.radius,Math.PI*.5,Math.PI*1.5);
  ctx.closePath();ctx.shadowColor=palette.pupil;ctx.shadowBlur=5;
  ctx.lineWidth=.091;ctx.globalAlpha=.669;ctx.stroke();ctx.restore();
  function finish(){
    // Only luminance is used for contact. Upload one byte per texel and
    // allow the temporary drawing surface to be collected on departure.
    const data=ctx.getImageData(0,0,width,height).data;
    const grey=new Uint8Array(width*height);
    for(let i=0;i<grey.length;i++)grey[i]=data[4*i];
    const texture=new DataTexture(grey,width,height,RedFormat);
    texture.name='Movement hall · track wear';
    texture.generateMipmaps=true;
    texture.minFilter=LinearMipmapLinearFilter;texture.magFilter=LinearFilter;
    texture.needsUpdate=true;
    return texture;
  }
  return {finish,mark,shade};
}
