import {Vector3} from 'three';
import {button,keycap,label,node} from './ui.js';
import {clamp} from './field.js';
import './combat.css';

const project=new Vector3();
const scale=(node,level)=>{node.style.transform='scaleX('+clamp(level).toFixed(3)+')'};
const svg=path=>'<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
const glyphs={
  health:'M10 17.2C8.1 15.5 2 10.7 2 6.9c0-4 5-5.9 8-2.4 3-3.5 8-1.6 8 2.4 0 3.8-6.1 8.6-8 10.3Z',
  dodge:'M3 16 9 10 3 4M10 16l6-6-6-6',
  guard:'M10 2 17 5v5c0 4-3.8 6.7-7 8-3.2-1.3-7-4-7-8V5L10 2Zm0 3v10',
  armour:'M3 5.4C7 5 8 3.7 10 2c2 1.7 3 3 7 3.4C17 11 16 15 10 18 4 15 3 11 3 5.4Z',
  warning:'M10 5v5M10 14v.5M10 1.6a8.4 8.4 0 1 0 .01 0Z'
};
function gauge(parent,kind,title) {
  const row=node('div','trialGauge '+kind);
  const icon=node('i');icon.innerHTML=svg(glyphs[kind]);
  const level=node('i','trialLevel'),fill=node('i');
  row.setAttribute('role','meter');row.setAttribute('aria-label',title);
  row.setAttribute('aria-valuemax','100');
  level.append(fill);row.append(icon,level);parent.append(row);
  let value=-1;
  return fraction=>{
    const current=Math.round(fraction*100);
    if(current===value)return;
    value=current;
    row.setAttribute('aria-valuenow',value);
    scale(fill,fraction);
  };
}

function nameplate(parent) {
  const plate=node('div','pilotPlate');
  const head=node('div','pilotLabel');
  const crest=node('i','pilotCrest');
  const name=label('');
  const level=node('i','trialLevel'),life=node('i');
  const armour=node('i','trialLevel pilotArmour'),shell=node('i');
  level.append(life);armour.append(shell);
  head.append(crest,name);plate.append(head,level,armour);parent.append(plate);
  let last='';
  const frame={x:0,y:0,w:0,h:0};
  function draw(enemy,camera,chosen,hidden,obstacle,taken) {
    if(hidden||!enemy?.alive){plate.hidden=true;return}
    project.copy(enemy.at);project.y+=enemy.type.size*(enemy.human?.717:enemy.type.boss?.746:.572);
    project.project(camera);
    const x=project.x,y=project.y;
    if(project.z<0||project.z>1||Math.abs(x)>1.01||Math.abs(y)>1.03) {
      plate.hidden=true;return;
    }
    plate.hidden=false;
    const lit=enemy.charge>0;
    const showName=chosen||lit;
    const guarding=enemy.guard>0||enemy.block>.613;
    const tag=enemy.type.name+Number(chosen)+Number(lit)+Number(guarding)+Number(enemy.guard>0);
    if(last!==tag) {
      last=tag;
      plate.classList.toggle('marked',chosen);
      plate.classList.toggle('incoming',lit);
      head.hidden=!showName;
      if(showName) {
        name.textContent=enemy.type.name;
        crest.innerHTML=lit?svg(glyphs.warning):guarding?svg(glyphs.armour):'';
      }
      armour.hidden=enemy.guard<=0;
    }
    const width=innerWidth,height=innerHeight;
    const pad=showName?53:32;
    let left=clamp((x+1)*width*.5,pad,width-pad);
    let top=clamp((1-y)*height*.5,Math.max(.177*height,showName?106:81),height*.91);
    const clearance=showName?52:25;
    if(left-pad<obstacle.right&&top-clearance<obstacle.bottom) {
      // Keep the status panel and the rotor label legible at portrait widths.
      // In landscape sidestep the panel instead of covering the centre.
      if(obstacle.bottom+clearance>height*.43&&obstacle.right+pad<width-pad)
        left=obstacle.right+pad;
      else top=obstacle.bottom+clearance;
    }
    // A second attacker can approach along almost the same sight line.
    // Stack the labels above one another while preserving their x anchor.
    for(const prior of taken) {
      if(Math.abs(prior.x-left)>=pad+prior.w||top<prior.y-prior.h||top-clearance>prior.y)continue;
      const above=prior.y-prior.h-3;
      const ceiling=left-pad<obstacle.right?obstacle.bottom+clearance:clearance+48;
      top=above>=ceiling?above:prior.y+clearance+3;
    }
    frame.x=left;frame.y=top;frame.w=pad;frame.h=clearance;taken.push(frame);
    plate.style.transform='translate3d('+Math.round(left)+'px,'+Math.round(top)+'px,0) translate(-50%,-100%)';
    scale(life,enemy.life/enemy.type.life);
    if(enemy.guard>0)scale(shell,enemy.guard/enemy.type.guard);
  }
  return {plate,draw};
}

