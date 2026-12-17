import {DEG,clamp} from './field.js';
import {memory} from './save.js';
import {notice} from './ui.js';

const TURN={mouse:.234,touch:.314,stick:51,dead:.112};
const moves=new Set(['KeyW','KeyS','KeyA','KeyD','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']);
const actions={Escape:'pause',KeyM:'map',KeyI:'stories',KeyJ:'journal',KeyO:'bag',KeyH:'help',KeyQ:'auto',KeyG:'guide',KeyN:'next',
  KeyF:'hud',KeyK:'music',KeyP:'quality',KeyB:'save',KeyL:'load',KeyT:'sun',KeyR:'village',
  KeyC:'portrait',KeyV:'view',KeyX:'extra',KeyZ:'horse',KeyY:'aim',KeyU:'attack',Space:'jump',KeyE:'use',ControlLeft:'speed',ControlRight:'speed',Home:'reset'};
export function controls(world,canvas) {
  const {app,actor}=world;
  const active=()=>app.mode==='play'&&!world.frozen;
  const held=new Set();
  const pointers=new Map();
  const input={forward:0,right:0,horizontal:0,vertical:0,fast:false,focus:false,auto:false,stick:null,drag:null};
  let pinch=null,holdAim=false,latched=false;
  const setAim=()=>{input.focus=holdAim||latched};
  function toggleAim(){
    if(!world.combat?.canAim&&!world.combat?.canGuard)return;
    latched=!latched;setAim();
  }
  const omit=()=>{if(app.context?.state==='suspended'&&memory.sound)app.context.resume().catch(()=>{})};
  const clear=()=>{
    held.clear();pointers.clear();pinch=null;holdAim=latched=false;
    input.drag=null;input.stick=null;input.focus=false;input.auto=false;
    world.hud?.stick(null);
  };
  window.addEventListener('blur',clear);
  document.addEventListener('keydown',event=>{
    if(event.defaultPrevented||!active()||event.metaKey||event.altKey||event.ctrlKey&&event.code!=='ControlLeft'&&event.code!=='ControlRight')return;
    if(world.wheel.keydown(event)){event.preventDefault();return}
    const action=actions[event.code];
    if(!action&&!moves.has(event.code))return;
    if(event.code==='Space'&&event.target.tagName==='BUTTON'&&event.target.matches(':focus-visible'))return;
    event.preventDefault();
    if(event.repeat)return;
    omit();
    if(action)world.act(action);
    else {
      if(event.code==='KeyS'||event.code==='KeyW')input.auto=false;
      held.add(event.code);
    }
  });
  document.addEventListener('keyup',event=>{held.delete(event.code);world.wheel.keyup(event)});
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.addEventListener('wheel',event=>{
    if(!active())return;
    event.preventDefault();actor.dolly(clamp(event.deltaY,-192,192)*.0034);
  },{passive:false});
  canvas.onpointerdown=event=>{
    if(!active())return;
    event.preventDefault();omit();
    document.activeElement?.blur?.();
    canvas.setPointerCapture(event.pointerId);
    const finger=event.pointerType!=='mouse';
    const x=event.clientX,y=event.clientY;
    const point={x,y,id:event.pointerId,buttons:event.buttons,downX:x,downY:y,aux:event.button===2,click:!finger&&event.button===0};
    pointers.set(event.pointerId,point);
    if(finger&&x<innerWidth*.438&&!input.stick) {
      input.stick=point;input.auto=false;
      world.hud.stick(point);
    } else if(finger&&input.drag) {
      pinch={p:point,start:Math.hypot(point.x-input.drag.x,point.y-input.drag.y),distance:actor.distance};
    } else {
      input.drag=point;
      if(point.aux){holdAim=true;setAim()}
    }
  };
  canvas.onpointermove=event=>{
    if(!active())return;
    const point=pointers.get(event.pointerId);
    if(!point)return;
    // With capture, a second button arrives as pointermove. Track actual
    // edges so firing does not require letting go of the aim button.
    const fire=event.pointerType==='mouse' && (event.buttons&1) && !(point.buttons&1) && (event.buttons&2);
    if(event.pointerType==='mouse'){
      if(event.buttons&2)point.click=false;
      holdAim=!!(event.buttons&2);setAim();
      point.buttons=event.buttons;
    }
    const dx=event.clientX-point.x,dy=event.clientY-point.y;
    point.x+=dx;point.y+=dy;
    if(Math.hypot(point.x-point.downX,point.y-point.downY)>5)point.click=false;
    if(point===input.stick)world.hud.stick(point);
    else if(pinch&&input.drag) {
      const separation=Math.hypot(pinch.p.x-input.drag.x,pinch.p.y-input.drag.y);
      actor.dolly((pinch.start-separation)*.015+pinch.distance-actor.distance);
    } else if(point===input.drag) {
      const gain=DEG*(event.pointerType==='mouse'?TURN.mouse:TURN.touch)*(1-.51*actor.zoom);
      actor.pan(dx*gain,dy*gain);
      if(fire&&!world.wheel.active)world.act('attack');
    }
  };
  function lift(event) {
    const pointer=pointers.get(event.pointerId);
    if(!pointer)return;
    if(pointer===input.stick){input.stick=null;world.hud.stick(null)}
    if(pointer===input.drag){input.drag=pinch?.p??null;holdAim=false;setAim();pinch=null}
    if(pointer===pinch?.p)pinch=null;
    pointers.delete(event.pointerId);
    if(pointer.click&&event.type==='pointerup'&&!world.wheel.active)world.act('attack');
  }
  canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=lift;
  const axis=(a,b)=>Number(held.has(a))-Number(held.has(b));
  function read() {
    if(latched&&!world.combat?.canAim&&!world.combat?.canGuard){latched=false;setAim()}
    input.forward=input.auto?1:axis('KeyW','KeyS');
    input.right=axis('KeyD','KeyA');
    input.horizontal=axis('ArrowRight','ArrowLeft');
    input.vertical=axis('ArrowDown','ArrowUp');
    input.fast=memory.run!==(held.has('ShiftLeft')||held.has('ShiftRight'));
    const stick=input.stick;
    if(stick) {
      const right=(stick.x-stick.downX)/TURN.stick,forward=(stick.downY-stick.y)/TURN.stick;
      const value=Math.hypot(right,forward);
      input.forward=value>TURN.dead?forward:0;input.right=value>TURN.dead?right:0;
      if(value>1.382)input.fast=true;
    }
    return input;
  }
  return {input,read,clear,toggleAim};
}
