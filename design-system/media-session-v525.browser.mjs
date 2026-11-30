import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
const demo=readFileSync(new URL('../demo-v475.html',import.meta.url),'utf8');
const core=demo.slice(demo.indexOf('const rmGallerySession524='),demo.indexOf('function openEventDetail(event)'));
const bridge=demo.slice(demo.lastIndexOf('(()=>{function openLocal(path,title'),demo.lastIndexOf('</script>'));
assert.ok(core.length>100&&bridge.length>100,'production code extraction failed');
new Function(core+bridge);
const harness='<div class="accountAvatar">R</div><button id="rmSocial498">Profile</button><button id="rmPhoto496">Photo</button><button id="rmGallery497">Gallery</button><script>'+core+bridge+'</script>';
const allowed=new Set(['profile-photo-v496.html','event-gallery-v497.html','social-profile-v498.html']);
const server=createServer((req,res)=>{res.setHeader('content-type','text/html; charset=utf-8');if(req.url==='/')res.end(harness);else {const file=new URL(req.url,'http://localhost').pathname.split('/').pop();if(allowed.has(file))res.end(readFileSync(new URL(file,import.meta.url)));else{res.statusCode=404;res.end()}}});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const origin='http://127.0.0.1:'+server.address().port;
try{for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]]){
const browser=await engine.launch();try{const page=await browser.newPage({viewport:{width:375,height:812}});const errors=[];page.on('pageerror',e=>{errors.push(String(e));console.error('PAGE ERROR '+String(e))});await page.goto(origin);assert.equal(await page.evaluate(()=>typeof document.getElementById('rmSocial498').onclick),'function');
const fixture=async color=>Buffer.from(await page.evaluate(color=>{const c=document.createElement('canvas');c.width=800;c.height=600;const x=c.getContext('2d');x.fillStyle=color;x.fillRect(0,0,800,600);return c.toDataURL('image/png').split(',')[1]},color),'base64');
const red=await fixture('red'),blue=await fixture('blue');
const frame=()=>page.frameLocator('dialog iframe');const close=async()=>{await page.locator('dialog > button').first().click();await page.locator('dialog').waitFor({state:'detached'})};
await page.locator('#rmPhoto496').click();await frame().locator('#file').setInputFiles({name:'red.png',mimeType:'image/png',buffer:red});await frame().locator('#save').click();await page.locator('.accountAvatar img').waitFor();await close();
await page.locator('#rmSocial498').click();await frame().locator('#profileAvatar img').waitFor();await close();
await page.locator('#rmPhoto496').click();await frame().locator('#remove').click();await page.locator('.accountAvatar img').waitFor({state:'detached'});await close();await page.locator('#rmSocial498').click();await frame().locator('#profileAvatar').waitFor();assert.equal(await frame().locator('#profileAvatar').textContent(),'R');await close();
async function openGallery(id){await page.evaluate(id=>rmGalleryEvent524=id,id);await page.locator('#rmGallery497').click();await frame().locator('#files').waitFor();await frame().locator('#files').waitFor({state:'visible'})}
await openGallery('event-a');await frame().locator('#files').setInputFiles([{name:'red.png',mimeType:'image/png',buffer:red},{name:'blue.png',mimeType:'image/png',buffer:blue}]);await page.waitForFunction(()=>rmGallerySession524.get('event-a')?.length===2);const first=await page.evaluate(()=>rmGallerySession524.get('event-a')[0].url);
await frame().locator('article').nth(1).locator('select').selectOption('Public');await frame().locator('article').nth(1).getByRole('button',{name:'Mettre en couverture'}).click();await page.waitForFunction(first=>rmGallerySession524.get('event-a')[0].url!==first,first);assert.equal(await page.evaluate(()=>rmGallerySession524.get('event-a')[0].visibility),'Public');await close();
await openGallery('event-b');assert.equal(await frame().locator('article').count(),0);await frame().locator('#files').setInputFiles({name:'red.png',mimeType:'image/png',buffer:red});await close();assert.equal(await page.evaluate(()=>rmGallerySession524.get('event-b')?.length),1);await openGallery('event-b');await frame().locator('article').first().waitFor();await page.evaluate(()=>document.querySelector('dialog iframe').contentWindow.postMessage({type:'rm-gallery-restore',entries:[]},'*'));await frame().locator('article').first().waitFor();assert.equal(await frame().locator('article').count(),1);await close();
await openGallery('event-a');await frame().locator('article').nth(1).waitFor();assert.equal(await frame().locator('article').first().locator('select').inputValue(),'Public');await frame().locator('article').first().getByRole('button',{name:'Supprimer',exact:true}).click();await page.waitForFunction(()=>rmGallerySession524.get('event-a')?.length===1);await close();assert.deepEqual(errors,[]);console.log('PASS '+name+' central avatar and per-event gallery restoration, cover, privacy, deletion and isolation');
}finally{await browser.close()}}}finally{await new Promise(ok=>server.close(ok))}
