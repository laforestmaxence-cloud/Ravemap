import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
const demo=readFileSync(new URL('../demo-v475.html',import.meta.url),'utf8');
const core=demo.slice(demo.indexOf('const rmGallerySession524='),demo.indexOf('function openEventDetail(event)'));
const bridge=demo.slice(demo.lastIndexOf('(()=>{function openLocal(path,title)'),demo.lastIndexOf('</script>'));
assert.ok(core.length>100&&bridge.length>100,'production code extraction failed');
new Function(core+bridge);
const harness='<button id="rmSocial498">Profile</button><button id="rmPhoto496"></button><button id="rmGallery497"></button><p id="status"></p><script>'+core+bridge+'</script>';
const server=createServer((req,res)=>{res.setHeader('content-type','text/html; charset=utf-8');if(req.url==='/')res.end(harness);else if(req.url==='/design-system/social-profile-v498.html')res.end(readFileSync(new URL('social-profile-v498.html',import.meta.url)));else{res.statusCode=404;res.end()}});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const origin='http://127.0.0.1:'+server.address().port;
try{for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]]){
const browser=await engine.launch();try{const page=await browser.newPage({viewport:{width:375,height:812}});const errors=[];page.on('pageerror',e=>{errors.push(String(e));console.error('PAGE ERROR '+String(e))});await page.goto(origin);assert.equal(await page.evaluate(()=>typeof document.getElementById('rmSocial498').onclick),'function');
await page.locator('#rmSocial498').click();let frame=page.frameLocator('dialog iframe');await frame.locator('#find').click();await frame.locator('#query').fill('Sacha');await frame.getByRole('button',{name:'Accepter',exact:true}).click();
await page.waitForFunction(()=>rmInviteFriends513.includes('Sacha'));await frame.locator('#friendCount').filter({hasText:'3'}).waitFor();
await page.locator('dialog > button').first().click();await page.locator('dialog').waitFor({state:'detached'});await page.evaluate(()=>rmInviteSheet513({id:'demo-a',title:'Demo A'},document.getElementById('status')));
await page.getByLabel('Sacha',{exact:true}).check();await page.getByRole('button',{name:'Inviter 1 ami(s)',exact:true}).click();assert.equal(await page.evaluate(()=>rmInviteLedger513.get('demo-a').has('Sacha')),true);
await page.locator('#rmSocial498').click();frame=page.frameLocator('dialog iframe');await frame.locator('#notificationList').getByText(/Invitation envoyée à Sacha/).waitFor();
await page.evaluate(()=>window.postMessage({type:'rm-social-change',name:'Sacha',state:'blocked'},'*'));assert.equal(await page.evaluate(()=>rmSocialPeople517.Sacha),'ami');
await frame.locator('#find').click();await frame.locator('#query').fill('Sacha');await frame.getByRole('button',{name:'Bloquer',exact:true}).click();await page.waitForFunction(()=>rmSocialPeople517.Sacha==='blocked');
assert.equal(await page.evaluate(()=>rmInviteLedger513.get('demo-a').has('Sacha')),false);await frame.locator('#notificationList').getByText(/Invitation envoyée à Sacha/).waitFor({state:'hidden'});
await page.locator('dialog > button').first().click();await page.evaluate(()=>rmInviteSheet513({id:'demo-a',title:'Demo A'},document.getElementById('status')));assert.equal(await page.getByLabel('Sacha',{exact:true}).count(),0);assert.deepEqual(errors,[]);console.log('PASS '+name+' actual iframe social bridge and block revocation');
}finally{await browser.close()}}}finally{await new Promise(ok=>server.close(ok))}
