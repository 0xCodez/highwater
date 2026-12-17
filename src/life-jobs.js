import {range} from './field.js';
import {memory,save} from './save.js';
import {notice} from './ui.js';
import {walkingRoute} from './life-routes.js';

const DROP={near:1.68,vertical:1.45,stamp:2.35,boarding:4,arrival:6,stop:.52};
const location=(name,id,at,radius=DROP.boarding)=>({name,id,at,outside:at,radius});
const distance=(pos,point)=>range(pos,point.at[0],point.at[1]);
const within=(pos,point)=>distance(pos,point)<=point.radius&&Math.abs(pos.y-point.at[3])<DROP.vertical;
const pointOf=shop=>({name:shop.name,id:shop.point??(shop.trade?1:7),at:shop.counter,outside:shop.outside,
  radius:DROP.near,shop:shop.id});
export const marker=(point,job=null)=>({name:point.name,id:point.id,x:point.at[0],z:point.at[1],job});
export const atCounter=(world,address)=>address?.counter!=null&&
  Math.abs(world.actor.pos.y-address.counter[3])<DROP.vertical&&
  (address.front!=null&&typeof address.front==='number'?
    world.actor.pos.z<address.front&&range(world.actor.pos,address.counter[0],address.front)<address.reach:
    range(world.actor.pos,address.counter[0],address.counter[1])<DROP.near&&
    (world.city.inside===address||world.village.inside===address));

// Jobs start in person. The desktop and touch clients use the same counter,
// boarding, travel and handover checks. Track progress only on game time.
function rounds(shops) {
  const jobs=[];
  const add=(id,title,price,from,to,description,mode='foot')=>
    jobs.push({id,title,price,from,to,description,mode});
  const build=(id,title,price,start,end,description)=>{
    const from=shops.find(shop=>shop.id===start);
    const to=shops.find(shop=>shop.id===end);
    if(from&&to)add(id,title,price,pointOf(from),pointOf(to),description);
  };
  build('coffee','The morning order',12,'ember','tide','Bring a pot of coffee to the bookseller. Take the first left as you leave Ember and walk around the corner.');
  build('sample','The cloth ledger',24,'tide','loom','Take a parcel of pattern books across the boulevard to the tailor at Crest & Loom.');
  build('gloves','A pair of gloves',13,'loom','north','Bring the courier’s gloves around the corner to North Quay.');
  build('gauge','A fresh seal',23,'north','ember','The coffee boiler needs a new gasket. Deliver it to Ember across the boulevard.');
  build('bread','The early shift',16,'H41','H00','Carry fresh loaves to the weavers at Thistle & Loom.');
  build('ink','New edition',19,'H40','H11','Deliver the proof of the valley almanac to The Red Ledger.');
  build('dye','Indigo thread',17,'H00','H22','Take the spool to Blue Spindle before the next shift.');
  build('oats','Bread for the road',20,'H70','H63','Take a basket of rolls to Ridge Florist.');
  build('letter','Lunch on the late shift',24,'post','galley','Take the night crew’s order to Reed Canteen. Turn south past the arcades and enter through the canteen doors.');
  build('reply','A letter home',21,'galley','post','Return the cook’s sealed letter to Meridian Post, beneath the transit clock.');
  add('freight','West Quay express',32,
    location('Meridian Courier',7,[582.74,12.515,-90,12.617]),
    location('West Quay',7,[524,3.4,0,12.617],DROP.arrival),
    'Drive the green courier van between the twin fountains. Brake at West Quay and wait for payment.','motor');
  add('rider','The hill dispatch',26,
    location('Lower Works',1,[4.43,-.14,29,26.56]),
    location('East Gate',2,[44.5,-.13,5.77,27.796],5),
    'Mount Mallow and ride east along the main road to the gate. Stay in the saddle through the checkpoint.','horse');
  add('express','The night mail',28,
    location('Mill platform',19,[16.5,-68.786,90,48.475]),
    location('Meridian platform',20,[551.9,-68.786,90,48.475],6),
    'Board the Lake Limited and ride to Meridian. Step off onto the platform to deliver the bag.','rail');
  return jobs;
}

