import {Group,Mesh,MeshStandardMaterial,Vector3} from 'three';
import {Press} from './combat-cast.js';
import {reflectMetal} from './combat-metal.js';
import {TAU,color,clamp} from './field.js';
import {trials} from './combat-profile.js';

// Each first clear stamps one 47 mm enamel pin onto the pack. Replays can
// improve times but cannot stack medals. The matching mark in Stories uses
// the same location ID as the persistent victory record.
const STAMPS={
  Feather:{finish:'ocean',x:.028,y:1.349},
  Crown:{finish:'signal',x:-.028,y:1.349},
  Iris:{finish:'lilac',x:.028,y:1.298},
  Sun:{finish:'inlet',x:-.028,y:1.298}
};
const radius=.0235;
const point=(x,y,z=.147)=>new Vector3(x,y,z);
const radial=(angle,r)=>point(Math.cos(angle)*r,Math.sin(angle)*r);

function ornament(name) {
  const frame=new Press();
  const inlay=STAMPS[name];
  const stroke=(a,b,size=.042)=>frame.pipe('glint',a,b,size,size,6);
  frame.pipe('pupil',point(0,0,-.042),point(0,0,.033),1,.98,28);
  frame.pipe('bronze',point(0,0,.033),point(0,0,.087),1,.946,28);
  frame.pipe(inlay.finish,point(0,0,.087),point(0,0,.116),.868,.857,28);
  frame.ring('inlay',0,0,.091,.898,.069,null,28);
  frame.ring('brass',0,0,.112,.771,.019,null,22);
  if(name==='Feather') {
    stroke(point(-.372,-.518),point(.321,.504),.053);
    for(let n=0;n<4;n++) {
      const x=n*.119-.24,y=n*.167-.329;
      stroke(point(x,y),point(x-.069,y+.305));
      stroke(point(x,y),point(x+.28,y+.093));
    }
  } else if(name==='Crown') {
    const outline=[[-.513,.3],[-.319,-.289],[.319,-.289],[.513,.3],[.214,.052],[0,.461],[-.214,.052],[-.513,.3]];
    for(let j=1;j<outline.length;j++)stroke(point(...outline[j-1]),point(...outline[j]),.055);
    stroke(point(-.28,-.449),point(.28,-.449));
  } else if(name==='Iris') {
    for(let j=0;j<6;j++) {
      const angle=TAU*j/6;
      const top=radial(angle,.645),left=radial(angle-.395,.334),right=radial(angle+.395,.334);
      for(const edge of [left,right]){stroke(edge,top);stroke(edge,point(0,0))}
    }
  } else {
    for(let j=0;j<12;j++)stroke(radial(TAU*j/12,.32),radial(TAU*j/12,j%2?.49:.648));
    frame.bead('pollen',0,0,.129,.242,.242,.068,10);
    frame.ring('glint',0,0,.153,.26,.046,null,12);
  }
  return frame.finish();
}

// Fit the pin backs to the folded outer flap in the pack's metre bind space.
// The flap and these mounts use the same rigid thoracic joint. The labels stay
// attached under the saddle lean, the running cycle and procedural arm poses.
function fit(pin,x,y) {
  const edge=1.263+.017*Math.abs(Math.sin(x/.27*Math.PI));
  const v=clamp((y-edge)/(1.444-edge));
  const depth=.302-.017*v-.079*v**5+.002*Math.sin(18*(.5-x/.27)+3*v);
  const slope=(.017+.395*v**4)/(1.444-edge);
  pin.position.set(x,y,-depth-.0025);
  pin.rotation.set(Math.atan(slope),Math.PI,0,'XYZ');
  pin.scale.setScalar(radius);
}
export function insignia(world,victories) {
  const model=world.cast.lead.model;
  const bone=model.getObjectByName('spine_03');
  let skin;
  model.traverse(node=>{if(!skin&&node.isSkinnedMesh&&node.skeleton.bones.includes(bone))skin=node});
  const holder=new Group(),pins=new Map();
  holder.name='Trial seals';
  const slot=skin.skeleton.bones.indexOf(bone);
  holder.applyMatrix4(skin.skeleton.boneInverses[slot].clone().multiply(skin.bindMatrix));
  bone.add(holder);
  const enamel=reflectMetal(new MeshStandardMaterial({vertexColors:true,metalness:.482,
    roughness:.222,emissive:color('bronze'),emissiveIntensity:.085}),world);
  function mount(site) {
    if(pins.has(site.id))return;
    const pin=new Mesh(ornament(site.seal),enamel);
    const {x,y}=STAMPS[site.seal];
    pin.name=site.seal+' pin';pin.receiveShadow=true;
    fit(pin,x,y);
    holder.add(pin);
    pins.set(site.id,pin);
  }
  for(const site of trials)if(victories.includes(site.id))mount(site);
  return {mount};
}
