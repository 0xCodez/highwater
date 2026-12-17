import {memory,save} from './save.js';
import {arrival} from './field.js';
import {notice,placeName} from './ui.js';
import {homecoming} from './town-episode.js';
import {market} from './town-market.js';
import {friends,friendship,reunion} from './town-story.js';
export {friends} from './town-story.js';

const CHAT={wait:.156,rest:.465,idle:1.25,invitation:6.94};
const voices={
  Mira:{
    yes:'I’ll watch your health. I can patch you up once each wave when you’re hurt.',
    rest:'Find me in Lower Works, love. I won’t be far.',
    trail:'We make a good team. Keep moving if you see a wing start to flash.',
    home:'I’ve saved a length of red cloth for you. Let’s fill that table by the lake.'
  },
  Ren:{
    yes:'I’ll call out the weak points. Every hit will land 30% harder.',
    rest:'I’ll be by the clock in Shiftbell Square if you need me.',
    trail:'A Warden’s plates are strongest at the front. Break them with a heavy swing.',
    home:'There’s a place for every seal on your pack. I made sure of that.'
  },
  Kaya:{
    yes:'I’ll watch the flanks. You’ll dodge sooner and stay clear longer.',
    rest:'I’m heading back to the Forum. Find me under the gold ring.',
    trail:'Wait for the dive, then move across its path. Save your next dodge for the second wave.',
    home:'There’s a little table at the Summer House. We used to meet there after every race.'
  }
};
const localLines={
  Baker:'Everything on this tray was in the oven an hour ago.',
  Porter:'A little space on the left, please. I’ve got another load coming.',
  Operator:'If you hear two short whistles, the late shift is on.',
  Steward:'Look for the gold trim at the door. That’s how you know it’s open.'
};

export function neighbourhood(world) {
  if(!Array.isArray(memory.metFriends))memory.metFriends=[];
  const {crowd}=world.cast;
  crowd.attach(world);
  const supper=homecoming(world);
  const frontage=market(world);
  const progress=()=>world.frozen?friendship({},[]):friendship(memory,world.combat?.victories??[]);
  const foot=()=>!world.frozen&&!world.events.vehicle&&!world.events.locked&&!world.ride.active&&!world.combat?.active;
  const cue=(name,volume)=>world.app.audio?.effect(name,volume);
  let lastUse=-Infinity,invited=progress().ready,voice=null;
  function reset(){
    world.events.talk=null;crowd.reset();supper.reset();voice=null;lastUse=-Infinity;
  }
  function step(dt,t) {
    if(voice&&world.speech?.name===voice&&(world.ride.active||world.events.vehicle||world.combat?.active))world.speech=null;
    if(!world.speech){world.events.talk=null;voice=null}
    if(!invited&&progress().ready&&!progress().complete&&foot()&&!world.speech&&!supper.near()) {
      invited=true;
      world.say('Mira','Four seals and all of us together. Meet us at the Summer House at sunset.',CHAT.invitation);
    }
    supper.step(t);frontage();
  }
  function commands(){
    if(!foot())return [];
    if(supper.near())return supper.commands();
    const guest=world.nearest;
    if(!guest)return [];
    const {person,follow}=guest;
    if(follow&&voice!==person.id&&(world.actor.pace>CHAT.rest||world.actor.still<CHAT.idle))return [];
    const items=[{key:'E',action:'use',name:'Talk · '+person.id}];
    if(person.friend&&memory.metFriends.includes(person.id)){
      items.push({key:'X',action:'extra',name:memory.companion===person.id?'Part ways':'Invite '+person.id});
    } else if(person.destination&&voice===person.id&&person.destination!==world.point) {
      items.push({key:'X',action:'extra',name:'Track '+placeName(world.app.data,person.destination)});
    }
    return items;
  }
  function exchange(guest) {
    const {person}=guest;
    let line=person.line;
    if(person.friend){
      const flowers=person.id==='Mira'&&world.life?.gift();
      const seen=memory.metFriends.includes(person.id);
      if(!seen) {
        memory.metFriends.push(person.id);save();
        cue('UpCall',.172);
      } else if(progress().ready) {
        line=memory.reunion?'The lanterns are still by the Summer House. Let’s light them again.':
          'We did it. Everyone’s waiting at the Summer House. Come at sunset.';
      } else {
        const messages=voices[person.id];
        const missing=friends.find(entry=>!memory.metFriends.includes(entry.name));
        if(missing&&guest.count%2===1)line='Let’s find '+missing.name+' at '+placeName(world.app.data,missing.place)+'.';
        else if(!missing&&guest.count%2===1) {
          const pending=4-progress().cleared;
          line='We need '+pending+' more '+(pending===1?'seal':'seals')+' before we meet at the Summer House. Pick a trial in Stories.';
        } else line=memory.companion===person.id?messages.trail:messages.home;
      }
      if(flowers) {
        line=memory.flowersGiven===1?'Sweet clover. We used to look for it by the spillway. I’m keeping this bunch by the window.':'Another bunch? Come walk with me. I know a path where these grow right down to the water.';
        cue('UpCall',.25);
      }
    } else if(guest.count%2===1){
      if(person.destination&&person.destination!==world.point)line='I can mark '+placeName(world.app.data,person.destination)+' on your map.';
      else if(memory.companion)line='Good to see you and '+memory.companion+' together again.';
      else line=localLines[person.wardrobe];
    }
    guest.count=(guest.count??0)+1;
    world.say(person.id,line);
  }
  function choose(guest) {
    const {person}=guest;
    if(person.friend) {
      const former=crowd.friends.find(entry=>entry.person.id===memory.companion);
      if(former?.rig)former.restAt=former.at.clone();
      const leaving=memory.companion===person.id;
      memory.companion=leaving?null:person.id;
      save();
      cue(leaving?'DownCall':'UpCall',.262);
      world.say(person.id,voices[person.id][leaving?'rest':'yes']);
      notice(leaving?'Travelling alone':person.id+' joined you');
    } else {
      const id=person.destination;
      const [x,z]=arrival(world.app.data,id);
      const name=placeName(world.app.data,id);
      world.mark({x,z,id,name});
      world.say(person.id,'I’ve marked '+name+' on your map. Follow the compass.');
      cue('Page',.29);
    }
  }
  function trigger(action) {
    if(world.t-lastUse<CHAT.wait||!commands().some(item=>item.action===action))return false;
    lastUse=world.t;
    if(supper.near()){
      invited=true;supper.trigger();return true;
    }
    const guest=world.nearest;
    if(!guest)return false;
    voice=world.events.talk=guest.person.id;
    world.keys.input.auto=false;
    if(action==='extra')choose(guest);
    else exchange(guest);
    world.record('voices');
    return true;
  }
  return {reset,step,commands,trigger,
    get companion(){return progress().companion},
    get friends(){return friends.map(entry=>({...entry,met:memory.metFriends.includes(entry.name),joined:progress().companion===entry.name}))},
    get progress(){return progress()}
  };
}
