import {createStage,run,frozenTime} from './runtime/stage.js';
import {Vector3} from 'three';
import {arrival,palette,readData,frame,range,DEG,clamp,smooth,ease} from './field.js';
import {notebook} from './life-menu.js';
import {livelihood} from './life.js';
import {neighbourhoodWatch} from './watch.js';
import {understory} from './botany-life.js';
import {village} from './village.js';
import {architecture} from './architecture.js';
import {forum} from './forum.js';
import {stacks} from './stacks.js';
import {dining} from './dining.js';
import {hoist} from './hoist.js';
import {crossings} from './crossings.js';
import {railworks} from './railworks.js';
import {atelier} from './atelier.js';
import {machinehall} from './machinehall.js';
import {gym} from './gym.js';
import {broadcast} from './broadcast.js';
import {salute} from './salute.js';
import {cavalcade} from './cavalcade.js';
import {beacon} from './beacon.js';
import {Scenery} from './scenery.js';
import {troupe} from './actors.js';
import {lightScene} from './sunlight.js';
import {waterMotion} from './stroke.js';
import {Traveller} from './traveller.js';
import {controls} from './controls.js';
import {interfaceLayer} from './hud.js';
import {quality,qualityName} from './quality.js';
import {weaponWheel} from './wheel.js';
import {reflection} from './reflection.js';
import {score} from './sound.js';
import {neighbourhood} from './neighbours.js';
import {encounters} from './combat.js';
import {armoury} from './kit.js';
import {riding,prepareMallow} from './horse.js';
import {mechanisms} from './events.js';
import {memory,save,markPlace,observe} from './save.js';
import {notice,placeName} from './ui.js';

const TIME={cap:.127,step:.019,autosave:6.4,names:.273,speech:6.3,late:9};
const compact=()=>navigator.deviceMemory<=4||navigator.maxTouchPoints>0&&Math.min(screen.width,screen.height)<1090;

