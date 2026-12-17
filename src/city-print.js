// Small trade cards, painted maps and menus drawn in the studio palette.
import {CanvasTexture,SRGBColorSpace} from 'three';
import {TOKENS} from './runtime/tokens.js';
import {palette,mulberry32,TAU} from './field.js';
const pages=[
  ['Ember','THE HOUSE MENU','smoked',['House roast','Lake tea','Hazelnut milk','Cinnamon bun','Orchard tart']],
  ['Tide Books','THE READING ROOM','lake',['City maps','Field notes','Poetry','Music','Rare bindings']],
  ['Crest & Loom','TAILORING','hide',['Fine wool','Silk lining','Satin stitch','Linen','Hand finishing']],
  ['North Quay','TRAIL SUPPLIES','pine',['Travel packs','Lanterns','Field glasses','Compass','Lake charts']],
  ['Calder','THE RIM WALK','summer'],
  ['Alder Pools','WESTERN SHORE','patina'],
  ['Meridian','THE CITY LINE','flax'],
  ['Lower Works','THE OLD MILL','cork'],
  ['Lake Limited','DEPARTURES','smoked',['06:50    Lower Works','08:40    Alder Pools','10:15    Meridian','13:20    Calder','17:05    West Gate']],
  ['The sky','MERIDIAN','pupil'],
  ['Alder','BOTANICAL SERIES','pine'],
  ['Western route','POST COLLECTION','signal',['Canal   08:15','Exchange   11:00','Crown   13:30','Station   16:20','Air mail   19:45']],
  ['Lake & Rail','REGIONAL MAP','twine'],
  ['House menu','DAILY SPECIALS','seam',['Fresh sourdough','Summer squash','Roast fennel','Plum pudding','Tea & coffee']],
  ['Timepieces','THE WORKSHOP','iron',['Restoration','Gilt engraving','Instruments','Fine adjustment','Since 1893']],
  ['Meridian','GUEST SERVICES','smoked',['Luggage store','Garden suite','Piano room','Tea service','Room keys']],
];
export function wallPrints() {
  const canvas=document.createElement('canvas');
  const size=312;
  canvas.width=size*4;canvas.height=size*4;
  const c=canvas.getContext('2d');
  const random=mulberry32(992316);
  function text(label,y,px,ink='quartz',serif=false) {
    c.fillStyle=palette[ink];
    c.textAlign='center';
    c.font='500 '+px+'px '+(serif?TOKENS.font.serif:TOKENS.font.display);
    c.fillText(label,156,y,264);
  }
  function rect(ink,x,y,w,h) {
    c.fillStyle=palette[ink];c.fillRect(x,y,w,h);
  }
  function silhouette(ink,y,span) {
    c.beginPath();c.moveTo(0,312);
    for(let i=0;i<315;i+=3)c.lineTo(i,y-span*(.5+.34*Math.sin(.029*i)+.11*Math.cos(.083*i)+.11*random()));
    c.lineTo(316,312);c.fillStyle=palette[ink];c.fill();
  }
  pages.forEach(([title,tag,ground,lines],id)=>{
    c.save();c.translate(size*(id%4),size*Math.floor(id/4));
    c.beginPath();c.rect(0,0,size,size);c.clip();
    rect(ground,0,0,size,size);
    if(lines) {
      text(title,59,36,'noon',true);
      text(tag.split('').join(' '),88,14,'quartz');
      rect('inlay',45,101,222,2);
      lines.forEach((entry,i)=>text(entry,135+i*31,23,'facade',true));
      for(const x of [139,156,173])rect('inlay',x-3,278,6,6);
    } else if(id===9||id===10||id===12) {
      c.save();c.beginPath();c.rect(16,16,280,224);c.clip();
      if(id===9) {
        for(let i=0;i<310;i++) {
          const r=.46+1.41*random();
          c.beginPath();c.arc(312*random(),242*random(),r,0,TAU);
          c.fillStyle=palette[random()>.5?'quartz':'inlay'];c.fill();
        }
        c.translate(156,135);c.rotate(-.39);
        for(let j=0;j<5;j++) {
          c.beginPath();c.ellipse(0,0,52+j*23,13+j*12,0,0,TAU);
          c.strokeStyle=palette.inlay;c.lineWidth=.98;c.stroke();
          const t=.78+random()*3.92;
          c.beginPath();c.arc((52+j*23)*Math.cos(t),(13+j*12)*Math.sin(t),4+random()*5,0,TAU);
          c.fillStyle=palette[['patina','inlet','poppy','cord','tag'][j]];c.fill();
        }
        c.beginPath();c.arc(0,0,14,0,TAU);c.fillStyle=palette.noon;c.fill();
      } else if(id===10) {
        c.translate(156,226);c.rotate(.11);
        rect('inlay',-1,-196,2,203);
        for(let j=0;j<9;j++)for(const hand of [-1,1]) {
          const y=-20-18*j;
          c.beginPath();c.ellipse(hand*(47-j*3),y-19,51-j*3.4,11,-hand*.51,0,TAU);
          c.fillStyle=palette[j%2?'willow':'moss'];c.fill();
        }
        c.beginPath();c.ellipse(0,-188,9,27,0,0,TAU);c.fillStyle=palette.noon;c.fill();
      } else {
        for(let i=0;i<4;i++) {
          c.beginPath();
          for(let j=0;j<150;j++) {
            const t=TAU*j/149;
            c.lineTo(146+(58+i*18+random()*11)*Math.cos(t+.32),113+(43+i*11+random()*11)*Math.sin(t));
          }
          c.strokeStyle=palette[i===3?'bronze':'inlet'];c.lineWidth=1.5;c.stroke();
          if(!i){c.fillStyle=palette.inlet;c.fill()}
        }
        for(let j=0;j<10;j++) {
          const x=35+j*25,y=81+.38*x;
          c.beginPath();c.arc(x,y,6,0,TAU);c.fillStyle=palette.signal;c.fill();
          rect('pupil',x-4,y+8,14,2);
        }
      }
      c.restore();
      rect('smoked',0,242,312,70);
      text(title.toUpperCase(),278,29,'quartz',true);
      text(tag.split('').join(' '),299,12,'inlay');
    } else {
      c.beginPath();c.arc(221,79,40,0,TAU);c.fillStyle=palette.noon;c.fill();
      silhouette('cornflower',187,121);silhouette('enamel',211,90);
      if(id<6) {
        rect('inlet',0,187,312,90);
        for(let i=0;i<70;i++)rect(i%2?'lake':'summer',280*random(),188+random()*46,34*random(),1.6);
      } else {
        for(let j=0;j<17;j++){
          const h=32+random()*100;
          const x=22+j*15;
          rect('smoked',x,220-h,16,h);
          rect('shade',x+2,209-h,12,11);
          rect('coal',x+7,199-h,2,17);
          for(let k=1;k<h/14;k++)rect('inlay',x+3,217-h+k*13,3,5);
        }
      }
      silhouette('oil',278,47);
      rect('smoked',0,246,312,66);
      text(title.toUpperCase(),280,33,'quartz',true);
      text(tag.split('').join(' '),300,12,'inlay');
    }
    c.strokeStyle=palette.inlay;c.lineWidth=2;c.strokeRect(9,9,size-18,size-18);
    c.strokeStyle=palette.tag;c.lineWidth=1;c.strokeRect(13,13,size-26,size-26);
    c.restore();
  });
  const tex=new CanvasTexture(canvas);tex.colorSpace=SRGBColorSpace;
  tex.name='Street directory · hand-lettered trade cards';
  return tex;
}
