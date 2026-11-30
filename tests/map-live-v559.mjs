import {chromium} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,userAgent:'RaveMap development visual audit (https://github.com/laforestmaxence-cloud/Ravemap)'});
const page=await context.newPage();
const tiles=[];let requests=0;
await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin==='http://127.0.0.1:8765')return r.continue();if(u.origin==='https://tile.openstreetmap.org'&&requests++<24)return r.continue();return r.abort();});
page.on('response',r=>{if(r.url().startsWith('https://tile.openstreetmap.org/'))tiles.push({url:r.url(),status:r.status(),type:r.headers()['content-type']});});
try{
 await mkdir('test-results/live-map',{recursive:true});
 await page.goto('http://127.0.0.1:8765/demo-v475.html');
 await page.locator('#rmWelcomeSkip471').click();
 await page.waitForFunction(()=>[...document.querySelectorAll('#map .leaflet-tile')].some(i=>i.complete&&i.naturalWidth===256));
 await page.waitForFunction(()=>!!document.querySelector('#map .leaflet-marker-icon'));
 for(const theme of ['light','dark','sunset']){
  await page.locator('#navProfile').click();
  await page.locator('[data-rm-theme-choice="'+theme+'"]').click();
  await page.locator('#accountClose').click();
  const result=await page.evaluate(()=>({theme:map.getPane('tilePane').dataset.rmMapTheme,filter:getComputedStyle(map.getPane('tilePane')).filter,markerFilter:getComputedStyle(map.getPane('markerPane')).filter,loaded:[...document.querySelectorAll('#map .leaflet-tile')].filter(i=>i.complete&&i.naturalWidth===256).length,markers:document.querySelectorAll('#map .leaflet-marker-icon').length}));
  assert.equal(result.theme,theme);assert.equal(result.markerFilter,'none');assert.ok(result.loaded>0&&result.markers>0);
  await page.screenshot({path:'test-results/live-map/'+theme+'.png',animations:'disabled'});
  console.log('LIVE MAP',JSON.stringify(result));
 }
 assert.ok(tiles.some(t=>t.status===200&&t.type?.includes('image/png')));console.log('LIVE OSM',JSON.stringify(tiles));
}finally{await browser.close();}
