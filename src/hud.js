import {quickActions} from './quick-actions.js';
import {icon} from './marks.js';
import {memory} from './save.js';
import {button,label,node,placeName,keycap} from './ui.js';
import {angleGap,bearing,clamp,range} from './field.js';

export function interfaceLayer(world) {
  const {app,actor}=world;
  const root=app.hud;
  const left=node('div','wayName');
  const right=node('div','controlStrip');
  const intro=node('div','hintStrip');
  const actions=node('div','choices');
  const touch=node('div','touchButtons');
  let aim=null;
  const ring=node('div','stick');const thumb=node('div','thumbPad');ring.append(thumb);
  const tracking=node('div','tracking');
  const needle=node('i','toTarget');needle.innerHTML=icon('direction',23);
  let needleTurn=0;
  const destination=label('','destination'),distance=label('','metres');
  tracking.append(needle,destination,distance);
  const speech=node('div','talk');
  const layer=node('div','privateLayer');
  root.replaceChildren(left,right,intro,actions,touch,ring,tracking,speech,layer);
  let place=0,prior='',lastTime=0,doorway=null;
  const address=()=>world.city?.inside?.name||world.village?.inside?.name||null;
  const touchOn=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0;
  root.classList.toggle('touch',touchOn);
  const quick=touchOn?quickActions(world):null;
  let moved=false;
  const control=(en,glyph,action,style='tool')=>button(en,glyph,()=>world.act(action),style);
  function redraw() {
    quick?.close();
    place=world.point;
    const map=control('World map','map','map','where');
    doorway=address();
    map.append(label(doorway||placeName(app.data,place)));
    if(!touchOn)map.append(keycap('M'));
    const existing=left.querySelector('.where');
    if(existing)existing.replaceWith(map);else left.prepend(map);
    right.replaceChildren(control('Journal','book','journal'),
      control('Time of day','time','sun'),
      control(memory.sound?'Mute':'Unmute',memory.sound?'sound':'mute','sound'),
      control('Pause','menu','pause'));
    if(touchOn) {
      aim=control('Aim','aim','aim','tool aim');
      aim.hidden=true;
      touch.replaceChildren(control('Change view','eye','view'),
        control('Sprint','run','speed','tool '+(memory.run?'fast':'')),
        control('Jump','jump','jump','tool up'),
        control('Dodge','dodge','dodge','tool avoid'),
        aim,control('Attack','blade','attack','tool strike'));
    }
    intro.replaceChildren();
    if(!touchOn) {
      for(const [letter,text] of [['WASD','Walk'],['Shift','Run'],['Z','Horse'],['Tab','Gear'],['H','Help']]) {
        const pair=label('','tipKey');pair.append(keycap(letter),label(text));intro.append(pair);
      }
    } else intro.append(label('Drag left to move. Drag right to look.'));
    prior='';actions.replaceChildren();
  }
  function stick(point) {
    ring.hidden=!point;
    if(!point)return;
    moved=true;
    ring.style.left=point.downX+'px';ring.style.top=point.downY+'px';
    const dx=point.x-point.downX,dy=point.y-point.downY;
    const scale=Math.min(1,49/Math.max(1,Math.hypot(dx,dy)));
    thumb.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)';
  }
  function update(t) {
    if(world.frozen)return;
    root.classList.toggle('clear',!!world.clean);
    if(root.hidden||world.clean)return;
    if(world.point!==place||doorway!==address())redraw();
    root.classList.toggle('fighting',!!world.combat?.active||!!world.watch?.active);
    root.classList.toggle('mounted',!!world.ride?.active);
    const walking=!world.ride?.active&&!world.events?.vehicle&&!world.events?.locked&&!actor.swimming;
    root.classList.toggle('onFoot',walking);
    root.classList.toggle('aboard',!!world.events?.vehicle);
    quick?.update(walking&&!world.combat?.active&&!world.watch?.active&&!world.wheel.active);
    const guard=walking&&!!world.combat?.canGuard;
    const focus=guard||walking&&!!world.combat?.canAim;
    root.classList.toggle('precision',focus);
    if(aim){
      aim.hidden=!focus;
      const title=guard?'Guard':'Aim';
      if(title!==aim.title) {
        aim.title=title;
        aim.setAttribute('aria-label',title);
        aim.innerHTML=icon(guard?'guard':'aim');
      }
      const pressed=String(guard?!!world.keys.input.focus:!!world.combat?.aiming);
      if(aim.getAttribute('aria-pressed')!==pressed)aim.setAttribute('aria-pressed',pressed);
    }
    const context=world.actions();
    const stamp=context.map(item=>item.key+item.name).join('|');
    if(prior!==stamp) {
      prior=stamp;actions.replaceChildren();
      for(const item of context) {
        const chip=button(item.name,null,()=>world.act(item.key==='X'?'extra':item.key==='E'?'use':item.action),'prompt');
        if(!touchOn)chip.prepend(keycap(item.key));
        actions.append(chip);
      }
    }
    const line=world.speech?.line;
    if((line??'')!==speech.dataset.current) {
      speech.dataset.current=line??'';
      speech.replaceChildren();
      if(line)speech.append(node('b','',world.speech.name),node('p','',line));
    }
    speech.hidden=!line;
    intro.hidden=moved||!!world.combat?.active||!!world.watch?.active||!!world.combat?.aiming||t>world.begin+9.5||!!world.guide||!!line||!!context.length||!!world.events?.vehicle;
    if(!world.guide)tracking.hidden=true;
    else {
      tracking.hidden=false;
      const goal=world.guide;
      const delta=angleGap(actor.heading,bearing(actor.pos,goal));
      needleTurn+=angleGap(needleTurn,delta);
      needle.style.transform='rotate('+needleTurn+'rad)';
      const metres=Math.round(goal.remaining??range(actor.pos,goal.x,goal.z));
      if(t>lastTime+.105||t<lastTime||!distance.textContent) {
        destination.textContent=goal.turn?goal.turn+' · '+goal.name:goal.name;
        distance.textContent=metres+' m';
        tracking.setAttribute('aria-label',destination.textContent+' · '+metres+' m');
        lastTime=t;
      }
    }
  }
  stick(null);
  return {redraw,update,stick,layer,quick,status:left};
}
