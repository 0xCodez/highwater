import {memory,save} from './save.js';
import {button,copyLocation,fullscreen,label,node,placeName,thumbnail} from './ui.js';

const CLOCK=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const ROOT='./cinema/';
export const SHORTS=[
  {id:'overture',name:'Overture',seconds:38.4,place:10},
  {id:'sunwheel',name:'The Sunwheel',seconds:22,place:49},
  {id:'launch',name:'Launch',seconds:28.8,place:10},
  {id:'mallow',name:'Mallow',seconds:13.4,place:1},
  {id:'first-light',name:'First Light',seconds:28,place:3}
];
export const trailerLength=()=>CLOCK(Math.round(SHORTS[0].seconds));
const segmentsPath=i=>ROOT+'roll'+String(i).padStart(3,'0')+'.m4s';
async function load(url,signal) {
  const response=await fetch(url,{signal});
  if(!response.ok)throw new Error('Segment '+response.status);
  return response.arrayBuffer();
}

// Native HLS on Apple platforms. In other browsers queue only the current and
// next fragments. One SourceBuffer and one 48 kHz clock, even at hard seeks.
function stream(video,info,initial,onError,short) {
  const events=new AbortController();
  const {signal}=events;
  const mime='video/mp4; codecs="'+(info?.codec??'')+'"';
  const apple=video.canPlayType('application/vnd.apple.mpegurl')&&
    (/Apple/.test(navigator.vendor)||!window.MediaSource?.isTypeSupported(mime));
  let objectURL,job,buffer,failed=false,closed=false,pending=false;
  const desired={time:initial};
  function fail(error) {
    if(closed||failed||error?.name==='AbortError')return;
    failed=true;
    onError(error);
  }
  function attach() {
    video.addEventListener('loadedmetadata',()=>{
      if(desired.time)video.currentTime=desired.time;
    },{once:true,signal});
  }
  function jump(t) {
    desired.time=t;
    if(video.readyState>0)video.currentTime=t;
  }
  if(!info)video.src=ROOT+short.id+'.mp4';
  else if(apple) {
    attach();video.src=ROOT+'tour.m3u8';
  } else if(window.MediaSource?.isTypeSupported(mime)) {
    const source=new MediaSource();
    const received=new Set();
    objectURL=URL.createObjectURL(source);
    const pump=async()=>{
      if(closed||failed||pending||!buffer||buffer.updating||source.readyState!=='open')return;
      const time=video.readyState?video.currentTime:desired.time;
      const i=Math.min(Math.floor(time/info.segment),info.count-1);
      const pick=[i,i+1,i+2,i-1].find(n=>n>=0&&n<info.count&&!received.has(n));
      if(pick===undefined)return;
      pending=true;
      try {
        const bytes=await load(segmentsPath(pick),signal);
        if(closed)return;
        received.add(pick);
        buffer.appendBuffer(bytes);
      } catch(error){fail(error)}
      finally{pending=false}
    };
    source.addEventListener('sourceopen',async()=>{
      if(buffer||closed)return;
      try {
        buffer=source.addSourceBuffer(mime);
        const init=await load(ROOT+'opening.mp4',signal);
        if(closed)return;
        buffer.addEventListener('error',fail,{signal});
        buffer.addEventListener('updateend',()=>{
          if(closed||source.readyState!=='open')return;
          if(!Number.isFinite(source.duration)||source.duration<info.count*info.segment-.05)
            source.duration=info.count*info.segment;
          if(!received.size&&desired.time)video.currentTime=desired.time;
          pump();
        },{signal});
        buffer.appendBuffer(init);
        video.addEventListener('timeupdate',pump,{signal});
        video.addEventListener('seeking',pump,{signal});
        video.addEventListener('waiting',pump,{signal});
      }catch(error){fail(error)}
    },{signal});
    attach();video.src=objectURL;
  } else {
    // A single ISO BMFF blob is the fallback on browsers without MSE or HLS.
    attach();
    job=(async()=>{
      const pieces=[await load(ROOT+'opening.mp4',signal)];
      for(let i=0;i<info.count;i++)pieces.push(await load(segmentsPath(i),signal));
      if(!closed)video.src=objectURL=URL.createObjectURL(new Blob(pieces,{type:'video/mp4'}));
    })().catch(fail);
  }
  video.addEventListener('error',fail,{signal});
  return {jump,release() {
    closed=true;events.abort();video.pause();video.removeAttribute('src');video.load();
    if(objectURL)URL.revokeObjectURL(objectURL);
  }};
}