export function dispatch(world,core,shops) {
  const {actor}=world;
  const jobs=rounds(shops);
  const jobById=id=>jobs.find(job=>job.id===id);
  const completed=(Array.isArray(memory.rounds)?memory.rounds:[]).filter(id=>jobById(id));
  const courier=()=>world.motor?.vehicles[5];
  const central=[
    location('Middle lane',7,[562.5,.2,180,12.617],6.3),
    location('Through the fountains',7,[543,0,180,12.617],6.1)
  ];
  let current=null,route=null,first=true,stamp=0;
  const paid=job=>Math.floor(job.price*(core.owns('dispatch')?1.25:1));
  function merchant(id) {
    return !id||!world.watch?.absent('staff-'+id);
  }
  function canStart(job) {
    if(!job||current||world.watch?.active||world.combat?.active||world.events.vehicle||world.ride.active||
      !actor.grounded||actor.swimming||!within(actor.pos,job.from))return false;
    if(job.from.shop&&(!merchant(job.from.shop)||!atCounter(world,shops.find(s=>s.id===job.from.shop))))return false;
    return job.mode!=='motor'||courier()?.at.distanceTo(actor.pos)<DROP.boarding;
  }
  function target() {
    if(!current)return null;
    const job=current.job;
    if(job.mode==='motor') {
      if(world.events.vehicle!==courier()) {
        const pos=courier()?.at;
        if(pos)return location(job.from.name,7,[pos.x,pos.z,0,pos.y]);
      }
      return central[current.stage]??job.to;
    }
    return job.to;
  }
  function updateGuide() {
    if(!route)return;
    route(world.guide,actor.pos,world.city?.inside??world.village?.inside);
    if(world.guide.remaining<=DROP.near&&ready())world.guide.turn='Hand over';
  }
  function track(remember=true) {
    if(!current)return;
    world.guide=marker(target(),current.job.id);
    updateGuide();
    if(remember&&route)world.store();
  }
  function saveJob() {
    memory.post=current?{id:current.job.id,metres:Math.floor(current.metres*10)/10,stage:current.stage,elapsed:current.elapsed}:null;
  }
  function activate(job,metres=0,stage=0,elapsed=0,keepMarker=false) {
    current={job,metres,stage,elapsed,last:actor.pos.clone()};
    route=walkingRoute(job,shops);
    stamp=world.t;
    if(!keepMarker)track(false);
    saveJob();
  }
  function accept(id) {
    const job=jobById(id);
    if(!canStart(job))return false;
    activate(job);
    world.store();
    notice(job.title+'   ·   '+paid(job)+' coins on delivery',3700);
    return true;
  }
  function clear() {
    if(world.guide?.job)world.guide=null;
    current=null;route=null;
    saveJob();
  }
  function cancel() {
    if(!current)return;
    clear();save();
    notice('Delivery returned to the sender');
  }
  function warp(opts) {
    if(world.frozen)return;
    const originalSave=first&&opts.resume&&opts.resume===memory.current;
    first=false;
    const job=jobById(memory.post?.id);
    if(originalSave&&job) {
      // Road vehicles return to the depot on reload. Restore the driver
      // at the job start, never inside a parked vehicle.
      const metres=Number.isFinite(memory.post.metres)?Math.max(0,Math.min(memory.post.metres,1200)):0;
      const elapsed=Number.isFinite(memory.post.elapsed)?Math.max(0,memory.post.elapsed):0;
      if(job.mode==='motor') {
        actor.arrive(job.from.at);activate(job,0,0,elapsed);
      } else {
        // Preserve G / another map pin across a reload. Rebuild an active
        // walking route from the restored pose, never a cached turn index.
        const keepMarker=job.mode==='foot'&&'guide' in opts.resume&&!world.guide?.job;
        activate(job,metres,job.mode==='rail'&&memory.post.stage===1?1:0,elapsed,keepMarker);
      }
    } else if(current||job)cancelOrReturn();
    else if(world.guide?.job)world.guide=null;
  }
  function cancelOrReturn() {
    clear();
    notice('Fast travel ended the delivery');
  }
  function finish() {
    const {job,elapsed}=current;
    const bonus=core.owns('clock')&&elapsed<60?5:0;
    clear();
    if(!completed.includes(job.id))completed.push(job.id);
    memory.rounds=completed;
    core.ledger.jobs++;
    core.earn(paid(job)+bonus,job.title+(bonus?'   ·   Express':''));
    world.app.audio?.effect('Iron2',.32,0,1.33);
    world.store();
  }
  function ready() {
    if(!current||world.watch?.active||world.combat?.active)return false;
    const {job,metres}=current;
    const straight=range({x:job.from.at[0],z:job.from.at[1]},job.to.at[0],job.to.at[1]);
    const minimum=Math.max(1,straight-job.to.radius-job.from.radius-1);
    if(job.mode==='motor'){
      const van=courier();
      return van!=null&&world.events.vehicle===van&&within(van.at,job.to)&&metres>=minimum&&Math.abs(van.speed)<DROP.stop;
    }
    if(!within(actor.pos,job.to))return false;
    if(job.mode==='rail')return !world.events.vehicle&&current.stage===1;
    if(job.mode==='horse')return world.ride.mounted&&metres>=minimum;
    return metres>=minimum&&merchant(job.to.shop)&&atCounter(world,shops.find(s=>s.id===job.to.shop));
  }
  function step(dt,t) {
    if(!current||!dt)return;
    current.elapsed+=dt;
    const {job,last}=current;
    const vehicle=world.events.vehicle;
    const walking=!vehicle&&!actor.swimming;
    if(job.mode==='rail'&&vehicle?.name==='Lake Limited'&&distance(actor.pos,job.to)<12)current.stage=1;
    if(job.mode==='motor'&&vehicle&&vehicle===courier()) {
      if(central[current.stage]&&within(vehicle.at,central[current.stage]))current.stage++;
    }
    const valid=job.mode==='motor'?vehicle&&vehicle===courier():job.mode==='horse'?world.ride.mounted:walking;
    const segment=range(actor.pos,last.x,last.z);
    if(valid&&segment<=Math.max(.54,dt*24))current.metres+=segment;
    last.copy(actor.pos);
    if(world.guide?.job===job.id){
      if(route)updateGuide();
      else if(target().name!==world.guide.name)track(false);
    }
    if(job.mode!=='foot'&&ready()){finish();return}
    if(t-stamp>DROP.stamp){stamp=t;saveJob();world.store()}
  }
  function deliver() {
    if(current?.job.mode!=='foot'||!ready())return false;
    finish();return true;
  }
  return {jobs,paid,accept,canStart,completed,cancel,step,track,target,warp,ready,deliver,saveJob,
    get current(){return current}};
}
