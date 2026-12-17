import {Bone,BufferGeometry,Float32BufferAttribute,Int8BufferAttribute,Matrix4,Skeleton,SkinnedMesh,Sphere,Uint16BufferAttribute,Vector3}
  from 'three';
import {bakedPart} from './horse-cache.js';
import {color,mix,smooth} from './field.js';
import {lip,recess,shape} from './horse-form.js';
import {comb,hairline,satin} from './horse-coat.js';

// Standing pose, metres. X points from the dock to the muzzle and Y is up.
// Each column is a joint centre. A front leg has shoulder, elbow, carpus
// and fetlock. The hind limb has hip, stifle, hock and fetlock.
export const FORE=[[.62,1.223],[.369,.883],[.508,.555],[.539,.18]];
export const HIND=[[-.639,1.234],[-.418,.875],[-.797,.531],[-.821,.18]];
export const SIDES=[-1,1];
export const TRACK=[.174,.179];
export const NAPE=[.463,1.413,0],POLL=[.961,1.988,0];
export const BONES={barrel:0,crest:1,skull:2,firstLeg:3,perLeg:4,tail:19,mane:23,forelock:24,
  lowerMane:25,upperMane:26,fringe:27};
export const firstBone=leg=>BONES.firstLeg+leg*BONES.perLeg;
const ids=['Barrel','Crest','Skull'];
for(const name of ['LF','RF','LH','RH'])for(const segment of ['Upper','Middle','Cannon','Pastern'])
  ids.push(name+' '+segment);

ids.push('Dock','Tail middle','Tail stream','Tail tips','Mane','Forelock','Withers','Flying crest','Forelock tips');

