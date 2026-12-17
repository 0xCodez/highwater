import {BufferGeometry,DoubleSide,Euler,Float32BufferAttribute,Matrix4,MeshStandardMaterial,SkinnedMesh,Sphere,
  Uint16BufferAttribute,Vector3} from 'three';
import {clamp,color,mix,mulberry32,smooth,TAU} from './field.js';
import {bakedPart} from './horse-cache.js';
import {BONES} from './horse-skin.js';
import {reflectSky,velvet} from './horse-coat.js';

const {sin,cos}=Math;
const vec=(...p)=>new Vector3(...p);
// Crest height at 40 mm intervals. A clump falls across the neck as
// well as backwards, so its shadow and length follow the curved poll.
const CROWN=[1.62,1.65,1.68,1.735,1.79,1.84,1.885,1.925,1.96,1.99,2.02,2.045,2.07,2.095,
  2.115,2.135,2.15,2.16,2.17,2.175,2.175,2.165,2.145,2.115,2.08,2.04,2.005];
function top(x) {
  const u=clamp((x-.22)/.04,0,CROWN.length-1.0001),i=Math.floor(u);
  return mix(CROWN[i],CROWN[i+1],u-i);
}
const motionBands=[BONES.lowerMane,BONES.mane,BONES.upperMane];

function velvetHair(world) {
  const material=new MeshStandardMaterial({side:DoubleSide,vertexColors:true,map:velvet(),roughness:.634});
  material.name='Mallow · polished hair';
  material.onBeforeCompile=shader=>{
    reflectSky(shader,world.lights.state);
    shader.vertexShader=`attribute vec3 fibre;
      varying vec3 along;
      `+shader.vertexShader.replace('#include <skinnormal_vertex>',`
        #include <skinnormal_vertex>
        along=normalize(normalMatrix*mat3(skinMatrix)*fibre);`);
    shader.fragmentShader=`varying vec3 along;
      `+shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 grain=texture2D(map,vMapUv).rgb;
        diffuseColor.rgb*=max(.291,grain.r*2.613-.716);`)
      .replace('#include <opaque_fragment>',`
        vec3 flow=normalize(along);
        vec3 eye=normalize(vViewPosition);
        vec3 sky=viewMatrix[1].xyz;
        float incidence=dot(flow,normalize(sky+eye));
        float ring=exp(-16.1*(incidence-.178)*(incidence-.178));
        float second=exp(-28.1*(incidence+.293)*(incidence+.293));
        float grazing=1.-clamp(dot(normal,eye),0.,1.);
        float mask=smoothstep(-.087,.736,dot(reflect(-eye,normal),sky));
        float sheen=(.007+.107*ring+.053*second)*(.238+.762*mask);
        float lustre=.005+.029*pow(grazing,2.64);
        vec3 bounce=mix(coatSky,coatCloud,.73)*(sheen+lustre)*grain.r;
        outgoingLight+=coatFill*(1.-.73*coatRoof)*(bounce+.239*diffuseColor.rgb);
        #include <opaque_fragment>`);
  };
  return material;
}

