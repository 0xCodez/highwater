import {DataTexture,LinearFilter,LinearMipmapLinearFilter,MeshPhysicalMaterial,RepeatWrapping,RGBAFormat} from 'three';
import {brushedTile} from './horse-cache.js';
import {clamp,color,mulberry32,smooth} from './field.js';

export function comb(x,y,z,normal,direction) {
  const face=smooth(x,.952,1.161)*smooth(y,1.307,1.536);
  const turn=smooth(x,.247,.761)*smooth(y,1.029,1.721);
  const flank=smooth(-x,.281,.556);
  const leg=1-smooth(y,.547,.994);
  const ripple=Math.sin(x*29.1+z*13.7+Math.sin(y*7.71));
  direction.set(-1+.163*ripple+face*1.934+leg*.911,-.169-.857*turn-.321*flank-.913*leg,
    (z<0?-1:1)*(.106+.181*turn+.042*ripple));
  direction.addScaledVector(normal,-normal.dot(direction));
  if(direction.lengthSq()<.001)direction.set(-normal.y,normal.x,0);
  return direction.normalize();
}
// Pigment follows the nap. Root direction on the neck differs from the
// face, where fibres run down the nasal bone, and turns at the flank whorl.
export function hairline(uv,i,x,y,z) {
  const side=Math.abs(z);
  const neck=smooth(x,.236,.537)*smooth(y,1.249,1.83);
  const face=smooth(x,.942,1.113)*smooth(y,1.367,1.663);
  const flank=smooth(-x,.279,.557);
  const muzzle=smooth(x,1.375,1.514);
  const stream=(x-.229*z)+.061*Math.sin(y*6.73+x*4.37)-.33*(y-1.854)*face+.26*(1-neck)*flank*(y-1.265);
  const crown=neck*(x-.467)*.583;
  const grain=y-crown+face*(x-1.079)*1.726+.74*flank*(x+.473)+.049*Math.sin(x*8.7-y*1.62)
    +.069*Math.sin(x*6.18+y*3.52+side*2.03)+.034*z+.412*side;
  const fetlock=1-smooth(y,.659,1.083);
  const poll=smooth(y,1.736,2.051);
  const orbit=1-smooth(Math.hypot((x-1.175)/.103,(y-1.985)/.073),.431,1.148);
  const arc=orbit*(x-1.175);
  uv[i*2]=3.61*(stream+fetlock*(y-.94)+.04*muzzle+arc*.632);
  uv[i*2+1]=5.47*(grain-fetlock*(y-.931+x*.518)+.346*poll*(side-.096)-.967*arc);
}

// R is common albedo and micro relief. G controls fibre polish. B gives
// separate, discontinuous guard hairs for the specular edge. Texture space
// is linear. Horizontal wrapping preserves each short stroke across seams.
let tile;
function strokes(size) {
  const mask=size-1;
  const noise=mulberry32(72891);
  const pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++) {
    let trace=noise();
    for(let x=0;x<size;x++) {
      trace=.873*trace+.127*noise();
      const q=(y*size+x)*4;
      const grain=.257*noise()+.743*trace;
      pixels[q]=Math.round(111+121*grain);
      pixels[q+1]=Math.round(215+38*noise());
      pixels[q+2]=Math.round(157+64*noise());
      pixels[q+3]=255;
    }
  }
  for(let i=0;i<43818;i++) {
    const x=Math.floor(noise()*size),y=noise()*size;
    const length=4+Math.floor(noise()*21),slope=noise()*.237-.118;
    const gleam=69*noise()-29,curve=noise()-.5;
    for(let k=0;k<length;k++) {
      const t=k/length,a=k*slope+1.73*curve*t*(1-t)+y;
      const q=4*(((x+k)&mask)+size*(Math.floor(a)&mask));
      const fade=gleam*(1-t*t);
      pixels[q]=clamp(Math.round(pixels[q]+fade),75,255);
      pixels[q+1]=clamp(Math.round(pixels[q+1]-.76*fade),104,255);
      pixels[q+2]=clamp(Math.round(pixels[q+2]+fade*1.167),72,255);
    }
  }
  return pixels;
}
export function velvet() {
  if(tile)return tile;
  const size=512;
  const pixels=brushedTile()??strokes(size);
  tile=new DataTexture(pixels,size,size,RGBAFormat);
  tile.wrapS=tile.wrapT=RepeatWrapping;
  tile.magFilter=LinearFilter;tile.minFilter=LinearMipmapLinearFilter;
  tile.generateMipmaps=true;tile.needsUpdate=true;
  tile.anisotropy=4;
  tile.name='Mallow · brushed fibres';
  return tile;
}