// Scalar field polygons are baked only once. An ellipsoid only touches its
// tight local sub-volume. The smooth union is narrow at each joint and wide
// at the shoulder, so there is one welded surface from nose to coronet.
const skullStart=.913,neckStart=1.407;
const skullPitch=.557,neckPitch=.689;
// Gradually denser longitudinal sections through the jaw and forehead.
// The cannon bones stay on the solver's original grid.
const spacing=(v,start,pitch)=>v<=start?v:start+(v-start)*pitch;
const extent=(v,start,pitch)=>v<=start?v:start+(v-start)/pitch;
function anatomy(step) {
  const x0=-1.178,y0=-.052,z0=-.491;
  const nx=Math.ceil((extent(1.712,skullStart,skullPitch)-x0)/step);
  const ny=Math.ceil((extent(2.276,neckStart,neckPitch)-y0)/step);
  const nz=Math.ceil(.982/step);
  const xs=Float32Array.from({length:nx},(_,i)=>spacing(x0+i*step,skullStart,skullPitch));
  const ys=Float32Array.from({length:ny},(_,i)=>spacing(y0+i*step,neckStart,neckPitch));
  const col=u=>(extent(u,skullStart,skullPitch)-x0)/step;
  const row=v=>(extent(v,neckStart,neckPitch)-y0)/step;
  const stride=nx*ny;
  const scalar=new Float32Array(stride*nz).fill(1);
  const low=new Uint16Array(ny*nz).fill(nx),high=new Uint16Array(ny*nz);
  function muscle(x,y,z,radiusX,radiusY,radiusZ,angle=0,blend=.046) {
    const c=Math.cos(angle),s=Math.sin(angle);
    const unit=Math.min(radiusX,radiusY,radiusZ);
    const edge=1+(blend+step)/unit;
    const by=Math.hypot(s*radiusX,c*radiusY)*edge;
    const bz=radiusZ*edge;
    const base=Math.max(0,Math.floor(row(y-by))),top=Math.min(ny-1,Math.ceil(row(y+by)));
    const near=Math.max(0,Math.floor((z-bz-z0)/step)),far=Math.min(nz-1,Math.ceil((z+bz-z0)/step));
    const xx=c/radiusX,xy=s/radiusX,yx=-s/radiusY,yy=c/radiusY;
    const coeff=xx*xx+yx*yx,shear=(xx*xy+yx*yy)/coeff;
    const height=(xy*xy+yy*yy)-shear*shear*coeff;
    for(let k=near;k<=far;k++) {
      const dz=(z0+step*k-z)/radiusZ;
      for(let j=base;j<=top;j++) {
        const dy=ys[j]-y;
        // Intersect this row with the rotated section analytically. In
        // particular the slender tendons leave most of their box empty.
        const span=edge*edge-dz*dz-height*dy*dy;
        if(span<=0)continue;
        const radius=Math.sqrt(span/coeff),middle=x-dy*shear;
        const left=Math.max(0,Math.floor(col(middle-radius)));
        const right=Math.min(nx-1,Math.ceil(col(middle+radius)));
        const idx=k*ny+j;
        low[idx]=Math.min(low[idx],left);high[idx]=Math.max(high[idx],right);
        let q=k*stride+j*nx+left;
        for(let i=left;i<=right;i++,q++) {
          const dx=xs[i]-x,a=dx*xx+dy*xy,b=dx*yx+dy*yy;
          const r2=a*a+b*b+dz*dz;
          if(r2>edge*edge)continue;
          const d=(Math.sqrt(r2)-1)*unit,old=scalar[q];
          if(old<=d-blend)continue;
          const gap=Math.max(blend-Math.abs(d-old),0);
          scalar[q]=Math.min(d,old)-gap*gap/(4*blend);
        }
      }
    }
  }
  function tendon(a,b,z,width,thickness,blend=.022,extra=.045) {
    const dx=b[0]-a[0],dy=b[1]-a[1];
    muscle((a[0]+b[0])*.5,(a[1]+b[1])*.5,z,Math.hypot(dx,dy)*.5+extra,width,thickness,Math.atan2(dy,dx),blend);
  }
  // Ribcage, tucked loin, broad and lower-set croup, projecting breast.
  muscle(.047,1.127,0,.695,.381,.334,.071);
  muscle(-.336,1.233,0,.523,.261,.298,-.054,.113);
  muscle(-.698,1.239,0,.319,.312,.304,-.084,.103);
  muscle(.386,1.192,0,.377,.391,.291,.066,.127);
  muscle(.614,1.173,0,.189,.259,.235,-.068,.071);
  tendon([-.335,1.416],[.397,1.522],0,.094,.177,.056,.096);
  // Trapezius, shoulder crest and throat running up into the poll.
  tendon([.42,1.372],[.803,1.866],0,.286,.211,.138,.201);
  tendon([.604,1.638],[.953,1.99],0,.195,.12,.097,.153);
  tendon([.533,1.688],[.882,2.039],0,.109,.079,.051,.096);
  muscle(.946,2.007,0,.178,.122,.108,.285,.055);
  // Long nasal bridge, masseter and a distinct, soft upper and lower lip.
  muscle(1.072,1.916,0,.216,.176,.141,-.703,.067);
  tendon([1.128,2.009],[1.468,1.607],0,.097,.091,.051,.074);
  tendon([1.111,1.825],[1.414,1.591],0,.089,.079,.042,.068);
  muscle(1.482,1.571,0,.132,.094,.106,-.581,.041);
  muscle(1.431,1.507,0,.123,.061,.081,-.342,.017);
  for(const side of SIDES) {
    const front=TRACK[0]*side,rear=TRACK[1]*side;
    muscle(1.073,1.884,side*.087,.126,.125,.079,-.479,.029);
    muscle(1.343,1.765,side*.046,.149,.051,.038,-.839,.028);
    // A padded socket rounds over the lateral eye, tapering into the
    // second cheek plane rather than ending at the lid.
    muscle(1.169,1.982,side*.102,.069,.047,.042,-.157,.024);
    muscle(1.187,2.0,side*.086,.087,.035,.046,-.168,.034);
    muscle(1.508,1.598,side*.074,.063,.066,.046,-.4,.028);
    muscle(1.478,1.546,side*.061,.073,.061,.041,-.441,.021);
    tendon([.468,1.314],[.927,1.852],side*.145,.131,.072,.055);
    // Oblique scapular ridge, two brachial bellies and pectoral groove.
    tendon([.322,1.488],[.624,1.159],side*.231,.121,.091,.063,.084);
    tendon([.373,1.36],[.425,.995],side*.244,.143,.102,.086,.069);
    tendon(FORE[0],FORE[1],front,.152,.118,.063,.109);
    tendon([.649,1.17],[.471,.854],front,.097,.102,.048,.033);
    muscle(.419,.855,front,.114,.14,.087,.386,.022);
    tendon([.428,.91],FORE[2],front,.077,.065,.039,.043);
    tendon([.461,.867],[.528,.645],front,.068,.057,.032);
    // Muscles in the quarters run in different directions across the stifle.
    muscle(-.735,1.184,side*.19,.237,.308,.166,-.277,.083);
    muscle(-.628,1.194,side*.262,.224,.271,.097,.557,.044);
    tendon(HIND[0],HIND[1],rear,.218,.142,.084,.118);
    tendon([-.895,1.255],[-.709,.833],rear,.11,.123,.053,.093);
    tendon([-.496,.956],HIND[2],rear,.104,.078,.044,.05);
    tendon([-.632,.916],[-.79,.591],rear,.077,.066,.04);
    for(const [leg,lateral] of [[FORE,front],[HIND,rear]]) {
      const [x,y]=leg[2],[px,py]=leg[3];
      muscle(x,y,lateral,.072,.092,.064,-.07,.022);
      tendon(leg[2],leg[3],lateral,.046,.037,.015,.032);
      tendon([x-.028,y-.012],[px-.026,py+.033],lateral,.027,.019,.017);
      muscle(px-.013,py+.012,lateral,.063,.065,.052,.27,.014);
      tendon(leg[3],[px+.058,.089],lateral,.053,.046,.016,.019);
      muscle(px+.058,.092,lateral,.069,.047,.058,-.242,.017);
    }
  }
  return {nx,ny,nz,stride,scalar,xs,ys,z0,step,low,high};
}

