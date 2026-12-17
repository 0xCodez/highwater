// Dressing floor and television theatre. The original masonry, podium,
// platform and stairs stay in the bank, including their playable surfaces.
import {Box3,Frustum,Matrix4,Plane,Vector3} from 'three';
import {BASE,CENTRE,HALL,WARD,room} from './atelier-craft.js';
import {contacts} from './atelier-layout.js';
import {printRoom} from './atelier-print.js';
import {surface} from './atelier-light.js';
import {theatre} from './atelier-hall.js';
import {wardrobe} from './atelier-wardrobe.js';

const replaced=new Set([
  'GalleryWritingDesk','GalleryDeskLight','GalleryVideoCamera','GalleryLectureTrim','GalleryCeilingTablet',
  'GalleryFittingTrim','GalleryConstellation','GalleryDressingTable','GalleryDressRail',
  'GalleryDress0','GalleryDress1','GalleryDress2','GalleryDress3','GalleryDress4','GalleryDress5'
]);
export function atelierRow(row) {
  return !replaced.has(row.key);
}

// Both rooms have a single entrance. Through the dressing room's far door
// the neighbouring chamber is visible, even before the actor crosses it.
const left=CENTRE-7.55,right=CENTRE+7.55;
const portal=new Box3(new Vector3(CENTRE-1.92,BASE,HALL-.19),
  new Vector3(CENTRE+1.92,BASE+3.86,HALL+.39));
// The near jamb of the stage passage ends at Z 73.512. A wide box here
// would submit an entire wardrobe when looking back down the passage.
const passage=new Box3(new Vector3(CENTRE+.984,BASE,73.614),
  new Vector3(CENTRE+1.037,BASE+4.38,76.577));
const area=pos=>pos.x>left&&pos.x<right&&pos.y>BASE-.18&&pos.y<BASE+6.78&&pos.z>68.14&&pos.z<102.01;
const inTheatre=pos=>pos.z>HALL-.27;
const centre=portal.getCenter(new Vector3());
const jamb=passage.getCenter(new Vector3());
const edges=[[-1,0],[1,0],[1,1],[-1,1]];
const hallOpening=edges.map(([x,y])=>new Vector3(CENTRE+x*1.93,BASE+y*3.92,centre.z));
const stageOpening=edges.map(([z,y])=>new Vector3(jamb.x,BASE+y*4.41,jamb.z+z*1.586));

export function atelier(world) {
  const {camera,actor,scenery}=world;
  const frustum=new Frustum(),projection=new Matrix4();
  const planes=edges.map(()=>new Plane());
  let plate=null,stage=null,dressing=null;
  contacts(scenery);
  function buildRoom(z,title,build) {
    plate??=printRoom(world.small);
    const batch=room(world,z,surface(world,z,plate),title);
    return {root:batch.root,job:build(batch,world),select:batch.select};
  }
  // On foot there are several seconds between the stage and the turn.
  // Amortise geometry construction over those frames. A direct warp or a
  // restored save completes visible batches synchronously before painting.
  function advance(batch,full) {
    if(!batch.job)return;
    do {
      const result=batch.job.next();
      if(result.done){batch.job=null;batch.update=result.value;break}
    } while(full);
  }
  function step(dt,t) {
    const eye=camera.position;
    const nearby=area(eye)||area(actor.pos);
    if(nearby)frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const passageOnly=eye.z<76.82&&eye.x>CENTRE+1.241;
    // The side opening is on the right when walking *towards* the turn.
    // Looking back at the main stage, the same view is behind the near jamb.
    const forward=camera.matrixWorld.elements;
    const showingDoor=forward[8]>.021||forward[10]<-.11;
    const inside=nearby&&(!passageOnly||showingDoor&&frustum.intersectsBox(passage));
    const through=inside&&frustum.intersectsBox(portal);
    const theatreVisible=inside&&(inTheatre(eye)||through&&!passageOnly);
    const dressingVisible=inside&&(!inTheatre(eye)||through);
    let opening=null;
    const sideView=inside&&passageOnly;
    if(sideView||through&&Math.abs(eye.z-centre.z)>.67) {
      const corners=sideView?stageOpening:hallOpening;
      const target=sideView?jamb:centre;
      for(let i=0;i<4;i++){
        const plane=planes[i].setFromCoplanarPoints(eye,corners[i],corners[(i+1)%4]);
        if(plane.distanceToPoint(target)<0)plane.negate();
      }
      opening=planes;
    }
    const approach=!world.frozen&&actor.pos.z>63.32&&actor.pos.z<76.88&&
      actor.pos.x>CENTRE+.74&&actor.pos.x<CENTRE+5.57&&actor.pos.y>BASE-1.17&&actor.pos.y<BASE+2.12;
    if(dressingVisible||approach)dressing??=buildRoom(WARD,'Dressing floor',wardrobe);
    if(theatreVisible||approach&&!dressing?.job)stage??=buildRoom(HALL,'Briefing theatre',theatre);
    if(dressing) {
      dressing.root.visible=dressingVisible;
      if(dressingVisible||approach)advance(dressing,dressingVisible);
    }
    if(stage) {
      stage.root.visible=theatreVisible;
      if(theatreVisible||approach)advance(stage,theatreVisible);
    }
    if(theatreVisible) {
      stage.update(t);
      stage.select(eye,frustum,inTheatre(eye)?null:opening);
    }
    if(dressingVisible) {
      dressing.update(t);
      dressing.select(eye,frustum,sideView||inTheatre(eye)?opening:null);
    }
  }
  return {step};
}
