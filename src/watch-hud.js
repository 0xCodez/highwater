import {Vector3} from 'three';
import {angleGap,bearing,clamp,palette,range} from './field.js';
import {node,label} from './ui.js';
import {healthOf,SEARCH} from './watch-record.js';
import {clearLine} from './watch-targets.js';
import './watch.css';

const chevron='<svg width="15" height="17" viewBox="0 0 16 18" aria-hidden="true"><path fill="currentColor" d="M1 6 8 1l7 5v4L8 5 1 10Zm0 7 7-5 7 5v4l-7-5-7 5Z"/></svg>';
const needle='<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0L15 15 8 12 1 15Z"/></svg>';
const guard='<svg width="12" height="13" viewBox="0 0 14 15" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M1.8 3.2 7 1l5.2 2.2V7Q12 11 7 14 2 11 1.8 7Z"/></svg>';
const set=(node,text)=>{if(node.textContent!==text)node.textContent=text};
const scale=(node,value)=>{node.style.transform='scaleX('+clamp(value).toFixed(3)+')'};
const head=new Vector3(),forward=new Vector3();
const PLATE={reach:15,rise:.341,width:94,height:38,margin:12};
function nameplate(parent) {
  const plate=node('div','watchPlate'),title=label(''),fill=node('i'),bar=node('i','watchTrack');
  const shield=node('i','watchShield');
  shield.innerHTML=guard;
  plate.setAttribute('role','meter');
  bar.append(fill);plate.append(shield,title,bar);parent.append(plate);
  let prior='';
  function show(member,x,y) {
    const {person,hp,guard,until}=member;
    const name=person.name??person.id;
    const charging=Number.isFinite(until);
    const status=name+'|'+hp+'|'+(guard>.47)+'|'+charging;
    if(prior!==status) {
      prior=status;
      const max=healthOf(person);
      shield.hidden=charging||guard<=.47;
      set(title,(charging?'!  ':'')+name);
      plate.classList.toggle('watchWind',charging);
      plate.classList.toggle('watchOfficer',member.post>=0);
      plate.setAttribute('aria-label',name+' health');
      plate.setAttribute('aria-valuemax',max);
      plate.setAttribute('aria-valuenow',hp);
      scale(fill,hp/max);
    }
    plate.hidden=false;
    plate.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-100%)';
  }
  return {show,hide(){plate.hidden=true}};
}

export function watchHud(world) {
  const root=world.app.hud;
  const layer=node('div','watchLayer'),panel=node('section','watchPanel');
  const banner=node('div','watchBanner'),title=node('b','','Wanted'),marks=node('div','watchRank');
  const line=node('div','watchStatus'),place=node('div','watchDistance'),pointer=node('i'),metres=label('');
  const issue=node('div','watchIssue'),track=node('i','watchTrack'),fill=node('i');
  const alert=node('div','watchAlert');
  const pips=Array.from({length:3},()=>{
    const item=node('i');item.innerHTML=chevron;marks.append(item);return item;
  });
  layer.style.setProperty('--watch-signal',palette.worklight);
  layer.style.setProperty('--watch-red',palette.poppy);
  layer.style.setProperty('--watch-mist',palette.foam);
  layer.style.setProperty('--watch-blue',palette.summer);
  line.setAttribute('role','status');issue.setAttribute('role','status');
  pointer.innerHTML=needle;
  banner.append(title,marks);place.append(pointer,metres);track.append(fill);
  panel.append(banner,line,place,track,issue,alert);layer.append(panel);root.append(layer);
  const plates=[nameplate(layer),nameplate(layer),nameplate(layer)];
  const projected=[];
  let issueUntil=0,rank=0,shown=false;
  function hide() {
    layer.hidden=true;shown=false;issueUntil=0;
    root.classList.remove('onWatch');
    plates.forEach(plate=>plate.hide());
  }
  hide();
  function report(text,time=2.15) {
    set(issue,text);issueUntil=world.t+time;
  }
  function paint(state,members,last,seen,arriving) {
    const t=world.t;
    const {actor,camera}=world;
    if(!state.level||world.clean||world.combat.active) {
      if(shown)hide();
      return;
    }
    if(!shown){
      root.classList.add('onWatch');
      shown=true;layer.hidden=false;
    }
    if(rank!==state.level){
      rank=state.level;
      panel.setAttribute('aria-label','Wanted level '+rank+' of 3');
      pips.forEach((item,i)=>item.classList.toggle('raised',i<rank));
    }
    const searching=!seen&&!arriving;
    const width=innerWidth,height=innerHeight;
    let observer=null,best=Infinity,warning=Infinity;
    projected.length=0;
    for(const member of members.values()){
      if(member.hp<=0||member.fall||member.mode==='leave')continue;
      const distance=member.at.distanceTo(actor.pos);
      if(member.seen&&member.post>=0&&distance<best){observer=member;best=distance}
      if(member.until<warning)warning=member.until;
      if(member.protected||!member.rig.model.visible||!member.struck&&member.post<0||
        distance>PLATE.reach||member.post>=0&&!member.seen&&t-member.lastHit>1)continue;
      member.rig.head.getWorldPosition(head);
      head.y+=PLATE.rise*member.rig.model.scale.y;
      if(!clearLine(actor.contact,camera.position,head))continue;
      head.project(camera);
      if(head.z<0||head.z>1||Math.abs(head.x)>1||Math.abs(head.y)>1)continue;
      const pad=PLATE.width*.5+PLATE.margin;
      const x=Math.round(clamp((head.x+1)*width*.5,pad,width-pad));
      const y=Math.round((1-head.y)*height*.5);
      if(y<height*.14||y>height*.83||y<157&&x<242||y<218&&x>width-232)continue;
      const score=distance-(member.until<1?40:t-member.lastHit<2?20:0);
      projected.push({member,x,y,score});
    }
    projected.sort((a,b)=>a.score-b.score);
    let shownPlates=0;
    for(const entry of projected) {
      if(shownPlates>=plates.length)break;
      const {member,x,y}=entry;
      let overlaps=false;
      for(let j=0;j<shownPlates;j++){
        const other=projected[j];
        if(Math.abs(x-other.x)<PLATE.width&&Math.abs(y-other.y)<PLATE.height)overlaps=true;
      }
      if(overlaps)continue;
      projected[shownPlates]=entry;
      plates[shownPlates++].show(member,x,y);
    }
    while(shownPlates<plates.length)plates[shownPlates++].hide();
    panel.classList.toggle('searching',searching);
    set(line,seen?'In pursuit':arriving?'Patrol alerted':'Searching · '+Math.ceil(state.left)+' s');
    const point=observer?.at??last;
    place.hidden=arriving;
    if(!arriving){
      camera.getWorldDirection(forward);
      const yaw=Math.atan2(forward.z,forward.x);
      pointer.style.transform='rotate('+angleGap(yaw,bearing(actor.pos,point)).toFixed(3)+'rad)';
      const distance=Math.round(range(actor.pos,point.x,point.z));
      pointer.hidden=distance===0;
      set(metres,(seen?'Patrol':'Last seen')+' · '+distance+' m');
    }
    track.hidden=!searching;
    if(searching)scale(fill,state.left/SEARCH[rank]);
    issue.hidden=t>issueUntil;
    alert.hidden=warning>.589;
    if(!alert.hidden)set(alert,root.classList.contains('touch')?'Dodge now':'Q  ·  Dodge now');
  }
  return {paint,hide,report};
}