// Surface nets. A mixed cell contributes exactly one point, the average
// of its sign-changing edge crossings. Neighbours reuse the same index.
// Two slices suffice for all three orientations of an emitted quad.
function contour({nx,ny,nz,stride,scalar,xs,ys,z0,step,low,high}) {
  const positions=[],triangles=[];
  const offsets=[0,1,nx,nx+1,stride,stride+1,stride+nx,stride+nx+1];
  const edges=[];
  for(let i=0;i<8;i++)for(let axis=0;axis<3;axis++) {
    if((i>>axis)&1)continue;
    edges.push([i,i+(1<<axis),axis]);
  }
  const table=Array.from({length:256},(_,mask)=>edges.filter(([a,b])=>((mask>>a)^(mask>>b))&1));
  const cells=new Uint32Array(2*stride);
  for(let k=0;k<nz-1;k++) {
    const plane=k%2?stride:0;
    const offsets2=[1,nx,plane?stride:-stride];
    for(let j=0;j<ny-1;j++) {
      const begin=k*stride+j*nx;
      const row=k*ny+j;
      const start=Math.max(0,Math.min(low[row],low[row+1],low[row+ny],low[row+ny+1])-1);
      const finish=Math.min(nx-2,Math.max(high[row],high[row+1],high[row+ny],high[row+ny+1]));
      let mask=0;
      for(let i=start;i<=finish;i++) {
        const q=begin+i;
        // The left four signs are the preceding right face.
        mask=((mask>>1)&85)|(scalar[q+1]<0?2:0)|(scalar[q+nx+1]<0?8:0)
          |(scalar[q+stride+1]<0?32:0)|(scalar[q+stride+nx+1]<0?128:0);
        if(mask===0||mask===255)continue;
        const intersections=table[mask];
        let x=0,y=0,z=0;
        for(let e=0;e<intersections.length;e++) {
          const edge=intersections[e],a=edge[0],b=edge[1],axis=edge[2];
          const from=scalar[q+offsets[a]];
          const t=from/(from-scalar[q+offsets[b]]);
          x+=(a&1)+(axis===0?t:0);
          y+=((a>>1)&1)+(axis===1?t:0);
          z+=((a>>2)&1)+(axis===2?t:0);
        }
        const idx=plane+j*nx+i,vertex=positions.length/3;
        cells[idx]=vertex;
        const scale=step/intersections.length;
        positions.push(mix(xs[i],xs[i+1],x/intersections.length),mix(ys[j],ys[j+1],y/intersections.length),
          z0+k*step+z*scale);
        for(let axis=0;axis<3;axis++) {
          if(!((mask^(mask>>(1<<axis)))&1))continue;
          const u=offsets2[(axis+1)%3],v=offsets2[(axis+2)%3];
          const b=cells[idx-u],c=cells[idx-u-v],d=cells[idx-v];
          if(mask&1)triangles.push(vertex,b,c,vertex,c,d);
          else triangles.push(vertex,d,c,vertex,c,b);
        }
      }
    }
  }
  return {positions,triangles};
}

