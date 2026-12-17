import {friends,friendship,reunion} from './town-story.js';
import {addresses} from './city-addresses.js';
import {trials,bouts} from './combat-profile.js';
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
  const fights=bouts.map(bout=>{
    const done=Array.isArray(memory.bouts)&&memory.bouts.includes(bout.id);
    const purse=done?Math.round(bout.reward*.4):bout.reward;
    const key=bout.key==='extra'?'X':'E';
    return {id:bout.id,link:'bout/'+bout.id,name:bout.name,icon:'guard',done,at:bout.at,
      badge:'Fight   ·   '+purse+' coins',
      text:bout.detail+' Choose Fight or press '+key+'. Equip fists to guard. Time your block to counter or use Dodge to slip past.'};
  });
  const shops=addresses.map(shop=>({id:7,at:shop.outside,link:'shop/'+shop.id,name:shop.name,
    badge:'Meridian   ·   '+shop.kind,icon:'shop',done:memory.shops?.includes?.(shop.id),
    text:({ember:'Try cardamom coffee and take a roll for the road.',
      loom:'Choose a new colour for your vest and add a quilted lining.',
      tide:'Buy a field story or a handbook to earn more on deliveries.',
      north:'Stock up on first aid, recover a life or tune your delivery van.'})[shop.id]+
    ' Meet the shopkeeper at the counter to buy goods or take a job.'}));
  const ways=[
    [7,'van','Meridian Courier','Freight · 32 coins',[582.74,12.515,-90,12.617],
      'Collect West Quay express before boarding. Drive through the middle of the twin fountains and brake at the marker to deliver.'],
    [5,'boat','Tern','Lake mail · 15 coins',[276.31,14.57,90,.61],
      'Board the mail launch. Steer to East Landing or choose Sail, then moor at the far pier. Earn the fare on each crossing.'],
    [49,'chariot','The golden circuit','Parade',[592,-126.55,9,12.651],
      'Approach a chariot at the parade ring. Take the reins, accelerate into the bend and change lanes. Brake for a safe exit.'],
    [19,'train','Lake Limited','Rail post · 28 coins',[16.5,-68.786,90,48.475],
      'Collect the night mail before boarding. Travel by rail over the valley and step onto the platform at Meridian.'],
    [52,'kestrel','Kestrel','Flight',[516.8,-130.55,180,12.64],
      'Walk up the boarding ramp and take a flight over the reservoir. Change view for a closer look at the cockpit.']
  ].map(([id,link,name,badge,at,text])=>({id,link:'travel/'+link,name,badge,at,text,
    icon:link==='chariot'?'horse':'dial',done:memory.rides?.includes?.(link)}));
  return [people[0],ride,fights[0],ways[0],shops[0],ways[1],...people.slice(1),
    ...fights.slice(1),...ways.slice(2),...shops.slice(1),...arenas,finale];
}
export function startRoute(app,story) {
  const options={at:story.at,stable:story.link==='ride'};
  if(story.link==='reunion'){options.lighting=1;options.pitch=-4}
  app.start(story.id,options);
}
