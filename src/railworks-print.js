// The rail company uses one lithograph sheet. All lettering is typeset with
// local system fonts. There are no frame-by-frame canvas uploads.
import {BufferGeometry,CanvasTexture,Float32BufferAttribute,Mesh,MeshBasicMaterial,SRGBColorSpace} from 'three';
import {TOKENS} from './runtime/tokens.js';
import {palette as P,TAU} from './field.js';

const WIDTH=1536,HEIGHT=1024;
const serif=TOKENS.font.serif,sans=TOKENS.font.display;
function lithograph() {
  const sheet=document.createElement('canvas');
  sheet.width=WIDTH;sheet.height=HEIGHT;
  const brush=sheet.getContext('2d');
  const cells={};
  function cell(id,x,y,w,h,paint){
    cells[id]=[x,y,w,h];
    brush.save();brush.translate(x,y);
    brush.beginPath();brush.rect(0,0,w,h);brush.clip();
    paint(w,h);brush.restore();
  }
  function type(label,x,y,size,ink='quartz',font=serif,width=WIDTH) {
    brush.font='bold '+size+'px '+font;
    brush.textAlign='center';brush.textBaseline='middle';
    brush.fillStyle=P[ink];brush.fillText(label,x,y,width);
  }
  function rect(x,y,w,h,ink) {brush.fillStyle=P[ink];brush.fillRect(x,y,w,h)}
  function disc(x,y,r,ink) {
    brush.fillStyle=P[ink];brush.beginPath();brush.arc(x,y,r,0,TAU);brush.fill();
  }
  function polygon(points,ink){
    brush.fillStyle=P[ink];brush.beginPath();brush.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)brush.lineTo(...points[i]);
    brush.closePath();brush.fill();
  }
  function wheel(x,y,r,ink) {
    brush.save();brush.translate(x,y);
    brush.strokeStyle=P[ink];brush.lineWidth=r*.143;brush.beginPath();
    brush.arc(0,0,r*.85,0,TAU);brush.stroke();
    for(let i=0;i<8;i++){brush.rotate(TAU/8);rect(-r*.046,0,r*.092,r*.827,ink)}
    disc(0,0,r*.245,ink);
    for(const hand of [-1,1])for(let i=0;i<3;i++){
      const a=hand*r*.946,b=hand*r*(2.54-i*.42),v=r*(i*.271-.385);
      polygon([[a,v],[b,v],[b-hand*r*.193,v+r*.157],[a,v+r*.157]],ink);
    }
    brush.restore();
  }
  for(const east of [true,false]){
    cell(east?'east':'west',east?0:768,0,768,176,(w,h)=>{
      rect(126,7,w-252,3,'inlay');rect(126,h-10,w-252,3,'inlay');
      type(east?'E A S T B O U N D':'W E S T B O U N D',w*.5,44,29,'inlay',sans);
      type(east?'MERIDIAN':'LOWER WORKS',w*.5,112,77,'quartz',serif,w-114);
      for(const hand of [-1,1]){
        const x=w*.5+hand*337;
        polygon([[x,77],[x+10,89],[x,101],[x-10,89]],'inlay');
      }
    });
  }
  cell('parcels',0,178,1020,174,(w,h)=>{
    for(const hand of [-1,1])wheel(w*.5+hand*382,84,40,'inlay');
    type('P A R C E L S',w*.5,70,96,'quartz',serif,531);
    type('HIGHWATER   •   RAILWAY MAIL',w*.5,143,31,'inlay',sans);
    for(const x of [91,789])rect(x,143,140,3,'inlay');
  });
  cell('step',1024,178,512,83,()=>type('MIND   THE   STEP',256,45,47,'noon',sans,491));
  cell('mail',1024,264,512,86,()=>type('R A I L W A Y   M A I L',256,47,42,'quartz',sans,486));
  cell('capital',0,354,820,157,()=>{
    type('M E R I D I A N',410,65,88,'quartz',serif,701);
    type('C E N T R A L   S T A T I O N',410,129,25,'inlay',sans);
    rect(83,129,125,3,'inlay');rect(612,129,125,3,'inlay');
  });
  cell('through',823,354,713,157,()=>{
    type('T H R O U G H   L I N E',356,54,43,'quartz',sans);
    type('Evening Limited',356,111,48,'inlay',serif);
  });
  // A rail travel poster. Layers of mountains, water, an arched bridge,
  // steam and a string of lit windows are cut from coloured shapes.
  cell('litho',2,515,339,507,(w,h)=>{
    rect(0,0,w,h,'tag');rect(8,8,w-16,h-16,'summer');
    disc(226,159,79,'noon');
    polygon([[8,210],[86,120],[136,188],[200,149],[250,196],[331,128],[331,338],[8,338]],'conduit');
    polygon([[8,167],[99,239],[163,184],[289,262],[331,193],[331,347],[8,347]],'smoked');
    rect(8,303,w-16,101,'inlet');
    for(let i=0;i<7;i++)rect(171+i*9%41,315+i*11,80-i*6,3,'flax');
    for(let i=0;i<4;i++){
      const x=24+i*98;
      brush.beginPath();brush.arc(x,330,47,Math.PI,TAU);brush.lineWidth=9;
      brush.strokeStyle=P.pupil;brush.stroke();
      rect(x+41,327,13,44,'pupil');
    }
    rect(8,265,w-16,16,'pupil');rect(23,236,231,29,'flag');
    polygon([[254,236],[287,247],[302,261],[297,265],[237,265],[237,236]],'flag');
    for(let i=0;i<16;i++)rect(32+i*15,243,10,9,'noon');
    rect(8,380,w-16,119,'pupil');
    type('LAKE',169,56,79,'pupil',serif);
    type('L I M I T E D',169,107,28,'pupil',sans);
    type('ACROSS THE WATER',169,416,21,'tag',sans);
    wheel(169,462,23,'inlay');
  });
  for(const east of [true,false])cell(east?'out':'back',east?344:686,515,339,507,(w,h)=>{
    const ink=east?'signal':'lake';
    rect(0,0,w,h,'tag');rect(7,7,w-14,h-14,ink);rect(11,11,w-22,h-22,'facade');
    wheel(170,60,31,ink);
    type('Lake Limited',170,125,39,ink);
    type('P A S S E N G E R   S E R V I C E',170,168,12,'soot',sans);
    rect(29,192,281,2,ink);rect(47,224,4,56,ink);
    for(let i=0;i<2;i++){
      const y=224+i*56;
      disc(49,y,11,ink);disc(49,y,6,'facade');
      type((i===0)===east?'Lower Works':'Meridian',190,y,25,'pupil',sans);
    }
    rect(29,309,281,2,ink);
    type('ON REQUEST',170,345,22,ink,sans);
    type('Call the train at the gate.',170,386,18,'soot',serif);
    type('Wait for the green light.',170,414,18,'soot',serif);
    type('Board the centre coach.',170,442,18,'soot',serif);
    rect(29,472,281,2,ink);
  });
  for(const i of [1,2])cell('number'+i,1029+251*(i-1),515,247,215,()=>{
    type(String(i),123,115,198,'quartz',serif);
  });
  for(let i=0;i<3;i++)cell('label'+i,1029,734+i*93,331,90,(w,h)=>{
    rect(0,0,w,h,'tag');rect(0,0,27,h,i===2?'lake':'signal');
    type(['MERIDIAN','RAIL POST','LOWER WORKS'][i],178,34,36,'pupil',sans,249);
    type(['LUGGAGE   371','BY RAIL   048','LUGGAGE   624'][i],176,68,18,'signal',sans);
  });
  cell('crest',1363,736,170,133,()=>wheel(85,65,32,'inlay'));
  cell('stamp',1363,872,170,146,()=>{
    disc(85,73,68,'signal');disc(85,73,64,'tag');disc(85,73,59,'signal');
    type('HWR',85,58,35,'tag',serif);type('PAID',85,93,23,'tag',sans);
  });
  const texture=new CanvasTexture(sheet);
  texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;
  texture.name='Railworks · enamel transfers';
  const material=new MeshBasicMaterial({map:texture,alphaTest:.32,toneMapped:false});
  material.name='Railworks · print';
  return {cells,material};
}

