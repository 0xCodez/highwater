import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Vector3} from 'three';
import {openLedger,RULES} from '../src/life-ledger.js';
import {dispatch,atCounter,marker} from '../src/life-jobs.js';
import {walkingRoute} from '../src/life-routes.js';
import {addresses} from '../src/city-addresses.js';
import {postOffice,publicCounters} from '../src/forum-counters.js';
import {watchRecord,SEARCH} from '../src/watch-record.js';
import {participant,impact} from '../src/watch-fight.js';
import {canSee} from '../src/watch-streets.js';
import {ARMS,HOLSTER} from '../src/arms.js';
import {stopAtCover} from '../src/combat-sight.js';
import {Contact} from '../src/contact.js';
import {docks} from '../src/marine-pier.js';
import {navigation} from '../src/marine-navigation.js';

const wallet=(life={})=>openLedger({life},()=>{});
const saved=value=>JSON.parse(JSON.stringify(value));

test('failed orders cost nothing and a meal can use the last coin',()=>{
  const receipts=[];
  const memory={life:{coins:5}};
  const player=openLedger(memory,()=>receipts.push(saved(memory.life)));
  assert.equal(player.buy('coffee').ok,false); // Full health.
  assert.equal(player.buy('roll').ok,false);   // Too expensive.
  assert.equal(receipts.length,0);
  player.hurt(8);
  assert.equal(player.buy('coffee').ok,true);
  assert.equal(player.hp,player.max);
  assert.deepEqual(receipts.map(r=>[r.coins,r.spent]),[[5,0],[0,5]]);
});

test('only whole coins that actually change hands enter the totals',()=>{
  const player=wallet({coins:RULES.limit-2});
  for(const amount of [-4,2.5,NaN,Infinity]){
    assert.equal(player.credit(amount),0);
    assert.equal(player.debit(amount),0);
  }
  assert.equal(player.credit(20),2);
  assert.equal(player.ledger.earned,2);
  const poor=wallet({coins:3});
  assert.equal(poor.debit(28),3);
  assert.equal(poor.coins,0);
  assert.equal(poor.ledger.spent,3);
});

test('a full bag and full health both preserve supplies',()=>{
  const player=wallet({coins:60});
  for(let i=0;i<RULES.maximumGoods;i++)assert.ok(player.buy('roll').ok);
  const before=saved(player.ledger);
  assert.equal(player.buy('roll').ok,false);
  assert.equal(player.use('roll').ok,false);
  assert.deepEqual(player.ledger,before);
  player.hurt(40);
  assert.ok(player.use('roll').ok);
  assert.equal(player.hp,88);
  assert.equal(player.ledger.bag.roll,RULES.maximumGoods-1);
});

test('a saved outfit keeps its lining and a bouquet is given exactly once',()=>{
  const memory={life:{coins:100}};
  const player=openLedger(memory,()=>{});
  for(const item of ['wine','padding','bouquet'])assert.ok(player.buy(item).ok);
  assert.equal(player.buy('wine').ok,false);
  const restored=saved(memory);
  const next=openLedger(restored,()=>{});
  assert.equal(next.ledger.jacket,'wine');
  assert.equal(next.hurt(20),83);
  assert.equal(next.gift(),true);
  assert.equal(next.gift(),false);
  assert.equal(restored.flowersGiven,1);
  assert.equal(next.owns('bouquet'),false);
});

test('resuming a final defeat charges for rescue once and never creates debt',()=>{
  const memory={life:{lives:1,hp:0,coins:11}};
  const player=openLedger(memory,()=>{});
  assert.equal(player.coins,0);
  assert.equal(player.ledger.spent,11);
  assert.equal(player.ledger.deaths,1);
  assert.equal(player.hp,player.max);
  assert.equal(player.lives,RULES.lives);
  assert.deepEqual(openLedger(saved(memory),()=>{}).ledger,player.ledger);
});

