import {Vector3} from 'three';
import {DEG,angleGap,bearing,clamp,ease,color} from './field.js';
import {publicCounters} from './forum-counters.js';
import {addresses} from './city-addresses.js';
import {memory,save} from './save.js';
import {notice} from './ui.js';
import {openLedger,RULES,stockOf,refillAt} from './life-ledger.js';
import {dispatch,atCounter} from './life-jobs.js';

const CLERKS=[['Ida','Baker',5],['Seth','Steward',8],['Linn','Operator',13],['Rafi','Porter',10]];
const STAFF_DISTANCE=13;
const TRADERS=['Edith','Oren','Fin','Mabel','Cleo','Kiri','Jean','Tom','Ada','Sam','Vince','Hollis','Alma','Rook','Lola','Vale','Pip','Nola'];
const DYES={ocean:'cornflower',wine:'flag',moss:'clover'};
function clothes(lead) {
  const originals=[];
  lead.model.traverse(mesh=>{
    if(mesh.material?.name!=='HW_Pale')return;
    const cloth=mesh.material.clone();
    mesh.material=cloth;
    originals.push([cloth,cloth.color.clone()]);
  });
  let last=null;
  return choice=>{
    if(choice===last)return;
    last=choice;
    for(const [cloth,neutral] of originals){
      cloth.color.copy(neutral);
      if(DYES[choice])cloth.color.multiply(color(DYES[choice]));
    }
  };
}
function team(address,index) {
  const [original,wardrobe,look]=CLERKS[index%CLERKS.length];
  const name=address.clerk??TRADERS[index-CLERKS.length]??original;
  const [x,z,turn,y]=address.keeper;
  const id='staff-'+address.id;
  const person={id,name,wardrobe,look:index<4?look:3+(index*7)%15,scale:1,phase:(.19+index*.217)%1};
  return {id,person,address,at:new Vector3(x,y,z),yaw:turn*DEG,rig:null};
}
export function livelihood(world) {
  const {actor,scene,cast}=world;
  const core=openLedger(world.frozen?{}:memory,world.frozen?()=>{}:save);
  const shops=[...addresses,...world.village.sites.filter(site=>site.trade&&site.keeper&&site.counter),...publicCounters];
  const staff=shops.map(team);
  const post=dispatch(world,core,shops);
  const dress=clothes(cast.lead);
  const revive=core.defeat;
  const active=()=>world.events.vehicle||world.ride.active||world.events.locked||world.combat?.active||world.watch?.active;
  function earn(amount,reason='Paid') {
    const paid=core.credit(amount);
    if(paid)notice(reason+'   ·   +'+paid+' coins');
    return paid;
  }
  function fine(amount,reason='Fine') {
    const paid=core.debit(amount);
    notice(reason+'   ·   −'+paid+' coins');
    return paid;
  }
  function defeat(reason='Fell') {
    const result=revive();
    notice(reason+(result.rescue?'   ·   Rescue   −'+result.lost+' coins':
      '   ·   '+core.lives+(core.lives===1?' life left':' lives left')),4200);
    return result;
  }
  function serve(dt,t) {
    for(const member of staff) {
      const {id,at,person,yaw}=member;
      const distance=at.distanceTo(actor.pos);
      if(distance>STAFF_DISTANCE||world.watch?.absent(id)) {
        if(member.rig)member.rig.model.visible=false;
        continue;
      }
      if(!member.rig){
        member.rig=cast.rival(person.wardrobe,person.look);
        scene.add(member.rig.model);
        member.rig.model.name=person.name;
      }
      member.rig.model.visible=true;
      const gaze=distance<4?clamp(angleGap(yaw,bearing(at,actor.pos)),-.6,.6):0;
      member.turn=ease(member.turn??0,gaze,5,dt);
      member.rig.animate(at,yaw+member.turn,0,t+person.phase,dt);
    }
  }
  function counter() {
    if(active()||actor.swimming||!actor.grounded)return null;
    const address=world.city.inside??world.village.inside??publicCounters.find(s=>atCounter(world,s));
    if(!atCounter(world,address)||world.watch?.absent('staff-'+address.id))return null;
    return address;
  }
  function commands() {
    if(active()||actor.swimming||!actor.grounded)return [];
    const address=counter();
    const offers=[];
    if(address) {
      if(post.current&&post.ready())offers.push({key:'E',action:'deliver',name:'Deliver · '+post.current.job.title});
      else offers.push({key:'E',action:'trade',name:(address.kind==='cafe'?'Order · ':'Shop · ')+address.name});
    }
    const available=!post.current&&post.jobs.find(job=>post.canStart(job));
    if(available)offers.push({key:'X',action:'job',name:available.title+' · '+post.paid(available)+' coins'});
    return offers;
  }
  function trigger(action) {
    if(!commands().some(item=>item.action===action))return;
    if(action==='deliver')post.deliver();
    else if(action==='job')post.accept(post.jobs.find(job=>post.canStart(job))?.id);
    else if(action==='trade')core.open('shop');
  }
  function buy(id) {
    const shop=counter();
    if(!shop)return {ok:false,text:'Return to the counter'};
    if(id==='refill'&&core.owns('bottle')&&refillAt(shop)&&core.hp<core.max) {
      core.heal(15);
      return {ok:true,text:'Fresh water   ·   +15 health'};
    }
    if(!stockOf(shop).some(item=>item.id===id))return {ok:false,text:'Not sold here'};
    const receipt=purchase(id);
    if(receipt.ok) {
      if(!Array.isArray(memory.shops))memory.shops=[];
      if(!memory.shops.includes(shop.id)) {memory.shops.push(shop.id);save()}
    }
    return receipt;
  }
  const purchase=core.buy;
  function step(dt,t) {
    serve(dt,t);
    if(world.frozen)return;
    post.step(dt,t);
    actor.runningBoots=core.owns('boots');
    dress(core.ledger.jacket);
    if(!active()&&!actor.wet&&actor.landed>RULES.fallThreshold) {
      const health=core.hurt((actor.landed-RULES.fallThreshold)*RULES.fallFactor*(core.owns('soles')?.5:1));
      if(!health){defeat('Hard landing');world.warp(world.point)}
    }
  }
  return Object.assign(core,{staff,shops,post,step,earn,fine,defeat,commands,trigger,counter,buy,
    discovery:name=>earn(RULES.journal,'Recorded   ·   '+name)});
}
