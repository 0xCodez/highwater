import {Group} from 'three';
import {smooth,vec} from './field.js';
import {TIMELINE} from './salute-score.js';
import {display} from './salute-render.js';

// A 13 s phrase follows the four rises in event-parade's fountain program.
// Times here and in the score are absolute seconds from the same ignition.
const LIMIT={bowl:67,entryWidth:10,entryEnd:81,fade:3,below:-3,above:43};

export function salute(world) {
  const origin=vec(world.app.data.procession.center);
  const root=new Group();
  root.name='Parade · salute';
  root.position.copy(origin);
  root.visible=false;
  world.scene.add(root);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let start=null,render=null;

  // The hangar, railway and flower arena must not start a show. The one
  // exception to the circular boundary is the vaulted entrance to the oval.
  function reach() {
    const p=world.actor.pos;
    const x=p.x-origin.x,z=p.z-origin.z,height=p.y-origin.y;
    if(height<LIMIT.below||height>LIMIT.above)return 0;
    const bowl=LIMIT.bowl**2-x*x-z*z;
    const entry=z>0?Math.min(LIMIT.entryWidth-Math.abs(x),LIMIT.entryEnd-z):0;
    if(bowl<=0&&entry<=0)return 0;
    const margin=Math.max(LIMIT.bowl-Math.hypot(x,z),entry);
    return smooth(Math.min(margin,height-LIMIT.below,LIMIT.above-height),0,LIMIT.fade);
  }
  function ignite(t=world.t) {
    if(Number.isFinite(t)&&reach()>0)start=t;
  }
  function age(t=world.t) {
    if(start===null||t<start)return -1;
    const elapsed=(t-start)%TIMELINE.repeat;
    return elapsed<TIMELINE.duration?elapsed:-1;
  }
  function reset() {start=null;root.visible=false}
  function step(dt,t) {
    const weight=reach();
    if(!weight){reset();return}
    if(start===null)start=world.frozen?world.begin:t;
    const elapsed=age(t);
    root.visible=elapsed>=0;
    if(!root.visible)return;
    render??=display(world,root);
    if(reduced?.matches) {
      // Slow dissolves between still bouquets. No rotating jets, travelling
      // streaks or flickering grains, even when changed mid-sequence.
      const part=TIMELINE.phrases.findLast(cue=>cue.fan<=elapsed);
      if(!part){root.visible=false;return}
      const local=elapsed-part.fan;
      const opacity=smooth(local,0,1.42)*(1-smooth(local,1.84,2.82));
      root.visible=opacity>0;
      render(part.pose,.65*weight*opacity,0);
    } else {
      const release=1-smooth(elapsed,TIMELINE.release,TIMELINE.duration);
      render(elapsed,weight*release,world.tuning.level);
    }
  }
  return {step,ignite,reset,age};
}
