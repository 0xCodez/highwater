// One local sheet for the entire launch circuit. The positions follow the
// same basis as the brass deck, including the diagonal service hatch.
import {TOKENS} from './runtime/tokens.js';
import {printShop} from './event-workshop.js';
import {palette,two,TAU} from './field.js';
import {ID} from './hoist-shapes.js';

const CELL=128;
function draw(pen) {
  pen.textBaseline='middle';pen.textAlign='center';
  function type(line,x,y,tone,size,width,font=TOKENS.font.display) {
    pen.font='bold '+size+'px '+font;
    pen.fillStyle=palette[tone];
    pen.fillText(line,x,y,width);
  }
  for(let index=0;index<48;index++) {
    const x=(index%8+.5)*CELL,y=(Math.floor(index/8)+.5)*CELL;
    type(two(index+1),x+2,y+5,'pupil',105,118,TOKENS.font.serif);
    type(two(index+1),x,y+1,'quartz',105,118,TOKENS.font.serif);
  }
  type('C A L D E R',128,797,'noon',34,239);
  type('RING   ·   DESCEND',128,863,'foam',28,238);
  type('A R E N A',384,801,'quartz',52,231);
  type('PUSH  TO  RISE',384,865,'noon',33,227);
  type('B L U E   H A T C H',762,806,'glint',51,476,TOKENS.font.serif);
  type('SERVICE  TUNNEL',765,864,'foam',39,469);
  type('F L O W E R    G R O V E',252,939,'glint',39,480);
  // The service-tunnel indicator is a blue iris. Seven inlaid petals
  // share the outline used by the machined vanes around the floor key.
  pen.save();pen.translate(576,960);
  for(let i=0;i<7;i++) {
    pen.fillStyle=palette[i%2?'summer':'glint'];
    pen.beginPath();pen.moveTo(0,-11);pen.quadraticCurveTo(-28,-42,0,-61);
    pen.quadraticCurveTo(20,-37,0,-11);pen.fill();pen.rotate(TAU/7);
  }
  pen.fillStyle=palette.noon;pen.beginPath();pen.arc(0,0,9,0,TAU);pen.fill();pen.restore();
}

export function registry(root,bays) {
  const print=printShop(1024,1024);
  draw(print.pen);
  let quads=0;
  for(const bay of bays) {
    const {x,z,cos,sin,service,index,base,floor}=bay;
    const digits=service?[512,896,128,128]:[index%8*CELL,Math.floor(index/8)*CELL,CELL,CELL];
    function run(originY,generate) {
      const first=quads;
      const vec=([u,v,h])=>[cos*u-sin*v,sin*u+cos*v,h];
      function stamp(center,right,up,region) {
        const [east,south,height]=vec(center);
        print.mark([east+x,south+z,height+originY],vec(right),vec(up),region);
        quads++;
      }
      generate(stamp);
      return {first,last:quads,base:originY};
    }
    bay.medallion=run(base,stamp=>{
      // Approach the meadow field from the outside of the circle. Turn
      // the hatch inscription toward the east entrance to the grove.
      const x=service?Math.SQRT1_2:-1,y=service?-Math.SQRT1_2:0;
      const right=width=>[-y*width,x*width,0],up=height=>[x*height,y*height,0];
      const face=d=>[x*d,y*d,.281];
      stamp(face(0),right(.322),up(.292),digits);
      stamp(face(.164),right(.263),up(.062),service?[512,772,500,62]:[0,768,256,61]);
      stamp(face(-.162),right(.317),up(.064),service?[512,837,500,56]:[0,834,256,57]);
    });
    bay.floorType=run(floor,stamp=>{
      stamp([0,0,.027],[0,.339,0],[.319,0,0],digits);
    });
    bay.header=run(floor,stamp=>{
      stamp([-1.139,0,2.865],[0,.414,0],[0,0,.367],digits);
    });
    if(bay.hasWalls)bay.consoleType=run(floor,stamp=>{
      stamp([.895,0,1.968],[0,.384,0],[0,0,.36],digits);
      stamp([.894,0,1.679],[0,.403,0],[0,0,.098],service?[0,908,510,58]:[258,770,251,62]);
      stamp([.894,0,1.048],[0,.316,0],[0,0,.083],[258,835,251,58]);
    });
  }
  const mesh=print.mount(ID+'engraved shaft and plate numbers',root);
  mesh.frustumCulled=false;
  const {index,attributes:{position}}=mesh.geometry;
  const original=position.array.slice();
  const source=index.array.slice();
  let count=0,changed=false,moved=false;
  return {
    atlas:mesh.material.map,
    show(range,base=range.base) {
      const {first,last}=range;
      const length=(last-first)*6;
      for(let i=0;i<length;i+=6) {
        if(index.array[count+i]===source[first*6+i])continue;
        index.array.set(source.subarray(first*6,last*6),count);
        changed=true;break;
      }
      count+=length;
      if(range.height!==base) {
        for(let k=first*12+1;k<last*12;k+=3)position.array[k]=original[k]+(base-range.base);
        range.height=base;moved=true;
      }
    },
    finish() {
      mesh.visible=count>0;
      if(changed)index.needsUpdate=true;
      if(moved)position.needsUpdate=true;
      mesh.geometry.setDrawRange(0,count);
      count=0;changed=false;moved=false;
    }
  };
}