export function cinema(app,spot=0) {
  const {data,book,streamInfo}=app;
  const tour=Number.isInteger(spot)&&spot>0;
  const film=SHORTS.find(item=>item.id===spot)??SHORTS[0];
  const scenes=book.chapters;
  let index=Math.max(0,scenes.findIndex(c=>c.point===spot));
  const box=node('section','cinema');
  const glass=node('div','watchGlass');
  const video=node('video','screening');
  video.playsInline=true;
  video.preload='auto';
  video.controls=true;
  video.muted=!memory.sound;
  video.setAttribute('aria-label',tour?'The Long Way Home':film.name);
  video.disablePictureInPicture=false;
  if(!tour)video.poster=ROOT+film.id+'.webp';
  const commands=node('div','cinemaCommands');
  const exit=button('Close','close',()=>app.back(),'tool edgebutton');
  const expand=button('Full screen','screen',()=>fullscreen(video),'tool edgebutton');
  const fallback=node('div','awaitPlay');
  fallback.hidden=true;
  const center=button('Play','play',()=>kick(),'roundPlay',false,34);
  fallback.append(center);
  const cards=node('aside','chapters');
  const go=button('Enter world','walk',()=>film.id==='mallow'&&!tour?app.start(1,{at:[4.43,-.14,29,26.56],stable:true}):app.start(tour?scenes[index].point:film.place),'miniPlay',true,20);
  const current=button('', 'list',()=>showList(true),'clipInfo',true);
  const share=button(tour?'Copy chapter link':'Copy film link','share',
    ()=>copyLocation(scenes[index].point,true,tour?'':'trailer/'+film.id),'tool edgebutton');
  let hideTimer,guardUntil=0,active=-1,listing=false,returnPlay=false;
  function wake() {
    clearTimeout(hideTimer);
    commands.classList.remove('away');
    if(!listing&&!video.paused)hideTimer=setTimeout(()=>commands.classList.add('away'),2170);
  }
  function showList(open) {
    listing=open;cards.hidden=!open;
    current.setAttribute('aria-expanded',String(open));
    glass.inert=open;
    if(!tour&&open)for(const image of cards.querySelectorAll('img[data-poster]')) {
      image.src=image.dataset.poster;
      delete image.dataset.poster;
    }
    if(open) {
      returnPlay=!video.paused;video.pause();
      const selected=cards.querySelector('.active');
      selected?.scrollIntoView({block:'center'});
      selected?.focus({preventScroll:true});
    }else {
      current.focus({preventScroll:true});
      if(returnPlay){kick();returnPlay=false}
    }
    wake();
  }
  function seek(choice) {
    index=Math.min(Math.max(choice,0),scenes.length-1);
    guardUntil=performance.now()+530;
    reader.jump(scenes[index].time);
    showList(false);reflect(true);kick();
  }
  function reflect(force=false) {
    if(!tour||(!force&&performance.now()<guardUntil))return;
    if(!force)index=Math.max(0,scenes.findLastIndex(c=>c.time<=video.currentTime+.006));
    if(active===index)return;
    cards.querySelector('.active')?.classList.remove('active');
    cards.querySelector('[data-index="'+index+'"]')?.classList.add('active');
    const text=placeName(data,scenes[index].point);
    current.querySelector('span').textContent=text;
    current.title=current.ariaLabel='Chapters'+' · '+text;
    active=index;
  }
  async function kick() {
    try{await video.play();fallback.hidden=true}
    catch(e){if(e.name==='NotAllowedError')fallback.hidden=false}
  }
  function fail() {
    fallback.hidden=false;fallback.replaceChildren();
    fallback.append(button('Reload video','film',()=>app.playFilm(tour?scenes[index].point:film.id),'miniPlay',true));
  }
  if(tour) {
    const head=node('div','railHeader');
    head.append(node('h2','','Chapters'),button('Hide chapters','close',()=>showList(false)));
    cards.append(head);
    const list=node('div','railBody');
    scenes.forEach(({act,point,time},i)=>{
      if(i===0||scenes[i-1].act!==act)list.append(node('h3','',book.en[act]));
      const row=button(placeName(data,point),null,()=>seek(i),'chapter');
      row.dataset.index=i;
      row.prepend(thumbnail(point));row.append(label(CLOCK(time),'elapsed'));
      list.append(row);
    });
    cards.append(list);
    commands.append(current,go,share,expand,exit);
    reflect(true);
  } else {
    const head=node('div','railHeader');
    head.append(node('h2','','Short films'),button('Hide films','close',()=>showList(false)));
    const list=node('div','railBody');
    for(const item of SHORTS) {
      const playing=item===film;
      const pick=button(item.name,null,()=>{
        if(playing){reader.jump(0);showList(false);kick()}
        else app.playFilm(item.id);
      },'chapter'+(playing?' active':''),true,20);
      const art=node('img','reelCover');
      art.alt='';art.dataset.poster=ROOT+item.id+'.webp';
      pick.prepend(art);
      pick.append(label(CLOCK(Math.round(item.seconds)),'elapsed'));
      if(playing)pick.setAttribute('aria-current','true');
      list.append(pick);
    }
    list.append(button('World tour · 69 chapters','map',()=>app.playFilm(1),'chapter',true));
    cards.append(head,list);
    current.querySelector('span').textContent='Films';
    current.title='Short films';
    current.setAttribute('aria-label','Short films');
    commands.append(current,go,share,expand,exit);
  }
  cards.hidden=true;current.setAttribute('aria-expanded','false');
  glass.append(video,commands,fallback);
  box.append(glass,cards);
  app.panel.replaceChildren(box);
  const reader=stream(video,tour?streamInfo:null,tour?scenes[index].time:0,fail,film);
  video.ontimeupdate=()=>reflect();
  video.onplaying=()=>{wake();fallback.hidden=true};
  video.onpause=wake;
  video.onended=()=>{wake();showList(true)};
  video.onvolumechange=()=>{memory.sound=!video.muted&&video.volume>0;save()};
  box.addEventListener('pointermove',wake);
  box.addEventListener('pointerdown',wake);
  box.addEventListener('focusin',wake);
  app.modalKeys=event=>{
    if(listing&&event.code!=='KeyC'&&event.code!=='Escape')return false;
    switch(event.code) {
      case 'Escape':if(listing)showList(false);else app.back();return true;
      case 'Space':case 'KeyK':if(video.paused)kick();else video.pause();return true;
      case 'KeyF':fullscreen(video);return true;
      case 'KeyM':video.muted=!video.muted;return true;
      case 'KeyC':showList(!listing);return true;
      case 'ArrowLeft':case 'ArrowRight':{
        const sign=event.code==='ArrowLeft'?-1:1;
        if(tour&&!event.shiftKey)seek(index+sign);
        else reader.jump(Math.max(0,Math.min(video.currentTime+5*sign,video.duration||film.seconds)));
        return true;
      }
    }
  };
  app.release=()=>{
    clearTimeout(hideTimer);
    video.onplaying=video.onpause=video.ontimeupdate=video.onended=video.onvolumechange=null;
    reader.release();
  };
  kick();
}