export async function enter(app,id,options,report) {
  const frozen=frozenTime()!==null;
  const small=compact();
  const mallow=prepareMallow(small);
  const stage=createStage({fov:50,near:.045,far:2750,background:palette.smoked});
  const {renderer,scene,camera}=stage;
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-label','Highwater');
  app.canvas.replaceChildren(canvas);
  const tuning=quality(stage,small,frozen);
  const manifest=await readData('./world/manifest.json');
  const spot=options.at??options.resume?.at??arrival(app.data,id);
  const actors=troupe(scene,app.data,small,value=>report('characters',value));
  const lighting=lightScene(stage,manifest,app.data,small);
  // Start fetching the nearest banks while the material atlas decodes.
  const courtyard=spot[0]<270?['west','works','grove']:spot[1]>190?['east','games','grove']:['east','inside','meridian'];
  const deferred=courtyard.map(name=>{
    const link=document.createElement('link');
    link.rel='preload';link.as='fetch';link.crossOrigin='anonymous';
    link.href='./world/'+name+'.bank';document.head.append(link);
    return link;
  });
  const lights=await lighting;
  report('materials',1);
  const scenery=new Scenery(scene,lights,manifest);
  const environment=scenery.prepare(spot,value=>report('environment',value),frozen||import.meta.env.MODE==='studio-qa');
  const [cast]=await Promise.all([actors,environment,mallow]);
  deferred.forEach(link=>link.remove());
  const actor=new Traveller(scenery.contact);
  const places=app.data.landmarks.map((_,i)=>arrival(app.data,i+1));
  let paused=true,request=0,previous=null,t=0,snap=true,lastSave=0,lastCheck=0;
  let lost=false;
  const world={app,stage,renderer,scene,camera,scenery,actor,cast,lights,tuning,small,frozen,
    point:id,lighting:0,t:0,begin:0,guide:null,clean:frozen,speech:null,goal:null,nearest:null,
    pause(value) {
      if(frozen)return;
      paused=value;
      if(paused) {
        cancelAnimationFrame(request);request=0;
        world.wheel.dismiss(false);world.keys.clear();world.store();
        app.audio?.pause(true);
      } else {
        previous=null;
        app.audio?.pause(false);
        world.redraw();tuning.cool();
        if(!request&&!lost)request=requestAnimationFrame(draw);
      }
    },
    destination(point,opts={}) { return opts.at??opts.resume?.at??places[point-1] },
    resize(){tuning.size()},
    redraw(){world.hud.redraw()},
    warp(point,opts={}) {
      // The civic clock and the stone arch are both above the ordinary walking horizon.
      const initialPitch=point===7?.6:point===29?28:point===10?6.2:point===50?(small&&innerWidth<innerHeight?17:12):undefined;
      const portrait=small&&innerWidth<innerHeight;
      // The grandstand wall leaves too little depth behind the player on a tall display.
      const opening=point===51?{pitch:4,firstPerson:true}:
        portrait&&point===49?{at:[591.53,-124.04,-61,12.651],pitch:3}:{pitch:initialPitch};
      const prior=opts.resume??(opts.at||opts.pitch!=null||opts.firstPerson!=null?opts:{...opening,...opts});
      world.swim?.reset();
      world.events.reset();world.ride.reset(opts.stable);world.combat?.reset();
      world.keys.clear();
      world.point=app.activePlace=point;
      actor.arrive(prior.at??places[point-1],opts.resume?{...prior,safeAt:places[point-1]}:prior);
      if(actor.wasRescued)notice('Moved to a safe spot nearby');
      world.cavalcade?.reset();world.beacon?.reset();world.salute?.reset();app.audio?.resetShow();
      world.town?.reset();world.watch?.reset();
      world.lighting=clamp(Math.trunc(prior.lighting??memory.lights),0,2);
      world.begin=t;world.speech=null;world.goal=opts.goal;
      world.guide=opts.marker??prior.guide??null;
      world.life.post.warp(opts);
      world.nearest=null;
      world.clean=frozen;
      snap=true;lastCheck=t;tuning.cool();
      if(!frozen) {
        markPlace(point);world.redraw();world.store();
        const task=app.data.journal.find(entry=>entry.id===opts.goal);
        if(task)world.say(task.name,(task.line+' '+task.detail),8.2);
      }
    },
    position() {
      return {at:[actor.pos.x,actor.pos.z,actor.direction/DEG,actor.pos.y],point:world.point,
        pitch:actor.pitch/DEG,firstPerson:actor.first,lighting:world.lighting,guide:world.guide};
    },
    store() {
      if(!frozen&&actor.grounded&&!world.events.vehicle&&!world.events.locked&&!world.combat?.active) {
        world.life.post.saveJob();
        memory.current=world.position();memory.lights=world.lighting;save();lastSave=t;
      }
    },
    bookmark() {
      if(world.events.vehicle||world.events.locked||world.combat?.active||!actor.grounded)return notice('Stand on solid ground to save a bookmark');
      memory.bookmark=world.position();
      notice(save()?'Bookmarked  ·  L':'Browser storage unavailable');
    },
    say(name,line,duration=TIME.speech) {world.speech={name,line,end:t+duration}},
    record(key) {
      if(key===world.goal)world.goal=null;
      if(frozen)return;
      const task=app.data.journal.find(n=>n.id===key);
      if(!task)return;
      if(world.speech?.name===task.name&&world.speech.line===task.line+' '+task.detail)world.speech=null;
      if(!observe(key))return;
      world.life.discovery(task.name);

    },
    mark(goal) {world.guide=goal;world.store()},
    next() {
      const task=app.data.journal.find(n=>!memory.journal.includes(n.id));
      if(!task)return app.map(world.point,true);
      const [x,z]=task.at??places[task.index];
      world.mark({x,z,name:task.name,id:task.index+1});
      world.say(task.name,(task.line+' '+task.detail));
    },
    actions() {
      const offer=(commands,handler)=>commands.map(item=>({...item,handle:()=>handler(item.action)}));
      const aboard=(name)=>[{key:'E',name,action:'horse',handle:()=>world.act('horse')}];
      if(world.ride.active)return world.ride.mounted?aboard('Dismount'):[];
      const events=offer(world.events.commands(),key=>world.events.trigger(key));
      if(world.events.vehicle||world.events.locked)return events;
      if(world.watch?.active)return offer(world.watch.commands(),key=>world.watch.trigger(key));
      const trials=offer(world.combat?.commands()??[],key=>world.combat.trigger(key));
      if(world.combat?.active)return trials;
      const jobs=offer(world.life.commands(),key=>world.life.trigger(key));
      const talk=offer(world.town?.commands()??[],key=>world.town.trigger(key));
      const ordered=world.goal?[...events,...trials,...talk,...jobs]:
        world.speech||talk.some(item=>item.key==='X')?[...trials,...events,...talk,...jobs]:
        [...trials,...events,...jobs,...talk];
      const choices=ordered.filter((choice,i)=>ordered.findIndex(next=>next.key===choice.key)===i);
      if(world.ride.near()) {
        const mount=aboard('Mount Mallow')[0];
        if(!choices.some(item=>item.key==='E'))choices.unshift(mount);
        else if(!choices.some(item=>item.key==='X'))choices.push({...mount,key:'X'});
      }
      return choices;
    },
    act(key) {
      if(frozen||app.mode!=='play')return;
      switch(key) {
        case 'pause':app.modal('pause');break;
        case 'help':app.modal('help');break;
        case 'map':app.map(world.point);break;
        case 'stories':app.map(world.point,'stories');break;
        case 'journal':app.map(world.point,true);break;
        case 'sound':app.sound();break;
        case 'hud':world.clean=!world.clean;break;
        case 'auto':if(world.combat?.active||world.watch?.active)world.combat.dodge();else world.keys.input.auto=!world.keys.input.auto;break;
        case 'horse':
          if(world.ride.active)world.ride.call();
          else if(world.watch?.active)notice('Lose the watch before calling Mallow');
          else if(world.city?.inside||world.village?.inside||actor.swimming)notice('Call Mallow outside on dry ground');
          else if(!world.combat?.active)world.ride.call();
          break;
        case 'aim':world.keys.toggleAim();break;
        case 'attack':if(!world.ride.active&&!world.events.vehicle&&!world.events.locked)world.combat?.attack();break;
        case 'dodge':if(world.combat?.active||world.watch?.active)world.combat.dodge();break;
        case 'use':case 'extra':
          if(world.combat?.active)world.combat.trigger(key);
          else world.actions().find(item=>item.key===(key==='use'?'E':'X'))?.handle();
          break;
        case 'next':world.next();break;
        case 'bag':world.life.open?.();break;
        case 'guide':world.guide?world.mark(null):world.life.post.current?world.life.post.track():world.next();break;
        case 'music':memory.music=!memory.music;save();app.audio?.set(memory.sound,memory.music);
          notice(memory.music?'Music on':'Music off');break;
        case 'sun':world.lighting=(world.lighting+1)%3;world.store();
          notice(['Day','Sunset','Moonlight'][world.lighting]);break;
        case 'quality':memory.quality=(memory.quality+1)%3;save();world.resize();notice(qualityName());break;
        case 'speed':memory.run=!memory.run;save();world.redraw();break;
        case 'save':world.bookmark();break;
        case 'load':if(memory.bookmark)app.start(memory.bookmark.point,{resume:memory.bookmark});else notice('Press B to set a bookmark first');break;
        case 'village':world.warp(1);break;
        case 'reset':world.warp(world.point);break;
        case 'view':actor.view(!actor.first);break;
        case 'portrait':if(!world.events.vehicle&&!world.ride.active)actor.portrait();break;
        case 'jump':if(!world.events.locked&&!world.events.vehicle&&(!world.ride.active||world.ride.mounted))actor.jump();break;
        default:world.events.trigger(key);
      }
    },
    snap(){snap=true}
  };

  function where() {
    scenery.approach(actor.pos,t,!!world.events.vehicle);
    if(world.events.vehicle||world.events.locked)return;
    let winner=0,best=Infinity;
    const pos=actor.pos;
    for(let i=0;i<places.length;++i) {
      const [x,z,,y]=places[i];
      const height=Math.abs(pos.y-y);
      const d=range(pos,x,z)+height*1.92;
      if(d<best){winner=i+1;best=d}
    }
    // The canteen and workshop share a roof. The workshop pin is closer
    // to the food counter than the dining-room entrance is.
    if(Math.abs(pos.y-12.711)<1.9&&pos.z>59.59&&pos.z<72.01&&pos.x>625.4&&pos.x<639.48)
      winner=pos.x>636.27&&pos.z>62.04&&pos.z<68.28?45:44;
    if(best<6.57)markPlace(winner);
    if(best<26&&world.point!==winner)world.point=app.activePlace=winner;
    const goal=world.guide;
    if(goal&&!goal.job&&range(pos,goal.x,goal.z)<2.6&&Math.abs(pos.y-places[goal.id-1][3])<6.65) {
      world.guide=null;notice('Arrived   ·   '+goal.name);
    }
  }

  function prepare(time,dt) {
    t=world.t=time;
    const input=world.keys.read();
    if(world.speech&&t>=world.speech.end)world.speech=null;
    world.swim.before();
    const indoors=world.city.inside??world.village.inside;
    actor.roomLimit=indoors?.counter?2.24:indoors?2.88:Infinity;
    actor.steer(input,dt);
    world.salute.step(dt,t);
    world.events.step(dt,t);
    world.ride.update(dt,t,input);
    world.combat?.step(dt,t,input);
    world.wheel.badge.hidden=actor.swimming||world.ride.active||!!world.events.vehicle||world.events.locked;
    const steps=world.ride.active?0:Math.ceil(dt/TIME.step);
    for(let i=0;i<steps;i++)actor.walk(input,dt/steps,world.events.locked);
    const visible=actor.compose(camera,dt,snap,world.ride.active?world.ride:world.events.vehicle,world.combat?.aiming);
    world.ride.occlusion?.(camera,dt);
    const shelter=Math.max(world.events.inside,world.city?.shelter??0,world.village?.shelter??0);
    lights.adjust(actor,camera,t,world.lighting,shelter,snap);
    world.watch?.step(dt,t);
    world.nearest=cast.advance(actor,camera,t,dt,world.events.talk,scenery.contact,visible);
    if(world.ride.active)world.ride.pose();
    else world.combat?.pose(dt,t);
    world.town?.step(dt,t);
    world.cavalcade.step(dt,t);
    world.watch?.after(dt,t);
    world.events.after?.(dt,t);
    world.swim.after(dt,t);
    world.city.step(dt,t);
    world.village.step(dt,t);
    world.life.step(dt,t);
    world.understory.step(dt,t);
    world.forum.step(dt,t);
    world.stacks.step(dt,t);
    world.dining.step(dt,t);
    world.hoist.step(dt,t);
    world.crossings.step(dt,t);
    world.railworks.step(dt,t);
    world.atelier.step(dt,t);
    world.machinehall.step(dt,t);
    world.gym.step(dt,t);
    world.broadcast.step(dt,t);
    world.beacon.step(dt,t);
    scenery.show(camera,tuning.detail,tuning.shadows);
    if(!frozen) {
      if(t-lastCheck>TIME.names){where();lastCheck=t}
      if(t-lastSave>TIME.autosave)world.store();
      app.audio?.update(dt,t);
      actor.landed=0;
      world.hud.update(t);
      wallet.update(t);
    }
    snap=false;
  }
  function paint() {
    world.events.render?.(t);
    world.reflection.refresh(t);
    renderer.render(scene,camera);
    window.__frameReady=true;
  }
  function draw(now) {
    request=0;
    if(paused||lost||document.hidden)return;
    const elapsed=previous==null?0:now-previous;
    previous=now;
    const dt=clamp(elapsed*.001,0,TIME.cap)*(world.wheel.active?.115:1);
    tuning.frame(elapsed);
    prepare(t+dt,dt);
    paint();
    if(!paused)request=requestAnimationFrame(draw);
  }
  world.keys=controls(world,canvas);
  world.hud=interfaceLayer(world);
  world.events=mechanisms(world);
  world.salute=salute(world);
  world.cavalcade=cavalcade(world);
  world.wheel=weaponWheel(world);
  world.inventory=armoury();
  world.ride=riding(world,world.inventory);
  world.combat=encounters(world);
  world.town=neighbourhood(world);
  world.city=architecture(world);
  world.village=village(world);
  world.life=livelihood(world);
  world.watch=neighbourhoodWatch(world);
  const wallet=notebook(world,world.life);
  world.life.open=wallet.open;
  world.swim=waterMotion(world);
  world.understory=understory(world);
  world.beacon=beacon(world);
  world.broadcast=broadcast(world);
  world.machinehall=machinehall(world);
  world.gym=gym(world);
  world.forum=forum(world);
  world.stacks=stacks(world);
  world.dining=dining(world);
  world.hoist=hoist(world);
  world.crossings=crossings(world);
  world.railworks=railworks(world);
  world.atelier=atelier(world);
  world.reflection=reflection(world);
  app.audio=score(world);
  world.warp(id,options);
  if(frozen) {
    app.hud.style.visibility='hidden';
    run({duration:120,update:seconds=>prepare(seconds,0),render:paint});
    return world;
  }
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();world.store();lost=true;
    notice('Recovering graphics. Your place is saved.',6500);
  });
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;previous=null;tuning.size();if(!paused&&!request)request=requestAnimationFrame(draw)});
  window.addEventListener('resize',()=>world.resize());
  window.addEventListener('pagehide',()=>world.store());
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) {
      world.store();world.keys.clear();app.audio?.pause(true);
      cancelAnimationFrame(request);request=0;
    } else if(!paused)world.pause(false);
  });
  await frame();
  prepare(0,0);
  await frame();
  paint();
  await frame();
  return world;
}
