import {Group,MeshBasicMaterial,Vector3} from 'three';
import {mountModel} from './horse-model.js';
import {packHorse} from './horse-cache.js';
import {velvet} from './horse-coat.js';

// The same model builder runs inside a short-lived worker. No WebGL,
// canvas, sound, camera rig, DOM, depots or terrain assets are needed.
export function buildHorse(small) {
  const basis={small,scene:new Group(),lights:{state:{},opaque:new MeshBasicMaterial()},
    scenery:{slots:['Leather','Metal','Brass'],contact:null},actor:{pos:new Vector3()}};
  const {root}=mountModel(basis);
  return packHorse(root,velvet().image.data);
}

export function bakeMallow({small}) {
  const started=performance.now();
  const {data,transfer}=buildHorse(small);
  const elapsed=performance.now()-started;
  const bytes=transfer.reduce((size,buffer)=>size+buffer.byteLength,0);
  self.postMessage({data,elapsed,bytes},transfer);
}
