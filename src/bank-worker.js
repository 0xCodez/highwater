import {unpackBank,inflate} from './bank-format.js';
self.onmessage = async ({data:{name,buffer}}) => {
  try {
    const result = unpackBank(await inflate(new Uint8Array(buffer)));
    self.postMessage({name,records:result.mesh},result.transfer);
  } catch (error) {
    self.postMessage({name,error:String(error)});
  }
};
