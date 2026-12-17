import {icon} from './marks.js';
import {memory,save} from './save.js';

export const $=id=>document.getElementById(id);
export function node(tag,className='',text) {
  const el=document.createElement(tag);
  if(className)el.className=className;
  if(text!==undefined)el.textContent=text;
  return el;
}
export function label(text,cls=''){return node('span',cls,text)}
export function button(title,glyph,activate,cls='tool',show=false,px=22) {
  const item=node('button',cls);
  item.type='button';
  item.title=title;item.setAttribute('aria-label',title);
  if(glyph)item.innerHTML=icon(glyph,px);
  if(show||!glyph)item.append(label(title));
  item.onclick=activate;
  return item;
}
export function keycap(key) {
  return node('kbd','',key);
}
export function keyed(text,glyph,code,onClick,cls='link') {
  const el=button(text,glyph,onClick,cls,true);
  if(code)el.append(keycap(code));
  return el;
}
export function placeName(data,n) {return data.landmarks[n-1][0]}
export function districtName(data,n) {return data.locale.sections[data.locale.pages[n-1]]}
export function thumbnail(n) {
  const cover=node('span','thumb');
  cover.style.backgroundPosition=((n-1)%8)*(100/7)+'% '+Math.floor((n-1)/8)*12.5+'%';
  return cover;
}
export function content(value) {
  return value??'';
}
export function match(text) {
  return String(text??'').toLowerCase().replaceAll(/[^0-9a-z]+/gi,' ').trim();
}
let announce;
export function notice(message,duration=2850) {
  const line=$('notice');
  clearTimeout(announce);
  line.textContent=message;
  line.classList.add('open');
  announce=setTimeout(()=>line.classList.remove('open'),duration);
}
export async function fullscreen(video=null) {
  const root=document.documentElement;
  try {
    if(document.fullscreenElement||document.webkitFullscreenElement) {
      if(document.exitFullscreen)await document.exitFullscreen();
      else document.webkitExitFullscreen();
    } else if(root.requestFullscreen)await root.requestFullscreen();
    else if(root.webkitRequestFullscreen)root.webkitRequestFullscreen();
    else if(video?.webkitEnterFullscreen)video.webkitEnterFullscreen();
    else notice('Open full screen from the browser menu');
  } catch {
    if(video?.webkitEnterFullscreen)video.webkitEnterFullscreen();
    else notice('Full screen unavailable');
  }
}
export function copyLocation(id,inFilm=false,hash='') {
  const link=new URL(window.location.href);
  link.search='';link.hash=hash||(inFilm?'film/':'place/')+id;
  const done=()=>notice('Link copied');
  const fallback=()=>{
    const input=node('textarea','copy');
    input.value=link.href;
    document.body.append(input);input.select();
    if(document.execCommand('copy'))done();
    else notice(link.href,6500);
    input.remove();
  };
  if(navigator.clipboard?.writeText)navigator.clipboard.writeText(link.href).then(done,fallback);
  else fallback();
}