// View-dependent grazing lobe from the bright sky and the darker ground,
// broadened along the fibres. The real sun and cast shadows come from the
// standard three.js lighting pass. No photographic or baked lighting.
export const coatUniforms=`
  uniform float coatFill;  // ambient strength at this hour
  uniform vec3 coatCloud;  // tint of the upper hemisphere
  uniform vec3 coatSky;    // colour at the horizon
  uniform float coatRoof;  // architectural shelter
`;
export function reflectSky(shader,sunlight) {
  shader.uniforms.coatFill=sunlight.uFill;
  shader.uniforms.coatCloud=sunlight.uCloud;
  shader.uniforms.coatSky=sunlight.uSky;
  shader.uniforms.coatRoof=sunlight.uShelter;
  shader.fragmentShader=coatUniforms+shader.fragmentShader;
}
const nap=`
  vec3 toEye=normalize(vViewPosition);
  vec3 up=viewMatrix[1].xyz;
  vec3 glassRay=reflect(-toEye,normal);
  float skyFacing=clamp(.55+.52*dot(normal,up),0.,1.);
  float glassUp=dot(glassRay,up);
  float glancing=1.-clamp(dot(normal,toEye),0.,1.);
  float sheenRing=pow(glancing,2.7);
  float skylight=coatFill*(1.-.69*coatRoof);
  float pigment=sampledDiffuseColor.r;
  vec3 groom=normalize(fibreAxis.xyz);
  float tangentLight=dot(groom,normalize(up+toEye));
  float brushed=exp(-4.41*tangentLight*tangentLight);
  float horizon=smoothstep(-.174,.453,glassUp);
  float canopy=max(0.,glassUp);
  float secondary=exp(-17.8*(tangentLight+.427)*(tangentLight+.427));
  float mirror=(.0046+.034*horizon+.122*canopy*canopy+.189*sheenRing);
  mirror*=.518+.934*brushed+.291*secondary;
  mirror*=(.239+1.071*pigment)*fibreAxis.w;
  vec3 silk=mix(coatSky,coatCloud,.64+.29*canopy);
  outgoingLight+=skylight*(diffuseColor.rgb*(.32+.243*skyFacing)
    +silk*mirror*(.374+.626*skyFacing));
  #include <opaque_fragment>`;

export function satin(sunlight) {
  const map=velvet();
  const surface=new MeshPhysicalMaterial({vertexColors:true,roughness:.578,map,roughnessMap:map,
    bumpMap:map,bumpScale:.00046,metalness:0,sheen:.37,sheenColor:color('slate').lerp(color('hide'),.484),sheenRoughness:.413});
  if(sunlight)surface.onBeforeCompile=shader=>{
    reflectSky(shader,sunlight);
    shader.vertexShader=`attribute vec4 lay;
      varying vec4 fibreAxis;
      `+shader.vertexShader.replace('#include <skinnormal_vertex>',`
        #include <skinnormal_vertex>
        fibreAxis=vec4(normalize(normalMatrix*mat3(skinMatrix)*lay.xyz),lay.w);`);
    shader.fragmentShader=`varying vec4 fibreAxis;
      `+shader.fragmentShader.replace('#include <map_fragment>',`
      vec4 sampledDiffuseColor=texture2D(map,vMapUv);
      float grain=.72*sampledDiffuseColor.r+.28*texture2D(map,vMapUv*2.173+vec2(.22,.94)).r;
      diffuseColor.rgb*=max(.213,grain*1.812-.337);`)
      .replace('#include <opaque_fragment>',nap);
  };
  surface.name='Mallow · seal brown coat';
  return surface;
}
