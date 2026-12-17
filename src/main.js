import './screen.css';
import {visitSignals} from './visits.js';
import './panels.css';
import './play.css';
import './life.css';
import {routes,startRoute} from './stories.js';
import {memory,save} from './save.js';
import {$,button,keyed,label,node,notice,placeName,fullscreen} from './ui.js';
import {icon,emblem} from './marks.js';
import {cinema,trailerLength} from './cinema.js';
import {directory,pause,help,credits,settings} from './panels.js';

const TIMELINE={crossfade:780,coverDwell:900,toast:2600,focus:160};
const root=$('game');
const presentation=[
  {photo:'pass',spot:3},{photo:'city',spot:7},{photo:'ring',spot:10},{photo:'wild',spot:9},{photo:'dusk',spot:3}
];

async function read(url) {
  const response=await fetch('./'+url);
  if(!response.ok)throw Error('Highwater · '+url+' '+response.status);
  return response.json();
}

const app={
  panel:$('overlay'),home:$('titleScreen'),canvas:$('landscape'),hud:$('indicators'),
  data:null,book:null,streamInfo:null,mode:'home',view:0,returnTo:'home',
  world:null,release:null,modalKeys:null,activePlace:1,light:0,lastPoint:1,group:'',
  show(name) {
    this.release?.();this.release=null;this.modalKeys=null;
    if(this.mode==='play'&&name!=='play') {
      this.world?.pause(true);
      if(document.pointerLockElement)document.exitPointerLock();
    }
    this.mode=name;root.dataset.mode=name;
    const free=name==='play'||name==='home';
    const overHome=name==='home'||!this.world||this.returnTo==='home'&&name!=='play';
    this.panel.hidden=free;
    this.panel.replaceChildren();
    this.panel.className=name;
    this.home.hidden=!overHome||name==='cinema'||name==='play';
    this.home.inert=name!=='home';
    this.canvas.hidden=overHome||name==='cinema';
    this.hud.hidden=name!=='play';
    root.classList.toggle('inWorld',name==='play');
    document.activeElement?.blur?.();
    if(name==='play') {
      this.returnTo='play';this.hud.hidden=false;this.canvas.hidden=false;
      this.world.pause(false);
    }
  },
  open(name,fn) {
    if(this.mode==='play'||this.mode==='home')this.returnTo=this.mode;
    this.show(name);fn();
  },
  back() {
    if(this.returnTo==='play'&&this.world)this.show('play');
    else this.menu();
  },
  menu() {
    this.returnTo='home';this.show('home');titleScreen();
  },
  modal(name) {
    if(name==='pause'&&!this.world)return;
    const fn={pause,help,credits,settings}[name];
    if(fn)this.open(name,()=>fn(this));
  },
  map(id,journal=false) {
    const point=id||this.world?.point||this.activePlace;
    this.open('atlas',()=>directory(this,point,journal));
  },
  playFilm(spot=0) {
    if(!this.book)return;
    this.open('cinema',()=>cinema(this,spot));
  },
  sound() {
    memory.sound=!memory.sound;save();
    if(memory.sound&&this.data)armSound();
    this.audio?.set(memory.sound,memory.music);
    if(this.mode==='home')titleScreen();
    if(this.mode==='play')this.world?.redraw();
  },
  async start(id=1,options={}) {
    if(!this.data||this.mode==='loading')return;
    if(!Number.isInteger(id)||id<1||id>this.data.landmarks.length)id=1;
    if(memory.sound&&navigator.userActivation?.hasBeenActive!==false)armSound();
    const spot=this.world?.destination(id,options);
    if(this.world&&!this.world.scenery.relevant(spot).length) {
      this.world.warp(id,options);
      this.show('play');
      return;
    }
    this.open('loading',()=>{});
    const cover=node('section','loadScreen');
    const body=node('div','loadCard');
    const symbol=node('div','loadMark');symbol.innerHTML=emblem;
    const line=node('h2','',placeName(this.data,id));
    const track=node('progress','bar');
    track.max=1;track.value=.015;
    const report=node('p','status','Preparing the world');
    track.setAttribute('aria-label',report.textContent);
    body.append(symbol,line,track,report);cover.append(body);this.panel.append(cover);
    try {
      if(this.world) {
        report.textContent='Preparing the district';
        await this.world.scenery.prepare(spot,value=>{
          track.value=value;report.textContent='Preparing the district  ·  '+Math.round(100*value)+'%';
        });
        this.world.warp(id,options);
        this.show('play');
        return;
      }
      const {enter}=await import('./world.js');
      const progress={environment:0,characters:0,materials:0};
      const step=(name,value)=>{
        progress[name]=value;
        const fraction=.056+.495*progress.environment+.269*progress.characters+.124*progress.materials;
        track.value=fraction;
        const what=progress.materials<1?'Lighting and materials':
              progress.environment<1?'Terrain and buildings':
              progress.characters<1?'Characters':'First frame';
        report.textContent=what+'  ·  '+Math.round(100*fraction)+'%';
      };
      this.world=await enter(this,id,options,step);
      this.canvas.hidden=false;
      this.show('play');
      firstPlayableFrame();
    } catch(error) {
      console.error(error);
      const blocked=/WebGL|context/i.test(error.message);
      report.textContent=blocked?'WebGL 2 unavailable. Try a browser with hardware acceleration.':
          'The world could not load. Check your connection and try again.';
      track.remove();
      body.append(button('Reload',null,()=>location.reload(),'primary',true),
        button('Back to menu','close',()=>this.menu(),'link',true));
    }
  }
};

