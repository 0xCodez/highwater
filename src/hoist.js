import {Group} from 'three';
import {launchRing} from './hoist-ring.js';
import {windingRoom} from './hoist-engine.js';
import {carriage} from './hoist-car.js';
import {stationPlates} from './hoist-plates.js';
import {landings} from './hoist-portal.js';
import {cutDisplay} from './event-workshop.js';

// The inner rails used to pass through the moving disc. Set their contact
// faces just behind the 879 mm lining. Leave the sleeve, rotation and all
// authored placements (including the taller service shaft) intact.
const LINER_CLEARANCE=.884;
const TOWER_RANGE=67,CABIN_RANGE=58;
export function hoistRow(row) {
  if(row.key==='SilkShaft')for(const {position} of row.levels) {
    for(let i=0;i<position.length;i+=3) {
      const radius=Math.hypot(position[i],position[i+2]);
      if(radius>0&&radius<LINER_CLEARANCE) {
        const scale=LINER_CLEARANCE/radius;
        position[i]*=scale;position[i+2]*=scale;
      }
    }
  }
  return true;
}

export function hoist(world) {
  const {localLine}=world.app.data;
  const {liftY,stations,upper}=localLine;
  // A later railway sign occupies the old up-arrow fascia. Remove just the
  // three lamps and their brass rim, keeping the steel lintel and collision.
  stations.forEach((x,index)=>{
    cutDisplay(world,index?'MeridianFittings':'MillFittings',(east,south,height)=>
      Math.abs(east-x)<2.11 && Math.abs(south-liftY-2.49)<.069 &&
      Math.abs(height-upper-3.857)<.387);
  });
  const cage=world.scene.getObjectByName('Lift · passenger cabin').parent;
  const ring=launchRing(world);
  let controls,plates;
  const lifts=stations.map((x,index)=>{
    const lower=localLine.lower[index],rise=upper-lower;
    const lift=world.scenery.moving.get('HWLift'+index)[0];
    const root=new Group();root.position.set(x,lower,liftY);
    root.name='Hoist · '+(index?'Meridian':'Lower Works');
    root.visible=false;world.scene.add(root);
    let station,drive;
    return eye=>{
      const dx=x-eye.x,dz=liftY-eye.z;
      root.visible=dx*dx+dz*dz<TOWER_RANGE**2&&eye.y>lower-42&&eye.y<upper+58;
      if(!root.visible)return;
      station??=landings(world,root,index,rise,plates??=stationPlates());
      drive??=windingRoom(world,root,index,rise);
      station(lift.source[13],eye);
      drive(lift.source[13],eye,Math.hypot(dx,dz));
    };
  });
  return {
    step() {
      const eye=world.camera.position;
      ring(eye);
      for(const lift of lifts)lift(eye);
      if(cage.visible) {
        const close=cage.position.distanceToSquared(eye)<CABIN_RANGE**2;
        if(close)controls??=carriage(world,cage);
        controls?.(close);
      }
    }
  };
}
