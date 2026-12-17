import {BufferGeometry,BufferAttribute,DoubleSide,DynamicDrawUsage,Mesh,Points,ShaderMaterial} from 'three';
import {clamp,color,mix,mulberry32,smooth} from './field.js';

const TRAIL={spacing:.056,length:2.74,surface:.014,bow:1.924,prop:-2.777};
const COUNT=Math.ceil(TRAIL.length/TRAIL.spacing)+2;
const vertexShader=String.raw`
  // Ribbon coordinates are transverse distance, seconds since emission,
  // wash strength, and the kind of emission: prop, bow or waterline.
  attribute vec4 wake;
  varying vec4 vWake;
  varying vec2 vPoint;
  void main(){
    vWake=wake;
    vPoint=position.xz;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
  }
`;
const fragmentShader=String.raw`
  uniform sampler2D uNoise; // shared, seeded single-channel noise
  uniform vec3 uFoam;       // Highwater foam pigment in linear space
  uniform vec4 uPlane;      // omit the wash in the reflected view
  uniform float uNight;     // world lighting phase
  uniform float uClock;     // seconds, keeps local eddies alive
  varying vec4 vWake;
  varying vec2 vPoint;
  void main() {
    if(uPlane.z>.5)discard;
    vec2 drift=vec2(.015,-.011)*uClock;
    float coarse=texture(uNoise,vPoint*.033+drift).r;
    float fine=texture(uNoise,vPoint*.124-.7*drift).r;
    float lace=.66*coarse+.34*fine;
    float fade=vWake.z;
    float edge;
    vec3 foam=uFoam*(1.18-.62*uNight);
    if(vWake.w>1.5) {
      float x=vWake.x;
      float beam=1.005-.023*x*x-.128*max(0.,x-.29)*max(0.,x-.29);
      float offset=max(abs(vWake.y)-beam,-2.76-x)+.094*(coarse-.5);
      float rim=1.-smoothstep(.0,.173+.227*fade,abs(offset));
      float shadow=1.-smoothstep(.0,.781,offset);
      float froth=rim*(.087+fade*.596)*smoothstep(.284,.715,lace);
      float alpha=.28*shadow+froth;
      gl_FragColor=vec4(foam*froth/max(alpha,.001),alpha);
    } else {
      float age=vWake.y;
      float across=vWake.x+(lace-.5)*.53+.121*sin(dot(vPoint,vec2(2.57,3.83))+age);
      float band=1.-smoothstep(.08,1.,abs(across));
      float ridge=1.-smoothstep(.01,.31,abs(across-.36));
      float crest=.5+.5*cos(19.*across-age*4.+3.*coarse);
      float turbulence=band*(.27+smoothstep(.26,.832,lace))+.17*crest*band;
      edge=vWake.w>.5?turbulence*.39+ridge*(.26+.52*fine):turbulence;
      float strength=edge*fade*(1.-smoothstep(.03,2.74,age));
      gl_FragColor=vec4(foam*(.77+.29*fine),min(.793,strength));
    }
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// The bow throws spray outwards and down the sides. Each point has an
// individual launch phase, initial velocity and flight time under gravity.
const sprayVertex=`
  attribute vec4 droplet; // phase, lateral velocity, lift, droplet radius
  uniform float uClock;   // game time in seconds
  uniform float uSpeed;   // forward speed in m/s
  uniform float uPixels;  // physical framebuffer height
  varying float vOpacity;
  void main() {
    float strength=smoothstep(2.6,10.7,uSpeed);
    float lift=droplet.z*strength;
    float duration=max(.12,2.*lift/9.81);
    float phase=fract(uClock/duration+droplet.x);
    float age=phase*duration;
    vec3 point=position;
    point.x-=age*uSpeed*.83;
    point.z+=sign(point.z)*age*droplet.y*strength;
    point.y+=age*(lift-4.905*age);
    vec4 view=modelViewMatrix*vec4(point,1.);
    gl_Position=projectionMatrix*view;
    gl_PointSize=clamp(droplet.w*uPixels*projectionMatrix[1][1]/max(.048,-view.z),.7,6.2);
    vOpacity=strength*(1.-smoothstep(.49,1.,phase))*(.42+.24*droplet.x);
  }
