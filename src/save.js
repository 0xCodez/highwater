const PREFIX='highwater.world.2';
const DEFAULTS={
  quality:0,sound:true,music:true,visited:[],journal:[],bookmark:null,
  current:null,lights:0,run:false,panel:0,guideSeen:false
};
let cached=null;
try{cached=JSON.parse(localStorage.getItem(PREFIX))}catch{}
const validPoint=n=>Number.isInteger(n)&&n>0&&n<=69;
const knownIds=Array.isArray(cached?.visited)?cached.visited.filter(validPoint):[];
export const memory={...DEFAULTS,...cached,visited:knownIds};
delete memory.language;
for(const stored of [memory.current,memory.bookmark])if(stored?.guide&&!/^[\x20-\x7e]+$/.test(stored.guide.name))stored.guide=null;
if(![0,1,2].includes(memory.quality))memory.quality=0;
if(!Array.isArray(memory.journal))memory.journal=[];
for(const key of ['bookmark','current']) {
  const p=memory[key];
  if(!p||!validPoint(p.point)||!Array.isArray(p.at)||p.at.length!==4||!p.at.every(Number.isFinite))memory[key]=null;
}
export function save() {
  try{localStorage.setItem(PREFIX,JSON.stringify(memory));return true}catch{return false}
}
export function markPlace(point) {
  if(validPoint(point)&&!memory.visited.includes(point)) {memory.visited.push(point);save();return true}
  return false;
}
export function observe(id) {
  if(!memory.journal.includes(id)) {memory.journal.push(id);save();return true}
  return false;
}
