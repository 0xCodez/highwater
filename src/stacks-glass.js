// Seven lancets make a continuous panorama from the valley to the rail bridge.
// The two leaded walls read in opposite directions from the stair landing.
import {palette,mulberry32,TAU} from './field.js';
import {tile} from './stacks-joinery.js';

export const PANES=7;
export const pane=(i,flip)=>tile((flip?PANES-1-i:i)*2048/PANES+3,1027,2048/PANES-6,506);

export function lakeGlass(c) {
  const r=mulberry32(616193),width=2048,horizon=316;
  c.save();c.translate(0,1024);c.beginPath();c.rect(0,0,width,512);c.clip();
  c.strokeStyle=palette.pupil;c.lineJoin='round';c.lineCap='round';
  const pick=list=>list[Math.floor(r()*list.length)];
  function paint(ink,width) {
    c.fillStyle=palette[ink];c.fill();
    if(width){c.lineWidth=width;c.stroke()}
  }
  function cell(ink,parts,width=2.3) {
    c.beginPath();for(const p of parts)c.lineTo(...p);
    c.closePath();paint(ink,width);
  }
  function jewel(ink,x,y,rx,ry,turn=0,line=2) {
    c.beginPath();c.ellipse(x,y,rx,ry,turn,0,TAU);
    paint(ink,line);
  }
  const disk=[1024,211],sky=['haze','summer','mist','foam','twine','glint'];
  const ray=(t,r)=>[disk[0]+Math.cos(t)*r,disk[1]-Math.sin(t)*r];
  // Fan-cut opal glass, tapering towards the sun.
  for(let j=0;j<49;j++){
    const a=(j-3)*Math.PI/42,b=a+Math.PI/42;
    cell(pick(sky),[disk,ray(a,1300),ray(b,1300)],1.4);
    cell(pick(['tag','flax','noon','inlay','tag']),[disk,ray(a,161),ray(b,161)],1.9);
  }
  for(const [size,col] of [[111,'honey'],[105,'noon'],[97,'worklight'],[72,'noon']])jewel(col,...disk,size,size);
  for(let i=0;i<8;i++) {
    const x=r()*width,y=85+r()*80;
    c.beginPath();c.moveTo(x-165,y);
    c.bezierCurveTo(x-86,y-24,x-55,y-2,x-31,y-13);c.bezierCurveTo(x+35,y-47,x+35,y+21,x+159,y+4);
    c.quadraticCurveTo(x-65,y+12,x-165,y);paint('glint',1.3);
  }
  for(let row=0;row<3;row++){
    const tint=[['summer','mist','cornflower','haze'],['riverEye','enamel','slate','patina'],['smoked','lake','pine']][row];
    const ridge=i=>[i*79,148+51*row+39*Math.sin(.65*i+row+.85)+17*Math.sin(i*1.79+.33)+r()*23];
    let previous=ridge(-1);
    for(let i=0;i<28;i++) {
      const summit=ridge(i),foot=[summit[0]-13,horizon+13];
      cell(pick(tint),[previous,summit,foot,[previous[0]-13,horizon+13]],1.7);
      if(row===0&&summit[1]<166)cell('quartz',[previous,summit,[summit[0]+18,summit[1]+26],[summit[0]-25,summit[1]+19]],1.3);
      previous=summit;
    }
  }
  // Masonry viaduct, including its open semicircular arches.
  for(let j=0;j<7;j++) {
    const x=1274+j*87;
    c.beginPath();c.moveTo(x,329);c.lineTo(x,226);c.lineTo(x+87,226);c.lineTo(x+87,329);
    c.lineTo(x+78,329);c.lineTo(x+78,277);c.arc(x+43.5,277,34.5,0,-Math.PI,true);
    c.lineTo(x+9,329);c.closePath();paint('tarnish',2.5);
    cell('inlay',[[x,221],[x+87,221],[x+87,227],[x,227]],2);
  }
  for(let i=0;i<16;i++) {
    const y=horizon+i*14;
    let x=-110+r()*65;
    while(x<width){
      const end=x+27+r()*151;
      const colour=Math.abs(x-951-r()*146)<105-i*2?
        pick(['flax','worklight','noon','brass']):pick(['lake','riverEye','patina','inlet','summer','foam']);
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+25,y-10,end-19,y+9,end,y);
      c.lineTo(end+15,y+23);c.lineTo(x-4,y+23);c.closePath();paint(colour,1.8);
      x=end;
    }
  }
  for(const side of [-1,1]) {
    c.save();if(side<0){c.translate(width,0);c.scale(-1,1)}
    for(let j=0;j<17;j++) {
      const x=12+j*23,h=(330-x*.59)*(.83+r()*.35);
      for(let k=0;k<5;k++) {
        const y=321-h+k*h*.175,spread=h*(.12+k*.018);
        cell(k%2?'pine':'smoked',[[x,y],[x+spread,y+h*.34],[x,y+.275*h],[x-spread,y+h*.34]],1.9);
      }
    }
    for(let i=0;i<29;i++) {
      const x=10+i*30,y=308+r()*146;
      c.beginPath();c.moveTo(x,520);c.quadraticCurveTo(x-4,y+50,x-35,y);
      c.lineWidth=2.5;c.stroke();
      jewel(pick(['wax','inlay','honey']),x-35,y,4.7,18,-.27);
      for(let j=0;j<3;j++) {
        const ox=(j%2?1:-1)*(r()*49+19),oy=y+18+j*28;
        c.beginPath();c.moveTo(x,509);c.quadraticCurveTo(x+ox*.1,oy+14,x+ox,oy);
        c.quadraticCurveTo(x+ox*.8,oy+14,x,509);paint(pick(['moss','willow','pine','lake','larch']),2);
      }
      if(i%4===0) {
        for(let j=0;j<6;j++){
          const a=TAU*j/6;
          jewel(j%2?'flax':'noon',x+12*Math.cos(a),463+12*Math.sin(a),13,6,a);
        }
        jewel('signal',x,463,7,7);
      }
    }
    c.restore();
  }
  // Long-winged birds, picked out against the radial cuts.
  for(const [x,y,size] of [[763,174,.72],[964,158,1],[1161,219,.54],[592,129,.42]]){
    c.save();c.translate(x,y);c.scale(size,size);
    c.beginPath();c.moveTo(-67,7);c.quadraticCurveTo(-46,-3,-18,-4);
    c.bezierCurveTo(-39,-33,-73,-39,-77,-54);c.quadraticCurveTo(-7,-43,6,-11);
    c.bezierCurveTo(26,-51,52,-41,81,-59);c.quadraticCurveTo(61,-36,22,-5);
    c.bezierCurveTo(50,-5,49,-23,63,-16);c.lineTo(83,-13);c.lineTo(62,-9);
    c.quadraticCurveTo(44,8,4,9);c.lineTo(-67,7);paint('smoked',2);
    c.restore();
  }
  c.restore();
}
