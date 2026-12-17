// Small projected pools keep the lamps legible without adding per-pixel
// lights to the landscape. One draw per platform includes the contact shade
// of the iron feet. All footprints are clipped to the edge of their deck.
import {BufferGeometry,Float32BufferAttribute,Mesh,ShaderMaterial} from 'three';
import {color} from './field.js';
import {LEVEL} from './railworks-roofs.js';

const vertexShader=`
  // footprint.xy is the position in an ellipse, z is signed strength.
  attribute vec3 footprint;
  varying vec3 vPool;
  void main(){
    vPool=footprint;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;
const fragmentShader=`
  uniform float uNight; // The sky's continuous day, sunset and moonlight mix.
  uniform vec4 uPlane;  // z marks the secondary water reflection pass.
  uniform vec3 uWarm;   // Colour of the opal glass at night.
  uniform vec3 uShade;  // Ironwork and leather in contact with the ground.
  varying vec3 vPool;
  void main(){
    float power=vPool.z;
    float falloff=max(0.,1.-dot(vPool.xy,vPool.xy));
    float strength=abs(power)*falloff*falloff;
    if(power>0.)strength*=.057+.943*uNight;
    if(uPlane.z>.5||strength<.003)discard;
    gl_FragColor=vec4(power>0.?uWarm:uShade,strength);
    #include <colorspace_fragment>
  }
`;

export function platformLight({world,root},lights,shades){
  const positions=[],weights=[],indices=[];
  function footprint([x,z,rx,rz,weight]) {
    const far=z>-60,post=x<.43;
    const lowX=post?-13.238:x>500?511.782:1.153;
    const highX=post?.32:x>500?583.816:31.756;
    const lowZ=far?-56.181:-69.947,highZ=far?-51.968:-65.711;
    const height=LEVEL+(post?.019:.012);
    const first=positions.length/3;
    for(const [a,b] of [[-1,-1],[-1,1],[1,1],[1,-1]]) {
      const px=Math.max(lowX,Math.min(highX,x+a*rx));
      const pz=Math.max(lowZ,Math.min(highZ,z+b*rz));
      positions.push(px,height,pz);
      weights.push((px-x)/rx,(pz-z)/rz,weight);
    }
    indices.push(first,first+1,first+2,first,first+2,first+3);
  }
  lights.forEach(footprint);
  shades.forEach(footprint);
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('footprint',new Float32BufferAttribute(weights,3));
  geometry.setIndex(indices);
  const {uNight,uPlane}=world.lights.state;
  const material=new ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false,
    uniforms:{uNight,uPlane,uWarm:{value:color('worklight')},uShade:{value:color('hair').multiplyScalar(.24)}}});
  const mesh=new Mesh(geometry,material);
  mesh.name=root.name+' · light on the paving';
  root.add(mesh);
}
