import {memory,save} from './save.js';
import {button,copyLocation,content,districtName,keycap,keyed,label,match,node,notice,placeName,thumbnail} from './ui.js';
import {icon,emblem} from './marks.js';

import {routes,startRoute} from './stories.js';

const QUALITY=['Adaptive','Quality','Performance'];
const navigation=(text,on,active)=>{
  const control=button(text,null,on,'sectionTab');
  control.setAttribute('aria-pressed',String(active));
  return control;
};
const dismiss=app=>button('Close','close',()=>app.back(),'tool edgebutton');
const compass=(p,labelText,action,active=false)=>{
  const item=button(labelText,null,action,'marker');
  item.classList.toggle('chosen',active);
  item.style.left=((p[0]+144)/1088*100)+'%';
  item.style.top=((p[1]+267)/816*100)+'%';
  item.replaceChildren();
  return item;
};
function journalText(task){return (task.line+' '+task.detail)}
function getSites(data,journal) {
  const sites=data.landmarks.map((entry,i)=>{
    const id=i+1;
    const tasks=data.journal.filter(n=>n.index===i);
    const {find,tips}=data.sights[i];
    const text=content(tips)||journalText(tasks[0]??{hint:'',line:'',detail:''});
    const search=match([id,entry[0],find,tips,...tasks.flatMap(t=>[t.name,t.line,t.detail])].join(' '));
    return {id,title:placeName(data,id),index:i,section:data.locale.pages[i],entry,text,search,done:memory.visited.includes(id)};
  });
  if(!journal)return sites;
  if(journal==='stories')return routes().map((story,index)=>{
    const base=sites[story.id-1];
    return {...base,index,story,done:!!story.done,title:story.name,text:story.text,
      entry:[story.name,...story.at],search:match([story.name,story.badge,story.text,base.title,story.link].join(' '))};
  });
  return data.journal.map((task,index)=>({
    ...sites[task.index],index,task,text:journalText(task),done:memory.journal.includes(task.id),title:task.name
  }));
}
export function directory(app,id,journal=false) {
  const data=app.data;
  const stories=journal==='stories';
  app.group=stories?'stories':journal?'journal':'map';
  const items=getSites(data,journal);
  let chosen=items.find(n=>n.id===id)??items[0];
  if(stories)chosen=items.find(n=>n.id===id)??items.find(n=>!n.done)??items[0];
  if(journal&&!stories&&app.journalIndex!=null)chosen=items[app.journalIndex]??chosen;
  let page=journal?-1:chosen.section;
  app.activePlace=chosen.id;
  const root=node('div','atlasBody');
  root.classList.toggle('stories',stories);
  const head=node('header','atlasHead');
  const sections=node('nav','atlasTabs');
  sections.append(navigation('World map',()=>app.map(chosen?.id||id),!journal),
       navigation('Stories',()=>app.map(chosen?.id||id,'stories'),stories),
       navigation('Journal',()=>{app.journalIndex=null;app.map(chosen?.id||id,true)},!!journal&&!stories));
  const progress=node('div','count');
  const found=items.filter(entry=>entry.done).length;
  progress.append(label(stories?'Stories':journal?'Observations':'Visited'),label(found+' / '+items.length));
  const movie=button('World tour','film',()=>app.playFilm(1),'link',true);
  head.append(sections,progress,movie,dismiss(app));
  const areas=node('div','districts');
  const wrap=node('div','atlasSplit');
  const catalog=node('section','catalog');
  const inputWrap=node('label','findPlace');
  inputWrap.innerHTML=icon('search',19);
  const query=node('input');query.type='search';
  query.placeholder=stories?'Friend, fight, shop or ride':'Place, number, object';
  query.setAttribute('aria-label','Search');
  query.autocomplete='off';
  inputWrap.append(query);
  const list=node('div','placeList');
  const survey=node('div','survey');
  const graph=node('div','mapImage');
  const legend=node('div','keyLegend');
  legend.append(label('You','here'),label('Selected','chosen'),label(journal?'Completed':'Visited','marked'));
  survey.append(graph,legend);
  const location=node('article','record');
  catalog.append(inputWrap,list);
  wrap.append(catalog,survey,location);
  root.append(head,areas,wrap);
  app.panel.append(root);

  const filter=()=>{
    const q=match(query.value);
    return items.filter(entry=>{
      if(q) {
        if(/^\d+$/.test(q))return entry.index===Number(q)-1;
        return q.split(' ').every(word=>entry.search.includes(word));
      }
      return journal||page<0||entry.section===page;
    });
  };
  const begin=()=>{
    if(!chosen)return;
    if(stories)return startRoute(app,chosen.story);
    const task=chosen.task;
    app.start(chosen.id,task?{at:task.at,pitch:task.pitch,firstPerson:task.eye,goal:task.id}:{});
  };
  const target=()=>{
    if(!chosen)return;
    const at=chosen.task?.at??chosen.entry.slice(1);
    const marker={id:chosen.id,name:chosen.title,x:at[0],z:at[1]};
    if(app.world&&app.returnTo==='play') {app.world.mark(marker);app.back()}
    else app.start(memory.current?.point||1,{resume:memory.current,marker});
  };
  const tabs=()=>{
    const options=journal?[]:['All',...data.locale.sections.map(content)];
    areas.replaceChildren();
    areas.hidden=journal;
    options.forEach((name,i)=>{
      const el=navigation(name,()=>{page=i-1;query.value='';chosen=filter()[0];redraw()},i-1===page&&!query.value);
      areas.append(el);
    });
    areas.querySelector('[aria-pressed="true"]')?.scrollIntoView({inline:'nearest',block:'nearest'});
  };
  function select(entry,move=false) {
    chosen=entry;app.activePlace=chosen.id;
    if(journal&&!stories)app.journalIndex=chosen.index;
    list.querySelector('.active')?.classList.remove('active');
    const row=list.querySelector('[data-pick="'+chosen.index+'"]');
    row?.classList.add('active');
    if(move)row?.scrollIntoView({block:'nearest'});
    graph.replaceChildren();
    const actor=app.world?.actor?.pos;
    const at=actor?[actor.x,actor.z]:(memory.current?.at??[0,0]);
    const actorMarker=compass(at,'You are here',()=>app.back());
    actorMarker.classList.add('current');
    graph.append(actorMarker);
    const visible=filter();
    for(const site of visible) {
      const dot=compass(site.task?.at??site.entry.slice(1),site.title,()=>select(site,true),site===chosen);
      dot.tabIndex=-1;
      dot.classList.toggle('visited',site.done);
      graph.append(dot);
    }
    location.replaceChildren();
    const image=thumbnail(chosen.id);
    const heading=node('div','recordHeading');
    const labelText=stories?chosen.story.badge:journal?placeName(data,chosen.id):districtName(data,chosen.id);
    const share=button('Copy link','share',()=>copyLocation(chosen.id,false,chosen.story?.link),'tool share');
    heading.append(label(labelText,'kicker'),share);
    const title=node('h2','',chosen.title);
    const story=node('div','caption');
    story.append(heading,title,node('p','hint',chosen.text));
    if(stories)story.append(node('p','storyLocation',placeName(data,chosen.id)));
    const footer=node('div','options');
    const launch=button('Travel','walk',begin,'primary',true);
    const mark=button('Track','pin',target,'secondary',true,19);
    const watch=button('Watch chapter','play',()=>app.playFilm(chosen.id),'chapterPlay',true,16);
    footer.append(launch,mark);
    const cover=node('div','plate');cover.append(image,watch);
    location.append(cover,story,footer);
  }
  function redraw() {
    const visible=filter();
    tabs();list.replaceChildren();
    for(const entry of visible) {
      const row=button(entry.title,null,()=>select(entry),'listRow');
      row.dataset.pick=entry.index;
      if(stories){
        const iconWrap=node('i','storySymbol');iconWrap.innerHTML=icon(entry.story.icon,21);
        const words=node('span','storyWords');words.append(node('b','',entry.title),label(entry.story.badge));
        row.replaceChildren(iconWrap,words);
      } else row.prepend(thumbnail(entry.id));
      if(entry.done) {
        const check=node('i','recorded');check.innerHTML=icon('check',17);row.append(check);
      }
      row.ondblclick=()=>begin();
      list.append(row);
    }
    if(visible.length) {
      select(visible.includes(chosen)?chosen:visible[0],true);
      survey.hidden=location.hidden=false;
    } else {
      chosen=null;
      list.append(node('p','empty','No matches'));
      survey.hidden=location.hidden=true;
    }
  }
  query.addEventListener('input',()=>{page=-1;redraw()});
  query.onkeydown=e=>{
    if(e.code==='Enter'){e.stopPropagation();begin()}
    if(e.code==='Escape'&&query.value){e.stopPropagation();e.preventDefault();query.value='';redraw()}
  };
  app.modalKeys=event=>{
    const code=event.code;
    if(code==='Enter'&&event.target.tagName!=='BUTTON'){begin();return true}
    if(code==='KeyG'){target();return true}
    if(code==='KeyJ'||code==='KeyM'||code==='KeyI'){
      const next=code==='KeyI'?'stories':code==='KeyJ';
      if(next===journal)app.back();else app.map(chosen?.id||1,next);
      return true;
    }
    const visible=filter();
    if(['ArrowDown','ArrowUp'].includes(code)&&visible.length) {
      const step=code==='ArrowDown'?1:-1;
      select(visible[(visible.indexOf(chosen)+step+visible.length)%visible.length],true);return true;
    }
    if(['ArrowRight','ArrowLeft'].includes(code)&&!journal) {
      const step=code==='ArrowRight'?1:-1;
      page=(page+1+step+8)%8-1;
      query.value='';chosen=filter()[0];redraw();return true;
    }
    if(code.startsWith('Digit')) {
      const index=(Number(code.slice(-1))+9)%10;
      if(visible[index]){select(visible[index],true);begin()}
      return true;
    }
    if(code==='KeyN'&&journal) {
      const index=items.indexOf(chosen);
      const next=[...items.slice(index+1),...items.slice(0,index+1)].find(n=>!n.done);
      if(next){query.value='';chosen=next;redraw()}
      return true;
    }
    if(code==='Slash'){query.focus();return true}
  };
  redraw();
}

