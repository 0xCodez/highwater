import {clamp} from './field.js';
import {memory} from './save.js';

// Detail budgets respond to sustained pressure, ignoring startup, tab changes,
// shader warmup and occasional missed vsyncs. Different up/down thresholds
// and a cool-down prevent the image pulsing around the target frame time.
const profiles=[
  {range:.43,pixels:361000,shadows:false,cast:15},
  {range:.63,pixels:619000,shadows:true,cast:22},
  {range:.83,pixels:968000,shadows:true,cast:31},
  {range:1,pixels:1520000,shadows:true,cast:36},
  {range:1.19,pixels:2270000,shadows:true,cast:44},
];
export const qualityName=()=>['Adaptive','Quality','Performance'][memory.quality];
export function quality(stage,small,frozen) {
  const {camera,renderer}=stage;
  const settings={level:-1,detail:1,shadows:true,pixels:0,recovery:0,frames:0};
  const automatic=small?1:3;
  let level=automatic,count=0,period=0,cold=6,headroom=0,last=-1;
  const samples=new Float32Array(80);
  function size() {
    const requested=frozen?3:memory.quality===2?0:memory.quality===1?(small?3:4):level;
    const next=profiles[requested];
    const width=frozen?stage.width:Math.max(1,innerWidth),height=frozen?stage.height:Math.max(1,innerHeight);
    const scale=frozen?1:Math.min(devicePixelRatio,Math.sqrt(next.pixels/(width*height)));
    const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
    settings.detail=next.range;settings.shadows=next.shadows;settings.cast=next.cast;
    settings.level=requested;settings.pixels=w*h;
    if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.updateProjectionMatrix();
    renderer.shadowMap.autoUpdate=next.shadows;
    if(next.shadows)renderer.shadowMap.needsUpdate=true;
    cold=6;count=period=0;headroom=0;
  }
  function frame(ms) {
    if(!Number.isFinite(ms)||ms<=0)return;
    ++settings.frames;
    if(memory.quality||frozen)return;
    if(cold>0){--cold;return}
    if(ms>650&&level>0){level--;size();return}
    samples[count++]=ms;period+=ms;
    if(count<samples.length&&(count<14||period<1650))return;
    const p=samples.slice(0,count).sort();
    const pressure=p[Math.floor(count*.73)];
    if(pressure>36.5&&level>0) {level=Math.max(0,level-(pressure>76?2:1));size()}
    else if(pressure<19.55&&level<(small?2:4)) {
      if(++headroom>=5){level++;size()}
    } else headroom=0;
    count=period=0;
  }
  size();
  return Object.assign(settings,{size,frame,cool:()=>{cold=5;count=period=0}});
}
