import * as THREE from 'three';
import {color,mulberry32,getFile,clamp,TAU,smooth,mix} from './field.js';
import {inflate} from './bank-format.js';

const vector=(x,y,z)=>new THREE.Vector3(x,y,z);
const eyesAt={x:.03115,y:1.6795,z:.1375};
const shapes=['Mira','Ren','Kaya'];
const lightness=(key,amount=1)=>color(key).multiplyScalar(amount);
const shade=(key,other,t)=>color(key).lerp(color(other),t);
const square=x=>x*x;

// Leave the authored hand and boot bindings intact. Cut away only the old head
// and hat. The new head sits on the same neck pivot as the workwear rig.
export function fitJacket(levels,look) {
  const source=levels[0],position=source.attributes.position.clone();
  const female=look!==1;
  for(let k=0;k<position.count;k++) {
    const x=position.getX(k),y=position.getY(k),z=position.getZ(k),r=Math.abs(x);
    const hip=smooth(y,.51,.86)*(1-smooth(y,.97,1.18));
    const chest=smooth(y,1.17,1.32)*(1-smooth(y,1.34,1.51));
    const arm=1-smooth(r,.176,.268);
    const waist=smooth(y,.93,1.104)*(1-smooth(y,1.17,1.37));
    const shoulder=smooth(y,.984,1.419)*(1-smooth(r,.304,.518));
    const width=female?(1+(look===0?.051:.08)*hip-.144*waist*arm-.131*shoulder):1+.013*chest;
    const seam=female?.021*shoulder*smooth(r,.098,.252):0;
    const depth=female?1+(.052*chest-.103*waist+.055*hip)*arm:1;
    position.setXYZ(k,x*width,y-seam,z*depth);
  }
  return levels.map(level=>{
    const body=new THREE.BufferGeometry();
    for(const [name,value] of Object.entries(level.attributes))body.setAttribute(name,name==='position'?position:value);
    const triangles=level.index.array;
    const keep=[];
    for(let k=0;k<triangles.length;k+=3){
      const a=triangles[k],b=triangles[k+1],c=triangles[k+2];
      const slot=level.attributes.fabric.getY(a);
      const y=(position.getY(a)+position.getY(b)+position.getY(c))/3;
      if(y>1.568||(slot===0&&y>1.444)||slot===2||slot>=11&&slot<=14)continue;
      keep.push(a,b,c);
    }
    body.setIndex(keep);body.boundingSphere=level.boundingSphere;
    return body;
  });
}

export async function portraits() {
  const [packed,atlas]=await Promise.all([
    getFile('./cast/Town.faces').then(response=>response.arrayBuffer()).then(data=>inflate(new Uint8Array(data))),
    new THREE.TextureLoader().loadAsync('./cast/Town-face.webp')
  ]);
  atlas.colorSpace=THREE.SRGBColorSpace;atlas.flipY=false;atlas.anisotropy=2;
  const decoder=new TextDecoder(),header=new DataView(packed.buffer,packed.byteOffset);
  if(decoder.decode(packed.subarray(0,4))!=='HWF1')throw Error('Unsupported portrait mesh');
  const length=header.getUint32(4,true);
  const metadata=JSON.parse(decoder.decode(packed.subarray(8,length+8)));
  let offset=packed.byteOffset+8+length;
  const forms=metadata.map(({name,vertices,indices},look)=>{
    if(name!==shapes[look])throw Error('Unexpected face index');
    const values=new Float32Array(packed.buffer,offset,vertices*5);offset+=values.byteLength;
    const triangles=new Uint16Array(packed.buffer,offset,indices);offset+=triangles.byteLength;
    offset+=(4-offset%4)%4;
    return face(values,triangles,look,atlas);
  });
  return forms;
}

