// A real browser is used so that codec errors and layout regressions are visible.
import assert from 'node:assert/strict';
import {preview} from 'vite';
import {chromium} from 'playwright';

const url=process.env.GAME_URL;
const server=url?null:await preview({preview:{host:'127.0.0.1',port:0,open:false}});
const site=url||'http://127.0.0.1:'+server.httpServer.address().port+'/';
let browser;
try {
  browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
  for(const [width,height] of [[1280,720],[320,568],[390,844],[844,390]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000,isMobile:width<1000});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    const btn=name=>page.getByRole('button',{name,exact:true});
    page.setDefaultTimeout(url?75000:20000);
    await page.goto(site);
    await btn('Trailer').click();
    const ready=async()=>page.waitForFunction(()=>{
      const screen=document.querySelector('.screening');
      return screen?.readyState>=2&&screen.videoWidth>0&&screen.duration>5;
    });
    await ready();
    const show=async()=>{
      await page.locator('video').evaluate(v=>v.pause());
      await btn('Short films').click();
      await page.waitForFunction(()=>[...document.querySelectorAll('.reelCover')].every(x=>x.complete&&x.naturalWidth>0));
      assert.equal(await page.locator('.chapters [aria-current=true]').count(),1);
    };
    const fits=async selector=>{
      const list=await page.locator(selector).evaluateAll(items=>items.map(b=>b.getBoundingClientRect().toJSON()));
      for(const rect of list)assert.ok(rect.left>=-1&&rect.right<=width+1&&rect.top>=-1&&rect.bottom<=height+1,selector+' '+JSON.stringify(rect));
    };
    await fits('.cinemaCommands button');
    await show();
    const labels=await page.locator('.chapters button:has(img)').evaluateAll(items=>items.map(i=>i.ariaLabel));
    assert.deepEqual(labels.slice(0,5),['Overture','The Sunwheel','Launch','Mallow','First Light']);
    for(const title of labels){
      await btn(title).click();
      await ready();
      assert.equal(await page.locator('video').getAttribute('aria-label'),title);
      await page.waitForFunction(()=>document.querySelector('video').currentTime>.04);
      await show();
    }
    await page.keyboard.press('Escape');
    assert.ok(await btn('Short films').isVisible());
    await btn('Close').click();await btn('Trailer').waitFor();
    await page.goto(site+'#trailer/mallow');
    await ready();
    assert.equal(await page.locator('video').getAttribute('aria-label'),'Mallow');
    assert.deepEqual(errors,[]);
    console.log(width+' × '+height,labels.join(' · '));
    await page.close();
  }
}finally{
  await browser?.close();await server?.close();
}
