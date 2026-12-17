import {clamp,range,smooth} from './field.js';
import {railway} from './event-rail.js';
import {outlands} from './event-outlands.js';
import {fieldDevices} from './event-devices.js';
import {apertures} from './event-lifts.js';

const INPUT_GAP=.184;
const AMBIENCE={Fire:0,Record:0,Receiver:0,Gates:0,Basin:0,Roll:0,Sky:0,Carriage:0,Train:0,Wings:0};
const NO_ACTIONS=[];

// One passenger at a time. Boarding cancels cruise and stops vertical
// velocity. Ending a ride rebuilds the recovery anchor at the actual exit.
export function mechanisms(world) {
  const {actor,app}=world;
  world.lights.state.uFlow.value.set(0,1,.28,1);
  let lastUse=-Infinity,previousView=false;
  const api={
    vehicle:null,talk:null,inside:0,ambience:{...AMBIENCE},
    get locked(){return !!api.vehicle},
    cue(name,volume=.72) {
      if(!world.frozen)app.audio?.effect?.(name,volume);
    },
    stop(name){app.audio?.stop?.(name)},
    board(vehicle,first=true) {
      if(api.vehicle||world.ride?.active||world.combat?.active)return false;
      previousView=actor.first;
      api.vehicle=vehicle;
      world.keys.input.auto=false;
      world.speech=null;
      actor.view(first);
      actor.vel.set(0,0,0);
      actor.pace=actor.air=actor.gaze=0;
      actor.grounded=true;
      world.snap();
      return true;
    },
    leave(at,pitch=-5,first=previousView) {
      if(!api.vehicle)return;
      api.vehicle=null;
      world.keys.input.auto=false;
      actor.arrive(at,{pitch,firstPerson:first});
      world.snap();
    },
    step(dt,t) {
      if(!world.speech)api.talk=null;
      for(const system of systems)system.step(dt,t);
      const pos=actor.pos;
      const shelter=(x,z,r)=>1-smooth(range(pos,x,z),r*.42,r);
      const outdoors=pos.y>45||pos.z>173;
      const rooms=outdoors?0:Math.max(
        shelter(-56.5,-35,9),shelter(166,43,13),shelter(72,62,13),
        shelter(560,62,31),shelter(520,61,18),shelter(635,0,22),shelter(635,70,23));
      api.inside=api.vehicle?.shelter??(pos.y<0?1:clamp(rooms));
    },
    after(dt,t) {
      for(const system of systems)system.after?.(dt,t);
    },
    render(t) {
      for(const system of systems)system.render?.(t);
    },
    commands() {
      if(api.vehicle)return api.vehicle.commands();
      if(world.ride?.active||world.combat?.active)return NO_ACTIONS;
      for(const system of systems) {
        const options=system.commands();
        if(options?.length)return options;
      }
      return NO_ACTIONS;
    },
    trigger(action) {
      if(world.frozen||world.t-lastUse<INPUT_GAP)return false;
      const item=api.commands().find(option=>option.action===action);
      if(!item)return false;
      lastUse=world.t;
      item.invoke();
      return true;
    },
    reset() {
      api.talk=null;
      api.vehicle=null;
      lastUse=-Infinity;
      Object.assign(api.ambience,AMBIENCE);
      for(const system of systems)system.reset?.();
    }
  };
  const devices=fieldDevices(world,api);
  const systems=[apertures(world,api),railway(world,api),outlands(world,api),devices];
  return api;
}