function face(values,triangles,look,atlas) {
  const count=values.length/5;
  const points=new Float32Array(count*3),uv=new Float32Array(count*2);
  const pigment=new Float32Array(count*3);
  const blink=new Float32Array(count*3),voice=new Float32Array(count*3),smile=new Float32Array(count*3);
  const random=mulberry32(9109+look);
  const complexion=lightness('glint',[1.27,.94,.706][look]).lerp(color('noon'),[.11,.12,.21][look]);
  const blush=color('jewel'),shade=color('shadowRoot');
  const iris=eyesAt;
  for(let i=0;i<count;i++) {
    const x=values[i*5],y=values[i*5+1],z=values[i*5+2],u=values[i*5+3],v=values[i*5+4];
    const r=Math.abs(x);
    points[i*3]=x;points[i*3+1]=y;points[i*3+2]=z;
    const onFace=u>.626&&v>.127&&v<.872;
    uv[i*2]=onFace?(u-.625)/.375:.43;
    uv[i*2+1]=onFace?(v-.125)/.75:.344;
    const lipY=[1.618,1.6165,1.616][look];
    const mouth=Math.exp(-square(x/.023)-square((y-lipY)/.009))*smooth(z,.134,.162);
    const cheek=Math.exp(-square((r-.041)/.027)-square((y-1.648)/.022))*smooth(z,.083,.135);
    const socket=Math.exp(-square((r-.031)/.029)-square((y-1.685)/.011))*smooth(z,.121,.147);
    const temple=smooth(y,1.696,1.727)*.3;
    const dye=complexion.clone().lerp(blush,mouth*(look===1?.23:.52)+cheek*.16)
      .lerp(shade,socket*.29+temple);
    let tone=mix(.54,1,smooth(y,1.512,1.58))*(.972+.056*random());
    // The undertone and beard shadow sit in the actual skin surface, never a
    // rigid moustache floating in front of an animated mouth.
    if(look===1){
      const beard=1-smooth(y,1.594+r*.43,1.604+r*.46);
      const stubble=beard+Math.exp(-square((y-1.628+r*.27)/.006)-square(x/.026));
      tone*=1-clamp(stubble)*(.29+.17*random())*smooth(z,.053,.113);
    }
    dye.multiplyScalar(tone).toArray(pigment,i*3);
    const dx=r-iris.x,dy=y-iris.y;
    const upper=dy>0;
    const close=(1-smooth(Math.abs(dx),.012,.021))*(1-smooth(Math.abs(dy),.006,.018))*smooth(z,.125,.149);
    const lid=iris.y-.0014+.04*dx;
    blink[i*3+1]=(lid-y)*close*(upper?1.115:1.15);
    blink[i*3+2]=(.0037+.00052*Number(upper))*close;
    const jaw=smooth(z,.094,.15)*(1-smooth(y,lipY-.005,lipY+.003));
    voice[i*3+1]=-.0039*jaw;
    voice[i*3+2]=-.0013*jaw;
    const grin=Math.exp(-square((r-.022)/.012)-square((y-lipY)/.018))*smooth(z,.109,.157);
    smile[i*3+1]=.0046*grin;
    smile[i*3]=.0023*grin*Math.sign(x);
  }
  const face=new THREE.BufferGeometry();
  face.setAttribute('position',new THREE.BufferAttribute(points,3));
  face.setAttribute('color',new THREE.BufferAttribute(pigment,3));
  face.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  face.setIndex(new THREE.BufferAttribute(triangles,1));
  face.computeVertexNormals();
  face.morphTargetsRelative=true;
  face.morphAttributes.position=[blink,voice,smile].map(values=>new THREE.BufferAttribute(values,3));
  const skin=new THREE.MeshStandardMaterial({map:atlas,vertexColors:true,roughness:.548});
  const first=new THREE.Mesh(face,skin);
  first.castShadow=true;first.receiveShadow=true;
  first.name='Face';
  const group=new THREE.Group();group.add(first);
  group.name=shapes[look];
  details(group,first,look);
  return group;
}