function makeLocks() {
  const rng=mulberry32(5063741);
  const random=(a,b)=>mix(a,b,rng());
  const positions=[],normals=[],pigments=[],tangents=[],weights=[],indices=[],mapping=[],triangles=[];
  const dark=color('pupil').lerp(color('hair'),.368).multiplyScalar(.669);
  const highlights=color('flue').lerp(color('hide'),.657);
  const copper=color('seam').lerp(color('slate'),.492);
  const across=vec(),normal=vec(),travel=vec(),point=vec(),side=vec();
  const path=Array.from({length:19},()=>vec());
  const dye=dark.clone();
  // The undercoat is made of tapered elliptical locks. Subsequent layers
  // are independent curved filaments with their own sway and glints.
  function lock(steps,facets,width,brightness,trace,bind,roll) {
    const fine=facets===2;
    const tint=random(.029,.114),root=rng();
    for(let i=0;i<=steps;i++)trace(path[i],i/steps);
    side.set(sin(roll),0,cos(roll));
    for(let i=0;i<=steps;i++) {
      const t=i/steps,base=positions.length/3;
      travel.subVectors(path[Math.min(steps,i+1)],path[Math.max(0,i-1)]).normalize();
      if(Math.abs(side.dot(travel))>.998)side.set(0,1,0);
      across.crossVectors(travel,side).normalize();
      side.crossVectors(across,travel).normalize();
      const radius=width*(1-.995*t**2.137)*(.738+.34*sin(Math.PI*t));
      const [bone0,bone1,w1,bone2=0,w2=0,bone3=0,w3=0]=bind(t);
      dye.copy(dark).lerp(highlights,brightness).lerp(copper,t*t*t*tint);
      for(let j=0;j<facets;j++) {
        const x=j/facets;
        if(fine) {
          normal.copy(side).addScaledVector(across,j===0?.34:-.34).normalize();
          point.copy(path[i]).addScaledVector(across,radius*(1-2*j));
        } else {
          normal.copy(across).multiplyScalar(cos(x*TAU)).addScaledVector(side,1.398*sin(x*TAU)).normalize();
          point.copy(path[i]).addScaledVector(across,radius*cos(x*TAU)).addScaledVector(side,radius*.634*sin(x*TAU));
        }
        positions.push(point.x,point.y,point.z);
        normals.push(normal.x,normal.y,normal.z);
        tangents.push(travel.x,travel.y,travel.z);
        const light=(.639+.438*smooth(t,.109,.809)+.217*normal.y)*(.91+.128*cos(t*14+root*8));
        pigments.push(light*dye.r,light*dye.g,light*dye.b);
        indices.push(bone0,bone1,bone2,bone3);weights.push(1-w1-w2-w3,w1,w2,w3);
        mapping.push(t*1.418+root,root+width*x*8.207+.00168*sin(t*5.46));
        if(!i||(fine&&j))continue;
        const left=base+j,right=base+(j+1)%facets;
        triangles.push(left-facets,left,right,right-facets,left-facets,right);
      }
    }
  }

  function mane(pass,count) {
    for(let i=0;i<count;i++) {
      const x=.27+.689*(i+rng())/count;
      const sign=(i%7===1||i%7===4)?1:-1;
      const full=smooth(x,.234,.487);
      const crown=smooth(x,.651,.938);
      const length=(sign>0?.109:.192)*random(.73,1.163)*(.453+.547*full);
      const set=random(-.009,.017)+.006*sin(x*35.27);
      const fan=(pass===2?.033:.017)*rng();
      const root=random(-.018,.018);
      const drag=random(.058,.152)*(.417+.583*full);
      const part=random(0,TAU);
      const bend=.043*sin(23.43*x)*full;
      const ride=x<.681?smooth(x,.418,.673):smooth(x,.667,.931);
      const index=x<.681?0:1;
      const base=smooth(x,.201,.627);
      const trace=(out,t)=>{
        const drift=sin(t*TAU+part)*t*t;
        const ringlet=sin(8.612*t+x*18.17)*t*full;
        const along=x-(drag+.033*crown)*t+.011*drift+.023*ringlet+bend*t*t;
        const back=top(along);
        const drop=length*t**1.627;
        const arc=sin(t*Math.PI);
        const y=back-.033+(set+.037+.668*fan)*arc-drop+.011*drift+.016*ringlet;
        const across=Math.sqrt(Math.max(0,drop))*.387+.058*arc+fan*arc+.018*drift+.016*ringlet;
        const z=root*(1-t)+sign*(.024+across+.029*t+.029*bend);
        return out.set(along,y,z);
      };
      const width=pass===0?random(.016,.031):pass===1?random(.0023,.0091):random(.00037,.00181);
      lock(pass===2?10:13,pass===0?6:2,width,random(.027,[.194,.329,.507][pass]),trace,t=>{
        const follow=t*t*(.678+.314*base);
        return [BONES.barrel,BONES.crest,base*(1-follow),motionBands[index],follow*(1-ride),motionBands[index+1],follow*ride];
      },random(-.639,.719));
    }
  }
  function forelock(pass,count) {
    for(let i=0;i<count;i++) {
      const curl=random(0,TAU);
      const tuft=(i%5)/4;
      const z=random(-.037,.021);
      const start=random(1.013,1.064);
      const sweep=.069*tuft-.067+(pass===2?.011:0)*sin(curl);
      const span=(.129+.056*sin(tuft*4.41))*random(.946,1.061);
      const lift=random(-.006,.018);
      const trail=random(-.009,.011);
      const tip=pass===2?random(-.001,.018):0;
      const trace=(out,t)=>{
        const wave=sin(t*6.32+curl)*t*t;
        const x=start+span*sin(t*1.257)+.029*t**1.67+.006*wave;
        const y=top(x)+.015-.051*(1-t)**3+(.012+lift)*sin(t*2.943)-trail*t*t+tip*t;
        return out.set(x,y,z+sweep*sin(t*1.637)+.017*wave+.022*sin(4.26*t)*t);
      };
      const width=pass===0?random(.012,.024):pass===1?random(.002,.0061):random(.00031,.00157);
      lock(12,pass===0?6:2,width,random(.014,[.198,.318,.579][pass]),trace,t=>{
        const extra=t*t*t*.972;
        return [BONES.skull,BONES.forelock,t-extra,BONES.fringe,extra];
      },random(.471,1.862));
    }
  }
  function tail(pass,count) {
    for(let i=0;i<count;i++) {
      const angle=random(0,TAU),wave=random(0,TAU);
      const sweep=sin(angle),width=cos(angle);
      const fullness=Math.sqrt(rng());
      const length=random(.913,1.216)+.027*sweep;
      const swing=random(.038,.123);
      const waveSize=random(.012,.034);
      const start=random(1.362,1.432);
      const reach=pass===2?random(.93,1.272):random(.868,1.124);
      const trace=(out,t)=>{
        const bow=.236*(1-Math.exp(-t*5.96))+.049*t;
        const spread=.053+.049*sin(t*2.86)+.022*t;
        const spiral=waveSize*t*sin(t*10.763+wave);
        return out.set(-.922-bow+width*spread*fullness-swing*t*reach+spiral,
          start-length*t+.077*sin(t*3.538)+.011*t*cos(wave+t*4.763),
          sweep*spread*fullness+waveSize*sin(t*8.237+wave)*t+.021*sin(5.714*t));
      };
      const radius=pass===0?random(.028,.051):pass===1?random(.0026,.0093):random(.00043,.0021);
      lock(pass===2?13:18,pass===0?6:2,radius,random(.017,[.121,.273,.463][pass]),trace,t=>{
        const span=t*3;
        const section=Math.min(2,Math.floor(span));
        return [BONES.tail+section,BONES.tail+section+1,span-section];
      },random(-2.071,2.079));
    }
  }
  // The opposite side of the part is dressed flat against the crest.
  // Closely set roots keep daylight from leaking under the longer locks.
  for(let i=0;i<54;i++) {
    const x=.282+.704*(i+rng())/54;
    const side=i%2===0?-1:1;
    const sweep=random(.034,.082),lift=random(.016,.026);
    const band=motionBands[Math.min(2,Math.floor((x-.242)*3.9))];
    const anchor=smooth(x,.298,.672);
    lock(6,5,random(.017,.027),random(.02,.128),(out,t)=>{
      const a=x-sweep*t;
      return out.set(a,top(a)-.017+lift*sin(t*Math.PI)-.023*t*t,side*t*.071);
    },t=>[BONES.barrel,BONES.crest,anchor*(1-.28*t),band,.28*t],0);
  }
  // Fine overlapping roots running longitudinally fill the part at
  // the withers. Their weights match the nearby skin, so lowering the
  // head cannot open a gap under the long lateral locks.
  for(let i=0;i<18;i++) {
    const lane=(i-8.5)/8.5;
    const offset=random(-.006,.008);
    lock(18,5,.021,random(.024,.172),(out,t)=>{
      const x=.967-.762*t;
      const y=top(x)+offset+.013-.073*lane*lane-.052*smooth(t,.73,1);
      return out.set(x,y,.116*lane+.007*sin(x*26.417+lane*2.64));
    },t=>{
      const x=.967-.762*t,y=top(x);
      const head=smooth(x+.21*(y-1.971),.893,1.058);
      const crest=(1-head)*smooth(y+.31*x,1.516,2.084)*smooth(x,.237,.648);
      return [BONES.barrel,BONES.crest,crest,BONES.skull,head];
    },0);
  }
  // Short dense guard locks form a soft roll along the top of the
  // part. Their roots and the crown share a weight function. On the
  // farthest level that roll falls within the width of the broad clumps.
  function crestRoll() {
    for(let i=0;i<8;i++) {
      const lane=(i-3.5)/3.5;
      const lift=.035-.038*lane*lane;
      lock(18,5,.027,.093+.048*cos(i*7.163),(out,t)=>{
        const x=.257+.763*t,along=sin(Math.PI*t);
        return out.set(x,top(x)+lift*along+.007*sin(x*43.8+lane)-.026*(1-along)**2,
          lane*(.098+.016*along)+.007*cos(x*29.251));
      },t=>{
        const x=.257+.763*t,y=top(x);
        const head=smooth(x+.21*(y-1.971),.893,1.058);
        const crest=(1-head)*smooth(y+.31*x,1.516,2.084)*smooth(x,.237,.648);
        return [BONES.barrel,BONES.crest,crest,BONES.skull,head];
      },-.106);
    }
  }
  const ranges=[];
  for(let pass=0;pass<3;pass++) {
    mane(pass,[46,164,273][pass]);
    forelock(pass,[12,54,116][pass]);
    tail(pass,[25,119,238][pass]);
    if(pass===1)crestRoll();
    ranges.push(triangles.length);
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new Float32BufferAttribute(normals,3));
  geometry.setAttribute('fibre',new Float32BufferAttribute(tangents,3));
  geometry.setAttribute('color',new Float32BufferAttribute(pigments,3));
  geometry.setAttribute('uv',new Float32BufferAttribute(mapping,2));
  geometry.setAttribute('skinIndex',new Uint16BufferAttribute(indices,4));
  geometry.setAttribute('skinWeight',new Float32BufferAttribute(weights,4));
  geometry.setIndex(triangles);
  geometry.userData.locks=ranges;
  return geometry;
}

