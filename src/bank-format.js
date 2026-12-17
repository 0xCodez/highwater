// HW02 is the packed, indexed version of the same mesh stream used by the Mac build.
// The tables use field X east, Y south, Z altitude. Vertices are already Y up.
const reader = new TextDecoder();

export function unpackBank(bytes) {
  const head = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (reader.decode(bytes.subarray(0,4)) !== 'HW02') throw new Error('Highwater · damaged scenery');
  const base = head.getUint32(4,true) + 8;
  const {mesh} = JSON.parse(reader.decode(bytes.subarray(8,base)));
  const body = bytes.subarray(base);
  const transfer = [];

  function allocate(type,count) {
    const result = new type(count);
    transfer.push(result.buffer);
    return result;
  }
  function plane(offset,count,components,type,integrate = false) {
    const length = count*components;
    const data = allocate(type,length);
    const dest = new Uint8Array(data.buffer);
    const stride = type.BYTES_PER_ELEMENT;
    for (let byte=0;byte<stride;++byte) {
      let origin = offset + byte*length;
      for (let channel=0;channel<components;++channel) {
        let target = byte + channel*stride;
        for (let i=0;i<count;++i,target+=stride*components) dest[target] = body[origin++];
      }
    }
    if (integrate) for (let i=1;i<length;i++) data[i] += data[i-1];
    return data;
  }
  function decode([offset,count,solid,total,...range]) {
    const position = allocate(Float32Array,3*count);
    const uv = allocate(Float32Array,2*count);
    for (let part=0;part<5;part++) {
      const target = part<3 ? position : uv;
      const spacing = part<3 ? 3 : 2;
      const low = offset+part*count, high = low + count*5;
      const origin = range[part], step = range[5+part];
      let accumulator = 0;
      for (let i=0,k=part%3;i<count;i++,k+=spacing) {
        accumulator = (accumulator + body[low+i] + (body[high+i]<<8)) & 65535;
        target[k] = origin + accumulator*step;
      }
    }
    offset += 10*count;
    const normal = plane(offset,count,3,Int8Array);
    const dye = plane(offset+3*count,count,4,Uint8Array);
    const slot = plane(offset+7*count,count,1,Uint8Array);
    const indices = plane(offset+8*count,total,1,count>65535 ? Uint32Array : Uint16Array,true);
    return {position,uv,normal,dye,slot,indices,solid};
  }
  for (const row of mesh) {
    row.placements = plane(row.i,row.n,9,Float32Array);
    row.levels = row.levels.map(decode);
  }
  return {mesh,transfer};
}

export async function inflate(bytes) {
  if (bytes[0]!==31 || bytes[1]!==139) return bytes;
  if (typeof DecompressionStream !== 'undefined') {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  const {gunzipSync} = await import('three/examples/jsm/libs/fflate.module.js');
  return gunzipSync(bytes);
}