function aimMark(parent) {
  const mark=node('div','dartReticle');
  mark.hidden=true;
  mark.setAttribute('aria-hidden','true');
  mark.innerHTML=`<svg width="58" height="58" viewBox="-29 -29 58 58" fill="none" stroke="currentColor"
      stroke-width="1.6" stroke-linecap="round">
    <circle r="1.85" fill="currentColor" stroke-width=".58"/>
    <g class="dartAperture">
      <path d="M-17 0H-8M8 0H17M0-17V-8M0 8V13"/>
      <path d="M-5 -5L-2 -8M2 -8L5 -5M5 5L2 8M-2 8L-5 5" class="dartCore"/>
    </g>
    <circle r="20" transform="rotate(-90)" pathLength="1" class="dartReload" stroke-dasharray="1 1"/>
    <path class="dartHit" d="M-16 -16L-9 -9M16 -16L9 -9M16 16L9 9M-16 16L-9 9" stroke-width="2.7"/>
  </svg>`;
  const arc=mark.querySelector('.dartReload'),flash=mark.querySelector('.dartHit');
  const iris=mark.querySelector('.dartAperture');
  let until=0;
  parent.append(mark);
  function connect(t,core) {
    until=t+.183;
    mark.classList.toggle('dartCritical',core);
  }
  function paint(t,ray,progress,kick) {
    mark.hidden=!ray;
    if(!ray){until=0;return}
    mark.classList.toggle('onPilot',!!(ray.enemy||ray.personId));
    mark.classList.toggle('onCore',ray.core);
    iris.style.transform='scale('+(1+.415*kick).toFixed(3)+')';
    arc.style.strokeDashoffset=String(1-progress);
    arc.style.opacity=progress?'0.87':'0';
    flash.style.opacity=clamp((until-t)/.083).toFixed(2);
  }
  return {paint,connect};
}

export function trialHud(world,count) {
  const parent=world.app.hud;
  const reticle=aimMark(parent);
  const overlay=node('div','trialLayer'),shade=node('div','trialShade');
  const panel=node('section','trialPanel'),corner=node('div','trialHeader');
  const title=node('b','trialName'),round=label('','trialWave');
  const close=button('Leave trial',null,()=>world.act('extra'),'leaveTrial');
  const quit=keycap('X');quit.setAttribute('aria-hidden','true');
  close.replaceChildren(quit);
  corner.append(title,round,close);panel.append(corner);
  const health=gauge(panel,'health','Health');
  const dodge=gauge(panel,'dodge','Dodge ready');
  const cover=gauge(panel,'guard','Guard strength');
  const guardRow=panel.querySelector('.guard');
  guardRow.hidden=true;
  const assist=label('','trialAssist');
  const threat=label('','trialThreat');threat.hidden=true;
  panel.append(assist,threat);
  const message=node('div','trialMessage');message.setAttribute('role','status');
  overlay.append(shade,panel,message);
  const plates=Array.from({length:count},()=>nameplate(overlay));
  const taken=[];
  parent.append(overlay);
  let lastHit=-1,end=0,bounds=null;
  const obstacle={bottom:0,right:0};
  const layout=()=>{bounds=null};
  const observer=new ResizeObserver(layout);
  observer.observe(panel);observer.observe(parent);
  function toggle(visible) {
    parent.classList.toggle('inTrial',visible);
    overlay.hidden=!visible;
    if(!visible){
      for(const item of plates)item.plate.hidden=true;
      end=0;lastHit=-1;
      shade.style.opacity='0';message.hidden=threat.hidden=true;
    }
  }
  function wave(site,index,friend) {
    toggle(true);bounds=null;
    title.textContent=site.name;
    close.setAttribute('aria-label',site.human?'Leave bout':'Leave trial');
    round.textContent=(index+1)+' / '+site.rounds.length;
    panel.setAttribute('aria-label',site.name+', wave '+(index+1)+' of '+site.rounds.length);
    assist.hidden=!friend;
    if(friend)assist.textContent=friend+'   ·   '+({Mira:'Healing',Ren:'Armour break',Kaya:'Quick step'}[friend]??'On watch');
  }
  function tip(line,t,duration=2.42) {
    message.textContent=line;message.hidden=false;
    end=t+duration;
  }
  function paint(t,player,enemies,target,guard) {
    const {camera,clean}=world;
    if(clean)return;
    health(player.life/(world.life?.max??100));
    dodge(1-player.recharge/player.cooldown);
    guardRow.hidden=!guard;
    if(guard) {
      cover(guard.locked>0?0:1-guard.load);
      guardRow.classList.toggle('braced',guard.up);
      guardRow.classList.toggle('broken',guard.locked>0||guard.load>.716);
    }
    panel.classList.toggle('critical',player.life<=30);
    shade.style.opacity=String(clamp(1-(t-lastHit)/.47)*.54);
    if(!message.hidden&&t>end)message.hidden=true;
    let danger=Infinity;
    for(const enemy of enemies)if(enemy.alive)danger=Math.min(danger,enemy.until);
    const dodgeNow=danger<player.safe&&player.recharge<=0;
    const warn=danger<1.04&&player.slip<=0;
    if(warn) {
      const prompt=dodgeNow?'Dodge now':player.recharge>0?'Move clear':'Incoming';
      if(threat.textContent!==prompt)threat.textContent=prompt;
      threat.classList.toggle('ready',dodgeNow);
    }
    threat.hidden=!warn;
    if(!bounds)bounds=panel.getBoundingClientRect();
    obstacle.right=bounds.right+5;
    obstacle.bottom=bounds.bottom+(warn?37:0);
    taken.length=0;
    for(let i=0;i<count;i++) {
      const enemy=enemies[i];
      plates[i].draw(enemy,camera,enemy===target,!enemy?.alive||enemy.opening<.224,obstacle,taken);
    }
  }
  toggle(false);
  return {wave,tip,paint,reticle,hide(){toggle(false);reticle.paint(0,null)},hurt(t){lastHit=t}};
}
