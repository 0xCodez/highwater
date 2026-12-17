import * as THREE from 'three';
import {color,mulberry32,range,TAU} from './field.js';
import {Detail} from './town-portraits.js';
import {box} from './town-props.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const WAX=color('wax'),WOOD=color('cedar'),HEMP=color('cord'),OIL=color('seam');
const RED=color('poppy'),LINEN=color('quartz'),WHEAT=color('straw'),FOIL=color('inlay');
const AWNING={left:3.123,right:6.41,top:29.36,front:-2.725,wall:-4.663};
const LOAVES={x:2.291,y:26.48,z:2.982,w:1.126,d:.638,h:.805};

function awning(form,cloth) {
  const {left,right,top,front,wall}=AWNING;
  const width=right-left,span=front-wall;
  // Sloping canvas with sewn scallops under the eaves. Its steel brackets
  // hang off the wall so the whole stone lane stays open to horse traffic.
  const n=11,checker=[color('flag'),color('tag')];
  for(let i=0;i<n;i++){
    const x=left+width*i/n;
    const pigment=checker[i%2];
    const seam=(u,v)=>pigment.clone().multiplyScalar(.94-.23*Math.pow(Math.cos(Math.PI*u),8)+.081*Math.sin(u*9.19+v));
    const drop=u=>.024*Math.sin(Math.PI*u);
    cloth.grid(8,8,seam,(u,v)=>V(x+u*width/n,
      top-.391*v-.096*Math.sin(v*Math.PI)-drop(u),wall+v*span),false,false);
    cloth.grid(8,6,seam,(u,v)=>V(x+u*width/n,top-.392-drop(u)-v*(.138+.084*Math.sin(u*Math.PI)),
      front+.019*Math.sin(v*Math.PI)-.011*Math.cos(TAU*u)),true,false);
    const border=[];
    for(let k=0;k<=8;k++){
      const u=k/8;
      border.push(V(x+u*width/n,top-.53-.108*Math.sin(u*Math.PI),front-.011*Math.cos(TAU*u)));
    }
    form.cord(HEMP,border,.006,5,8);
  }
  box(form,WOOD,(left+right)/2,top-.056,wall,width+.19,.128,.14);
  box(form,OIL,(left+right)/2,top-.452,front-.039,width+.112,.079,.061);
  for(const x of [left+.162,right-.162]){
    box(form,WOOD,x,top-.41,wall,.107,.781,.108);
    form.cord(HEMP,[V(x,top-.067,wall),V(x,top-.425,front-.041)],.034,7,2);
    form.cord(OIL,[V(x,top-.745,wall),V(x,top-.318,wall+.99)],.041,7,2);
    form.ellipsoid(FOIL,V(x,top-.449,front+.005),.049,.048,.038);
  }
  for(const x of [3.565,5.43]) {
    const anchor=V(x,top-.928,front-.141);
    form.cord(OIL,[anchor,V(x,top-.414,front-.047)],.008,5,3);
    form.ellipsoid(color('pollen'),anchor,.094,.156,.094);
    for(const sign of [-1,1])form.ellipsoid(FOIL,anchor.clone().add(V(0,.145*sign,0)),.08,.034,.08);
    for(let k=0;k<6;k++) {
      const angle=TAU*k/6;
      const line=[-.141,0,.141].map(y=>{
        const r=.101-.21*Math.abs(y);
        return anchor.clone().add(V(Math.sin(angle)*r,y,Math.cos(angle)*r));
      });
      form.cord(OIL,line,.005,4,4);
    }
  }
}