`;
const sprayFragment=`
  uniform vec3 uFoam;   // linear water pigment
  uniform float uNight; // ambient dimming
  uniform vec4 uPlane;  // reflection pass flag
  varying float vOpacity;
  void main(){
    if(uPlane.z>.5)discard;
    float edge=1.-smoothstep(.14,.5,length(gl_PointCoord-.5));
    gl_FragColor=vec4(uFoam*(1.37-.69*uNight),edge*vOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
function spray(world,uniforms) {
  const count=world.small?202:448;
  const random=mulberry32(50516);
  const origins=new Float32Array(count*3),properties=new Float32Array(count*4);
  for(let j=0;j<count;j++){
    const x=1.27+.911*random();
    const shoulder=1.019-.54*(x-1.19)+random()*.163;
    origins.set([x,.022+random()*.074,(j%2?1:-1)*shoulder],j*3);
    properties.set([random(),.86+random()*2.86,.69+1.673*random(),.009+.026*random()],j*4);
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(origins,3));
  geometry.setAttribute('droplet',new BufferAttribute(properties,4));
  const speed={value:0},height={value:0};
  const drops=new Points(geometry,new ShaderMaterial({
    vertexShader:sprayVertex,fragmentShader:sprayFragment,transparent:true,depthWrite:false,
    uniforms:{...uniforms,uSpeed:speed,uPixels:height}
  }));
  drops.frustumCulled=drops.visible=false;
  drops.name='Launch · stem spray';
  world.scene.add(drops);
  return boat=>{
    drops.visible=!!boat&&boat.speed>2.63;
    if(!drops.visible)return;
    drops.position.set(boat.x,0,boat.z);
    drops.rotation.y=-boat.yaw;
    speed.value=boat.speed;
    height.value=world.renderer.domElement.height;
  };
}

// Store the emission position, not an offset from the current heading.
// Water left in a bend continues to spread there after the helm straightens.
export function wake(world) {
  const {uNoise,uClock,uNight,uPlane}=world.lights.state;
  const meshData=new BufferGeometry();
  const vertices=COUNT*6+4;
  const positions=new BufferAttribute(new Float32Array(vertices*3),3).setUsage(DynamicDrawUsage);
  const channels=new BufferAttribute(new Float32Array(vertices*4),4).setUsage(DynamicDrawUsage);
  const indices=[];
  function strip(base) {indices.push(base,base+1,base+2,base+1,base+3,base+2)}
  strip(0);
  for(let band=0;band<3;band++)for(let j=0;j<COUNT-1;j++)strip(4+band*COUNT*2+2*j);
  meshData.setAttribute('position',positions);
  meshData.setAttribute('wake',channels);
  meshData.setIndex(indices);
  const material=new ShaderMaterial({uniforms:{uNoise,uClock,uNight,uPlane,uFoam:{value:color('foam')}},
    transparent:true,depthWrite:false,side:DoubleSide,forceSinglePass:true,vertexShader,fragmentShader});
  const mesh=new Mesh(meshData,material);
  mesh.name='Launch · bow waves and screw wash';
  const mist=spray(world,material.uniforms);
  mesh.frustumCulled=false;
  mesh.visible=false;
  world.scene.add(mesh);
  const records=Array.from({length:COUNT},()=>({time:-Infinity}));
  let head=0,prior=null;
  const write=(i,x,z,h,a,b,gain,band)=>{
    positions.setXYZ(i,x,h,z);
    channels.setXYZW(i,a,b,gain,band);
  };
  function reset(){
    mesh.visible=false;
    mist(null);
    head=0;prior=null;
    for(const record of records)record.time=-Infinity;
  }
  function update(boat,t,visible) {
    if(!visible) {
      if(mesh.visible)reset();
      return;
    }
    mesh.visible=true;
    mist(boat);
    const cos=Math.cos(boat.yaw),sin=Math.sin(boat.yaw);
    const strength=smooth(Math.abs(boat.speed),.05,8.2);
    const sample=records[head];
    if(!prior||t-prior.time>=TRAIL.spacing) {
      prior=sample;
      head=(head+1)%COUNT;
    }
    Object.assign(sample,{time:t,x:boat.x,z:boat.z,cos,sin,strength});
    let k=0;
    for(const x of [-3.68,3.25])for(const z of [-1.97,1.97]) {
      write(k++,boat.x+x*cos-z*sin,boat.z+x*sin+z*cos,TRAIL.surface,x,z,strength,2);
    }
    const newest=prior===sample?head+COUNT-1:head;
    let last=sample;
    for(let j=0;j<COUNT;j++) {
      let row=records[(newest-j+COUNT)%COUNT];
      if(row.time===-Infinity)row=last;
      const age=Math.min(TRAIL.length,t-row.time);
      const alive=clamp(1-age/TRAIL.length);
      for(let band=0;band<3;band++) {
        const side=band===0?0:band===1?-1:1;
        const width=side?.413+.57*age:.39+age*1.112;
        const spread=side*(.725+age*mix(.731,2.91,row.strength)+.043*Math.sin(row.time*14.1));
        const x=side?TRAIL.bow:TRAIL.prop;
        const height=TRAIL.surface+(side?.035:.018)*alive*row.strength;
        for(let edge=0;edge<2;edge++) {
          const z=spread+(edge*2-1)*width;
          const index=4+2*(band*COUNT+j)+edge;
          write(index,row.x+x*row.cos-z*row.sin,row.z+x*row.sin+z*row.cos,height,
            (edge*2-1)*(side||1),age,row.strength,side?1:0);
        }
      }
      last=row;
    }
    positions.needsUpdate=channels.needsUpdate=true;
  }
  return {update,reset};
}
