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
  function draw(enemy,camera,chosen,hidden) {
    if(hidden||!enemy?.alive){plate.hidden=true;return}
    project.copy(enemy.at);project.y+=enemy.type.size*(enemy.type.boss?.746:.572);
    project.project(camera);
    const x=project.x,y=project.y;
    if(project.z<0||project.z>1||Math.abs(x)>1.01||Math.abs(y)>1.03) {
      plate.hidden=true;return;
    }
    plate.hidden=false;
    const lit=enemy.charge>0||enemy.kind==='shot'&&enemy.mode==='dash';
    const showName=chosen||lit;
    const tag=enemy.type.name+Number(chosen)+Number(lit)+(enemy.guard>0?1:0);
    if(last!==tag) {
      last=tag;
      plate.classList.toggle('marked',chosen);
      plate.classList.toggle('incoming',lit);
      head.hidden=!showName;
      if(showName) {
        name.textContent=enemy.type.name;
        crest.innerHTML=lit?svg(glyphs.warning):enemy.guard>0?svg(glyphs.armour):'';
      }
      armour.hidden=enemy.guard<=0;
    }
    const left=clamp((x+1)*.5,.088,.912)*innerWidth;
    const top=clamp((1-y)*.5,.177,.946)*innerHeight;
    plate.style.transform='translate3d('+Math.round(left)+'px,'+Math.round(top)+'px,0) translate(-50%,-100%)';
    scale(life,enemy.life/enemy.type.life);
    if(enemy.guard>0)scale(shell,enemy.guard/enemy.type.guard);
  }
  return {plate,draw};
}

export function trialHud(world,count) {
  const parent=world.app.hud;
  const overlay=node('div','trialLayer'),shade=node('div','trialShade');
  const panel=node('section','trialPanel'),corner=node('div','trialHeader');
  const title=node('b','trialName'),round=label('','trialWave');
  const close=button('Leave trial',null,()=>world.act('extra'),'leaveTrial');
  const quit=keycap('X');quit.setAttribute('aria-hidden','true');
  close.replaceChildren(quit);
  corner.append(title,round,close);panel.append(corner);
  const health=gauge(panel,'health','Health');
  const dodge=gauge(panel,'dodge','Dodge ready');
  const assist=label('','trialAssist');
  panel.append(assist);
  const message=node('div','trialMessage');message.setAttribute('role','status');
  overlay.append(shade,panel,message);
  const plates=Array.from({length:count},()=>nameplate(overlay));
  parent.append(overlay);
  let lastHit=-1,end=0;
  function toggle(visible) {
    parent.classList.toggle('inTrial',visible);
    overlay.hidden=!visible;
    if(!visible){
      for(const item of plates)item.plate.hidden=true;
      end=0;lastHit=-1;
      shade.style.opacity='0';message.hidden=true;
    }
  }
  function wave(site,index,friend) {
    toggle(true);
    title.textContent=site.name;
    round.textContent=(index+1)+' / '+site.rounds.length;
    panel.setAttribute('aria-label',site.name+', wave '+(index+1)+' of '+site.rounds.length);
    assist.hidden=!friend;
    if(friend)assist.textContent=friend+'   ·   '+({Mira:'Healing',Ren:'Armour break',Kaya:'Quick step'}[friend]??'On watch');
  }
  function tip(line,t,duration=2.42) {
    message.textContent=line;message.hidden=false;
    end=t+duration;
  }
  function paint(t,player,enemies,target) {
    const {camera,clean}=world;
    if(clean)return;
    health(player.life/100);
    dodge(1-player.recharge/player.cooldown);
    panel.classList.toggle('critical',player.life<=30);
    shade.style.opacity=String(clamp(1-(t-lastHit)/.47)*.54);
    if(!message.hidden&&t>end)message.hidden=true;
    for(let i=0;i<count;i++) {
      const enemy=enemies[i];
      plates[i].draw(enemy,camera,enemy===target,!enemy?.alive||enemy.opening<.224);
    }
  }
  toggle(false);
  return {wave,tip,paint,hide(){toggle(false)},hurt(t){lastHit=t}};
}
