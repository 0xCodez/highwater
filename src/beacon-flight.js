// The runners are drawn in the arena's local metre grid. A stream has its
// own launch, ballistic path, gold core and individual cooling fragments.
import {
  AdditiveBlending,BufferGeometry,DoubleSide,Float32BufferAttribute,Mesh,Points,
  ShaderMaterial,Vector2
} from 'three';
import {V,angles,polar} from './beacon-craft.js';
import {color,mix,mulberry32,TAU} from './field.js';

const trailVertex=`
attribute vec3 tangentPath;   // direction along the track in metres
attribute vec4 strand;        // arrival, lifetime, signed width and stage
uniform vec4 signal;          // seconds, opening, accent, solar height
uniform vec2 orbit;           // bearing of the hinged petals at release
varying vec4 vStrand;
void main() {
  vec3 source=position;
  vec3 tangent=tangentPath;
  if(strand.w>.5){
    mat2 rotation=mat2(orbit.x,orbit.y,-orbit.y,orbit.x);
    source.xz=rotation*source.xz;
    tangent.xz=rotation*tangent.xz;
  }
  vec4 eye=modelViewMatrix*vec4(source,1.);
  tangent=mat3(modelViewMatrix)*tangent;
  vec3 facing=cross(tangent,eye.xyz);
  facing*=inversesqrt(max(.000001,dot(facing,facing)));
  float spread=1.+min(.61,.0061*length(eye.xyz));
  eye.xyz+=facing*strand.z*spread;
  gl_Position=projectionMatrix*eye;
  // A runner that passes through the camera should never turn into a veil.
  float level=mix(.867,.942,step(.5,strand.w))*smoothstep(1.86,5.63,-eye.z);
  vStrand=vec4(signal.x-strand.x,strand.y,sign(strand.z),level);
}
`;
const trailFragment=`
uniform vec3 gold;             // amber light at the edges
uniform vec3 ivory;            // white-hot leading thread
uniform float uNight;          // keep the event legible in moonlight
uniform float gain;            // user motion preference
varying vec4 vStrand;
void main(){
  float age=vStrand.x;
  if(age<-.044||age>=vStrand.y)discard;
  float tail=age/vStrand.y;
  float edge=abs(vStrand.z);
  float nose=1.-smoothstep(.015,.187,abs(age));
  float width=.112+.184*nose;
  float blur=min(.437,.56*fwidth(vStrand.z));
  float core=1.-smoothstep(max(0.,width-blur),width+blur,edge);
  float soft=1.-smoothstep(.09,1.,edge);
  float weight=core*.918+soft*soft*(.418+.248*nose);
  float cooling=1.-smoothstep(.173,1.,tail);
  float strength=weight*smoothstep(-.044,.016,age)*cooling;
  float level=vStrand.w*(1.-.132*uNight);
  vec3 energy=mix(gold,ivory,core*(.098+.784*nose+.285*cooling));
  gl_FragColor=vec4(energy,min(1.,strength)*level*gain);
  #include <colorspace_fragment>
}`;
const particleVertex=`
attribute vec4 flight;         // launch velocity, time of release
attribute vec4 cinder;         // duration, physical size, seed, drag
uniform vec4 signal;           // seconds relative to the plate
uniform float pixels;          // height of active viewport
uniform float gain;            // user motion preference
varying vec3 energy;
varying vec2 tumble;
void main(){
  float age=signal.x-flight.w;
  if(age<0.||age>=cinder.x){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
  float u=age/cinder.x;
  float drift=age*(1.-.385*cinder.w*u);
  vec3 p=position+flight.xyz*drift;
  p.y-=4.89*age*age*(1.-.541*cinder.w*u);
  p.x+=.274*age*age;
  p.z+=.172*sin(cinder.z+age*4.3)*u;
  float fleck=.5+.5*sin(cinder.z+age*12.31);
  float flash=pow(fleck,6.);
  float fade=smoothstep(.021,.508,p.y)*(1.-smoothstep(.376,1.,u))*smoothstep(0.,.034,age);
  vec4 eye=modelViewMatrix*vec4(p,1.);
  float depth=max(.1,-eye.z);
  float size=cinder.y*pixels*projectionMatrix[1][1]/depth;
  gl_PointSize=clamp(size*(1.173+.767*flash),2.1,22.);
  float spin=cinder.z+age*(1.81+3.726*cinder.w);
  tumble=vec2(cos(spin),sin(spin));
  gl_Position=projectionMatrix*eye;
  energy=vec3(fade*(.622+.362*flash)*gain*smoothstep(.76,3.79,depth),flash,fleck);
}
`;
const particleFragment=`
uniform vec3 gold;             // cooling fragments
uniform vec3 ivory;            // reflected sky
varying vec3 energy;
varying vec2 tumble;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  vec2 uv=abs(vec2(dot(tumble,p),dot(vec2(-tumble.y,tumble.x),p)));
  float chip=1.-smoothstep(.166,.726,uv.x*(1.27+1.69*energy.y)+uv.y);
  float crosshair=min(uv.x,uv.y)*12.+max(uv.x,uv.y)*.827;
  float star=1.-smoothstep(.06,.965,crosshair);
  float halo=(1.-smoothstep(.0,.93,dot(p,p)))*.221;
  float glow=min(1.,energy.x*(1.416*chip+halo+1.24*star*energy.y));
  gl_FragColor=vec4(mix(gold,ivory,.217*chip+.743*energy.y),glow);
  #include <colorspace_fragment>
}`;

