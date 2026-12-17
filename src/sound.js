import {clamp,smooth,mix,range,getFile,readData,TAU} from './field.js';
import {memory} from './save.js';
import {ceremonySound} from './ceremony-sound.js';

const SOURCE_RATE=48000;
const RECHECK=.093;
const STEP_BANKS={
  Stone:/^(Granite|Pavers|Pale|Slate|Fired|Pale|Concrete|Marble|FineStone|Polish|Weathered|Flaking)$/,
  Iron:/^(BlueIron|Track|Metal|Pipe|Tin|Brass|Enamel|Strike)$/,
  Grass:/^(Sedge|Meadow|Wild|Hay|Bough|Petals|Cured|Rush|Blooms)$/,
  Wood:/^(Oak|DarkWood|Bark)$/,
};
const toneOf=actor=>actor.wet?'Wade':Object.keys(STEP_BANKS).find(k=>STEP_BANKS[k].test(actor.touch))||'Dirt';
const GAIN=.82;
const epsilon=.002;
const side=(actor,x,z)=>{
  const dx=x-actor.pos.x,dz=z-actor.pos.z;
  return clamp((dz*Math.cos(actor.heading)-dx*Math.sin(actor.heading))/Math.max(Math.hypot(dx,dz),2),-.86,.86);
};

