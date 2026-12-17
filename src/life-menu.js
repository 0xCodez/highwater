import {node,button,keycap,label,notice} from './ui.js';
import {icon} from './marks.js';
import {range,bearing,angleGap,formatTime,palette} from './field.js';
import {goods,stockOf,refillAt,RULES} from './life-ledger.js';
import {marker} from './life-jobs.js';
import {friends} from './town-story.js';

const MODES={foot:'Courier',motor:'Freight',horse:'Rider',rail:'Rail post'};
const TINT={moss:'clover',wine:'flag',ocean:'cornflower',original:'fieldCoat'};
const STORY=[
  'The mill bell was always four minutes late. Four minutes was enough to set down your basket, slip out of your boots and put your feet in the water below the quay.',
  'When the new clock came from Meridian, the foreman set it against his watch. For three days nobody went down to the water.',
  'On the fourth morning the new clock stopped. A little trail of wet footprints led from the bank, across the stone yard and up the steps to the bell keeper’s door.'
];
const TELEGRAM=[
  'The wire clicked twice. Flora copied down four words. WAIT UNDER THE CLOCK. No address, no signature. She pinned the message to the board and went back to her stamps.',
  'By the last train a dozen people were standing under the dial. Each one had a different reason to hope the message was theirs.',
  'The night porter took out his fiddle. Someone fetched a kettle from the canteen. At midnight, the wire clicked again. I CAN SEE YOU. A small hand waved from the glass roof.'
];
const itemIcon=(glyph,size=18)=>{
  const el=node('i','lifeIcon');el.innerHTML=icon(glyph,size);return el;
};
const metres=(actor,at)=>Math.round(range(actor.pos,at[0],at[1]));
const titleOf=shop=>shop.point===44?'Canteen':shop.point===7?'The Forum':shop.trade?'Lower Works':'Meridian';
const signed=n=>n===1?'1 coin':n+' coins';
function amount(n){
  const mark=label('','coinValue');mark.append(itemIcon('coin'),label(String(n)));return mark;
}
function stats(core){
  const panel=node('div','healthLine');
  const hearts=label('','reserves');
  for(let i=0;i<RULES.lives;i++) {
    const token=itemIcon('heart',14);
    token.classList.toggle('alive',i<core.lives);
    hearts.append(token);
  }
  hearts.setAttribute('aria-label',core.lives+' lives');
  const bar=node('span','pulse');
  bar.style.setProperty('--health',core.hp/core.max);
  bar.classList.toggle('wounded',core.hp<30);
  panel.append(hearts,bar,label(String(core.hp),'lifeCount'),amount(core.coins));
  panel.setAttribute('aria-label',core.hp+' health, '+core.lives+' lives, '+signed(core.coins));
  return panel;
}