function page(app,title,cls) {
  const box=node('section','folio '+cls);
  const heading=node('header','railHeader');
  heading.append(node('h2','',title),dismiss(app));
  const page=node('div','folioBody');
  box.append(heading,page);app.panel.append(box);
  return page;
}
export function pause(app) {
  const block=page(app,'Paused','pausePage');
  block.append(button('Resume','walk',()=>app.back(),'primary',true),
    keyed('World map','map','M',()=>app.map()),
    keyed('Stories','friends','I',()=>app.map(null,'stories')),
    keyed('Journal','book','J',()=>app.map(null,true)),
    keyed('Jobs and bag','coin','O',()=>{app.back();app.world.act('bag')}),
    keyed('Controls','keyboard','H',()=>app.modal('help')),
    keyed('Settings','time','P',()=>app.modal('settings')),
    keyed('Bookmark here','save','B',()=>{app.back();app.world.bookmark()}),
    button('Main menu','menu',()=>app.menu(),'link',true));
  app.modalKeys=e=>{
    if(e.code==='Enter'&&e.target.tagName!=='BUTTON'){app.back();return true}
    if(['KeyM','KeyJ'].includes(e.code)){app.map(null,e.code==='KeyJ');return true}
    if(e.code==='KeyI'){app.map(null,'stories');return true}
    if(e.code==='KeyO'){app.back();app.world.act('bag');return true}
    if(e.code==='KeyH'){app.modal('help');return true}
    if(e.code==='KeyP'){app.modal('settings');return true}
    if(e.code==='KeyB'){app.back();app.world.bookmark();return true}
  };
}
export function settings(app) {
  const block=page(app,'Settings','preferences');
  const choose=(name,value,key,change)=>{
    const line=button(name,null,()=>{change();save();app.modal('settings')},'setting');
    line.append(label(value,'value'));
    if(key)line.append(keycap(key));
    block.append(line);
  };
  const yn=enabled=>enabled?'On':'Off';
  choose('Graphics',QUALITY[memory.quality],'P',()=>{memory.quality=(memory.quality+1)%3;app.world?.resize()});
  if(app.world)choose('Time of day',['Day','Sunset','Moonlight'][app.world.lighting],'T',()=>{
    app.world.lighting=(app.world.lighting+1)%3;
    memory.lights=app.world.lighting;
  });
  choose('Sound',yn(memory.sound),'',()=>app.sound());
  choose('Music',yn(memory.music),'K',()=>{memory.music=!memory.music;app.audio?.set(memory.sound,memory.music)});
  choose('Pace',memory.run?'Run':'Walk','Ctrl',()=>{memory.run=!memory.run});
  if(memory.bookmark)block.append(button('To bookmark','save',()=>app.start(memory.bookmark.point,{resume:memory.bookmark}),'link',true));
  block.append(button('Credits','info',()=>app.modal('credits'),'link',true));
}
export function help(app) {
  const block=page(app,'Controls','manual');
  const sheet=node('div','keyTable');
  const touch='On touch screens use your left thumb to move. Drag right to look. Tap … to call Mallow, sprint or change view. Tap your gear to equip a weapon. While driving, use the eye to change view.';
  block.append(node('p','intro',touch));
  const keys=[
    ['Tab','Hold for the weapon wheel'],['1 – 6','Equip a weapon'],['W A S D','Move'],['↔ ↕','Look around'],
    ['Shift','Sprint'],['Space','Jump'],['E','Use or talk'],
    ['X','Invite, take work, surrender or leave a trial'],['Z','Call, mount or dismount'],['I','Friends, fights, shops and transport'],['O','Jobs, shop directory and bag'],
    ['Click / U','Attack or fire'],['Right / Y','Hold right mouse or toggle guard with fists, aim with blowpipe'],['4 / 5','Fists or blowpipe'],['Q','Dodge in a fight'],['M','World map'],['J','Journal'],
    ['G','Track or untrack place'],['N','Next observation'],
    ['V','First person or driver camera'],['W / S','Accelerate, brake and reverse'],['A / D','Steer or change lanes'],['C','Inspect the traveller'],
    ['Q','Auto-walk outside fights'],['T','Time of day'],['B / L','Bookmark and return'],
    ['P','Graphics quality'],['F','Hide HUD'],['K','Music'],
    ['R','Return to village'],['Esc','Pause']
  ];
  for(const [key,en] of keys) {
    const row=node('div','keyLine');
    row.append(keycap(key),label(en));sheet.append(row);
  }
  block.append(node('p','intro','Tap your health and coins to find jobs, food and supplies. Each defeat costs a life. After three losses, a rescue restores all lives for up to 24 coins.'),
    node('p','intro','Attacking a resident can bring the watch. Break their line of sight and escape, or surrender and pay a fine. A death costs an additional 8 coins.'),
    node('p','intro','Drag to look around. Hold the right mouse button to focus and scroll to change camera distance.'),sheet);
  block.append(button('Settings','menu',()=>app.modal('settings'),'link',true));
}
export function credits(app) {
  const block=page(app,'Credits','sources');
  block.append(node('h3','','Astra Studio · Highwater'),node('p','intro','World and characters built with Blender, Unreal Engine and Three.js. Original synthesized music and foley. Progress is saved in this browser. The official sites count opens and game starts through static file requests to Vercel. No player ID or save data is sent. Global Privacy Control and Do Not Track disable these requests.'));
  const link=(name,url)=>{
    const a=node('a','credit',name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';block.append(a);
  };
  link('Three.js · MIT','./three-LICENSE.txt');
  block.append(node('h3','','Poly Haven textures · CC0'));
  fetch('./art/surfaces.json').then(r=>r.json()).then(({credits})=>credits.forEach(([name,url,by])=>link(name+' · '+by,url)));
}
