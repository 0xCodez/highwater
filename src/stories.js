import {friends,friendship,reunion} from './town-story.js';
import {trials} from './combat-profile.js';
import {memory} from './save.js';

const invitation={
  Mira:'Your partner is waiting beside the first row of houses.',
  Ren:'Find the armourer beneath the shift bell.',
  Kaya:'Catch the scout before she sets off from the Forum.'
};

export function routes() {
  const wins=Array.isArray(memory.victories)?memory.victories:[];
  const progress=friendship(memory,wins);
  const people=friends.map(friend=>{
    const met=memory.metFriends?.includes?.(friend.name);
    const travelling=progress.companion===friend.name;
    const lead=travelling?'Travelling with you.':met?'Invite '+friend.name+' to join you.':invitation[friend.name];
    return {id:friend.place,link:'friend/'+friend.name.toLowerCase(),name:friend.name,
      badge:travelling?'With you':friend.role,icon:'friends',at:friend.at,done:met,
      text:lead+' '+friend.name+' '+friend.perk.charAt(0).toLowerCase()+friend.perk.slice(1)+'. '+(travelling?'Talk again to part ways.':met?'Choose Invite nearby.':'Speak first, then invite '+friend.name+'.')};
  });
  const arenas=trials.map((trial,index)=>{
    const best=memory.trialRecords?.[trial.id]?.seconds;
    const hint=Number.isFinite(best)?' Best time '+best.toFixed(1)+' s.':'';
    return {id:trial.id,link:'trial/'+trial.id,name:trial.name,badge:'Trial 0'+(index+1)+'  ·  '+trial.seal,icon:'blade',
      at:trial.at,done:wins.includes(trial.id),text:trial.detail+' Select your weapon, then start the trial. A companion can help you here.'+hint};
  });
  const finale={id:reunion.place,link:'reunion',name:reunion.name,badge:'Homecoming',icon:'time',
    at:reunion.at,done:progress.complete,text:progress.complete?'You brought everyone home. Come back for another evening with friends.':
      progress.ready?'There is one last place to visit. Join your friends at the Summer House at sunset.':
      'Meet all three friends and earn all four seals. Return to the Summer House to gather everyone around the table.'};
  const ride={id:1,link:'ride',name:'Mallow',badge:'Riding',icon:'horse',at:[4.43,-.14,29,26.56],
    done:memory.journal.includes('horse'),text:'Meet Mallow in Lower Works. Approach the saddle to mount, then ride past the brass sun and up to Summit. Call your horse on open ground anywhere.'};
  return [people[0],ride,...people.slice(1),...arenas,finale];
}
export function startRoute(app,story) {
  const options={at:story.at,stable:story.link==='ride'};
  if(story.link==='reunion')options.lighting=1;
  app.start(story.id,options);
}
