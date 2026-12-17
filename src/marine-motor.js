import {clamp,mulberry32,TAU} from './field.js';
import {memory} from './save.js';

const RATE=24000,SECONDS=2,REFERENCE=24,IDLE=.61,CRUISE=2.19;
const SILENCE=.004;

// A four-stroke four-cylinder inboard. The cylinders are slightly uneven
// over two crank revolutions. Keep their phase coherent when the revs change.
// The other buffer is band-limited propeller wash, not pitch-shifted exhaust.
function buffers(context) {
  const random=mulberry32(743572);
  const motor=context.createBuffer(1,RATE*SECONDS,RATE);
  const foam=context.createBuffer(1,RATE*SECONDS,RATE);
  const crank=motor.getChannelData(0),water=foam.getChannelData(0);
  const firing=[1,.78,.92,.845];
  let pressure=0,spray=0,air=0;
  for(let i=0;i<crank.length;i++) {
    const t=i/RATE;
    const rpm=t*REFERENCE+.026*Math.sin(t*TAU*2)+.008*Math.sin(t*TAU*6.5);
    const stroke=rpm*2;
    const phase=stroke%1,theta=TAU*phase;
    const gas=Math.sin(theta+.47*Math.sin(theta))+.57*Math.sin(2*theta)+.29*Math.sin(3*theta)+.15*Math.sin(5*theta);
    const exhaust=firing[Math.floor(stroke)%4];
    const noise=2*random()-1;
    pressure+=.092*(noise-pressure);
    spray+=.366*(noise-spray);
    air+=.023*(noise-air);
    const strike=Math.exp(-9*phase)*Math.sin(phase*60);
    crank[i]=exhaust*(gas*.286+strike*.168+pressure*(.43+.27*Math.cos(theta)))+.078*Math.sin(rpm*TAU);
    water[i]=(spray-air)*.52*(.81+.13*Math.cos(t*TAU*4)+.06*Math.sin(t*TAU*11.5));
  }
  return {motor,foam};
}

export function motor(world) {
  let sound,voice;
  function stop(){
    if(!voice)return;
    const now=voice.context.currentTime;
    for(const {source,gain} of voice.layers){
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(0,now,.018);
      source.stop(now+.12);
    }
    voice=null;
  }
  function layer(context,buffer,output) {
    const source=context.createBufferSource(),volume=context.createGain();
    volume.gain.value=0;
    source.buffer=buffer;source.loop=true;
    source.connect(volume);volume.connect(output);
    source.onended=()=>{source.disconnect();volume.disconnect()};
    source.start();
    return {source,gain:volume.gain};
  }
  function update(boat,aboard) {
    const {context,audio}=world.app;
    const bus=audio?.bus??audio?.output;
    if(!aboard||!memory.sound||world.frozen||context?.state!=='running'||!bus)return stop();
    const now=context.currentTime;
    if(!voice||voice.expiry<=now) {
      sound??=buffers(context);
      voice={context,layers:[layer(context,sound.motor,bus),layer(context,sound.foam,bus)]};
    }
    const power=clamp(boat.power);
    const revs=IDLE+power*(CRUISE-IDLE)+.033*Math.abs(boat.rudder);
    const wet=clamp(Math.abs(boat.speed)/9);
    const [motor,wash]=voice.layers;
    motor.source.playbackRate.setTargetAtTime(revs,now,.086);
    wash.source.playbackRate.setTargetAtTime(.87+.46*wet,now,.16);
    // Follow the game's master gain, with an expiring envelope for page
    // suspension or a paused frame clock.
    voice.expiry=now+.46;
    for(const channel of voice.layers) {
      const target=channel===motor ? .118+.106*power : SILENCE+.138*wet;
      channel.gain.cancelScheduledValues(now);
      channel.gain.setTargetAtTime(target,now,.047);
      channel.gain.setTargetAtTime(0,now+.185,.026);
      channel.source.stop(voice.expiry);
    }
  }
  return {update,stop};
}
