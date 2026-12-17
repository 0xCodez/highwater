// A deterministic two-revolution waveform. The four firing pulses have
// slightly different attack and decay so idle still has a crank rhythm.
// Connect to the game's own mix bus, including its mute and pause controls.
import {clamp,mulberry32,TAU} from './field.js';
import {memory} from './save.js';

function fourStroke(engine) {
  const cycles=16,rpm=840,seconds=cycles*120/rpm;
  const sample=engine.createBuffer(1,Math.round(seconds*engine.sampleRate),engine.sampleRate);
  const wave=sample.getChannelData(0);
  const random=mulberry32(281408);
  const compression=[1,.862,.972,.791];
  let air=0;
  for(let i=0;i<wave.length;i++){
    const revolution=cycles*i/wave.length;
    const phase=revolution*4+.011*Math.sin(revolution*TAU);
    const cylinder=Math.floor(phase),angle=phase-cylinder;
    air+=.173*(random()-.5-air);
    const blast=Math.sin(TAU*angle*3.12)*Math.exp(-angle*6.3);
    const crank=.21*Math.sin(phase*TAU)+.24*Math.sin(phase*TAU*2)+.12*Math.sin(phase*TAU*4);
    const valves=air*(.6+Math.exp(-angle*14)*3.1);
    wave[i]=.71*compression[cylinder%4]*(blast+crank+valves);
  }
  return sample;
}
export function engineSound(world,api) {
  let loop,filter,volume,source,nextHorn=0;
  const available=()=>!world.frozen&&memory.sound&&world.app.audio?.bus;
  function start() {
    const bus=available();
    if(!bus||source)return;
    const engine=bus.context;
    loop??=fourStroke(engine);
    filter=engine.createBiquadFilter();filter.type='lowpass';filter.frequency.value=357;
    filter.Q.value=.43;
    volume=engine.createGain();volume.gain.value=0;
    source=engine.createBufferSource();
    source.loop=true;source.buffer=loop;
    source.connect(filter).connect(volume).connect(bus);
    source.playbackRate.value=.613;source.start();
  }
  function stop() {
    if(!source)return;
    const now=source.context.currentTime;
    volume.gain.setTargetAtTime(0,now,.042);
    source.stop(now+.235);source=null;
  }
  function tick(v,t) {
    if(!available()){stop();return}
    start();
    const now=source.context.currentTime;
    const pace=Math.abs(v.speed),load=clamp(Math.abs(v.throttle));
    const gear=pace<4?1:pace<8.4?1.63:pace<12.8?2.12:2.74;
    const rpm=1+.026*Math.sin(15.2*t)+.011*Math.sin(7.19*t)+load*.328+pace*.36/gear;
    source.playbackRate.setTargetAtTime(rpm,now,.164);
    volume.gain.setTargetAtTime((.172+.098*load+.006*pace)*(world.actor.first?.78:1),now,.095);
    filter.frequency.setTargetAtTime(329+rpm*86+load*391,now,.116);
  }
  function horn() {
    if(world.t<nextHorn)return;
    nextHorn=world.t+.37;
    const bus=available();
    if(!bus)return;
    const engine=bus.context,now=engine.currentTime;
    for(const frequency of [349.23,440]){
      const note=engine.createOscillator(),gain=engine.createGain();
      note.type='triangle';
      note.frequency.setValueAtTime(frequency*.918,now);
      note.frequency.linearRampToValueAtTime(frequency,now+.027);
      note.frequency.setTargetAtTime(frequency*.958,now+.29,.048);
      gain.gain.setValueAtTime(0,now);
      gain.gain.linearRampToValueAtTime(.098,now+.024);
      gain.gain.setTargetAtTime(.075,now+.058,.082);
      gain.gain.setTargetAtTime(0,now+.302,.024);
      note.connect(gain).connect(bus);note.start(now);note.stop(now+.48);
    }
  }
  function latch(){api.cue('Iron2',.389)}
  return {tick,stop,horn,latch};
}
