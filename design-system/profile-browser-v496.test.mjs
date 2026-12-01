import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {readFileSync} from 'node:fs';
const root=new URL('./',import.meta.url);
for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]]){
 const browser=await engine.launch({headless:true});try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 const network=[];page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
 const load=async file=>page.setContent(readFileSync(new URL(file,root),'utf8'));
 await load('profile-photo-v496.html');
 const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=800;c.height=600;const x=c.getContext('2d');x.fillStyle='red';x.fillRect(0,0,400,600);x.fillStyle='blue';x.fillRect(400,0,400,600);return c.toDataURL('image/png').split(',')[1]});
 const buffer=Buffer.from(png,'base64'), fixture={name:'fixture.png',mimeType:'image/png',buffer};
 await page.locator('#file').setInputFiles({name:'fixture.jpg',mimeType:'image/jpeg',buffer});
 await page.waitForFunction(()=>document.getElementById('status').textContent.includes('contenu du fichier'));
 assert.equal(await page.locator('#save').isDisabled(),true);
 await page.locator('#file').setInputFiles(fixture);
 await page.waitForFunction(()=>!document.getElementById('save').disabled);
 const original=await page.locator('#preview').evaluate(c=>c.toDataURL());
 await page.locator('#zoomIn').click();assert.notEqual(await page.locator('#preview').evaluate(c=>c.toDataURL()),original);
 const b=await page.locator('#preview').boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2+40,b.y+b.height/2,{steps:5});await page.mouse.up();
 assert.notEqual(await page.locator('#x').inputValue(),'0');
 await page.locator('#save').click();await page.waitForFunction(()=>!document.getElementById('result').hidden);
 const result=await page.locator('#saved').evaluate(async im=>{await im.decode();return {w:im.naturalWidth,h:im.naturalHeight,status:document.getElementById('status').textContent}});
 assert.equal(result.w,512);assert.equal(result.h,512);assert.match(result.status,/JPEG/);assert.ok(Number(result.status.match(/(\d+) Kio/)[1])<=300);
 await page.locator('#remove').click();assert.equal(await page.locator('#result').isVisible(),false);assert.equal(await page.locator('#save').isDisabled(),true);
 await load('event-gallery-v497.html');await page.locator('#files').setInputFiles([fixture,fixture]);await page.waitForFunction(()=>document.querySelectorAll('#gallery article').length===2);
 assert.equal(await page.locator('select').first().inputValue(),'Privé');await page.locator('select').last().selectOption('Public');await page.getByText('Mettre en couverture').last().click();assert.equal(await page.locator('select').first().inputValue(),'Public');
 await page.getByText('Supprimer',{exact:true}).first().click();assert.equal(await page.locator('#gallery article').count(),1);
 assert.deepEqual(network,[]);assert.deepEqual(errors,[]);console.log('PASS '+name+' photo '+JSON.stringify(result)+' gallery and drag');
 }finally{await browser.close()}
}
