import {prepared,installHorse} from './horse-cache.js';

// Use the existing worker entry so deployments still need exactly one
// worker URL. Mallow gets a dedicated lifetime and cannot delay decoding
// the nearest scenery bank. A restricted host can fall back to local
// construction with the exact same builder and no missing geometry.
const TIMEOUT_MS=15000;
let pending;
export function prepareMallow(small) {
  if(prepared()||typeof Worker==='undefined')return Promise.resolve();
  if(pending)return pending;
  pending=new Promise(resolve=>{
    let worker,timeout,closed=false;
    function finish(error) {
      if(closed)return;
      closed=true;
      clearTimeout(timeout);
      worker?.terminate();
      if(error)console.warn('Building Mallow locally',error);
      resolve();
    }
    try {
      worker=new Worker(new URL('./bank-worker.js',import.meta.url),{type:'module',name:'Mallow'});
      worker.onerror=event=>{
        event.preventDefault();
        finish(event.message||'Worker failed');
      };
      worker.onmessageerror=()=>finish('Unable to transfer the geometry');
      worker.onmessage=({data})=>{
        if(closed)return;
        if(data.error)return finish(data.error);
        try {
          const start=performance.now();
          installHorse(data.data);
          performance.mark('Mallow buffers ready',{detail:{
            buildMs:data.elapsed,transferBytes:data.bytes,hydrateMs:performance.now()-start
          }});
          finish();
        } catch(error) {finish(error)}
      };
      timeout=setTimeout(()=>finish('Worker timed out'),TIMEOUT_MS);
      worker.postMessage({kind:'Mallow',small:!!small});
    } catch(error) {finish(error)}
  }).finally(()=>{pending=undefined});
  return pending;
}