function unlockSession(){
  if(app.mode==='play'&&memory.sound&&app.context?.state!=='running')armSound();
}
document.addEventListener('pointerdown',unlockSession,{passive:true});
document.addEventListener('keydown',unlockSession);

// Unlock the audio context during a real user gesture, before the WebGL download.
function armSound() {
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  try{
    app.context??=new Audio({latencyHint:'interactive'});
    if(app.context.state==='suspended')app.context.resume().catch(()=>{});
  }catch{ /* The silent mode remains fully playable. */ }
}
function picture(index) {
  app.view=index;
  const target=presentation[index];
  const banner=$('panorama');
  const current=banner.lastElementChild;
  if(current?.dataset.photo!==target.photo) {
    const next=new Image();next.decoding='async';next.alt='';next.dataset.photo=target.photo;
    next.onload=()=>{
      if(presentation[app.view]!==target)return;
      banner.append(next);
      requestAnimationFrame(()=>requestAnimationFrame(()=>next.classList.add('show')));
      if(current)setTimeout(()=>current.remove(),TIMELINE.crossfade+50);
    };
    next.src='./art/'+target.photo+'.webp';
  }
  document.querySelectorAll('.window').forEach((el,i)=>el.setAttribute('aria-pressed',String(index===i)));
  const tag=$('locationTitle');
  if(tag&&app.data)tag.textContent=placeName(app.data,target.spot);
  const action=$('vistaAction');
  if(action)action.title='Travel here';
}
function screenControl() {
  const title='Full screen';
  const el=button(title,document.fullscreenElement?'shrink':'screen',()=>fullscreen(),'tool viewSize');
  if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)el.hidden=true;
  return el;
}
function titleScreen() {
  document.documentElement.lang='en';
  document.querySelector('.studio').innerHTML=emblem+'<span>Astra Studio</span>';
  const sound=button(memory.sound?'Mute':'Unmute',memory.sound?'sound':'mute',()=>app.sound());
  $('quick').replaceChildren(sound,button('Settings','menu',()=>app.modal('settings')),screenControl());
  const start=memory.current;
  const begin=button(start?'Continue':'Start journey','dial',()=>app.start(start?.point||1,start?{resume:start}:{}),'primary',true,24);
  const teaser=button('Trailer','play',()=>app.playFilm(),'watch',true,19);
  teaser.append(label(trailerLength(),'duration'));
  $('startActions').replaceChildren(begin,teaser);
  const choices=[
    button('World map','map',()=>app.map(),'footerLink',true,21),
    button('Stories','friends',()=>app.map(null,'stories'),'footerLink',true,21),
    button('Controls','keyboard',()=>app.modal('help'),'footerLink',true,22),
    button('Settings','menu',()=>app.modal('settings'),'footerLink',true,21)
  ];
  $('mainLinks').replaceChildren(...choices);
  const covers=node('div','vistas');
  presentation.forEach(({photo,spot},i)=>{
    const show=app.data?placeName(app.data,spot):'Highwater';
    const caption=i===4?'Pass at dusk':show;
    const select=button(caption,null,()=>picture(i),'window');
    select.replaceChildren();
    select.setAttribute('aria-pressed',String(app.view===i));
    select.style.backgroundImage='url("./art/'+photo+'.webp")';
    covers.append(select);
  });
  const vista=button('Travel here','pin',()=>{
    const selection=presentation[app.view];
    app.start(selection.spot,{lighting:app.view===4?1:0});
  },'vistaLabel',false,16);
  vista.id='vistaAction';
  const location=label('');location.id='locationTitle';vista.append(location);
  $('windows').replaceChildren(vista,covers);
  picture(app.view);
  for(const target of [begin,teaser,...choices,vista])target.disabled=!app.data;
}
function route() {
  const [kind,key]=window.location.hash.slice(1).split('/');
  const id=Number(key);
  if(Number.isInteger(id)&&id>0&&id<=69) {
    if(kind==='place')return app.start(id);
    if(kind==='film')return app.playFilm(id);
    if(kind==='map')return app.map(id);
  }
  if(kind==='stories')return app.map(null,'stories');
  const route=routes().find(entry=>entry.link===window.location.hash.slice(1));
  if(route)return startRoute(app,route);
  if(kind==='trailer')return app.playFilm(key);
}
document.addEventListener('keydown',event=>{
  if(event.altKey||event.metaKey||!app.data)return;
  if(app.mode==='play'||app.mode==='loading')return;
  if(event.code==='Tab') {
    const target=app.mode==='home'?app.home:app.panel;
    const focusable=Array.from(target.querySelectorAll('button:not(:disabled),input,video')).filter(n=>n.offsetParent!==null&&!n.closest('[inert]'));
    const edge=event.shiftKey?0:focusable.length-1;
    if(focusable[edge]===document.activeElement){event.preventDefault();focusable[focusable.length-1-edge]?.focus()}
    return;
  }
  if(event.target.tagName==='INPUT'&&event.code!=='Escape')return;
  if(app.modalKeys?.(event)){event.preventDefault();return}
  if(event.code==='Escape'&&app.mode!=='home'){event.preventDefault();return app.back()}
  if(app.mode!=='home')return;
  if(event.code==='Enter'&&event.target===document.body)$('startActions').firstChild.click();
  if(event.code==='KeyM')app.map();
  if(event.code==='KeyJ')app.map(null,true);
  if(event.code==='KeyI')app.map(null,'stories');
  if(event.code==='KeyH')app.modal('help');
  if(event.code==='KeyL'&&memory.bookmark)app.start(memory.bookmark.point,{resume:memory.bookmark});
});
document.addEventListener('fullscreenchange',()=>{if(app.mode==='home')titleScreen()});
window.addEventListener('hashchange',route);

app.menu();
const firstPlayableFrame=visitSignals();
Promise.all([read('world/atlas.json'),read('cinema/chapters.json'),read('cinema/stream.json')]).then(([data,book,streamInfo])=>{
  Object.assign(app,{data,book,streamInfo});
  titleScreen();
  const params=new URLSearchParams(location.search);
  if(params.has('t'))app.start(Number(params.get('place'))||1,{freeze:true});
  else route();
}).catch(error=>{
  console.error(error);
  $('startActions').replaceChildren(button('Reload','dial',()=>location.reload(),'primary',true));
});
