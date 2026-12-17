import {mulberry32,range,smooth,clamp} from './field.js';
import {TIMELINE as SALUTE} from './salute-score.js';

// Keep the mortar, shell and spray on the very same clock as their particles.
// Frequencies in Hz. Distinct sides of the bowl give the delayed tails width.
const STADIUM=SALUTE.phrases.flatMap(({fan,lift,breaks},index)=>[
  [fan,'fan',0],[lift,'lift',index%2?.24:-.24],
  ...breaks.map((time,i)=>[time,'shell',breaks.length===1||i===2?0:i?.46:-.46])
]);
const CROWN=[[.06,'rise',0],[.60,'note',146.83],[1.05,'note',220],[1.72,'crest',293.66],
  [2.35,'note',440],[2.64,'note',587.33],[3.25,'rain',0],[5.30,'fold',0]];
const GATE=.0001;
const WINDOW=.14;
const HUSH=.035;

export function ceremonySound(world,bus) {
  const ctx=bus.context;
  let spray,active,previous=-1;
  const live=new Set();
  // A little over a second of seeded pink-edged wind and granular crackle.
  // Only allocate on first visit and let Web Audio schedule every envelope.
  function wind() {
    if(spray)return spray;
    spray=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*1.23),ctx.sampleRate);
    const data=spray.getChannelData(0),rand=mulberry32(80403);
    let low=0;
    for(let i=0;i<data.length;i++) {
      const u=rand()*2-1;
      low=.84*low+.16*u;
      data[i]=.67*u+low;
    }
    return spray;
  }
  function voice(start,type,hz,endHz,peak,decay,pan,attack=.007) {
    const air=type==='noise';
    const source=air?ctx.createBufferSource():ctx.createOscillator();
    const filter=air?ctx.createBiquadFilter():source;
    if(air){
      source.buffer=wind();source.loop=true;
      filter.type='lowpass';filter.Q.value=.6;source.connect(filter);
    } else source.type=type;
    filter.frequency.setValueAtTime(hz,start);
    filter.frequency.exponentialRampToValueAtTime(endHz,start+decay*.63);
    const envelope=ctx.createGain(),amp=envelope.gain;
    amp.setValueAtTime(GATE,start);
    amp.linearRampToValueAtTime(Math.max(GATE,peak),start+attack);
    amp.exponentialRampToValueAtTime(GATE,start+decay);
    const stereo=ctx.createStereoPanner?.();
    filter.connect(envelope);
    if(stereo){stereo.pan.value=clamp(pan,-.91,.91);envelope.connect(stereo);stereo.connect(bus)}
    else envelope.connect(bus);
    const item={source,amp};
    live.add(item);
    source.onended=()=>{live.delete(item);source.disconnect();envelope.disconnect();stereo?.disconnect()};
    source.start(start);source.stop(start+decay+.006);
  }
  function play(kind,value,strength,now) {
    const spatial=kind==='note'||kind==='crest'?0:value;
    const send=(lag,type,from,to,volume,tail,pan=spatial,ramp)=>
      voice(now+lag,type,from,to,volume*strength,tail,pan,ramp);
    switch(kind) {
      case 'fan':
        send(0,'noise',800,5300,.135,1.36,-.42,.14);
        send(.068,'noise',740,3600,.118,1.47,.48,.17);break;
      case 'lift':
        send(0,'sine',132,55,.135,.22);
        send(.01,'noise',350,3300,.16,.93,value,.11);
        send(.09,'sine',480,1095,.019,1.02,value,.37);break;
      case 'shell': {
        const size=value===0?1:.78;
        send(0,'noise',8400,230,.39*size,.56,value,.002);
        send(.008,'sine',107,37,.27*size,.52,value*.45);
        send(.038,'noise',650,150,.39*size,1.06);
        send(.138,'noise',3900,270,.13,1.05,-value-.12);
        // Deterministic, progressively quieter reflections from the upper tier.
        for(const [lag,pan] of [[.201,-.43],[.276,.54],[.41,.12],[.515,-.65]])
          send(lag,'noise',6500,2700,.083*(1-lag),.103,pan);
        break;
      }
      case 'rise':
        send(0,'noise',260,1900,.086,2.3,0,1.31);
        send(0,'sine',73.42,146.83,.087,2.09,-.09,1.44);break;
      case 'note':case 'crest': {
        const strike=kind==='crest';
        if(strike)send(0,'noise',2900,310,.22,1.97,.05);
        const balance=value>300?.26:-.26;
        for(const [harmonic,level,pan] of [[1,.073,balance],[2.004,.036,-balance],[3.013,.012,balance*.5]]) {
          const frequency=value*harmonic;
          send(0,'sine',frequency,frequency*.999,level*(strike?1.54:1),strike?3.1:2.19,pan,.018);
        }
        break;
      }
      case 'rain':send(0,'noise',3600,1750,.062,1.94,.23,.19);break;
      case 'fold':send(0,'noise',510,94,.16,1.9,-.17,.46);break;
    }
  }
  function release() {
    if(!live.size)return;
    const now=ctx.currentTime;
    for(const {source,amp} of live) {
      if(amp.cancelAndHoldAtTime)amp.cancelAndHoldAtTime(now);
      else amp.cancelScheduledValues(now);
      amp.setTargetAtTime(0,now,.007);
      source.stop(now+HUSH);
    }
    live.clear();
  }
  function reset(){release();active=null;previous=-1}
  function update(t,now=ctx.currentTime) {
    const age=world.salute?.age(t)??-1,solar=world.beacon?.age(t)??Infinity;
    const {arena}=world.app.data;
    const deck=world.actor.pos;
    const show=age>=0?STADIUM:solar>=0&&solar<7.25&&deck.y>arena.floor-3&&
      range(deck,arena.x,arena.y)<82?CROWN:null;
    if(!show){
      if(active)reset();
      return;
    }
    const phase=show===CROWN?solar:age;
    if(active!==show||phase<previous)reset();
    active=show;
    const gain=show===CROWN?1-smooth(range(deck,arena.x,arena.y),34,82):1;
    const from=Math.max(previous,phase-WINDOW);
    for(const [at,kind,value] of show)
      if(at>from&&at<=phase)play(kind,value,gain,now);
    previous=phase;
  }
  return {update,reset};
}
