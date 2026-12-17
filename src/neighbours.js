import {memory,save} from './save.js';
import {friends,friendship,reunion} from './town-story.js';
export {friends} from './town-story.js';

export function neighbourhood(world) {
  if(!Array.isArray(memory.metFriends))memory.metFriends=[];
  const progress=()=>friendship(memory,world.combat?.victories??[]);
  world.cast.crowd.attach(world);
  function reset(){world.events.talk=null;world.cast.crowd.reset()}
  function step(dt,t){
    if(!world.speech)world.events.talk=null;

  }
  function commands(){
    const guest=world.nearest;
    if(!guest||world.events.vehicle||world.events.locked||world.ride.active||world.combat?.active)return [];
    const name=guest.person.id;
    const items=[{key:'E',action:'use',name:'Talk · '+name}];
    if(friends.some(entry=>entry.name===name)&&memory.metFriends.includes(name)){
      items.push({key:'X',action:'extra',name:memory.companion===name?'Part ways':'Invite '+name});
    }
    return items;
  }
  function trigger(action) {
    if(!commands().some(item=>item.action===action))return false;
    const {person}=world.nearest;
    const guest=friends.find(friend=>friend.name===person.id);
    world.events.talk=person.id;
    if(guest&&!memory.metFriends.includes(person.id)){memory.metFriends.push(person.id);save()}
    if(action==='extra'){
      memory.companion=memory.companion===person.id?null:person.id;
      save();
      world.say(person.id,memory.companion?'I’ll come with you. '+guest.perk+'.':'I’ll see you back home.');
    }else{
      world.say(person.id,person.line);
    }
    world.record('voices');
    return true;
  }
  return {reset,step,commands,trigger,
    get companion(){return progress().companion},
    get friends(){return friends.map(entry=>({...entry,met:memory.metFriends.includes(entry.name),joined:progress().companion===entry.name}))},
    get progress(){return progress()}
  };
}