// A single indexed surface per finish keeps fine strands, eyelids and cloth
// folds affordable. All dimensions are in the bind-space of the adult rig.
export class Detail {
  constructor() {
    this.positions=[];this.colours=[];this.indices=[];this.uv=[];
  }
  grid(width,rows,pigment,point,reverse=false,loop=true) {
    const start=this.positions.length/3;
    const stride=width+(loop?0:1);
    for(let j=0;j<=rows;j++)for(let i=0;i<stride;i++){
      const u=i/width,v=j/rows;
      const p=point(u,v,i,j),dye=typeof pigment==='function'?pigment(u,v):pigment;
      this.positions.push(p.x,p.y,p.z);this.colours.push(dye.r,dye.g,dye.b);this.uv.push(u,v);
      if(j===rows||i===width)continue;
      const a=start+j*stride+i,b=start+j*stride+(i+1)%stride,c=b+stride,d=a+stride;
      if(reverse)this.indices.push(a,d,c,a,c,b);
      else this.indices.push(a,b,c,a,c,d);
    }
  }
  ellipsoid(dye,p,rx,ry,rz,width=14,rows=9) {
    this.grid(width,rows,dye,(u,v)=>{
      const lat=(v-.5)*3.1413;
      return vector(p.x+rx*Math.sin(u*TAU)*Math.cos(lat),p.y+ry*Math.sin(lat),p.z+rz*Math.cos(u*TAU)*Math.cos(lat));
    });
  }
  cord(dye,spine,radius,sides=5,rows=spine.length*2,flat=1) {
    const curve=new THREE.CatmullRomCurve3(spine);
    const path=curve.getPoints(rows);
    const frames=curve.computeFrenetFrames(rows,false);
    this.grid(sides,rows,dye,(u,v,i,j)=>{
      const r=typeof radius==='function'?radius(v):radius;
      return path[j].clone().addScaledVector(frames.normals[j],r*Math.cos(u*TAU))
        .addScaledVector(frames.binormals[j],r*Math.sin(u*TAU)*flat);
    });
  }
  panel(name,roughness=.635,metalness=.014) {
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(this.colours,3));
    if(this.uv.length*3===this.positions.length*2)geometry.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    geometry.setIndex(this.indices);geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness,metalness,side:THREE.DoubleSide}));
    mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;
    return mesh;
  }
}

