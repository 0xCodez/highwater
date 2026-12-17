// Quantities and prices are integer coins. Every purchase validates its
// complete effect before charging the wallet, including the last coin.
export const RULES=Object.freeze({
  health:100,lives:3,limit:999999,startingCash:24,maximumGoods:5,recovery:24,
  journal:4,fallThreshold:9.2,fallFactor:5.7
});
export const merchandise={
  galley:[
    {id:'stew',title:'Lake fish stew',price:9,heal:52,text:'A bowl of perch, potatoes and herbs. Restores 52 health here.'},
    {id:'bun',title:'Salted bread',price:5,keep:23,text:'A soft roll for the road. Eat from your bag to restore 23 health.'},
    {id:'tea',title:'Orchard tea',price:3,heal:14,text:'Hot apple tea with thyme. Restores 14 health.'}
  ],
  post:[
    {id:'ticket',title:'Stamped field notes',price:8,book:true,text:'The story of a lost telegram at the station. Read it in your bag.'}
  ],
  ember:[
    {id:'coffee',title:'Cardamom coffee',price:5,heal:20,text:'Drink at the counter. Restores 20 health.'},
    {id:'bowl',title:'Roast squash soup',price:10,heal:55,text:'A hot lunch with rye bread. Restores 55 health.'},
    {id:'roll',title:'Packed cinnamon roll',price:7,keep:28,text:'Take it with you. Eat from your bag to restore 28 health.'}
  ],
  tide:[
    {id:'lantern',title:'Night routes',price:15,perk:true,text:'A harbour guide. Marks nearby traders and work on a pocket compass.'},
    {id:'dispatch',title:'Postmaster’s handbook',price:29,perk:true,text:'Learn the delivery rounds. Earn 25% more on courier jobs.'},
    {id:'notes',title:'The bell keeper',price:4,book:true,text:'A field story from Lower Works. Keep it and read it in your bag.'}
  ],
  loom:[
    {id:'ocean',title:'Harbour blue',price:18,dye:true,text:'Indigo wax dye for your vest. Switch colours at any time.'},
    {id:'wine',title:'Rowan red',price:19,dye:true,text:'A warm red vest with the original trim and seams.'},
    {id:'moss',title:'Ash green',price:18,dye:true,text:'A forest green finish for your vest.'},
    {id:'padding',title:'Quilted lining',price:38,perk:true,text:'A padded liner for your jacket. Cuts incoming damage by 15%.'}
  ],
  north:[
    {id:'salve',title:'First aid kit',price:14,keep:65,text:'Bandages and salve. Use from your bag to restore 65 health.'},
    {id:'life',title:'Rescue token',price:32,life:true,text:'Replaces one lost life. Carry up to three.'},
    {id:'tuning',title:'Engine tune',price:45,perk:true,text:'Tune the delivery fleet for better acceleration.'}
  ]
};
const valleyGoods=[
  {id:'seed',title:'Seed loaf',price:5,keep:22,text:'A slice for the road. Restores 22 health from your bag.'},
  {id:'pies',title:'Apple turnover',price:8,heal:44,text:'Warm pastry with orchard fruit. Restores 44 health here.'},
  {id:'tonic',title:'Juniper cordial',price:9,keep:39,text:'A flask for the road. Restores 39 health from your bag.'},
  {id:'boots',title:'Fell running boots',price:27,perk:true,text:'Flexible soles. Run 8% faster on dry ground.'},
  {id:'soles',title:'Felt insoles',price:25,perk:true,text:'Cushion hard landings. Halves damage from falls.'},
  {id:'bouquet',title:'Clover bouquet',price:8,gift:true,text:'Take these wildflowers to Mira. Talk to her to give them to her.'},
  {id:'marigold',title:'Marigold tea',price:5,heal:24,text:'Brewed at the flower stall. Restores 24 health.'},
  {id:'bottle',title:'Glazed canteen',price:19,perk:true,text:'Free refills from a trader with a kettle. Restores 15 health at cafés, bakeries and tonic shops.'},
  {id:'clock',title:'Shift watch',price:21,perk:true,text:'A timepiece for the post. Earn a 5 coin bonus on deliveries in under a minute.'}
];
const lookup=new Map([...Object.values(merchandise).flat(),...valleyGoods].map(item=>[item.id,item]));
const shelf=(...ids)=>ids.map(id=>lookup.get(id));
const villageStock={
  loom:merchandise.loom,boots:shelf('boots','soles','padding'),bottles:shelf('tonic','salve','life'),
  flowers:shelf('bouquet','marigold'),books:merchandise.tide,pots:shelf('bottle','bowl'),
  paint:shelf('wine','moss','ocean'),clock:shelf('clock','dispatch','tuning'),bread:shelf('seed','pies','roll')
};
export const stockOf=shop=>merchandise[shop.id]??villageStock[shop.trade]??[];
export const refillAt=shop=>shop.id==='ember'||shop.id==='galley'||shop.trade==='bread'||shop.trade==='bottles';
export const goods=[...lookup.values()];
const count=(input,limit,initial=0)=>Number.isSafeInteger(input)&&input>=0?Math.min(input,limit):initial;

