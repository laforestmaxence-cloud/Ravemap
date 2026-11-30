import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {fileURLToPath,pathToFileURL} from 'node:url';
const url=pathToFileURL(fileURLToPath(new URL('preview-social-v50.html',import.meta.url))).href;
for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]]){
 const browser=await engine.launch();try{
 const page=await browser.newPage({viewport:{width:375,height:812},hasTouch:true,isMobile:true});const errors=[],network=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
 await page.goto(url);assert.match(await page.locator('#visibleParticipants').textContent(),/3 participant/);assert.doesNotMatch(await page.locator('#visibleParticipants').textContent(),/Noa|Sacha/);await page.locator('#participationVisibility').selectOption('friends');assert.match(await page.locator('#participationStatus').textContent(),/Mes amis uniquement/);
 await page.locator('#find').click();await page.locator('#query').fill('Sacha');await page.getByRole('button',{name:'Accepter',exact:true}).click();assert.match(await page.locator('#visibleParticipants').textContent(),/4 participant/);await page.getByRole('button',{name:'Bloquer',exact:true}).click();assert.match(await page.locator('#visibleParticipants').textContent(),/3 participant/);
 await page.locator('#edit').click();await page.frameLocator('#editor iframe').locator('#file').waitFor();await page.locator('#close').click();await page.locator('#tab-photos').click();await page.locator('#gallery').click();await page.frameLocator('#editor iframe').locator('#files').waitFor();await page.locator('#close').click();assert.deepEqual(errors,[]);assert.deepEqual(network,[]);console.log('PASS '+name+' standalone file preview and participant visibility');
 }finally{await browser.close()}
}
