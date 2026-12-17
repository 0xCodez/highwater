import * as THREE from 'three';
import {TOKENS} from './tokens.js';

const size={width:1280,height:720};
const parameters=new URLSearchParams(location.search);
let stage;

export function createStage({background=TOKENS.highwater.smoked,near,far,fov}) {
  const scene=new THREE.Scene();
  const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(1);
  renderer.setSize(size.width,size.height,false);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const camera=new THREE.PerspectiveCamera(fov,size.width/size.height,near,far);
  Object.assign(renderer.domElement.style,{display:'block',width:'100vw',height:'100vh',objectFit:'contain',background});
  scene.background=new THREE.Color(background);
  stage={...size,scene,renderer,camera};
  return stage;
}

export function frozenTime(){
  const input=parameters.get('t');
  return input!==null&&Number.isFinite(+input)?Math.max(0,+input):null;
}

// Normal play owns the animation clock. A requested still runs exactly once.
// During a material breakdown, leave the original skinning and rig poses intact.
export async function run({update,render}) {
  await document.fonts.ready;
  const {scene,camera,renderer}=stage;
  const pass=parameters.get('pass');
  update(frozenTime()??0);
  if(pass!=='clay'&&pass!=='wire')return render();
  const neutral=TOKENS.pass;
  scene.background=new THREE.Color(neutral.background);
  scene.traverse(node=>{
    if(node.isPoints||node.isSprite||node.material?.transparent||node.material?.side===THREE.BackSide)node.visible=false;
  });
  const clay=new THREE.MeshStandardMaterial({color:neutral.clay,roughness:.85,side:THREE.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
  scene.overrideMaterial=clay;
  renderer.render(scene,camera);
  if(pass==='wire') {
    renderer.autoClear=false;
    scene.overrideMaterial=new THREE.MeshBasicMaterial({wireframe:true,color:neutral.wire});
    renderer.render(scene,camera);
  }
  window.__frameReady=true;
}
