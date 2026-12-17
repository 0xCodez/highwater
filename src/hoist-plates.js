// All four landings share a sheet, a material, one set of drum faces
// and the same pressed gauge face. Nothing is repainted on a call.
import {BufferGeometry,CanvasTexture,Float32BufferAttribute,
  Mesh,MeshBasicMaterial,SRGBColorSpace} from 'three';
import {TOKENS} from './runtime/tokens.js';
import {DEG,palette,TAU} from './field.js';
import {ID} from './hoist-shapes.js';

export const DIAL=[0,2.695,4.812],BUTTON=[1.893,2.817,1.324],ROLLER=[BUTTON[0],2.792,1.612];
const PRISM=.063,SHEET=1024;

function enamel() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=SHEET;
  const pen=canvas.getContext('2d');
  pen.textAlign='center';pen.textBaseline='middle';
  function text(line,x,y,tone,size,width,font=TOKENS.font.serif) {
    pen.fillStyle=palette[tone];pen.font='bold '+size+'px '+font;
    pen.fillText(line,x,y,width);
  }
  for(const [i,name] of ['L O W E R   W O R K S','M E R I D I A N'].entries()) {
    text(name,512,64+i*184,'quartz',91,963);
    text('P A S S E N G E R     L I F T',512,147+i*184,'noon',36,794,TOKENS.font.display);
    text(i?'STREET':'PLATFORM',772,416+94*i,'noon',59,466,TOKENS.font.display);
  }
  pen.save();
  pen.translate(256,630);
  const face=pen.createRadialGradient(-74,-139,0,-29,-114,338);
  face.addColorStop(0,palette.quartz);face.addColorStop(.64,palette.tag);
  face.addColorStop(1,palette.cork);
  pen.fillStyle=face;pen.beginPath();pen.arc(0,0,249,0,TAU);pen.fill();
  for(const r of [103,225,233]) {
    pen.strokeStyle=palette.tarnish;pen.lineWidth=r===225?4:2;
    pen.beginPath();pen.arc(0,0,r,0,TAU);pen.stroke();
  }
  for(let i=0;i<=28;i++) {
    const a=(i/28-.5)*146*DEG,major=i%7===0;
    const start=major?157:179;
    pen.strokeStyle=palette[major?'signal':'pupil'];pen.lineWidth=major?9:4;
    pen.beginPath();pen.moveTo(start*Math.sin(a),-start*Math.cos(a));
    pen.lineTo(211*Math.sin(a),-211*Math.cos(a));pen.stroke();
  }
  text('G',-157,11,'pupil',83,91);text('1',159,11,'pupil',83,91);
  text('L I F T',0,145,'pupil',49,254);
  text('H W R',0,-52,'signal',26,144);
  pen.restore();
  text('MAX',771,607,'noon',58,330);
  text('8',770,717,'quartz',155,225);
  text('PERSONS',770,838,'noon',47,381,TOKENS.font.display);
  for(const [i,line] of ['CALL','WAIT','ENTER'].entries()) {
    pen.fillStyle=palette.pupil;
    pen.fillRect(341*i,901,341,123);
    text(line,170+341*i,962,['quartz','worklight','foam'][i],65,282,TOKENS.font.display);
  }
  const map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;map.anisotropy=4;
  return new MeshBasicMaterial({map,transparent:true,alphaTest:.12,toneMapped:false});
}

function layout(material,title,draw) {
  const points=[],uv=[],index=[];
  function plate([x,z,y],width,height,[left,top,w,h],angle=0) {
    const first=points.length/3;
    for(const row of [0,1])for(const col of [0,1]) {
      const rise=height*(row-.5);
      points.push(x+width*(col-.5),y+rise*Math.cos(angle),z-rise*Math.sin(angle));
      uv.push((left+col*w)/SHEET,1-(top+(1-row)*h)/SHEET);
    }
    index.push(first,first+1,first+2,first+1,first+3,first+2);
  }
  draw(plate);
  const shape=new BufferGeometry();
  shape.setAttribute('position',new Float32BufferAttribute(points,3));
  shape.setAttribute('uv',new Float32BufferAttribute(uv,2));
  shape.setIndex(index);
  const mesh=new Mesh(shape,material);
  mesh.name=ID+title;
  return mesh;
}

export function stationPlates() {
  const material=enamel();
  const fascia=['mill','city','platform'].map((place,i)=>layout(material,'porcelain dial and plates',plate=>{
    const upper=place==='platform';
    if(!upper)plate([0,2.585,3.838],3.382,.613,[0,184*i,1024,182]);
    plate([0,2.686,DIAL[2]],.891,.891,[0,374,512,512]);
    plate([BUTTON[0],2.813,1.067],.316,.067,[520,371+94*(+upper),502,90]);
    plate([-BUTTON[0],2.815,1.348],.315,.462,[524,550,491,333]);
  }));
  const prism=layout(material,'rotating call flag',plate=>{
    for(let i=0;i<3;i++) {
      const angle=i*TAU/3,depth=PRISM*.5+.002;
      plate([0,depth*Math.cos(angle),depth*Math.sin(angle)],.326,2*Math.sqrt(3)*depth,
        [341*i+4,906,333,112],angle);
    }
  });
  return (parent,city,upper)=>{
    const drum=prism.clone();
    parent.add(fascia[upper?2:+city].clone(),drum);
    drum.position.set(ROLLER[0],ROLLER[2],ROLLER[1]);
    return drum;
  };
}
