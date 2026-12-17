// Two static files, one request each per visible game document. No analytics SDK,
// event payload, session token, persistence or retry. Failure cannot block play.
export function visitSignals(client=window) {
  const {location:site,document:page,navigator:agent}=client;
  const production=site.origin==='https://highwater-jade.vercel.app';
  const mirror=site.origin==='https://0xcodez.github.io'&&site.pathname.startsWith('/highwater/');
  const skip=(!production&&!mirror)||new URLSearchParams(site.search).has('t')||
    agent.globalPrivacyControl===true||agent.doNotTrack==='1'||agent.webdriver===true;
  if(skip)return ()=>{};
  const base='https://highwater-jade.vercel.app/signals/'+(mirror?'pages-':'');
  let sent=0,stage=1;
  function send() {
    if(page.visibilityState!=='visible'||page.prerendering)return;
    while(sent<stage) {
      const name=++sent===1?'open':'play';
      try {
        void client.fetch(base+name+'.txt',{credentials:'omit',referrerPolicy:'no-referrer',
          mode:mirror?'no-cors':'same-origin',cache:'no-store',keepalive:true,
          // A cross-origin opaque request requires the default follow behaviour.
          redirect:mirror?'follow':'error'}).catch(()=>{});
      } catch { /* Disabled networking must leave the game playable. */ }
    }
    if(sent===2)page.removeEventListener('visibilitychange',send);
  }
  page.addEventListener('visibilitychange',send);
  if(page.prerendering)page.addEventListener('prerenderingchange',send,{once:true});
  send();
  return ()=>{stage=2;send()};
}