export function openLedger(memory,commit) {
  const raw=memory.life??{};
  const integer=k=>count(raw[k],RULES.limit);
  const bag={};
  for(const item of goods) {
    const n=count(raw.bag?.[item.id],item.keep?RULES.maximumGoods:1);
    if(n&&(item.keep||item.perk||item.dye||item.book||item.gift))bag[item.id]=n;
  }
  const ledger=memory.life={
    hp:count(raw.hp,RULES.health,RULES.health),lives:count(raw.lives,RULES.lives,RULES.lives)||RULES.lives,
    coins:count(raw.coins,RULES.limit,RULES.startingCash),bag,
    jacket:bag[raw.jacket]&&lookup.get(raw.jacket)?.dye?raw.jacket:'original',
    earned:integer('earned'),spent:integer('spent'),jobs:integer('jobs'),deaths:integer('deaths')
  };
  const owns=id=>Object.hasOwn(bag,id)&&bag[id]>0;
  const health=points=>Math.min(RULES.health,ledger.hp+points);
  const pay=price=>{ledger.coins-=price;ledger.spent+=price};
  const fail=text=>({ok:false,text});
  function defeat() {
    ledger.hp=RULES.health;
    ledger.deaths++;
    const rescue=--ledger.lives<=0;
    const lost=rescue?Math.min(RULES.recovery,ledger.coins):0;
    if(rescue){pay(lost);ledger.lives=RULES.lives}
    commit();
    return {rescue,lost};
  }
  // A tab may have closed during the defeat animation.
  if(ledger.hp===0)defeat();
  return {
    ledger,owns,defeat,
    get hp(){return ledger.hp},get max(){return RULES.health},
    get lives(){return ledger.lives},get coins(){return ledger.coins},
    hurt(points) {
      if(!Number.isFinite(points)||points<=0)return ledger.hp;
      const damage=Math.max(1,Math.round(points*(owns('padding')?.85:1)));
      ledger.hp=Math.max(0,ledger.hp-damage);
      commit();return ledger.hp;
    },
    heal(points) {
      if(Number.isFinite(points)&&points>0){ledger.hp=health(Math.round(points));commit()}
      return ledger.hp;
    },
    credit(amount) {
      const coins=Math.min(count(amount,RULES.limit),RULES.limit-ledger.coins);
      ledger.coins+=coins;ledger.earned+=coins;
      commit();return coins;
    },
    debit(amount) {
      const paid=Math.min(count(amount,RULES.limit),ledger.coins);
      pay(paid);commit();return paid;
    },
    buy(id) {
      const item=lookup.get(id);
      if(!item)return fail('Unavailable');
      if((item.dye||item.perk||item.book||item.gift)&&owns(id))return fail('Already owned');
      if(item.keep&&bag[id]>=RULES.maximumGoods)return fail('Bag full');
      if(item.heal&&ledger.hp>=RULES.health)return fail('Full health');
      if(item.life&&ledger.lives>=RULES.lives)return fail('All lives intact');
      if(ledger.coins<item.price)return fail('Need '+(item.price-ledger.coins)+' more coins');
      pay(item.price);
      if(item.heal)ledger.hp=health(item.heal);
      else if(item.life)ledger.lives++;
      else bag[id]=(bag[id]||0)+1;
      if(item.dye)ledger.jacket=id;
      commit();return {ok:true,text:item.title+'   ·   −'+item.price+' coins'};
    },
    gift() {
      if(!owns('bouquet'))return false;
      delete bag.bouquet;
      memory.flowersGiven=count(memory.flowersGiven,RULES.limit)+1;
      commit();
      return true;
    },
    use(id) {
      const item=lookup.get(id);
      if(id==='original'){ledger.jacket=id;commit();return {ok:true,text:'Original vest'}}
      if(!item||!owns(id))return fail('Empty');
      if(item.keep) {
        if(ledger.hp===RULES.health)return fail('Full health');
        ledger.hp=health(item.keep);
        if(--bag[id]===0)delete bag[id];
      } else if(item.dye)ledger.jacket=id;
      else return fail('Already in effect');
      commit();return {ok:true,text:item.title};
    }
  };
}