function fibres(world,parent,skin) {
  const geometry=bakedPart('Mallow · mane and tail')??makeLocks();
  const ranges=geometry.userData.locks;
  const locks=new SkinnedMesh(geometry,velvetHair(world));
  locks.bind(skin.skeleton,new Matrix4());
  locks.boundingSphere=new Sphere(vec(-.351,1.163,0),2.427);
  locks.castShadow=locks.receiveShadow=true;
  locks.name='Mallow · mane and tail';
  // Keep individual wisps when seen up close. Distant strands narrower
  // than a pixel would shimmer over the more stable broad locks.
  const eye=vec();
  locks.onBeforeRender=(_,scene,camera)=>{
    const d=eye.setFromMatrixPosition(camera.matrixWorld).distanceToSquared(parent.position);
    geometry.setDrawRange(0,d<(world.small?11:38)?ranges[2]:d<172?ranges[1]:ranges[0]);
  };
  locks.onBeforeShadow=()=>geometry.setDrawRange(0,ranges[0]);
  parent.add(locks);
}

const turn=new Euler(0,0,0,'YZX');
const pivot=new Matrix4(),anchor=vec(),shift=vec();
function rotateAt(out,matrix,x,y,z,ax,ay,az) {
  pivot.makeRotationFromEuler(turn.set(ax,ay,az));
  anchor.set(x,y,z);
  shift.copy(anchor).applyMatrix4(pivot);
  pivot.setPosition(shift.subVectors(anchor,shift));
  out.multiplyMatrices(matrix,pivot);
}