const glintVertex=`
attribute vec2 lens;           // world radius and channel
uniform vec4 signal;           // elapsed, opening, accent, spindle height
uniform float pixels;          // drawing-buffer height
uniform float gain;            // reduced motion suppresses the transient
varying vec3 weight;
void main(){
  bool sun=lens.y>.5;
  float phase=signal.x;
  vec3 point=position;
  if(sun)point.y=signal.w;
  vec4 eye=modelViewMatrix*vec4(point,1.);
  float depth=-eye.z;
  vec3 ray=eye.xyz/max(.001,length(eye.xyz));
  float onAxis=smoothstep(.62,1.,-ray.z);
  float crank=sun?1.:smoothstep(1.635,1.796,phase)*(1.-smoothstep(1.967,2.678,phase));
  float strength=sun?(.426*signal.y+.617*signal.z)*onAxis:.71*crank;
  // The glint lives on the front surface. The raised rim and folded
  // tendrils still fully occlude it in a side view.
  eye.xyz-=ray*(sun?.845:.139);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp(lens.x*pixels*projectionMatrix[1][1]/max(.25,depth),1.,688.);
  weight=vec3(strength*gain,signal.z,lens.y);
}
`;
const glintFragment=`
uniform vec3 gold;             // re-radiated light, linear
uniform vec3 ivory;            // optical highlight
varying vec3 weight;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float d=length(p);
  float ring=1.-smoothstep(.007,.045,abs(d-.34));
  float horizontal=1.-smoothstep(.0,.271,abs(p.y)*4.6);
  float wedge=abs(sin(atan(p.y,p.x)*5.));
  float star=1.-smoothstep(.0,.313,wedge);
  float halo=.374*exp(-d*d*4.47)+.314*exp(-d*d*26.);
  float rim=mix(1.,smoothstep(.124,.248,d),weight.z);
  float core=star*.133+horizontal*.174+ring*.093*weight.y;
  float alpha=(rim*halo+core*(.143+.857*rim))*(1.-smoothstep(.251,1.,d))*weight.x;
  gl_FragColor=vec4(mix(gold,ivory,.13+.26*horizontal),alpha);
  #include <colorspace_fragment>
}`;

