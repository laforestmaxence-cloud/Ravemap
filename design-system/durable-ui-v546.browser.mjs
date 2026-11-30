import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
const demo=readFileSync(new URL('../demo-v475.html',import.meta.url),'utf8');
const core=demo.slice(demo.indexOf('const rmGallerySession524='),demo.indexOf('function openEventDetail(event)'));
const bridge=demo.slice(demo.lastIndexOf('(()=>{function openLocal(path,title'),demo.lastIndexOf('</script>'));
assert.ok(core.length>100&&bridge.length>100);
const harness='<button id="rmSocial498">Social</button><button id="rmPhoto496">Avatar</button><button id="rmGallery497">Galerie</button><button id="journal">Carnet</button><section id="history"></section><dialog id="exploreSheet"></dialog><script>let accountUser=null;const $=id=>document.getElementById(id);function lifecycle(){return "archived"}function openEventDetail(e){rmGalleryEvent524=e.id}async function loadAccount(user){if(rmDeferAccount546(user))return;accountUser=user;await rmSwitchMemories543(user)}'+core+bridge+';document.getElementById("journal").onclick=()=>{const r=document.getElementById("history");r.replaceChildren();renderHistory525(r)};</script>';
const allowed=new Set(['event-gallery-v497.html','durable-memories-v542.mjs']);
const server=createServer((req,res)=>{if(req.url==='/'){res.setHeader('content-type','text/html');res.end(harness);return}const file=new URL(req.url,'http://localhost').pathname.split('/').pop();if(!allowed.has(file)){res.statusCode=404;res.end();return}res.setHeader('content-type',file.endsWith('.mjs')?'text/javascript':'text/html');res.end(readFileSync(new URL(file,import.meta.url)))});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const origin='http://127.0.0.1:'+server.address().port;
try{for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]]){const browser=await engine.launch();try{const ctx=await browser.newContext();const page=await ctx.newPage();await page.goto(origin);await page.evaluate(()=>rmMemoryReady543);
const event={id:'old-event',title:'Festival souvenir',start_at:'2025-01-01T10:00Z',end_at:'2025-01-02T10:00Z'};
async function open(){await page.evaluate(e=>{rememberEvent525(e);rmGalleryEvent524=e.id},event);await page.locator('#rmGallery497').click();await page.frameLocator('dialog[data-rm-memory-owner] iframe').locator('#files:enabled').waitFor()}
const frame=()=>page.frameLocator('dialog[data-rm-memory-owner] iframe');
await open();const png=Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=800;c.height=600;const x=c.getContext('2d');x.fillStyle='red';x.fillRect(0,0,800,600);return c.toDataURL('image/png').split(',')[1]}),'base64');
await frame().locator('#files').setInputFiles({name:'red.png',mimeType:'image/png',buffer:png});
await page.waitForFunction(()=>rmGallerySession524.get('old-event')?.length===1);
await page.evaluate(()=>{window.originalPersist=rmPersistAlbum543;rmPersistAlbum543=async()=>{throw new DOMException('quota','QuotaExceededError')};loadAccount({id:'a'});loadAccount({id:'b'})});
await page.getByRole('button',{name:'Réessayer · stockage local indisponible',exact:true}).waitFor();assert.equal(await page.evaluate(()=>rmMemoryOwner543),'guest');assert.equal(await frame().locator('article').count(),1);
await page.evaluate(()=>{rmPersistAlbum543=window.originalPersist});await page.locator('dialog[data-rm-memory-owner] > button').click();await page.waitForFunction(()=>rmMemoryOwner543==='account:b');await page.evaluate(()=>rmMemoryReady543);assert.equal(await page.evaluate(()=>rmGallerySession524.size),0);
await page.evaluate(()=>loadAccount(null));await page.reload();await page.evaluate(()=>rmMemoryReady543);await page.locator('#journal').click();await page.getByRole('button',{name:'Festival souvenir · 1 photo(s)'}).waitFor();await open();assert.equal(await frame().locator('article').count(),1);await page.locator('dialog[data-rm-memory-owner] > button').click();await page.locator('dialog[data-rm-memory-owner]').waitFor({state:'detached'});console.log('PASS '+name+' actual gallery bridge, quota fault retry, latest account transition and guest journal reload');await ctx.close()}finally{await browser.close()}}}finally{await new Promise(ok=>server.close(ok))}
