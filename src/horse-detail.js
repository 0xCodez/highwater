import {clamp} from './field.js';
import {BONES,SIDES} from './horse-skin.js';
import {prepared} from './horse-cache.js';
import {groom} from './horse-mane.js';
import {pelt} from './horse-pelt.js';
import {eyes} from './horse-eye.js';
import {ears} from './horse-ears.js';
import {muzzle} from './horse-muzzle.js';
import {temple} from './horse-craft.js';
import {bridle} from './horse-bridle.js';
import {shoes} from './horse-hoof.js';
const sin=Math.sin;

function head(world,bones,skin) {
  const skull=bones[BONES.skull];
  const sideAt=prepared()?null:temple(skin.geometry);
  const gaze=eyes(world,skull,sideAt);
  const breath=muzzle(world,skull,sideAt);
  bridle(world,skull,sideAt);
  const pair=ears(world,skull);
  return (t,pose)=>{
    gaze(t,pose);breath(t,pose);
    for(let i=0;i<2;i++) {
      const flick=sin(Math.PI*clamp(((t+2.736*i)%5.32)/.821))**2;
      const side=SIDES[i];
      pair[i].rotation.set(side*(.141+.152*flick),-side*(.293+.912*flick+.092*sin(t*2.86+i))-.23*pose.turn,
        .061+.151*pose.active+.057*sin(t*1.74+i)+.218*flick,'YZX');
    }
  };
}

export function markings(world,parent,skin,bones) {
  shoes(world,bones);
  const react=head(world,bones,skin);
  const flow=groom(world,parent,skin);
  pelt(world,parent,skin);
  return (t,pose,dt)=>{
    react(t,pose);
    flow(t,pose,dt);
  };
}