test('a patrol escalates repeated reports and forgets the search after surrender',()=>{
  const watch=watchRecord(null,[]);
  const location=new Vector3(8,2,5);
  for(const expected of [1,1,2,2,2,2,3]) {
    watch.file(1,false,location);
    assert.equal(watch.state.level,expected);
    assert.equal(watch.state.left,SEARCH[expected]);
  }
  location.x=99;
  assert.deepEqual(watch.state.last,[8,2,5]);
  const resumed=watchRecord(saved(watch.state),[]);
  assert.equal(resumed.state.strikes,7);
  resumed.standDown('surrender');
  const {level,left,strikes,surrenders,escapes}=resumed.state;
  assert.deepEqual([level,left,strikes,surrenders,escapes],[0,0,0,1,0]);
});

test('staff return before casualties and a resident in combat cannot heal offscreen',()=>{
  const clerk={id:'staff-ember'},resident={id:'local'},rival={id:'rival'};
  const watch=watchRecord(null,[clerk,resident,rival]);
  watch.update(clerk,0);
  watch.update(resident,0);
  watch.update(rival,22);
  const people=watch.state.residents;
  const time=people.rival.left;
  watch.recover(people[clerk.id].left,new Set([rival.id]));
  assert.equal(people[clerk.id],undefined);
  assert.ok(people.local.left>0);
  assert.equal(people.rival.left,time);
  watch.recover(Math.max(time,people.local.left),new Set());
  assert.equal(watch.pending,false);
});

test('a companion escapes a lethal blow and stays protected after a reload',()=>{
  const friend={id:'mira',friend:true};
  const axe=ARMS.find(arm=>arm.id==='axe');
  const target=participant(friend,-1,new Vector3(),0,12);
  const watch=watchRecord(null,[friend]);
  impact(target,{arm:axe,power:axe.power,chain:1},{pos:new Vector3(1,0,0)},1);
  assert.equal(target.mode,'flee');
  assert.equal(target.hp,1);
  assert.ok(target.protected);
  watch.file(1,false,target.at);
  watch.update(friend,target.hp);
  const resumed=watchRecord(saved(watch.state),[friend]);
  assert.deepEqual(resumed.state.sheltered,[friend.id]);
  assert.equal(resumed.state.residents[friend.id],undefined);
  resumed.standDown('escape');
  assert.equal(resumed.state.sheltered.length,0);
});

test('a raised guard absorbs a frontal jab but leaves the back open',()=>{
  const arm=ARMS[HOLSTER];
  const jab=x=>{
    const rival=participant({id:'guard'},0,new Vector3(),0,80);
    rival.guard=1;
    const blocked=impact(rival,{arm,power:arm.power,chain:1},{pos:new Vector3(x,0,0)},1);
    return {blocked,damage:80-rival.hp};
  };
  const front=jab(1),behind=jab(-1);
  assert.ok(front.blocked&&front.damage>0&&front.damage<arm.power);
  assert.deepEqual(behind,{blocked:false,damage:arm.power});
});
// These small surfaces go through the same triangle and capsule queries
// as the exported buildings and lake. No renderer or asset loader is needed.
function surface(key,size,centre) {
  const mesh=new BoxGeometry(...size);
  mesh.computeBoundingBox();
  const contact=new Contact([]);
  const {x,y,z}=centre;
  contact.register({key,n:1,floor:true,placements:[x,z,y,0,1,1,1,0,0]},mesh);
  return contact;
}
const wall=()=>surface('Partition',[.04,3,4],new Vector3(3,1.5,0));

test('a thin partition stops a long stride while allowing a slide along it',()=>{
  const contact=wall(),feet=new Vector3();
  contact.move(feet,8,1);
  assert.ok(feet.x>2.5&&feet.x<3);
  assert.ok(Math.abs(feet.z-1)<1e-6);
  assert.equal(contact.overlap(feet),null);
});