function harvest(form,cloth,random) {
  // CrateStack top, in the native builder's metre coordinates.
  const x=4.955,z=-3.753,y=27.057;
  box(form,WOOD,x,y+.054,z,1.28,.109,.798);
  box(form,LINEN,x,y+.123,z,1.303,.032,.814);
  cloth.grid(20,8,(u,v)=>Math.sin(u*TAU*3)>.22?color('enamel'):color('tag'),
    (u,v)=>V(x-.647+u*1.294,y+.139-v*(.29+.044*Math.sin(u*7)),z+.409+.034*v*Math.sin(u*27.3)),true,false);
  const entries=['poppy','willow','pollen'];
  for(let j=0;j<3;j++) {
    const shade=color(entries[j]);
    const cx=x-.426+j*.426;
    box(form,OIL,cx,y+.146,z,.404,.027,.741);
    for(const side of [-1,1]){
      for(const h of [.182,.242]){
        box(form,h>.23?WOOD:HEMP,cx+.194*side,y+h,z,.015,.047,.739);
        box(form,h>.23?WAX:HEMP,cx,y+h,z+.363*side,.401,.047,.02);
      }
      for(const end of [-1,1])box(form,OIL,cx+.17*end,y+.228,z+.34*side,.027,.162,.028);
    }
    for(let i=0;i<20;i++){
      const dx=i%3-1,dz=Math.floor(i/3)-2.98;
      const centre=V(cx+dx*.108+.018*random(),y+.26+.043*random(),z+dz*.096+.007*random());
      const tint=shade.clone().multiplyScalar(.79+.411*random());
      form.ellipsoid(tint,centre,.056,.051,.056,7,5);
      if(i%3!==1)form.ellipsoid(color('leaf'),centre.clone().add(V(.011,.049,-.003)),.024,.006,.012,5,3);
    }
  }
}
function bread(form,cloth,random) {
  const {x,y,z,w,d,h}=LOAVES;
  const top=y+h;
  for(const s of [-1,1]) {
    const px=x+s*w*.413;
    for(const dir of [-1,1]){
      form.cord(WOOD,[V(px,y-.048,z+d*.422*dir),V(px,y+h-.066,z-d*.422*dir)],.037,6,3);
    }
    box(form,OIL,px,top-.108,z,.077,.101,.584);
  }
  box(form,WOOD,x,y+.299,z,.99,.078,.058);
  box(form,WAX,x,top-.044,z,w,.088,d);
  const checked=(u,v)=>{
    const plaid=(Math.sin(u*TAU*5)>0?.407:0)+(Math.sin(v*TAU*4)>0?.407:0);
    return LINEN.clone().lerp(RED,plaid);
  };
  cloth.grid(32,20,checked,(u,v)=>V(x+(u-.5)*w,top+.004,z+(v-.5)*d),true,false);
  cloth.grid(32,12,checked,(u,v)=>V(x+(u-.5)*w,
    top+.004-v*(.201+.031*Math.sin(u*5.6)),z-d*.5-.017*v*Math.cos(29*u)),false,false);
  // Split crusts, side slashes and a flour-dusted rim on each loaf.
  for(let i=0;i<12;i++){
    const px=x-.421+.169*(i%6),pz=z-.132+Math.floor(i/6)*.267;
    const baked=WAX.clone().lerp(WHEAT,random()*.61);
    form.ellipsoid(baked,V(px,top+.053,pz),.077,.059,.127,9,6);
    for(let k=-1;k<=1;k++){
      const score=V(px,top+.111-.008*Math.abs(k),pz+.055*k);
      form.ellipsoid(HEMP,score,.047,.006,.006,7,3);
    }
  }
}

export function market(world) {
  const {scene,scenery,actor}=world;
  const form=new Detail(),cloth=new Detail(),random=mulberry32(81426);
  awning(form,cloth);harvest(form,cloth,random);bread(form,cloth,random);
  const wares=form.panel('Morning produce',.734);
  const textiles=cloth.panel('Mill canvas',.826);
  textiles.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 vCanvas;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vCanvas = uv;
    `);
    shader.fragmentShader='varying vec2 vCanvas;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 lines = vec2(18.0, 45.0) * vCanvas;
      vec2 thread = (1.0 - smoothstep(vec2(0.19), vec2(0.6), fwidth(lines))) * sin(6.2831853 * lines);
      diffuseColor.rgb *= 1.0 + dot(thread, vec2(0.061,0.077));
    `);
  };
  scene.add(wares,textiles);
  const {x,y,z,w,d,h}=LOAVES;
  const bench=new THREE.BoxGeometry(w,h,d);
  bench.computeBoundingBox();
  const slot=Math.max(0,scenery.contact.slots.indexOf('Wood'));
  bench.setAttribute('materialId',new THREE.Uint8BufferAttribute(new Uint8Array(bench.attributes.position.count).fill(slot),1));
  scenery.contact.register({key:'BreadTable',floor:true,n:1,placements:[x,z,y+h*.5,0,1,1,1,0,0]},bench);
  return ()=>{
    const enabled=range(actor.pos,4,0)<38&&Math.abs(actor.pos.y-26.5)<12;
    wares.visible=textiles.visible=enabled;
  };
}