// Closed-form critically damped response remains bounded on a slow
// display. Each section lags the one in front instead of moving in phase.
function spring() {
  let value=0,velocity=0;
  return (target,rate,dt)=>{
    if(!dt){velocity=0;return value=target}
    const delta=value-target,sum=velocity+rate*delta,decay=Math.exp(-rate*dt);
    velocity=(velocity-sum*rate*dt)*decay;
    return value=target+(delta+sum*dt)*decay;
  };
}
export function groom(world,parent,skin) {
  fibres(world,parent,skin);
  const mane=motionBands.map(()=>({curl:spring(),bend:spring()}));
  const fringe=spring(),toss=spring();
  const tail=Array.from({length:4},()=>({lift:spring(),swing:spring()}));
  const points=[[-.954,1.393],[-1.163,1.197],[-1.249,.93],[-1.277,.589]];
  return (time,pose,dt)=>{
    const {active,angle,fast,turn,matrices,crest,skull,barrel,jump,slip}=pose;
    const gust=.922*sin(time*2.98)+.617*sin(time*4.213);
    for(let i=0;i<3;i++) {
      const phase=angle*2-.347*i;
      const lean=active*sin(phase-.418);
      const x=.413+.226*i;
      const bend=mane[i].bend(-.083*turn+.042*gust+.137*lean-.061*jump,23-2*i,dt);
      const curl=mane[i].curl(-.104*fast+.049*lean+.067*slip,18.7-1.42*i,dt);
      rotateAt(matrices[motionBands[i]],i?crest:barrel,x,top(x)-.042,0,bend,-.132*turn,curl);
    }
    const fly=toss(.136*fast+.163*slip+.041*gust+.091*active*sin(angle-.496),16.24,dt);
    const whip=fringe(.236*fast+.183*slip+.118*gust+.144*active*sin(angle-.837),13.49,dt);
    rotateAt(matrices[BONES.forelock],skull,1.027,2.143,0,.342*fly,-.068*turn,fly);
    rotateAt(matrices[BONES.fringe],skull,1.027,2.143,0,-.471*whip,-.193*turn-.047*gust,whip);
    const lash=sin(clamp(((time+1.42)%6.354)/1.538)*TAU);
    for(let i=0;i<4;i++) {
      const delay=i*.479,w=i/3;
      const sway=.052*sin(time*1.713-delay)+.046*lash+.085*active*sin(angle-delay);
      const lift=(i===0?-.159*active-.233*fast:-.103*fast)-.089*jump-.104*slip+.053*active*cos(angle-delay);
      const bank=sway+w*lash*.127+(i===0?-.229*turn:-.051*turn);
      const prior=i?matrices[BONES.tail+i-1]:barrel;
      rotateAt(matrices[BONES.tail+i],prior,points[i][0],points[i][1],0,
        tail[i].swing(bank,17-1.2*i,dt),-.043*turn,tail[i].lift(lift,19.8-i*2.471,dt));
    }
  };
}
