// Exercise the public build like a player. No special hooks or game state injection.
import assert from 'node:assert/strict';
import {preview} from 'vite';
import {chromium} from 'playwright';

const url=process.env.GAME_URL;
const server=url?null:await preview({preview:{host:'127.0.0.1',port:0,open:false}});
const base=url||'http://127.0.0.1:'+server.httpServer.address().port+'/';
const software=process.env.GAME_CPU==='1'||process.platform==='linux';
const options={headless:true,args:software?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--enable-gpu','--ignore-gpu-blocklist']};
if(process.env.BROWSER_CHANNEL)options.channel=process.env.BROWSER_CHANNEL;
else if(!software)options.channel='chrome';
const issues=[];
let browser;
try {
  browser=await chromium.launch(options);
  const page=await browser.newPage({viewport:software?{width:800,height:450}:{width:1280,height:720}});
  page.setDefaultTimeout(software?210000:45000);
  page.on('pageerror',error=>issues.push(error.message));
  page.on('response',res=>{if(res.status()>=400)issues.push(res.status()+' '+res.url().split('?')[0])});
  page.on('console',message=>{if(message.type()==='error')issues.push(message.text().slice(0,270))});
  const btn=name=>page.getByRole('button',{name,exact:true});
  const ready=()=>page.waitForFunction(()=>window.__frameReady&&document.querySelector('#game').dataset.mode==='play');
  const stamp=Date.now();
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await btn('Start journey').waitFor();
  await page.waitForFunction(()=>!document.querySelector('#startActions .primary').disabled);
  if(software) {
    // Exercise the shipped low-power preset on CPU-only runners. A mount
    // animation needs several real rendered frames before it accepts input.
    await btn('Settings').click();
    await btn('Graphics').click();await btn('Graphics').click();
    assert.match(await btn('Graphics').innerText(),/Performance/);
    await page.keyboard.press('Escape');
  }
  await btn('Stories').click();
  await page.locator('.listRow[aria-label="Mallow"]').click();
  await page.locator('.options .primary').click();
  await ready();
  const profile=await page.evaluate(()=>{
    const canvas=document.querySelector('#landscape canvas');
    const items=performance.getEntriesByType('resource');
    const gl=canvas.getContext('webgl2');
    return {
      width:canvas.width,height:canvas.height,
      renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),
      transfers:items.length,MiB:+(items.reduce((total,item)=>total+item.encodedBodySize,0)/1048576).toFixed(2),
      videos:items.filter(item=>/\.(mp4|m4s|m3u8)(\?|$)/.test(item.name)).length,
      qa:typeof window.studioTest
    };
  });
  console.log('First interactive play after '+(Date.now()-stamp)+' ms',profile);
  assert.equal(profile.qa,'undefined');assert.equal(profile.videos,0);
  await btn('Mount Mallow').waitFor();
  await btn('The hill dispatch · 26 coins').waitFor();
  if(software)await page.keyboard.press('e');
  else await btn('Mount Mallow').click();
  await btn('Dismount').waitFor();
  console.log('Mounted after '+(Date.now()-stamp)+' ms');
  await page.keyboard.down('w');
  await page.waitForTimeout(655);
  await page.keyboard.up('w');
  if(software)await page.keyboard.press('e');
  else await btn('Dismount').click();
  await btn('Dismount').waitFor({state:'hidden'});
  // A townsperson can offer a conversation as the rider steps off.
  // After the transition the on-foot attack and whistle are available again.
  await btn('Call Mallow').waitFor();
  console.log('Dismounted after '+(Date.now()-stamp)+' ms');
  await page.keyboard.press('i');
  await page.locator('.listRow[aria-label="First flight"]').click();
  await page.locator('.options .primary').click();
  await btn('Trial · First flight').waitFor();
  await page.keyboard.press('2');
  await btn('Equipment · Split axe').waitFor();
  await page.keyboard.press('e');
  await btn('Leave trial').waitFor();
  await page.keyboard.press('u');await page.keyboard.press('q');
  await page.keyboard.press('x');await btn('Leave trial').waitFor({state:'hidden'});
  await page.keyboard.press('m');
  await page.locator('.districts button').first().click();
  assert.equal(await page.locator('.placeList .listRow').count(),69);
  await page.locator('.atlasTabs').getByText('Journal',{exact:true}).click();
  assert.equal(await page.locator('.placeList .listRow').count(),20);
  assert.equal(await page.evaluate(()=>document.documentElement.lang),'en');
  if(!software) {
    const stats=await page.evaluate(()=>JSON.parse(localStorage.getItem('highwater.world.2')));
    assert.ok(stats.journal.includes('horse'));
    assert.equal(stats.weapon,1);
  }
  assert.deepEqual(issues,[]);
  console.log('Passed · riding, equipment, training, map, journal');
} catch(error) {
  if(issues.length)console.error(issues.slice(0,6));
  throw error;
} finally {
  await browser?.close();await server?.close();
}
