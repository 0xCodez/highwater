import {unpackBank,inflate} from './bank-format.js';
self.onmessage = async ({data}) => {
  const {name,buffer}=data;
  try {
    if(data.kind==='Mallow') {
      const {bakeMallow}=await import('./horse-bake.js');
      return await bakeMallow(data);
    }
    const result = unpackBank(await inflate(new Uint8Array(buffer)));
    self.postMessage({name,records:result.mesh},result.transfer);
  } catch (error) {
    self.postMessage({name,error:String(error)});
  }
};
