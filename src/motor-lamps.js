// One small light footprint for the occupied van, in the chassis frame.
// Trace a fan from each fitting, clipping its length against real hulls.
// Survey the road under each fan so the light also follows the hill road.
import {AdditiveBlending,BufferAttribute,BufferGeometry,DoubleSide,DynamicDrawUsage,
  Mesh,ShaderMaterial,Vector3} from 'three';
import {color} from './field.js';

const BEAM={rays:9,rows:7,length:9.34,spread:.414,tilt:.036,x:2.144,y:.776,z:.667,
  lift:.021,active:.072,survey:.042,still:.28};

function footprint(night) {
  const {rays,rows}=BEAM;
  const count=rays*rows*2;
  const position=new BufferAttribute(new Float32Array(count*3),3).setUsage(DynamicDrawUsage);
  const falloff=new BufferAttribute(new Float32Array(count*3),3).setUsage(DynamicDrawUsage);
  const elements=[];
  for(let side=0;side<2;side++)for(let i=0;i<rays-1;i++)for(let j=0;j<rows-1;j++){
    const a=(side*rays+i)*rows+j,b=a+rows;
    elements.push(a,b,b+1,a,b+1,a+1);
  }
  const shape=new BufferGeometry();
  shape.setAttribute('position',position);shape.setAttribute('falloff',falloff);
  shape.setIndex(elements);
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,side:DoubleSide,forceSinglePass:true,blending:AdditiveBlending,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    uniforms:{uNight:night,uLamp:{value:color('noon')}},
    vertexShader:`
      attribute vec3 falloff; // forward distance, fan coordinate and clear ground
      varying vec3 vFan;
      void main(){
        vFan=falloff;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      uniform float uNight; // 0 noon, 0.5 sunset, 1 night
      uniform vec3 uLamp;   // warm tungsten, linear
      varying vec3 vFan;
      void main(){
        float spread=max(0.,1.-vFan.y*vFan.y);
        float beam=spread*spread*smoothstep(.31,1.82,vFan.x)*(1.-smoothstep(3.12,9.1,vFan.x));
        float gain=smoothstep(.07,.97,uNight)*vFan.z;
        gl_FragColor=vec4(uLamp,.21*beam*gain);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const mesh=new Mesh(shape,material);
  mesh.name='Alder · dipped beams';
  mesh.renderOrder=-2;mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;
  return mesh;
}
export function headlamps(world) {
  const {contact}=world.scenery,night=world.lights.state.uNight;
  const origin=new Vector3(),axis=new Vector3(),point=new Vector3();
  const {rays,rows,length,spread,tilt,x,y,z}=BEAM;
  let mesh,previous,stamp=-Infinity;
  return function illuminate(v,t) {
    if(!v||night.value<BEAM.active) {
      if(mesh)mesh.visible=false;
      previous=null;
      return;
    }
    if(!mesh){
      mesh=footprint(night);
      world.scene.add(mesh);
    }
    mesh.visible=true;
    mesh.matrix.copy(v.matrix);mesh.matrixWorldNeedsUpdate=true;
    if(v===previous&&t-stamp<(Math.abs(v.speed)>.02?BEAM.survey:BEAM.still))return;
    previous=v;stamp=t;
    const {position,falloff}=mesh.geometry.attributes;
    point.set(x+length*.5,0,0).applyMatrix4(v.matrix);
    contact.focus(point.x,point.z);
    let index=0;
    for(const side of [-1,1]){
      origin.set(x,y,side*z).applyMatrix4(v.matrix);
      for(let i=0;i<rays;i++){
        const lane=2*i/(rays-1)-1,slope=lane*spread;
        axis.set(1,-tilt,slope);
        const scale=axis.length();
        axis.transformDirection(v.matrix);
        const hit=contact.cast(origin,axis,length*scale);
        const reach=hit?Math.max(0,hit.length/scale-.094):length;
        for(let j=0;j<rows;j++){
          const along=reach*j/(rows-1);
          const width=side*z+slope*along;
          point.set(x+along,0,width).applyMatrix4(v.matrix);
          const ground=contact.down(point.x,point.z,point.y,.453,.697);
          const valid=ground&&ground.normal.y>.761;
          if(valid)point.y=ground.position.y+BEAM.lift;
          point.applyMatrix4(v.contact.inverse);
          position.setXYZ(index,point.x,point.y,point.z);
          falloff.setXYZ(index,along,lane,valid&&j<rows-1?1:0);
          index++;
        }
      }
    }
    position.needsUpdate=true;falloff.needsUpdate=true;
  };
}
