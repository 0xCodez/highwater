// The four little CRTs share two 16:9 frames exposed from the actual
// tripods. This one-time, flat-lit depth pass uses the set's indexed
// colours in the pavilion frame. It needs no GPU readback, new shader
// variant, offscreen render, scene traversal or WebGL state change.
import {DataTexture,LinearFilter,Matrix4,PerspectiveCamera} from 'three';
import {deck,mode,rig,sides} from './broadcast-kit.js';

const width=224,height=126,stride=2*width;
function drawBatch(geometry,transform,offset,depth,rgba,points){
  const {position,color,normal,finish}=geometry.attributes;
  const coords=position.array,swatches=color.array,normals=normal.array,types=finish.array;
  const indices=geometry.index.array,m=transform.elements;
  // Perspective divide once per vertex. The signed reciprocal is also
  // the depth interpolant. The camera is horizontal, with no roll.
  for(let i=0;i<coords.length;i+=3) {
    const x=coords[i],y=coords[i+1],z=coords[i+2];
    const inv=1/(m[3]*x+m[11]*z+m[15]);
    points[i]=(1+(m[0]*x+m[8]*z+m[12])*inv)*width*.5-.5;
    points[i+1]=(1+(m[5]*y+m[13])*inv)*height*.5-.5;
    points[i+2]=inv;
  }
  for(let i=0;i<indices.length;i+=3){
    const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
    const wa=points[a+2],wb=points[b+2],wc=points[c+2];
    if(wa<=0||wb<=0||wc<=0)continue;
    const ax=points[a],ay=points[a+1],bx=points[b],by=points[b+1],cx=points[c],cy=points[c+1];
    const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),right=Math.min(width-1,Math.max(ax,bx,cx));
    if(left>right)continue;
    const bottom=Math.max(0,Math.ceil(Math.min(ay,by,cy))),top=Math.min(height-1,Math.max(ay,by,cy));
    if(bottom>top)continue;
    const area=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
    if(Math.abs(area)<.0001)continue;
    const kind=types[a+2];
    if(kind===mode.letter||kind===mode.sign)continue;
    // In the Stamp format colours are UNORM16 and normals are SNORM8.
    const bulb=kind===mode.light||kind===mode.marquee||kind===mode.key;
    const gain=(bulb?2.13:.63+.39*Math.abs(normals[a+1]/127)+.17*Math.abs(normals[a+2]/127))/257;
    const red=gain*swatches[a],green=gain*swatches[a+1],blue=gain*swatches[a+2];
    for(let y=bottom;y<=top;y++)for(let x=left;x<=right;x++){
      const u=((x-ax)*(cy-ay)-(cx-ax)*(y-ay))/area;
      const v=((bx-ax)*(y-ay)-(x-ax)*(by-ay))/area;
      if(u<0||v<0||u+v>1)continue;
      const index=y*stride+x+offset,inv=wa+u*(wb-wa)+v*(wc-wa);
      if(inv<=depth[index])continue;
      depth[index]=inv;
      const pixel=index*4;
      rgba[pixel]=red;rgba[pixel+1]=green;rgba[pixel+2]=blue;rgba[pixel+3]=255;
    }
  }
}

export function exposeSet(stage,vFov) {
  const rgba=new Uint8ClampedArray(stride*height*4),depth=new Float32Array(stride*height);
  const view=new PerspectiveCamera(vFov,width/height,.08,24);
  const sensor=new Matrix4(),transform=new Matrix4(),instance=new Matrix4();
  const points=new Float32Array(Math.max(...stage.children.map(node=>node.geometry.attributes.position.array.length)));
  for(const side of sides){
    view.position.set(side*rig.x,rig.height,rig.z);
    view.lookAt(-side*.13,rig.height,deck.center+.28);
    view.updateMatrixWorld();
    sensor.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);
    for(const node of stage.children){
      // All set batches are local, with only yaw on the stage instances.
      for(let j=0;j<(node.isInstancedMesh?node.count:1);j++){
        transform.copy(sensor);
        if(node.isInstancedMesh){node.getMatrixAt(j,instance);transform.multiply(instance)}
        drawBatch(node.geometry,transform,side<0?0:width,depth,rgba,points);
      }
    }
  }
  const texture=new DataTexture(new Uint8Array(rgba.buffer),stride,height);
  texture.name='The Relay · isolated stage exposures';
  texture.minFilter=texture.magFilter=LinearFilter;
  texture.needsUpdate=true;
  return texture;
}