const vec=(geometry,name,array,count=3)=>geometry.setAttribute(name,new Float32BufferAttribute(array,count));
function weave(world) {
  const positions=[],directions=[],items=[],indices=[],glints=[0,0,0],lens=[6.412,1];
  const fragments=[];
  const random=mulberry32(80533872);
  const arc=(path,start,duration,tail,width,major,steps)=>{
    const first=positions.length/3;
    const p=V();
    for(let i=0;i<=steps;i++){
      const u=i/steps,here=path(u);
      const axis=p.subVectors(path(u+.001),path(u-.001)).normalize();
      for(const sign of [-1,1]){
        positions.push(here.x,here.y,here.z);
        directions.push(axis.x,axis.y,axis.z);
        items.push(start+duration*u,tail,sign*width,major);
      }
      const j=first+i*2;
      if(i>0)indices.push(j-2,j-1,j+1,j-2,j+1,j);
    }
  };
  const spark=(p,v,t,life,size,drag)=>{
    fragments.push({p,v,t,shape:[life,size,random()*TAU,drag]});
  };
  // Each runner starts at its own real plate, touching neither the moving
  // surface nor the input trigger. Timings converge at the circular stair.
  const {arena,pads}=world.app.data;
  for(const [i,[x,z,y]] of pads.entries()){
    const origin=V(x-arena.x,y-arena.floor+.306,z-arena.y);
    const yaw=Math.atan2(origin.z,origin.x);
    const delay=(i%6)*.033;
    const jump=i%3===0?2.278:i%3===1?1.14:.412;
    const track=u=>polar(mix(arena.launch,10.263,u),yaw+.029*Math.sin(u*Math.PI),
      mix(origin.y,.282,u)+jump*Math.sin(Math.PI*u));
    arc(track,delay,.622-delay,.262,.141,0,18);
    for(let j=0;j<17;j++){
      const u=random();
      spark(track(u),V(random()-.5,.73+random()*1.56,random()-.5),delay+(.611-delay)*u,.401,.072,.298);
    }
  }
  function fountain(a,root,height,lateral,speed,rise,gravity,start,index){
    const axis=polar(1,a,0),side=polar(1,a+TAU*.25,0);
    const flight=(rise+Math.sqrt(rise*rise+2*gravity*(height-.556)))/gravity;
    function point(u){
      const t=flight*u;
      return polar(root+speed*t,a,height+rise*t-.5*gravity*t*t).addScaledVector(side,lateral*t);
    }
    const strong=index===0;
    const trail=strong?1.166:.876;
    arc(point,start,flight,trail,strong?.322:.177,1,45);
    const count=strong?171:103;
    for(let k=0;k<count;k++){
      const u=random()*.941;
      const t=start+u*flight;
      const seed=point(u);
      const along=axis.clone().multiplyScalar(speed*(.031+.267*random()));
      along.addScaledVector(side,lateral*.151+3.297*(random()-.5));
      along.y=(rise-gravity*u*flight)*.122+3.106*(random()-.37);
      spark(seed,along,t,.457+1.095*random(),.051+.099*random()**1.58,.37+.626*random());
    }
    if(strong){
      const tip=point(0);
      glints.push(tip.x,tip.y,tip.z);
      lens.push(2.167,0);
    }
  }
  for(const [i,a] of angles(10,-.2*TAU).entries()){
    // First course, from the five bays to the moving outboard vanes.
    const curve=u=>polar(3.406+6.401*(1-u)**3,a,.327+12.516*u);
    arc(curve,.555,.568,.372,.219,0,21);
    const direction=i%2?1:-1;
    const start=1.721+.043*(i%2);
    fountain(a,11.43,13.568,direction*3.867,4.782,7.435,12.872,start,0);
    fountain(a,11.43,13.568,direction*1.36,5.394,4.279,12.247,start+.087,1);
  }
  for(const [i,a] of angles(5,-.15*TAU).entries()) {
    fountain(a,7.206,17.469,-1.871,5.265,8.957,12.862,1.796+.019*i,2);
  }
  // The foil chaff separates from the hub later than the straight jets.
  for(let i=0;i<718;i++){
    const a=random()*TAU,speed=2.27+random()*7.878;
    spark(polar(1.427+random()*2.723,a,16.727+random()*1.356),
      polar(speed,a,2.858+random()*5.81),1.75+random()*.744,
      1.41+random()*1.52,.057+.118*random()**1.431,.932);
  }
  const dust=[],speeds=[],shapes=[];
  // Interleave origins before taking a shorter range for low-end GPUs.
  for(let i=fragments.length-1;i>0;i--) {
    const j=Math.floor(random()*(i+1));
    const swap=fragments[i];fragments[i]=fragments[j];fragments[j]=swap;
  }
  for(const {p,v,t,shape} of fragments){
    dust.push(p.x,p.y,p.z);speeds.push(v.x,v.y,v.z,t);shapes.push(...shape);
  }
  const paths=new BufferGeometry(),mist=new BufferGeometry(),haze=new BufferGeometry();
  vec(paths,'position',positions);
  vec(paths,'tangentPath',directions);
  vec(paths,'strand',items,4);
  paths.setIndex(indices);
  vec(mist,'position',dust);vec(mist,'flight',speeds,4);vec(mist,'cinder',shapes,4);
  vec(haze,'position',glints);vec(haze,'lens',lens,2);
  return {paths,mist,haze};
}

export function streams(world,root,shop) {
  const {paths,mist,haze}=weave(world);
  const uniforms={gold:{value:color('pollen').lerp(color('wax'),.174)},ivory:{value:color('quartz').lerp(color('noon'),.211)},
    signal:{value:shop.signal},orbit:{value:new Vector2(1,0)},pixels:{value:1},gain:{value:1},uNight:world.lights.state.uNight};
  function layer(name,geometry,vertexShader,fragmentShader,mode=0) {
    const material=new ShaderMaterial({uniforms,vertexShader,fragmentShader,
      transparent:true,side:DoubleSide,forceSinglePass:true,depthWrite:false});
    if(mode===2)material.blending=AdditiveBlending;
    const item=mode?new Points(geometry,material):new Mesh(geometry,material);
    item.name='Calder · '+name;
    item.renderOrder=2+mode;item.frustumCulled=false;
    root.add(item);
    return item;
  }
  const runners=layer('solar runners',paths,trailVertex,trailFragment);
  const dust=layer('cooling fragments',mist,particleVertex,particleFragment,1);
  const gleam=layer('lens glints',haze,glintVertex,glintFragment,2);
  return (elapsed,full,reduced,arc)=>{
    uniforms.orbit.value.set(Math.cos(arc),Math.sin(arc));
    gleam.rotation.y=-arc;
    // Runner's last flecks cool at 1.012, first hub flecks launch at 1.41.
    dust.rotation.y=elapsed<1.21?0:-arc;
    uniforms.pixels.value=world.renderer.domElement.height;
    uniforms.gain.value=reduced?.33:1;
    mist.setDrawRange(0,full?mist.attributes.position.count:1296);
    runners.visible=elapsed>=0&&elapsed<5.137;
    dust.visible=!reduced&&elapsed>=0&&elapsed<5.657;
    gleam.visible=elapsed>=1.072&&elapsed<7.16;
  };
}
