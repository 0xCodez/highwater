import {Group} from 'three';
import {postDesk,postHull} from './forum-post.js';
import {escapement} from './forum-clock.js';
import {winterGarden} from './forum-garden.js';
import {shelter} from './forum-shelter.js';
export const BASE=12.617;

// Shorten just the six-o'clock spoke. Its original finial hung 2.05 m from
// the pavement, directly in the arrival eye line and the path of riders.
// Adjust the bank before upload so contact and shadow use the same silhouette.
export function forumRow(row){
  if(row.key!=='Meridian')return;
  for(const {position} of row.levels){
    for(let i=0;i<position.length;i+=3) {
      if(position[i+1]<2.63&&Math.abs(position[i+2])<.52&&Math.abs(position[i])<.27)
        position[i+1]+=3.24;
    }
  }
}

export function forum(world) {
  const quay=new Group();
  quay.name='Meridian · concourse and post office';
  quay.position.y=BASE;
  world.scene.add(quay);
  postHull(world.scenery,BASE);
  const planting=winterGarden(world,quay,BASE);
  const roofs=shelter(world,quay,BASE);
  let runClock,office;
  return {
    step(dt,t) {
      const {x,y,z}=world.camera.position;
      const dx=x-614;
      const r2=dx*dx+z*z;
      quay.visible=y>-3&&r2<160*160;
      if(!quay.visible)return;
      planting();roofs();
      runClock??=escapement(world,quay);
      runClock(t,r2<81*81);
      if(r2<91*91)office??=postDesk(world,quay);
      if(office)office.visible=r2<91*91;
    }
  };
}
