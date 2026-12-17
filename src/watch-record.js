import {clamp} from './field.js';

// Seconds of actual simulation. Time in a menu, a reload, a fast-travel hop
// and a change of the system clock cannot pay off an outstanding search.
export const SEARCH=[0,12,18,24];
export const FINES=[0,8,16,28];
export const LOSS=8;
export const OFFICERS=[
  {id:'watch-quay',name:'Quay watch',wardrobe:'Porter',look:5,scale:1.012,hp:96,delay:1.53},
  {id:'watch-rail',name:'Rail watch',wardrobe:'Operator',look:5,scale:.981,hp:90,delay:3.29}
];
const RECOVERY={injury:66,death:180,shop:94,cover:13,patrol:9.5};
const MAX_HEALTH={Baker:52,Steward:62,Operator:72,Porter:82};
const valid=n=>Number.isFinite(n)&&n>=0;
const bound=(n,max,fallback=0)=>valid(n)?Math.min(n,max):fallback;
const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
const location=at=>Array.isArray(at)&&at.length===3&&at.every(n=>Number.isFinite(n)&&Math.abs(n)<4096)?at.slice():null;

export function healthOf(person) {
  return person.hp??MAX_HEALTH[person.wardrobe]??62;
}
function post(officer,prior) {
  return {wait:bound(prior?.wait,RECOVERY.patrol,officer.delay),
    hp:clamp(count(prior?.hp)||officer.hp,1,officer.hp),
    at:location(prior?.at),yaw:Number.isFinite(prior?.yaw)?prior.yaw:0};
}

export function watchRecord(cached,people) {
  const last=location(cached?.last);
  const level=last&&count(cached?.level)<=3&&valid(cached?.left)&&cached.left>0?count(cached.level):0;
  const residents=Object.create(null);
  const state={level,left:bound(cached?.left,SEARCH[level]),last:last??[0,0,0],
    strikes:level?count(cached?.strikes):0,deaths:count(cached?.deaths),
    escapes:count(cached?.escapes),surrenders:count(cached?.surrenders),
    posts:OFFICERS.map((officer,i)=>post(officer,level?cached.posts?.[i]:null)),residents,sheltered:[]};
  // Admit only known identities. Story friends keep their invitations and
  // relationships. They can leave the street but can never be recorded dead.
  const recovering=new Set();
  for(const person of people) {
    const id=person.id,old=cached?.residents?.[id];
    if(person.friend){
      if(level&&Array.isArray(cached.sheltered)&&cached.sheltered.includes(id))state.sheltered.push(id);
      continue;
    }
    if(!old||!valid(old.hp)||!valid(old.left)||!old.left)continue;
    const hp=clamp(Math.round(old.hp),0,healthOf(person));
    const left=bound(old.left,hp?RECOVERY.injury:id.startsWith('staff-')?RECOVERY.shop:RECOVERY.death);
    residents[id]={hp,left,away:hp?bound(old.away,Math.min(left,RECOVERY.cover)):left};
    recovering.add(id);
  }
  function update(person,hp) {
    const id=person.id;
    if(person.friend){
      if(!state.sheltered.includes(id))state.sheltered.push(id);
      return;
    }
    const left=hp?RECOVERY.injury:id.startsWith('staff-')?RECOVERY.shop:RECOVERY.death;
    residents[id]={hp,left,away:hp?RECOVERY.cover:left};
    recovering.add(id);
  }
  function recover(dt,active) {
    let changed=false;
    for(const id of recovering) {
      const entry=residents[id];
      if(entry.hp&&active.has(id))continue;
      entry.left-=dt;entry.away=Math.max(0,entry.away-dt);
      if(entry.left>0)continue;
      delete residents[id];
      recovering.delete(id);
      changed=true;
    }
    return changed;
  }
  function file(force,killed,place) {
    state.strikes++;
    if(killed)state.deaths++;
    state.level=Math.max(state.level,force,killed||state.strikes>=7?3:state.strikes>=3?2:1);
    sight(place);
  }
  function sight(place) {
    place.toArray(state.last);
    state.left=SEARCH[state.level];
  }
  function standDown(outcome) {
    if(outcome==='escape')state.escapes++;
    if(outcome==='surrender')state.surrenders++;
    state.strikes=state.left=state.level=0;
    state.sheltered.length=0;
    state.posts=OFFICERS.map(officer=>post(officer));
  }
  function relieve(index) {
    state.posts[index]=post(OFFICERS[index],{wait:RECOVERY.patrol});
  }
  return {state,update,recover,file,sight,standDown,relieve,get pending(){return recovering.size>0}};
}
