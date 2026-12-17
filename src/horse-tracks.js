import {BufferAttribute,BufferGeometry,DoubleSide,DynamicDrawUsage,Matrix4,Mesh,MeshBasicMaterial,Vector3} from 'three';
import {clamp,color,mix,mulberry32,smooth,TAU} from './field.js';

const SOFT=/^(Earth|CutGround|Grit|Meadow|Hay|Wild|Sedge|Soil|Rush)$/;
const RINGS=3,SIDES=10,POOL=42,ANCHORS=5,STRIDE=1+RINGS*SIDES;
const vec=()=>new Vector3();
const positions=(length,width)=>new BufferAttribute(new Float32Array(length*width),width).setUsage(DynamicDrawUsage);
const ink=color('pupil').multiplyScalar(.172),sand=color('cork'),chalk=color('pavement'),spray=color('foam');
const radii=[.247,.603,1],levels=[.792,.238,0];
const azimuth=Array.from({length:SIDES},(_,i)=>[Math.cos(TAU*i/SIDES),Math.sin(TAU*i/SIDES)]);

// Five ground pools and a small ring of world-locked hoof impacts in one
// transparent draw. Keep the particles outside the moving skeleton so a
// plume is left behind the hoof that produced it, including through turns.
export function hoofprints(world,parent) {
  const route=world.scenery.contact;
  const size=(POOL+ANCHORS)*STRIDE;
  const position=positions(size,3),colour=positions(size,4);
  const geometry=new BufferGeometry(),indices=[];
  for(let i=0;i<POOL+ANCHORS;i++) {
    const base=i*STRIDE;
    for(let j=0;j<SIDES;j++) {
      let a=base+1+j,b=base+1+(j+1)%SIDES;
      indices.push(base,a,b);
      for(let k=1;k<RINGS;k++) {
        indices.push(a,a+SIDES,b,b,a+SIDES,b+SIDES);
        a+=SIDES;b+=SIDES;
      }
    }
  }
  geometry.setAttribute('position',position);
  geometry.setAttribute('color',colour);geometry.setIndex(indices);
  const material=new MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,
    side:DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  material.forceSinglePass=true;
  const ground=new Mesh(geometry,material);
  ground.name='Mallow · footfalls';ground.frustumCulled=false;
  parent.add(ground);
  let slot=0,serial=0,shown=0;
  const particles=Array.from({length:POOL},()=>({at:vec(),velocity:vec(),colour:color('hide'),end:-Infinity}));
  const point=vec(),across=vec(),high=vec(),heel=vec();
  function patch(centre,width,height,dye,power,billboard=false,rise=0,bank=0) {
    const base=shown++*STRIDE;
    position.setXYZ(base,centre.x,centre.y,centre.z);
    colour.setXYZW(base,dye.r,dye.g,dye.b,power);
    let i=base+1;
    for(let ring=0;ring<RINGS;ring++) {
      const r=radii[ring],alpha=power*levels[ring];
      for(const [a,b] of azimuth) {
        const u=a*width*r,v=b*height*r;
        if(billboard) {
          point.copy(centre).addScaledVector(across,u).addScaledVector(high,v);
          position.setXYZ(i,point.x,point.y,point.z);
        } else position.setXYZ(i,centre.x+u,centre.y+u*rise+v*bank,centre.z+v);
        colour.setXYZW(i++,dye.r,dye.g,dye.b,alpha);
      }
    }
  }
  const inverse=new Matrix4();
  function strike(t,phase,leg,liquid) {
    const wet=liquid!==null;
    const rng=mulberry32(15507+13*serial+leg.index);
    serial++;
    const pace=smooth(phase.pace,1.91,9.56);
    const count=wet?6:4;
    heel.applyMatrix4(parent.matrixWorld);
    if(wet)heel.y=liquid+.015;
    for(let i=0;i<count;i++) {
      const p=particles[slot++%POOL];
      const hard=wet||i===0;
      p.at.copy(heel);
      p.velocity.set(-.43-pace*rng()*1.596,hard?.622+rng()*1.03:.156+rng()*.34,(rng()-.5)*(wet?2.641:1.041));
      p.velocity.applyQuaternion(parent.quaternion);
      p.colour.copy(wet?spray:sand).lerp(chalk,.326*rng());
      p.r=mix(.029,.083,rng())*(hard?.317:1);
      p.alpha=mix(.17,.43,pace)*(hard?.867:.548);
      p.life=hard?2*p.velocity.y/9.81:.438+.479*rng();
      p.end=t+p.life;p.hard=hard;
    }
  }
  function tick(t,state,enabled) {
    ground.visible=enabled;
    if(!enabled)return;
    shown=0;
    const shade=1-smooth(state.jump,0,.263);
    if(shade>0) {
      heel.set(-.023,.018,0);
      patch(heel,.961,.52,ink,.207*shade);
      for(const leg of state.legs) {
        heel.copy(leg.points[3]);heel.x+=.074;
        const rise=Math.tan(leg.incline),bank=-Math.tan(leg.camber)/Math.cos(leg.incline);
        heel.y=leg.height+.012+.074*rise;
        const proximity=1-smooth(leg.lift,0,.216);
        if(proximity>0)patch(heel,.157,.136,ink,.573*proximity*shade,false,rise,bank);
        if(leg.hit&&state.pace>1.86) {
          const worldHeel=point.copy(heel).applyMatrix4(parent.matrixWorld);
          const level=route.water(worldHeel.x,worldHeel.z);
          const liquid=level!=null&&level>worldHeel.y-.033?level:null;
          if(liquid!==null||SOFT.test(leg.surface))strike(t,state,leg,liquid);
        }
      }
    }
    inverse.copy(parent.matrixWorld).invert();
    across.setFromMatrixColumn(world.camera.matrixWorld,0).transformDirection(inverse);
    high.setFromMatrixColumn(world.camera.matrixWorld,1).transformDirection(inverse);
    for(const p of particles) {
      const age=t-p.end+p.life;
      if(!(age>=0&&age<p.life))continue;
      heel.copy(p.at).addScaledVector(p.velocity,age);
      if(p.hard)heel.y-=4.905*age*age;
      heel.applyMatrix4(inverse);
      const q=age/p.life,r=p.r*(p.hard?1:1+2.252*q);
      patch(heel,r,r*(p.hard?1.324:.846),p.colour,p.alpha*clamp(1-q)**1.47,true);
    }
    geometry.setDrawRange(0,shown*SIDES*(RINGS*2-1)*3);
    position.needsUpdate=colour.needsUpdate=true;
    ground.visible=shown>0;
  }
  function reset() {
    for(const p of particles)p.end=-Infinity;
    serial=slot=0;
  }
  return {tick,reset};
}