export function printer() {
  let atlas;
  return {
    tint(night){atlas?.material.color.setScalar(.927-.246*night)},
    plate(root) {
      const vertices=[],indices=[],tiles=[];
      function stamp(key,x,y,z,w,h,yaw=0,flat=false){
        atlas??=lithograph();
        const [left,top,width,height]=atlas.cells[key];
        const first=vertices.length/3,dx=Math.cos(yaw),dz=-Math.sin(yaw);
        for(const u of [0,1])for(const v of [0,1]) {
          const across=(u-.5)*w,vertical=(v-.5)*h;
          vertices.push(x+dx*across+(flat?dz*vertical:0),y+(flat?0:vertical),
            z+dz*across-(flat?dx*vertical:0));
          tiles.push((left+u*width)/WIDTH,1-(top+(1-v)*height)/HEIGHT);
        }
        indices.push(first,first+2,first+1,first+1,first+2,first+3);
      }
      function mount(){
        if(!vertices.length)return;
        const geo=new BufferGeometry();
        geo.setAttribute('position',new Float32BufferAttribute(vertices,3));
        geo.setAttribute('uv',new Float32BufferAttribute(tiles,2));geo.setIndex(indices);
        const mesh=new Mesh(geo,atlas.material);
        mesh.name=root.name+' · transfers';
        root.add(mesh);
      }
      return {stamp,mount};
    }
  };
}
