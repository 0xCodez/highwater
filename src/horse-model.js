import {Group} from 'three';
import {prepared} from './horse-cache.js';
import {horseSkin} from './horse-skin.js';
import {gaits} from './horse-gaits.js';
import {saddlery} from './horse-tack.js';
import {hoofprints} from './horse-tracks.js';
import {markings} from './horse-detail.js';
import {residency} from './horse-lod.js';

export function mountModel(world) {
  const start=performance.now();
  const {skin,bones}=horseSkin(world.lights.state);
  const root=new Group();
  root.name='Mallow';
  root.add(skin);
  world.scene.add(root);
  const motion=gaits(bones);
  const tracks=hoofprints(world,root);
  const detail=markings(world,root,skin,bones);
  const reins=saddlery(world,root,skin,bones);
  residency(root,skin,world.small);
  function pose(at,yaw,dt,t,pace,slant=0,air=0,distance=dt*Math.abs(pace),turn=0,hoof=null) {
    root.position.copy(at);
    root.rotation.set(0,-yaw,slant,'YXZ');
    const state=motion.sample(root,world.scenery.contact,t,dt,pace,distance,turn,slant,air,hoof);
    detail(t,state,dt);reins(state);
    tracks.tick(t,state,root.position.distanceToSquared(world.actor.pos)<29*29);
    return state.bob;
  }
  function reset(){motion.reset();tracks.reset()}
  if(typeof window!=='undefined')performance.mark('Mallow rig ready',{detail:{
    worker:prepared(),attachMs:performance.now()-start
  }});
  return {root,skin,motion,pose,reins,reset};
}
