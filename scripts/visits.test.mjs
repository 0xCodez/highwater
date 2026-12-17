import {test} from 'node:test';
import assert from 'node:assert/strict';
import {visitSignals} from '../src/visits.js';
function harness(host='https://highwater-jade.vercel.app/',agent={},visibility='visible') {
  const calls=[],document=new EventTarget();
  document.visibilityState=visibility;
  const client={location:new URL(host),navigator:agent,document,fetch:(url,init)=>{
    calls.push([url,init]);
    if(calls.length===1)return Promise.reject(Error('offline'));
    throw Error('blocked');
  }};
  const play=visitSignals(client);
  return {play,document,calls,names:()=>calls.map(([url])=>url.split('/').pop())};
}
test('first active frame only, no request payload, no replays after network failure',()=>{
  const {names,calls,play}=harness();
  assert.deepEqual(names(),['open.txt']);
  play();play();play();
  assert.deepEqual(names(),['open.txt','play.txt']);
  for(const [url,init] of calls) {
    assert.equal(new URL(url).search,'');
    assert.equal(init.credentials,'omit');
    assert.equal(init.referrerPolicy,'no-referrer');
    assert.equal(init.body,undefined);
  }
});
test('hidden starts are deferred until visible on the official mirror',()=>{
  const {play,calls,names,document}=harness('https://0xcodez.github.io/highwater/#place/10',{},'hidden');
  play();assert.equal(calls.length,0);
  document.visibilityState='visible';
  for(let i=0;i<2;i++)document.dispatchEvent(new Event('visibilitychange'));
  assert.deepEqual(names(),['pages-open.txt','pages-play.txt']);
  assert.ok(calls.every(([url])=>url.startsWith('https://highwater-jade.vercel.app/signals/')));
  for (const [,init] of calls) {
    assert.equal(init.mode,'no-cors');
    assert.equal(init.redirect??'follow','follow');
    assert.equal(init.credentials,'omit');
    assert.equal(init.referrerPolicy,'no-referrer');
  }
});
test('local, third-party, privacy, capture and automated visits stay silent',()=>{
  for(const args of [['https://example.org/'],['http://localhost/'],['https://0xcodez.github.io/'],
    ['https://highwater-jade.vercel.app/?t=0'],[undefined,{doNotTrack:'1'}],
    [undefined,{globalPrivacyControl:true}],[undefined,{webdriver:true}]]) {
    const {calls,play}=harness(...args);play();assert.deepEqual(calls,[]);
  }
});
