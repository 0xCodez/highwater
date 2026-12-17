import {BufferAttribute,BufferGeometry,DynamicDrawUsage,Matrix4,Mesh,MeshBasicMaterial,Vector3} from 'three';
import {color,smooth,TAU} from './field.js';

// A single soft, graded contact draw follows the torso and limbs. It also
// works on the mobile profile, where directional shadow maps are disabled.
const contact=[
  ['pelvis','neck_01',.398,.316],['neck_01','head',.243,.372],
  ...['l','r'].flatMap(side=>[
    ['thigh_'+side,'calf_'+side,.213,.266],['calf_'+side,'foot_'+side,.146,.217],
    ['foot_'+side,'ball_'+side,.132,.284],['upperarm_'+side,'lowerarm_'+side,.14,.185],
    ['lowerarm_'+side,'hand_'+side,.131,.224]
  ])
];
const arc=Array.from({length:16},(_,i)=>[Math.cos(i*TAU/16),Math.sin(i*TAU/16)]);
const centre=new Vector3(),direction=new Vector3(),side=new Vector3(),tip=new Vector3();
const inverse=new Matrix4();
export function pavement(model) {
  const geometry=new BufferGeometry(),tint=color('shadowRoot');
  const count=contact.length*(arc.length+1);
  const positions=new BufferAttribute(new Float32Array(count*3),3).setUsage(DynamicDrawUsage);
  const colours=new BufferAttribute(new Float32Array(count*4),4).setUsage(DynamicDrawUsage);
  const triangles=[];
  for(let i=0;i<count;i++)colours.setXYZW(i,tint.r,tint.g,tint.b,0);
  for(let i=0;i<count;i+=arc.length+1)for(let j=0;j<arc.length;j++)
    triangles.push(i,i+j+1,i+1+(j+1)%arc.length);
  geometry.setIndex(triangles);
  geometry.setAttribute('position',positions);geometry.setAttribute('color',colours);
  const shade=new Mesh(geometry,new MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  shade.name='Pavement shade';shade.visible=false;shade.frustumCulled=false;
  model.add(shade);
  // Once the person props themselves up, the animated feet and knees
  // leave the sleeping skeleton. Follow the skin through this transfer.
  const rising={};
  for(const [a,b] of contact)for(const name of [a,b])rising[name]??={
    bone:model.getObjectByName(name),at:new Vector3(),ground:0,radius:0,surface:null
  };
  function apply(fall) {
    inverse.copy(model.matrixWorld).invert();
    const fade=1-smooth(fall.up,.84,1);
    const mix=smooth(fall.up,.014,.28);
    let joints=fall.joints;
    if(mix>0) {
      const origin=fall.stand,normal=joints.pelvis.surface;
      for(const name in rising) {
        const part=rising[name],source=joints[name];
        const at=part.bone.getWorldPosition(part.at);
        const ground=origin.y-((at.x-origin.x)*normal.x+(at.z-origin.z)*normal.z)/normal.y;
        part.ground=source.ground+(ground-source.ground)*mix;
        part.surface=normal;part.radius=source.radius;
        at.lerp(source.at,1-mix);
      }
      joints=rising;
    }
    let n=0;
    for(const [a,b,width,alpha] of contact) {
      const start=joints[a],end=joints[b];
      const height=(start.at.y+end.at.y-start.radius-end.radius-start.ground-end.ground)*.5;
      const opacity=fade*(1-smooth(height,.02,.49))*alpha;
      if(opacity<.009||Math.abs(start.ground-end.ground)>.31)continue;
      const normal=start.surface;
      centre.lerpVectors(start.at,end.at,.5);centre.y=(start.ground+end.ground)*.5+.015;
      direction.subVectors(end.at,start.at).projectOnPlane(normal);
      const half=direction.length()*.5+width*.92;
      if(direction.lengthSq()<.0001)direction.set(1,0,0).projectOnPlane(normal);
      direction.normalize();side.crossVectors(normal,direction).normalize();
      tip.copy(centre).applyMatrix4(inverse);
      positions.setXYZ(n,tip.x,tip.y,tip.z);colours.setW(n,opacity);n++;
      for(const [x,z] of arc) {
        tip.copy(centre).addScaledVector(direction,x*half).addScaledVector(side,z*width).applyMatrix4(inverse);
        positions.setXYZ(n++,tip.x,tip.y,tip.z);
      }
    }
    shade.visible=!!n;
    geometry.setDrawRange(0,n/(arc.length+1)*arc.length*3);
    positions.needsUpdate=colours.needsUpdate=true;
  }
  return {apply,hide(){shade.visible=false}};
}