export function notebook(world,core) {
  const {app,actor}=world;
  const {post}=core;
  const display=button('Jobs and bag','coin',()=>world.act('bag'),'wallet');
  const tracker=node('div','carryLine');
  const needle=itemIcon('dial',16);
  const hint=label('');
  tracker.append(needle,hint);
  tracker.hidden=true;
  world.hud.status.append(display);
  app.hud.append(tracker);
  let fingerprint='',oldStamp=-10,nearby=null;
  function update(t) {
    const current=core.hp+' '+core.coins+' '+core.lives;
    if(current!==fingerprint){
      fingerprint=current;
      const summary=stats(core);
      display.replaceChildren(summary,keycap('O'));
      display.title=summary.getAttribute('aria-label')+' · Jobs and bag';
    }
    const reading=core.owns('lantern')&&!world.guide&&!world.events.vehicle&&!world.ride.active&&
      !world.combat.active&&!world.watch.active&&!actor.swimming&&!core.counter();
    const timer=post.current&&core.owns('clock')&&!world.watch.active&&!world.combat.active;
    if(!reading&&!timer){tracker.hidden=true;return}
    if(t-oldStamp>.19||t<oldStamp) {
      oldStamp=t;
      if(timer) {
        needle.hidden=true;tracker.hidden=false;
        const seconds=post.current.elapsed;
        hint.textContent=formatTime(seconds)+(seconds<60?'   ·   Express +5':'   ·   In transit');
      } else {
        let closest=75;
        nearby=null;
        for(const address of core.shops) {
          const d=metres(actor,address.door);
          if(d>=closest||world.watch.absent('staff-'+address.id))continue;
          closest=d;
          nearby={x:address.door[0],z:address.door[1],name:address.name};
        }
        tracker.hidden=!nearby;
        if(nearby){needle.hidden=false;hint.textContent=nearby.name+'   ·   '+closest+' m'}
      }
    }
    if(nearby&&!needle.hidden)needle.style.transform='rotate('+angleGap(actor.heading,bearing(actor.pos,nearby))+'rad)';
  }
  function open(tab) {
    if(world.frozen||app.mode!=='play')return;
    if(world.watch.active||world.combat.active)return notice('Finish the encounter first');
    if(world.events.vehicle||world.ride.active)return notice('Step out or dismount first');
    const shop=core.counter();
    let page=tab==='shop'&&shop?'shop':post.current?'jobs':tab??(core.hp<core.max?'bag':'jobs');
    let message='',book=false,previous='';
    const clerk=core.staff.find(s=>s.address===shop);
    const close=()=>app.back();
    const sheet=node('section','fieldBook');
    sheet.setAttribute('aria-label','Highwater ledger');
    const head=node('header','ledgerHead');
    const tabs=node('nav','ledgerTabs');
    const list=node('div','orderList');
    const status=node('div','ledgerNote');
    status.setAttribute('role','status');
    const end=button('Close','close',close,'tool bookClose');
    const choose=name=>{message='';page=name;book=false;draw()};
    const report=result=>{
      message=result.text;
      draw(true);
    };
    const mark=point=>{world.mark(marker(point));close()};
    function travel(point) {
      if(post.current)return;
      app.start(point.id,{at:point.outside});
    }
    function group(name) {
      list.append(node('h3','ledgerSub',name));
    }
    function row(title,detail,actions=[],dye=null,tag=''){
      const item=node('article','orderItem');
      const main=node('div','orderText');
      if(tag)main.append(node('small','',tag));
      const heading=node('h3','',title);
      if(dye) {
        const sample=node('i','swatch');
        sample.style.backgroundColor=palette[TINT[dye]];
        heading.prepend(sample);
      }
      main.append(heading,node('p','',detail));
      item.append(main);
      if(actions.length){
        const stack=node('div','orderActions');stack.append(...actions);
        item.append(stack);
      }
      list.append(item);
    }
    function action(text,fn,disabled=false,alt='',muted=false) {
      const control=button(text,null,fn,muted?'orderBuy secondaryBuy':'orderBuy');
      control.disabled=disabled;
      if(alt){control.setAttribute('aria-label',alt);control.title=alt}
      return control;
    }
    function sell(item) {
      const owned=core.owns(item.id);
      const full=item.heal&&core.hp>=core.max?'Full health':item.life&&core.lives===RULES.lives?'Full lives':
        owned&&!item.keep?'Owned':core.ledger.bag[item.id]>=RULES.maximumGoods?'Bag full':'';
      const missing=core.coins<item.price;
      const alt='Buy '+item.title+' for '+signed(item.price);
      const buy=action(full||'Buy',()=>report(core.buy(item.id)),!!full||missing,full||alt);
      if(!full)buy.append(amount(item.price));
      if(!full&&missing)buy.title='Need '+signed(item.price-core.coins)+' more';
      row(item.title,item.text,[buy],item.dye?item.id:null);
    }
    function buyPage(){
      const job=post.jobs.find(job=>post.canStart(job));
      if(job)offer(job);
      if(core.owns('bottle')&&refillAt(shop))row('Canteen refill','A free drink to restore 15 health.',[
        action(core.hp===core.max?'Full health':'Drink',()=>report(core.buy('refill')),core.hp===core.max)]);
      group('At the counter');
      for(const item of stockOf(shop))sell(item);
    }
    function offer(job) {
      const start=post.canStart(job);
      const closeBy=metres(actor,job.from.outside)<7;
      const take=()=>{
        if(!post.accept(job.id))return report({text:'Collect at '+job.from.name});
        close();
      };
      const go=()=>travel(job.from);
      const main=start?action('Accept',take,false,'Accept '+job.title):
        closeBy?action('Track',()=>mark(job.from)):action('Travel',go,false,'Travel to '+job.from.name);
      const actions=[main];
      if(!closeBy&&!start)actions.push(action('Track',()=>mark(job.from),false,'Track '+job.from.name,true));
      const route=job.from.name+' → '+job.to.name;
      const tag=MODES[job.mode]+'   /   '+signed(post.paid(job))+(post.completed.includes(job.id)?'   /   Delivered':'');
      row(job.title,route+' · '+job.description,actions,null,tag);
    }
    function work() {
      if(post.current) {
        const {job,elapsed}=post.current;
        const target=post.target();
        group('In transit   ·   '+formatTime(elapsed));
        row(job.title,job.description,[action('Show route',()=>{post.track();close()})],null,
          MODES[job.mode]+'   /   '+signed(post.paid(job)));
        const left=world.guide?.job===job.id?world.guide.remaining:null;
        row(target.name,Math.round(left??metres(actor,target.at))+' m remaining. Finish before travelling from the map. A cancelled delivery pays nothing.',
          [action('Return parcel',()=>{post.cancel();draw()},false,'Return parcel',true)]);
      } else {
        group('Available deliveries');
        const ranks=job=>post.canStart(job)?-1:metres(actor,job.from.outside);
        const ordered=post.jobs.slice().sort((a,b)=>ranks(a)-ranks(b));
        for(const job of ordered)offer(job);
      }
      group('Other work');
      row('Lake mail','Sail Tern to the opposite landing and moor to earn 15 coins.',post.current?[]:[
        action('To the pier',()=>travel({id:5,outside:[276.31,14.57,90,.61]}))]);
      row('The fight circuit','Enter five human bouts and four trials. Wins earn coins and rematches pay a smaller purse.',post.current?[]:[
        action('Find bouts',()=>app.map(16,'stories'))]);
      row('Field notes','Earn '+RULES.journal+' coins for every new observation in your journal.',[
        action('Journal',()=>app.map(world.point,true))]);
    }
    function merchants(){
      const sorted=core.shops.slice().sort((a,b)=>metres(actor,a.door)-metres(actor,b.door));
      for(const shop of sorted) {
        const dest={name:shop.name,at:shop.door,outside:shop.outside,id:shop.point??(shop.trade?1:7)};
        const shut=world.watch.absent('staff-'+shop.id);
        const text=shut?'Closed while the shopkeeper is away.':stockOf(shop).map(item=>item.title).join('  ·  ');
        const actions=post.current||shut?[]:[action('Travel',()=>travel(dest),false,'Travel to '+shop.name)];
        if(!shut)actions.push(action('Track',()=>mark(dest),false,'Track '+shop.name,true));
        row(shop.name,text,actions,null,titleOf(shop)+'   /   '+metres(actor,shop.door)+' m');
      }
    }
    function inventory(){
      if(book) {
        group(book.title);
        for(const line of (book.id==='ticket'?TELEGRAM:STORY))list.append(node('p','orderStory',line));
        list.append(action('Back to bag',()=>choose('bag')));
        return;
      }
      const owned=goods.filter(item=>core.owns(item.id));
      const {ledger}=core;
      group('Provisions');
      const supplies=owned.filter(item=>item.keep||item.gift||item.book);
      if(!supplies.length)row('Travelling light','Buy food and first aid to carry on your journey.',[action('Find shops',()=>choose('shops'))]);
      for(const item of supplies) {
        const read=()=>{book=item;draw()};
        const use=()=>report(core.use(item.id));
        const visit=()=>app.start(1,{at:friends[0].at});
        const actions=item.book?[action('Read',read)]:item.gift?post.current?[]:[action('Find Mira',visit)]:
          [action(core.hp<core.max?'Use':'Full health',use,core.hp>=core.max,'Use '+item.title)];
        row(item.title+(item.keep?'   ×'+ledger.bag[item.id]:''),item.text,actions);
      }
      group('Wardrobe');
      const neutral={id:'original',title:'Field white',text:'The original waxed cotton vest.'};
      for(const item of [neutral,...owned.filter(item=>item.dye)]) {
        const worn=ledger.jacket===item.id;
        row(item.title,item.text,[action(worn?'Wearing':'Wear',()=>report(core.use(item.id)),worn,'Wear '+item.title)],item.id);
      }
      if(owned.some(item=>item.perk))group('Active equipment');
      for(const item of owned.filter(item=>item.perk))row(item.title,item.text);
      group('Record');
      row(ledger.jobs+' deliveries · '+ledger.deaths+' defeats',signed(ledger.earned)+' earned · '+signed(ledger.spent)+' spent');
      row('Rescue','Each defeat costs one life. Lose the last life and a rescue restores all three for up to '+RULES.recovery+' coins. Your belongings stay with you.');
    }
    function draw(keep=false) {
      const offset=keep?list.scrollTop:0;
      const focused=document.activeElement?.getAttribute('aria-label');
      const titles={shop:shop?.name,jobs:'Dispatch board',shops:'Shop directory',bag:'Field bag'};
      const detail=page==='shop'?titleOf(shop)+'   /   '+clerk.person.name:'Highwater   /   Personal ledger';
      const caption=node('div','ledgerTitle');
      caption.append(node('div','kicker',detail),node('h2','',titles[page]));
      head.replaceChildren(caption,end,stats(core));
      tabs.replaceChildren();
      for(const [key,labelText] of [['shop','Counter'],['jobs','Jobs'],['shops','Shops'],['bag','Bag']]) {
        if(key==='shop'&&!shop)continue;
        const btn=button(labelText,null,()=>choose(key),'ledgerTab');
        btn.setAttribute('aria-pressed',String(key===page));
        tabs.append(btn);
      }
      list.replaceChildren();
      if(page==='shop')buyPage();
      if(page==='jobs')work();
      if(page==='shops')merchants();
      if(page==='bag')inventory();
      const tips={shop:'Purchases use your coins. Open Bag for supplies and clothing.',
        shops:'Meet the shopkeeper at the counter.',
        jobs:post.current?'Follow the marker. Fast travel cancels the delivery.':'Collect in person. Fast travel cancels an active delivery.',
        bag:'Your health, lives and gear are saved in this browser.'};
      status.textContent=message||tips[page];
      list.scrollTop=offset;
      if(keep&&focused)Array.from(list.querySelectorAll('button')).find(el=>el.getAttribute('aria-label')===focused)?.focus({preventScroll:true});
      else if(page!==previous)tabs.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
      previous=page;
    }
    app.open('commerce',()=>{
      app.panel.append(sheet);
      sheet.append(head,tabs,list,status);
      app.modalKeys=e=>{if(e.code==='KeyO'){close();return true}return false};
      draw();
    });
  }
  return {open,update};
}