function details(group,head,look) {
  const iris=new Detail(),brow=new Detail();
  const glint=lightness('glint',2.26),pupil=color('pupil').multiplyScalar(.46);
  const whites=shade('sclera','cloud',.115).multiplyScalar(.82);
  const eyeColour=color(['riverEye','honey','brow'][look]);
  const hairShade=color(['shadowRoot','brow','hair'][look]);
  const random=mulberry32(1551+look);
  const ray=new THREE.Raycaster(vector(0,0,0),vector(0,0,-1));
  head.updateMatrixWorld(true);
  function outer(x,y) {
    ray.ray.origin.set(x,y,.26);
    return ray.intersectObject(head,false)[0]?.point.z??.15;
  }
  const eye=eyesAt;
  for(const side of [-1,1]) {
    const centre=vector(side*eye.x,eye.y,eye.z);
    const r=.01533;
    iris.ellipsoid(whites,centre,r,r,r,22,13);
    const front=centre.clone();front.z+=r;
    iris.grid(34,7,(u,v)=>eyeColour.clone().multiplyScalar(.216+.574*Math.sin(Math.PI*v)+.26*random()),(u,v)=>{
      const ring=.00646*(1-v*.98);
      return vector(front.x+ring*Math.sin(TAU*u),front.y+ring*Math.cos(TAU*u),centre.z+Math.sqrt(r*r-ring*ring)+.000152);
    },true);
    iris.ellipsoid(pupil,vector(front.x,front.y,front.z+.00019),.0033,.0033,.00034,15,6);
    iris.ellipsoid(glint,vector(front.x-.0022,front.y+.0021,front.z+.00053),.00069,.00074,.00033,8,5);
    const curve=[];
    for(let i=0;i<=15;i++){
      const t=i/15;
      const x=side*(.011+.046*t);
      const y=eye.y+(look===1?.0109:.0132)+Math.sin(t*Math.PI*.953)*.0057-.0021*t;
      curve.push(vector(x,y,outer(x,y)+.00146));
    }
    brow.cord(hairShade,curve,u=>(look===1?.0031:.0024)*(.35+.65*Math.sin((u+.11)*2.81))*(1-smooth(u,.69,1)*.85),6,17,.61);
    for(let k=0;k<46;k++) {
      const a=Math.floor(random()*15),v=random();
      const start=curve[a].clone().lerp(curve[a+1],v);
      start.y-=.0023*random();start.z+=.00058;
      const end=start.clone();end.x+=side*(.0016+.0011*random());end.y+=.0029*random();
      brow.cord(hairShade,[start,end],u=>.00042*(1-u*.93),3,2);
    }
  }
  // Align short lashes to each new eyelid and close them with its morph.
  const lashes=new Detail();
  for(const side of [-1,1]) {
    const lid=[];
    for(let i=0;i<=14;i++){
      const t=i/14;
      const y=eye.y-.00054+.00644*Math.sin(t*Math.PI)+.0008*t;
      const x=side*(eye.x-.0122+.026*t);
      const depth=Math.max(outer(x,y+.0004),eye.z+Math.sqrt(Math.max(0,.000219-square(x-side*eye.x)-square(y-eye.y))));
      lid.push(vector(x,y,depth+.00024));
    }
    lashes.cord(hairShade,lid,u=>.000595*(.62+Math.sin(Math.PI*u)),4,15);
    for(let k=2;k<14;k++){
      const root=lid[k];
      const end=root.clone().add(vector(.00126*side,.00077+random()*.00041,look===1?.00122:.00219));
      lashes.cord(hairShade,[root,end],u=>.000296*(1-.94*u),3,2);
    }
  }
  const line= lashes.panel('Eyelashes',.72);
  const rest=line.geometry.attributes.position;
  const motion=new Float32Array(rest.count*3);
  for(let k=0;k<rest.count;k++) {
    motion[k*3+1]=eye.y-.00139-rest.getY(k);
    motion[k*3+2]=.0032;
  }
  line.geometry.morphTargetsRelative=true;
  line.geometry.morphAttributes.position=[new THREE.BufferAttribute(motion,3)];
  line.updateMorphTargets();
  group.add(iris.panel('Eyes',.21,.021),brow.panel('Brows'),line);
  group.add(hair(look));
}

