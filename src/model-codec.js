import {inflate} from './bank-format.js';

// HWC1 stores only the vertex attributes and triangles in transformed form.
// GLB headers, joint IDs, clips, images and other bytes pass through unchanged.
const GRID=32768;
const OCT_RADIUS=8191;
const COLOR_SCALE=65536;
const LIMIT=96*1024*1024;
// Per channel type: number of packed component planes, plane word width, GLB byte stride.
const MODES={p:[3,2,12],n:[2,2,12],c:[4,2,8],u:[2,4,8],w:[4,4,16],i:[3,2,2]};

function check(condition) {
  if(!condition)throw new Error('Highwater · invalid character data');
}

function restoreNormals(target,offset,count) {
  // Inverse octahedral projection, followed by unit normalization. Use
  // signed 16-bit integer coordinates for the two axes of the folded square.
  const xyz=new Float32Array(target.buffer,offset,count*3);
  for(let i=0;i<xyz.length;i+=3) {
    let x=xyz[i],y=xyz[i+1];
    const z=OCT_RADIUS-Math.abs(x)-Math.abs(y);
    if(z<0) {
      const previousX=x;
      x=Math.sign(x)*(OCT_RADIUS-Math.abs(y));
      y=Math.sign(y)*(OCT_RADIUS-Math.abs(previousX));
    }
    const inverse=1/Math.sqrt(x*x+y*y+z*z);
    xyz[i]=x*inverse;
    xyz[i+1]=y*inverse;
    xyz[i+2]=z*inverse;
  }
}

function restoreChunk(target,source,base,section) {
  const [start,count,mode]=section;
  check(typeof mode==='string'&&Object.hasOwn(MODES,mode));
  const [channels,width,stride]=MODES[mode];
  const rows=mode==='i'?count/3:count;
  const total=rows*channels;
  check(Number.isSafeInteger(rows)&&rows>0&&start+count*stride<=target.byteLength&&base+total*width<=source.byteLength);
  const vector=mode==='n'||mode==='p';
  const output=vector?new Float32Array(target.buffer,start,count*3):
    width===4?new Uint32Array(target.buffer,start,total):new Uint16Array(target.buffer,start,total);
  for(let channel=0;channel<channels;channel++) {
    const first=base+channel*rows;
    let x=0;
    if(width===4) {
      // Reassemble UVs and weights directly into their IEEE 754 bit patterns.
      for(let row=0,j=channel;row<rows;row++,j+=channels) {
        const k=first+row;
        const delta=source[k]|source[k+total]<<8|source[k+2*total]<<16|source[k+3*total]<<24;
        x=(x+delta)>>>0;output[j]=x;
      }
    } else if(mode==='p') {
      const origin=section[3+channel];
      for(let row=0,j=channel;row<rows;row++,j+=3) {
        const k=first+row;
        const zigzag=source[k]|source[k+total]<<8;
        x=(x+((zigzag>>>1)^-(zigzag&1)))&65535;
        output[j]=(x+origin)/GRID;
      }
    } else if(mode==='n') {
      for(let row=0,j=channel;row<rows;row++,j+=3) {
        const k=first+row;
        x=(x+(source[k]|source[k+total]<<8))&65535;
        output[j]=x<<16>>16;
      }
    } else {
      for(let row=0,j=channel;row<rows;row++,j+=channels) {
        const k=first+row;
        x=(x+(source[k]|source[k+total]<<8))&65535;
        output[j]=x;
      }
    }
  }
  if(mode==='n')restoreNormals(target,start,count);
  if(mode==='c') {
    const green=section[3]/COLOR_SCALE,blue=section[4]/COLOR_SCALE;
    for(let k=0;k<total;k+=4) {
      output[k+1]+=Math.floor(output[k]*green);
      output[k+2]+=Math.floor(output[k]*blue);
    }
  }
  return [start+count*stride,base+total*width];
}

export async function decodeModel(bytes) {
  const packed=await inflate(bytes instanceof Uint8Array?bytes:new Uint8Array(bytes));
  const source=new DataView(packed.buffer,packed.byteOffset,packed.byteLength);
  check(packed.byteLength>=12);
  const magic=String.fromCharCode(...packed.subarray(0,4));
  if(magic==='glTF') { // Original glTF binary, including Node Buffer slices.
    if(!packed.byteOffset&&packed.byteLength===packed.buffer.byteLength)return packed.buffer;
    return packed.buffer.slice(packed.byteOffset,packed.byteOffset+packed.byteLength);
  }
  check(magic==='HWC1');
  const size=source.getUint32(4,true),headerBytes=source.getUint32(8,true);
  check(size>0&&size<=LIMIT&&headerBytes>0&&12+headerBytes<=packed.byteLength);
  const output=new Uint8Array(size);
  let src=12+headerBytes,dest=0;
  const chunks=JSON.parse(new TextDecoder().decode(packed.subarray(12,src)));
  for(const section of chunks) {
    const start=section[0];
    check(Number.isSafeInteger(start)&&start>=dest&&start<size);
    const next=src+start-dest;
    output.set(packed.subarray(src,next),dest);
    [dest,src]=restoreChunk(output,packed,next,section);
  }
  check(size-dest===packed.length-src);
  output.set(packed.subarray(src),dest);
  return output.buffer;
}