function bindSkin(positions,triangles) {
  const geometry=new BufferGeometry();
  geometry.setIndex(triangles);
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.computeVertexNormals();
  const normal=geometry.attributes.normal.array;
  const count=positions.length/3;
  const fibres=new Int8Array(count*4),axis=new Vector3(),slope=new Vector3();
  const ids=new Uint16Array(count*4),weights=new Float32Array(count*4);
  const pigment=new Float32Array(positions.length),uv=new Float32Array(count*2);
  // Seal brown. Warm highlights over the flanks, cool satin on the legs
  // and an irregular pair of white pastern markings on the hind feet.
  const coat=color('hide').lerp(color('hair'),.183).lerp(color('mill'),.097);
  const dark=color('undershirt').lerp(color('hair'),.267),nose=color('coal').lerp(color('flue'),.283);
  const sock=color('thread').lerp(color('pavement'),.373);
  const dye=coat.clone();
  const copper=color('mill').lerp(color('wax'),.26);
  const root=coat.clone().lerp(dark,.68);
  for(let i=0;i<count;i++) {
    const x=positions[i*3],y=positions[i*3+1],z=positions[i*3+2],w=i*4;
    const leg=x>.03?FORE:HIND,front=leg===FORE;
    const id=firstBone((front?0:2)+(z<0?0:1));
    const lateral=Math.abs(z);
    const head=smooth(x+.21*(y-1.971),.893,1.058)*smooth(y,1.228,1.453);
    const crest=(1-head)*smooth(y+.31*x,1.516,2.084)*smooth(x,.237,.648);
    if(Math.max(head,crest)>.00002) {
      ids[w]=BONES.barrel;ids[w+1]=BONES.crest;ids[w+2]=BONES.skull;
      weights[w]=1-head-crest;weights[w+1]=crest;weights[w+2]=head;
    } else {
      // The ventral seam stays on the belly. Below the split in the
      // legs the inner cannon has full weight, just like the outer.
      const rootFade=1-smooth(y,front?.736:.783,front?1.388:1.452);
      const flank=.093+.148*smooth(y,.531,.901);
      const sideFade=smooth(lateral,0,flank);
      const axial=smooth(front?x:-x,.047,.489);
      const moving=rootFade*sideFade*axial;
      const elbow=1-smooth(y,leg[1][1]-.125,leg[1][1]+.142);
      const wrist=1-smooth(y,leg[2][1]-.081,leg[2][1]+.076);
      const hoof=1-smooth(y,leg[3][1]-.057,leg[3][1]+.051);
      if(hoof>0) {
        ids[w]=id+2;ids[w+1]=id+3;
        weights[w]=1-hoof;weights[w+1]=hoof;
      } else {
        ids[w]=BONES.barrel;ids[w+1]=id;ids[w+2]=id+1;ids[w+3]=id+2;
        weights[w]=1-moving;weights[w+1]=moving*(1-elbow);
        weights[w+2]=moving*elbow*(1-wrist);weights[w+3]=moving*elbow*wrist;
      }
    }
    const ripple=Math.cos(21.73*x+Math.sin(22.53*y)*2.73)*Math.sin(29.38*y+Math.cos(11.73*x)*1.38);
    const dapple=Math.sin(58*x+22*y+2.81*ripple)*Math.cos(54*y-26*z+2.78*Math.sin(x*31.217-y*11));
    let lustre=1;
    const flank=smooth(lateral,.157,.311);
    const shade=.843+.219*normal[i*3+1]+.067*ripple+.187*flank+.061*dapple;
    dye.copy(coat).lerp(dark,.936*(1-smooth(y,.643,1.091))+.286*smooth(y,1.347,1.839));
    const warmth=smooth(y,.616,1.145)*(1-smooth(y,1.263,1.504))*flank;
    dye.lerp(copper,warmth*(.391+.045*dapple));
    dye.lerp(copper,.143*smooth(lateral,.149,.311)*smooth(y,1.02,1.221));
    if(x<-.84)dye.lerp(dark,.537*smooth(-x,.834,1.01));
    if(x>.321&&x<.956)dye.lerp(copper,.157*smooth(y,1.534,1.911)*smooth(lateral,.071,.139));
    if(y<.731)dye.lerp(nose,.34*(1-smooth(y,.25,.731)));
    if(head>.5||crest>.3) {
      const hollow=Math.hypot((x-1.177)/.081,(y-1.974)/.062);
      const ridge=smooth(y+1.251*(x-1.18),1.938,2.065)*smooth(x,1.215,1.407);
      dye.lerp(copper,.387*ridge);
      dye.lerp(copper,.262*smooth(x,.906,1.204));
      dye.lerp(dark,.638*(1-smooth(hollow,.317,1.173))*smooth(lateral,.075,.124));
      const crease=Math.abs(hollow-.742+.04*ripple);
      dye.lerp(root,.373*(1-smooth(crease,.027,.106))*smooth(lateral,.097,.141));
      lustre*=.473+.527*smooth(hollow,.517,1.061);
      // Let the shade from the mane fall irregularly over the crest.
      const hairline=smooth(y-x*.418+ripple*.016,1.526,1.771)*(1-smooth(x,.942,1.093));
      dye.lerp(root,hairline*.919);
    }
    if(x>1.284) {
      dye.lerp(nose,.965*smooth(x-y*.28+.017*ripple,.821,1.065));
      const inLip=1-smooth(Math.abs(y-lip(x)),.0017,.009);
      const radius=recess(x,y);
      const nares=1-smooth(radius,.481,.971);
      lustre*=.201+.799*smooth(radius,.428,1.137);
      lustre*=1-.61*inLip;
      dye.multiplyScalar(1-.802*Math.max(inLip*smooth(x,1.338,1.431),nares));
    }
    if(front&&x>1.215&&y>1.577) {
      const width=.009+.024*smooth(y,1.841,2.051)+.004*ripple;
      const stripe=1-smooth(Math.abs(z+.007*ripple+.004*dapple),width*.23,width+.009);
      dye.lerp(sock,.76*stripe*smooth(normal[i*3],.31,.81)*smooth(y,1.673,1.759));
    }
    if(!front&&y<.41) {
      const lace=(z>0?.259:.211)+.018*ripple+.008*Math.cos(48*x);
      dye.lerp(sock,1-smooth(y,lace-.013,lace+.014));
    }
    dye.multiplyScalar(shade).toArray(pigment,i*3);
    hairline(uv,i,x,y,z);
    comb(x,y,z,slope.fromArray(normal,i*3),axis).multiplyScalar(127).round().toArray(fibres,w);
    fibres[w+3]=Math.round(127*lustre);
  }
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geometry.setAttribute('lay',new Int8BufferAttribute(fibres,4,true));
  geometry.setAttribute('color',new Float32BufferAttribute(pigment,3));
  geometry.setAttribute('skinIndex',new Uint16BufferAttribute(ids,4));
  geometry.setAttribute('skinWeight',new Float32BufferAttribute(weights,4));
  return geometry;
}

let sculpt;
export function horseSkin(sunlight) {
  const body=bakedPart('Mallow · continuous skin');
  if(!body&&!sculpt) {
    const {positions,triangles}=contour(anatomy(.0164));
    shape(positions,triangles);
    sculpt=bindSkin(positions,triangles);
  }
  const bones=ids.map(name=>{
    const bone=new Bone();
    bone.name=name;
    bone.matrixAutoUpdate=false;
    return bone;
  });
  const skin=new SkinnedMesh(body??sculpt,satin(sunlight));
  skin.name='Mallow · continuous skin';
  skin.add(...bones);
  skin.bind(new Skeleton(bones),new Matrix4());
  skin.castShadow=skin.receiveShadow=true;
  // Include the longest reach without recomputing a skinned sphere every
  // frame. Turning away in a busy street can cull the complete coat.
  skin.boundingSphere=new Sphere(new Vector3(.082,1.116,0),2.177);
  return {skin,bones};
}
