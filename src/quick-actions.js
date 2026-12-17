import {node,button} from './ui.js';
import {icon} from './marks.js';
import {memory} from './save.js';

// The fast right-thumb controls stay within reach during play. Secondary
// actions open beside the gear wheel, out of the camera drag area.
export function quickActions(world) {
  const root=world.app.hud;
  const list=node('div','quickList');
  list.id='quickList';
  list.setAttribute('role','group');
  list.setAttribute('aria-label','Quick actions');
  const toggle=button('More actions','more',()=>show(list.hidden),'tool quickToggle');
  toggle.setAttribute('aria-controls',list.id);
  root.append(toggle,list);
  function show(open) {
    list.hidden=!open;
    root.classList.toggle('quickOpen',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.innerHTML=icon(open?'close':'more',22);
    if(open) {
      run.setAttribute('aria-pressed',String(memory.run));
      view.setAttribute('aria-pressed',String(world.actor.first));
      view.lastChild.textContent=world.actor.first?'Third person':'First person';
    }
  }
  const item=(name,glyph,action)=>button(name,glyph,()=>world.act(action),'quickItem',true,19);
  const view=item('Change view','eye','view');
  const run=item('Sprint','run','speed');
  list.append(view,run);
  list.addEventListener('click',()=>show(false),true);
  document.addEventListener('pointerdown',event=>{
    if(!list.hidden&&!list.contains(event.target)&&!toggle.contains(event.target))show(false);
  },true);
  document.addEventListener('keydown',event=>{
    if(!list.hidden&&event.key==='Escape') {
      event.preventDefault();event.stopPropagation();show(false);toggle.focus();
    }
  },true);
  show(false);
  return {
    list, close(){if(!list.hidden)show(false)},
    update(available) {
      if(toggle.hidden===available)toggle.hidden=!available;
      if(!available&&!list.hidden)show(false);
    }
  };
}
