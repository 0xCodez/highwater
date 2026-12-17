import {posing} from './pose.js';
export function arrivals(world) {
  function restore(guest){guest.rig.pose?.release()}
  function release(guest){restore(guest)}
  function pose(guest,t,speaking,turn){
    if(!turn||guest.person.prop!=='wave')return;
    const hands=guest.rig.pose??=posing(guest.rig);
    hands.prepare();hands.left(.48+.08*Math.sin(t*7),1.62,.18,.96,.95,-1,-.26);
  }
  return {restore,release,pose};
}