// One stereo bus. Decode the sounds in reach of the listener only. Crossfade
// nearby emitters and leave distant rooms, falls and trains completely idle.
export function score(world) {
  const {app,actor}=world;
  const cache=new Map(),beds=new Map(),voices=new Map(),dead=new Set();
  let engine,mixBus,ceremony,safety,air,samples,enabled=memory.sound,music=memory.music,muted=false;
  let lastStep=actor.stride,foot=0,next=0,beat=0,lastBeat=0,swells=0;
  const active=()=>enabled&&!muted&&engine;
  function open() {
    if(engine||!app.context||world.frozen)return;
    engine=app.context;
    safety=engine.createDynamicsCompressor();
    safety.threshold.value=-7;safety.knee.value=5;safety.ratio.value=8;
    safety.attack.value=.003;safety.release.value=.126;
    mixBus=engine.createGain();mixBus.gain.value=0;
    ceremony=ceremonySound(world,mixBus);
    mixBus.connect(safety);safety.connect(engine.destination);
    air=engine.createDelay(.065);air.delayTime.value=.045;
    const reflections=engine.createGain();reflections.gain.value=0;
    mixBus.connect(air);air.connect(reflections);reflections.connect(safety);
    air.return=reflections.gain;
    samples=readData('./sounds/meter.json').catch(()=>({}));
    if(active())gain();
  }
  function gain() {
    if(!mixBus)return;
    if(!active())ceremony?.reset();
    mixBus.gain.setTargetAtTime(active()?GAIN:0,engine.currentTime,active()?.085:.022);
    next=0;
  }
  function set(a,b) {
    enabled=a;music=b;
    if(enabled)open();
    gain();
    if(!music)for(const name of ['Soundings','Record'])bed(name,0);
  }
  function pause(state){muted=state;gain()}
  function get(name) {
    if(!cache.has(name))cache.set(name,(async()=>{
      try {
        const limits=await samples;
        if(!Object.hasOwn(limits,name))return null;
        const response=await getFile('./sounds/'+name+'.m4a');
        return await engine.decodeAudioData(await response.arrayBuffer());
      } catch{dead.add(name);return null}
    })());
    return cache.get(name);
  }
  function outlet(level,pan=0) {
    const volume=engine.createGain();
    const panner=engine.createStereoPanner?.();
    volume.gain.value=level;
    if(panner) {panner.pan.value=clamp(pan,-1,1);volume.connect(panner);panner.connect(mixBus)}
    else volume.connect(mixBus);
    return {volume,panner};
  }
  function silence(track) {
    if(!track?.source)return;
    const now=engine.currentTime;
    track.volume.gain.setTargetAtTime(0,now,.018);
    track.source.stop(now+.104);
  }
  function stop(name) {
    const pending=voices.get(name);
    if(pending)for(const voice of pending){voice.done=true;silence(voice)}
    voices.delete(name);
  }
  async function bed(name,level=0,pan=0) {
    if(!engine)return;
    let channel=beds.get(name);
    if(!channel&&level<epsilon)return;
    if(!channel) {
      channel={level,pan};
      beds.set(name,channel);
      const data=await get(name);
      if(!data||!active()){beds.delete(name);return}
      const lengths=await samples;
      const source=engine.createBufferSource();
      source.buffer=data;source.loop=true;
      source.loopEnd=Math.min(data.duration,lengths[name]/SOURCE_RATE);
      Object.assign(channel,outlet(0,channel.pan),{source});
      source.connect(channel.volume);
      source.start(0,world.t%source.loopEnd);
    } else {channel.level=level;channel.pan=pan}
    if(!channel.source)return;
    const now=engine.currentTime;
    if(channel.level<epsilon&&channel.volume.gain.value<epsilon) {
      silence(channel);beds.delete(name);return;
    }
    channel.volume.gain.setTargetAtTime(channel.level,now,.174);
    channel.panner?.pan.setTargetAtTime(channel.pan,now,.103);
  }
  // Footsteps remain short at speed. A repeating loop under the feet would
  // drift against the animation after each change of surface, pace or gait.
  async function effect(name,level=.77,pan=0,rate=1,delay=0) {
    if(!active()||level<=0)return;
    if(name==='Leather')name='Wood3';
    const began=engine.currentTime;
    const voice={done:false};
    const playing=voices.get(name)??new Set();
    playing.add(voice);voices.set(name,playing);
    function retire(){playing.delete(voice);if(!playing.size&&voices.get(name)===playing)voices.delete(name)}
    const data=await get(name);
    if(!data||voice.done||!active()||engine.currentTime-began>.4&&data.duration<.66){retire();return}
    const source=engine.createBufferSource();
    source.buffer=data;source.playbackRate.value=clamp(rate,.44,2.4);
    Object.assign(voice,outlet(clamp(level,0,1.75),pan),{source});
    source.connect(voice.volume);
    source.onended=retire;
    source.start(engine.currentTime+delay);
  }
  function hit(hz,end,duration,level,pan=0,delay=0,type='sine') {
    if(!active())return;
    const start=engine.currentTime+delay;
    const tone=engine.createOscillator();
    const {volume}=outlet(0,pan);
    tone.type=type;tone.frequency.setValueAtTime(hz,start);
    tone.frequency.exponentialRampToValueAtTime(end,start+duration*.64);
    volume.gain.linearRampToValueAtTime(level,start+.003);
    volume.gain.exponentialRampToValueAtTime(.00005,start+duration);
    tone.connect(volume);tone.start(start);tone.stop(start+duration+.005);
  }
  function click(index=0,strong=false) {
    const key=444*Math.pow(2,index/24);
    hit(key*2.17,key*1.64,.056,.032);
    if(strong)hit(key*.79,key*.61,.128,.063,0,.012);
  }
  function hoof(index,pace) {
    if(!active()||pace<.16)return;
    const amount=smooth(pace,1,9.6),pan=index%2?.187:-.187;
    const timbre=toneOf(actor);
    const pattern=index%4;
    hit(156+pattern*16,47+pattern*3,.135,.118+amount*.059,pan);
    effect(timbre+pattern,.57+.277*amount,pan,.69+pattern*.046);
    effect('Wood'+(3-pattern),.59,-pan,.793+.1*pattern,.026+(.75-amount)*.009);
  }

  function movement() {
    const travelled=actor.stride-lastStep;
    if(travelled<0||world.events.locked||world.ride.active)lastStep=actor.stride;
    else if(actor.grounded&&(actor.landed||travelled>mix(.716,1.48,smooth(actor.pace,1.75,4.46)))) {
      const side=foot%2?-.13:.13,run=smooth(actor.pace,1.21,4.6);
      const accent=actor.landed?.32:0;
      const tone=toneOf(actor);
      effect(tone+foot,.64+run*.33+accent,side,.924+foot*.042);
      if(accent)effect(tone+(3-foot),accent+.29,-side,.846,.047);
      foot=(foot+1)%4;lastStep=actor.stride;
    }
    actor.landed=0;
  }
  // A second, rhythmic layer enters during pursuit. The pulse is quantized
  // to 120 bpm and fades out when the clockworks land or the rider slows.
  function pulse(t) {
    const now=engine.currentTime;
    const amount=world.combat?.active?1:smooth(world.ride.speed,4.7,8.2)*.68;
    swells=mix(swells,amount,.184);
    if(!music||swells<.026){lastBeat=now;return}
    if(lastBeat<now-.17)lastBeat=now;
    while(lastBeat<now+.116) {
      const wait=Math.max(0,lastBeat-now);
      const root=[73.416,73.416,87.307,65.406][(beat>>3)&3];
      if(!(beat%4)||beat%8===3) {
        hit(176,48,.263,swells*.177,0,wait);
        hit(root*2.008,root,.379,swells*.058,.16,wait,'triangle');
      }
      const accent=beat%2===0;
      hit(root*(accent?3:6),root*(accent?2:4),.143,swells*(accent?.039:.028),accent?-.36:.36,wait,'triangle');
      lastBeat+=.25;beat++;
    }
  }
  function update(dt,t) {
    if(!enabled||muted)return;
    open();
    if(!engine||engine.state!=='running')return;
    ceremony.update(t);
    movement();
    if(next>t&&next<t+.15)return;
    next=t+RECHECK;
    const {pos}=actor;
    const events=world.events.ambience??{};
    const place=(x,z,radius)=>1-smooth(range(pos,x,z),radius*.18,radius);
    const outside=1-clamp(world.events.inside||0)*.78;
    const works=place(15,-18,91);
    const stadium=place(600,-174,78);
    const civic=place(590,0,118);
    const crossing=place(348,29,139);
    const marina=place(528,289,59);
    const reservoir=place(600,338,142)*smooth(range(pos,600,338),26,86);
    const lower=place(549,426,63),upper=place(704,464,99);
    const fields=place(600,336,55);
    air.return.setTargetAtTime(.266*(1-outside),engine.currentTime,.117);
    bed('Soundings',music?(.81-.29*(events.Record||0)-.13*swells):0);
    bed('Works',.507*works+.115*civic,side(actor,47,-19));
    bed('Crowd',(.293*works+.17*civic+stadium*.665+.203*fields)*outside,side(actor,600,-174)*stadium*.4);
    bed('Birds',(.93-.45*works-.37*civic)*outside*(world.lighting===2?.21:1));
    bed('Sky',Math.max(.71*outside+.29*crossing,events.Sky||0));
    bed('Lake',Math.max(actor.wet?.87:0,reservoir*.61,marina*.72,crossing*.46,civic*.33,stadium*.4)*outside);
    bed('Falls',Math.max(lower*.71,upper*.886),upper>lower?side(actor,704,464):side(actor,549,426));
    bed('Fence',place(669.7,464,18)*.99,side(actor,669.7,464));
    bed('Train',Math.max(place(16,-66,44)*.31,events.Train||0));
    bed('Fire',Math.max(events.Fire||0,place(67,65,10)*.71));
    bed('Record',music?events.Record||0:0);
    for(const name of ['Basin','Wings','Carriage'])bed(name,events[name]||0);
    pulse(t);
  }
  return {open,set,stop,effect,click,pause,update,hoof,resetShow(){ceremony?.reset()},
    get output(){return safety},get bus(){return mixBus},get failed(){return [...dead]},get sources(){return [...beds.keys()]}};
}