function hair(look) {
  const strand=new Detail();
  const random=mulberry32(663+look);
  const mira=look===0,ren=look===1,kaya=look===2;
  const root=shade(['hair','soot','pupil'][look],['seam','hair','hair'][look],[.44,.72,.31][look]);
  const lit=color(['wax','cork','seam'][look]);
  const tone=(lift=.15)=>root.clone().lerp(lit,lift);
  const cx=mira?-.017:kaya?.003:-.008;
  const center=ren?.056:.068;
  const raise=kaya?.139:ren?.13:.14;
  const cut=(angle,v,offset=0)=>{
    const a=angle;
    const front=Math.cos(a),side=Math.sin(a);
    const turn=smooth(front,.019,.895);
    const fringe=1.694+.037*turn-(ren?.035:.056)*(1-smooth(front,-.79,-.03))
      -.013*Math.abs(side)+.0032*Math.sin(7*a+.58);
    const low=Math.asin(clamp((fringe-1.674)/raise,-.89,.89));
    const lat=mix(low,Math.PI*.499,v);
    const radius=Math.cos(lat);
    const ripple=.0015*Math.sin(13*a+6*v)+.0012*Math.sin(36*a+4.3*v)+offset;
    const wide=ren?.091:kaya?.095:.09;
    return vector(cx*Math.pow(v,1.6)+(wide+ripple)*side*radius,
      1.674+(raise+ripple*radius)*Math.sin(lat),center+((ren?.121:.113)+ripple)*front*radius);
  };
  strand.grid(74,15,(u,v)=>tone(.02+.078*v+.018*Math.sin(u*TAU*25+v*5)),(u,v)=>cut(u*TAU,v));
  const clumps=kaya?36:ren?46:38;
  for(let k=0;k<clumps;k++) {
    const angle=(k+random()*.62)/clumps*TAU;
    const curl=kaya?.057:ren?.16:.26;
    const hue=(ren?.21:.32)*random();
    const radius=(mira?.009:kaya?.0105:.0081)*(.76+.37*random());
    const path=[];
    for(let n=0;n<9;n++){
      const v=.016+n*.123;
      const a=angle+curl*Math.sin(v*(ren?11:6)+.29*k)*Math.sin(Math.PI*v)+v*.16;
      const point=cut(a,v,.0011);
      if(n===0)point.y-=(ren?.002:.008)*random();
      if(ren)point.y+=.004*Math.sin(4*v*TAU+k);
      path.push(point);
    }
    strand.cord((u,v)=>tone((hue+.013)*(.64+.36*Math.sin(v*2.9))),path,
      v=>radius*(.13+.86*Math.sin(v*3.12)),5,11,.68);
  }
  if(mira) {
    // A loose, side-parted bob with two curved temple locks tucked behind
    // the ears. Uneven ends and a few isolated flyaways break the silhouette.
    for(const side of [-1,1]) {
      for(let k=0;k<12;k++){
        const ratio=k/11,wave=random();
        const s=side*(.079+.013*random());
        const end=1.512+.066*random()+ratio*.032;
        const pull=.006+.012*random();
        const sweep=[
          vector(cx*.9,1.812-.009*ratio,.091-.093*ratio),
          vector(.061*side,1.784,.093-.112*ratio),
          vector(s,1.693,.088-.111*ratio),
          vector(s+.007*side,1.629,.041-.096*ratio),
          vector(s-.014*side,1.586,.024-.078*ratio),
          vector(s+.005*side,end+.013,.052-.091*ratio),
          vector(s+side*.019,end,.041-.093*ratio)];
        const r=.016+pull*.24;
        strand.cord(tone(.046+.134*wave),sweep,v=>r*(.54+.49*Math.sin(Math.PI*v))*(1-.96*smooth(v,.69,1)),6,13,.9);
        const fine=sweep.map((point,index)=>point.clone().add(vector(side*r*.62,.0042*Math.sin(index*3+k),r*.38)));
        strand.cord(tone(.153+.23*random()),fine,v=>.00185*(1-v*.97),4,14);
      }
      for(let k=0;k<9;k++){
        const high=k/8;
        const flow=[vector(cx,1.806,.104),vector(cx+side*.024,1.79,.149),vector(side*.054,1.744+.018*high,.143-.029*high),
          vector(side*.073,1.71+.024*high,.118-.018*high),vector(side*.085,1.668,.106-.025*high),
          vector(side*.069,1.634+.029*high,.09-.034*high)];
        const r=k<4?.009:.0036;
        strand.cord(tone(.09+.234*random()),flow,v=>r*(1-.94*smooth(v,.53,1)),5,12);
      }
    }
    for(let k=0;k<24;k++) {
      const v=k/23;
      const side=k<13?1:-1;
      const amount=side>0?v*1.81:(v-.54)*2.167;
      const end=1.694+.019*Math.sin(k*.77)+.012*amount;
      const path=[
        vector(cx*.79,1.797+.008*random(),.102),
        vector(cx+side*.013,1.785+.01*amount,.136),
        vector(cx+side*.033,1.753+.02*amount,.166-.007*amount),
        vector(side*.034,1.728+.021*amount,.162+.004*random()),
        vector(side*.059,1.703+.022*amount,.148-.011*amount),
        vector(side*.068,end,.128-.011*amount)
      ];
      const width=.0022+.0046*random();
      strand.cord(tone(.116+.23*random()),path,u=>width*(1-.985*smooth(u,.451,1)),5,13,.64);
    }
    for(let k=0;k<14;k++) {
      const s=(k-6.5)/6.5;
      strand.cord(tone(.014+.1*random()),[vector(s*.051,1.759,-.014),vector(s*.068,1.677,-.052),vector(s*.074,1.593,-.044),vector(s*.086,1.529+.032*random(),-.017)],v=>.019*(1-.97*smooth(v,.67,1)),5,9);
    }
  } else if(kaya) {
    // Coils fold around the crown in a high wrapped knot. Locs at the temples
    // share the same direction as the band so it reads cleanly in profile.
    const knot=vector(.004,1.828,-.021);
    const brass=color('inlay');
    strand.ellipsoid(root,knot,.074,.067,.077,22,12);
    for(let k=0;k<27;k++){
      const a=k*TAU/27,track=[];
      const radius=.0076+.007*random();
      for(let n=0;n<=8;n++){
        const v=n/8,t=(v-.46)*2.95;
        const turn=a+t*.48;
        const r=.071*Math.cos(t);
        track.push(vector(knot.x+r*Math.cos(turn),knot.y+.064*Math.sin(t),knot.z+r*Math.sin(turn)));
      }
      strand.cord(tone(.11*random()),track,radius,5,11);
    }
    for(let side of [-1,1]){
      for(let k=0;k<5;k++){
        const path=[vector(.065*side,1.747,.113),vector(.086*side,1.701,.094-k*.012),vector(.091*side,1.651,.082-k*.022),
          vector(.083*side,1.602,.053-k*.016),vector(.079*side,1.585+k*.011,.058-k*.016)];
        strand.cord(tone(.17*random()),path,u=>.0061*(1-u*.28),5,10);
        if(!k)strand.ellipsoid(brass,path[3],.0076,.0092,.0076,8,5);
      }
    }
    for(let k=0;k<3;++k) {
      const band=[];
      for(let n=0;n<=32;n++) {
        const u=n*TAU/32;
        band.push(vector(.094*Math.sin(u),1.728+.005*k-.002*Math.cos(u),.066+.115*Math.cos(u)));
      }
      strand.cord(k===2?brass:color('patina'),band,k===2?.0025:.0056,6,34);
    }
  } else {
    for(let k=0;k<21;k++){
      const x=(k*.1-1)*.071;
      const v=Math.abs(x/.071);
      const j=.006*random(),w=Math.sin(k*1.36);
      const path=[vector(x*.48,1.791,.032),vector(x*.876,1.803-.023*v+j,.088),vector(x+.011,1.779-.027*v+.009*w,.146-.04*v),
        vector(x+.007,1.752-.021*v,.164-.046*v),vector(x-.006,1.731-.012*v+.011*w,.17-.049*v),vector(x-.012,1.721-.015*v+.008*w,.155-.05*v)];
      strand.cord(tone(.14*random()),path,t=>.0093*(.37+.78*Math.sin(Math.PI*t))*(1-.98*smooth(t,.81,1)),7,14);
    }
    for(const side of [-1,1]){
      strand.cord(root,[vector(side*.066,1.753,.085),vector(side*.078,1.682,.092),vector(side*.07,1.632,.092)],v=>.014*(1-v*.76),6,8);
    }
  }
  const locks=strand.panel('Locks',.545);
  locks.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 vFilament;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vFilament = uv;
    `);
    shader.fragmentShader='varying vec2 vFilament;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      float line = 32.0 * vFilament.x + 0.38 * sin(6.2 * vFilament.y + vFilament.x * 4.1);
      float edge = 1.0 - smoothstep(0.2, 0.65, fwidth(line));
      float gloss = 0.24 * sin(line * 6.283) + 0.105 * cos(line * 17.4);
      diffuseColor.rgb *= 1.16 + edge * gloss;
    `);
  };
  return locks;
}