test('patrol sight and projectiles agree on the first solid surface',()=>{
  const contact=wall(),guard={person:{},at:new Vector3(),yaw:0};
  assert.equal(canSee(contact,guard,new Vector3(2,0,0),1),true);
  assert.equal(canSee(contact,guard,new Vector3(4,0,0),3),false);
  const origin=new Vector3(0,1,0),target=new Vector3(7,1,0);
  assert.equal(stopAtCover(contact,origin,target),true);
  assert.ok(Math.abs(target.x-2.98)<1e-6);
  assert.equal(stopAtCover(contact,origin,new Vector3(2,1,0)),false);
});

const pose=([x,z,,y])=>new Vector3(x,y,z);
const shops=[...addresses,...publicCounters];
function counter(shop) {
  const actor={pos:pose(shop.counter),grounded:true};
  const world={actor,city:{inside:shop},village:{},events:{},ride:{}};
  const player=wallet({coins:40});
  return {world,actor,player,post:dispatch(world,player,shops)};
}

test('a courier needs the correct room and floor, and the handbook pays whole coins',()=>{
  const [shop]=addresses;
  const {world,actor,post,player}=counter(shop);
  const order=post.jobs.find(job=>job.from.shop===shop.id);
  assert.ok(post.canStart(order));
  world.city.inside=null;
  assert.equal(post.canStart(order),false);
  world.city.inside=shop;
  actor.pos.y+=3;
  assert.equal(post.canStart(order),false);
  const gloves=post.jobs.find(job=>job.id==='gloves');
  assert.equal(post.paid(gloves),13);
  assert.ok(player.buy('dispatch').ok);
  assert.equal(post.paid(gloves),16);
});

test('the postal window accepts a customer only on the public side',()=>{
  const {world,actor}=counter(postOffice);
  world.city.inside=null;
  assert.ok(atCounter(world,postOffice));
  actor.pos.z=postOffice.front+.1;
  assert.equal(atCounter(world,postOffice),false);
});

test('a fresh courier guide finds the exit, recovers from a detour and ends at the desk',()=>{
  const [ember,tide]=addresses;
  const {post}=counter(ember);
  const job=post.jobs.find(job=>job.id==='coffee');
  const guide=marker(job.to,job.id);
  const direct=walkingRoute(job,shops);
  direct(guide,pose(ember.counter),ember);
  assert.deepEqual([guide.x,guide.z],ember.door.slice(0,2));
  const total=guide.remaining;
  direct(guide,pose(tide.outside),null);
  assert.ok(guide.remaining<total);
  direct(guide,pose(ember.counter),ember);
  assert.equal(guide.remaining,total);
  const resume=walkingRoute(job,shops);
  resume(guide,pose(tide.counter),tide);
  assert.deepEqual([guide.x,guide.z],tide.counter.slice(0,2));
  assert.equal(guide.remaining,0);
  assert.equal(guide.name,tide.name);
});

const lake=()=>surface('Reach',[220,.1,44],new Vector3(362,-.05,21));
const neutral={right:0,forward:0};
function sail(trip) {
  for(let frame=0;frame<1200;frame++) {
    const outcome=trip.step(1/20,neutral);
    if(outcome)return outcome;
  }
  assert.fail('The launch did not finish its manoeuvre within 60 simulated seconds');
}

test('lake mail requires a crossing and a full landing in either direction',()=>{
  const trip=navigation(lake());
  for(const start of docks) {
    trip.park(start);
    assert.equal(trip.delivered(),false);
    assert.equal(trip.moor(trip.boat.target),false);
    trip.toggle();
    assert.equal(sail(trip),'landed');
    assert.notEqual(trip.boat.moored,start);
    assert.equal(trip.boat.moored,trip.boat.target);
    assert.equal(trip.boat.speed,0);
    assert.ok(trip.delivered());
  }
});

test('manual steering cancels the pilot and returning to the same pier earns nothing',()=>{
  const trip=navigation(lake());
  trip.park(docks[0]);
  trip.toggle();
  assert.ok(trip.boat.auto);
  trip.step(1/20,{forward:0,right:1});
  assert.equal(trip.boat.auto,false);
  assert.ok(trip.moor(docks[0]));
  assert.equal(sail(trip),'landed');
  assert.equal(trip.delivered(),false);
});
