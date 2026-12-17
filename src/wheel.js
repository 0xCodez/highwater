import './wheel.css';
import {ARMS,HOLSTER,drawing} from './arms.js';
import {node,button,label,keycap} from './ui.js';
import {memory,save} from './save.js';
import {TAU,clamp} from './field.js';

const SEGMENTS=ARMS.length;
const STEP=TAU/SEGMENTS;
const point=(angle,radius)=>[250+Math.sin(angle)*radius,250-Math.cos(angle)*radius].map(n=>n.toFixed(3)).join(' ');
const sector=(angle,r1,r2,gutter=3)=>{
  const a=angle-STEP/2,b=angle+STEP/2;
  return 'M '+point(a+gutter/r1,r1)+' L '+point(a+gutter/r2,r2)+' A '+r2+' '+r2+' 0 0 1 '+point(b-gutter/r2,r2)+
    ' L '+point(b-gutter/r1,r1)+' A '+r1+' '+r1+' 0 0 0 '+point(a+gutter/r1,r1)+' Z';
};
const svg=(html)=>'<svg aria-hidden="true" viewBox="0 0 500 500" class="compassFace">'+html+'</svg>';

export function weaponWheel(world) {
  const {app}=world;
  const layer=node('section','armory');layer.hidden=true;
  layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');layer.setAttribute('aria-label','Weapon wheel');
  const dial=node('div','armDial');
  const middle=node('div','armReadout');
  const name=node('h2','');
  const tip=node('div','armHint');
  const values=node('div','armValues');
  const bars=['Power','Reach','Speed'].map(text=>{
    const row=node('div','armValue'),line=node('i','level');
    line.append(node('i'));
    row.append(label(text),line);values.append(row);return line.firstChild;
  });
  const centerBox=node('div','armCenter');
  centerBox.append(label('Equipment','armHeading'),name,values);
  middle.append(centerBox);
  const ring=node('div','enamel');
  const finish=Array.from({length:120},(_,i)=>{
    const a=TAU*i/120;
    return '<path d="M '+point(a,i%5===0?240:244)+' L '+point(a,248)+'"/>';
  }).join('');
  ring.innerHTML=svg('<circle cx="250" cy="250" r="236.7"/><circle cx="250" cy="250" r="119"/>'+finish);
  dial.append(ring,middle);
  let equipped=ARMS[memory.weapon]?memory.weapon:HOLSTER;
  let selected=equipped;
  let held=false,open=false,origin=null,moved=false;
  const badge=button('Equipment · Tab',null,()=>{},'armBadge');
  const badgePicture=node('i');
  const badgeName=label('','armName');
  badge.replaceChildren(badgePicture,badgeName,keycap('Tab'));
  const slots=ARMS.map((arm,i)=>{
    const angle=i*STEP;
    const section=button(arm.name,null,()=>commit(i),'armSector');
    const tab=node('span','armGlyph');
    tab.style.left=50+Math.sin(angle)*35.8+'%';
    tab.style.top=50-Math.cos(angle)*35.8+'%';
    tab.innerHTML=drawing(arm);
    const number=label(String(arm.slot),'armNumber');
    number.style.left=50+Math.sin(angle+.287)*42.3+'%';number.style.top=50-Math.cos(angle+.287)*42.3+'%';
    section.innerHTML=svg('<path class="slice" d="'+sector(angle,124,232)+'"/><path class="trim" d="'+sector(angle,225,232)+'"/><path class="base" d="'+sector(angle,124,126)+'"/>');
    section.append(tab,number);
    section.onfocus=()=>{if(open)highlight(i)};
    dial.append(section);return section;
  });
  const close=button('Cancel','close',()=>dismiss(false),'tool hideWheel');
  const instructions=node('div','armFoot');
  const how=label('Release Tab to equip','armAdvice');
  const pointer=label('Tap a weapon to equip','touchAdvice');
  instructions.append(tip,how,pointer);
  layer.append(dial,instructions,close);
  app.hud.append(badge,layer);
  function refresh() {
    badgePicture.innerHTML=drawing(ARMS[equipped]);
    if(ARMS[equipped].kind==='hands')badgePicture.firstElementChild.setAttribute('viewBox','29 -5 60 58');
    badgeName.textContent=ARMS[equipped].name;
    badge.setAttribute('aria-label','Equipment · '+ARMS[equipped].name);
    badge.title='Equipment · '+ARMS[equipped].name+'  (Tab)';
  }
  function highlight(i) {
    const changed=i!==selected;
    selected=i;
    const arm=ARMS[i];
    name.textContent=arm.name;
    tip.textContent=arm.tip;
    for(let j=0;j<slots.length;j++) {
      slots[j].setAttribute('aria-pressed',String(j===selected));
      slots[j].classList.toggle('armed',j===equipped);
    }
    const scores=[arm.power/72,Math.sqrt(arm.reach/26),.351/arm.cycle];
    bars.forEach((el,j)=>el.style.transform='scaleX('+clamp(scores[j],.144,1)+')');
    if(changed&&open)app.audio?.click(i);
  }
  function commit(i) {
    if(!ARMS[i])return;
    selected=equipped=i;
    memory.weapon=i;save();
    world.combat?.equip(i);
    app.audio?.click(i,true);refresh();
    dismiss(false);
  }
  function openWheel(keyboard) {
    if(open||world.frozen||world.events.locked||world.events.vehicle||world.ride.active||app.mode!=='play')return;
    world.clean=false;
    app.hud.classList.remove('clear');
    world.keys.clear();world.combat?.release();
    open=true;held=keyboard;
    layer.hidden=false;
    app.hud.classList.add('selecting');
    highlight(equipped);moved=false;
    how.textContent=held?'Release Tab to equip   ·   Esc to cancel':'Select to equip   ·   Esc to cancel';
  }
  function dismiss(choose) {
    if(!open)return;
    open=held=false;origin=null;
    layer.hidden=true;app.hud.classList.remove('selecting');
    if(choose)commit(selected);
  }
  function aim(dx,dy,dead) {
    if(dx*dx+dy*dy<dead*dead)return false;
    const position=Math.round(Math.atan2(dx,-dy)/STEP);
    highlight((position+SEGMENTS)%SEGMENTS);
    return true;
  }
  function keydown(event) {
    if((event.code==='Digit0'||event.code==='Digit7')&&!world.events.locked&&!world.ride.active){
      if(!event.repeat)commit(ARMS.findIndex(item=>item.id==='empty'));
      return true;
    }
    if(event.code==='Tab') {
      if(!event.repeat)openWheel(true);
      return true;
    }
    if(!open) {
      if(/^Digit[1-6]$/.test(event.code)&&!world.events.locked&&!world.events.vehicle&&!world.ride.active) {
        if(!event.repeat)commit(Number(event.code.at(-1))-1);
        return true;
      }
      return false;
    }
    const code=event.code;
    if(code==='Escape')dismiss(false);
    else if(code==='Enter'||code==='Space')dismiss(true);
    else if(/^Digit[1-6]$/.test(code))commit(Number(code.at(-1))-1);
    else if(['ArrowRight','ArrowDown','KeyD','KeyS'].includes(code))highlight((selected+1)%SEGMENTS);
    else if(['ArrowLeft','ArrowUp','KeyA','KeyW'].includes(code))highlight((selected+SEGMENTS-1)%SEGMENTS);
    return true;
  }
  badge.onpointerdown=event=>{
    if(app.mode!=='play')return;
    event.preventDefault();
    badge.setPointerCapture(event.pointerId);
    openWheel(false);origin={x:event.clientX,y:event.clientY};
  };
  badge.onpointermove=event=>{
    if(open&&origin)moved=aim(event.clientX-origin.x,event.clientY-origin.y,24)||moved;
  };
  badge.onpointerup=event=>{
    if(origin&&moved)dismiss(true);origin=null;
  };
  badge.onclick=event=>{if(event.detail===0)openWheel(false)};
  badge.onpointercancel=()=>dismiss(false);
  layer.onpointermove=event=>{
    if(origin)return;
    const r=dial.getBoundingClientRect();
    aim(event.clientX-r.left-r.width*.5,event.clientY-r.top-r.height*.5,r.width*.14);
  };
  layer.onpointerup=event=>{
    if(!open||event.target===close)return;
    const r=dial.getBoundingClientRect();
    const dx=event.clientX-r.left-r.width*.5,dy=event.clientY-r.top-r.height*.5;
    if(Math.hypot(dx,dy)<=r.width*.491 && aim(dx,dy,r.width*.18))dismiss(true);
    else if(!held)dismiss(false);
  };
  layer.oncontextmenu=event=>{event.preventDefault();dismiss(false)};
  layer.addEventListener('wheel',event=>{
    event.preventDefault();
    highlight((selected+(event.deltaY>0?1:-1)+SEGMENTS)%SEGMENTS);
  },{passive:false});
  const keyup=event=>{if(held&&event.code==='Tab')dismiss(true)};
  window.addEventListener('blur',()=>dismiss(false));
  refresh();
  return {keydown,keyup,dismiss,commit,refresh,get equipped(){return equipped},get active(){return open},badge};
}
