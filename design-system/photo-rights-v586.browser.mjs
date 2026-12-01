import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {readFileSync} from 'node:fs';
const script=readFileSync(new URL('../ravemap-v443.js',import.meta.url),'utf8');
const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=','base64');
for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]]){
 const browser=await engine.launch({headless:true});
 try {
 const page=await browser.newPage();const external=[];
 await page.route('**/*',async r=>{const u=r.request().url();if(u.startsWith('https://photos.example/'))external.push(u);
 if(u.endsWith('/broken.jpg'))return r.abort();
 if(u.startsWith('https://photos.example/')||u.startsWith('https://offline.invalid/assets/'))return r.fulfill({contentType:'image/png',body:pixel});
 return r.abort();});
 await page.setContent('<base href="https://offline.invalid/"><main></main>');await page.addScriptTag({content:script});
 const result=await page.evaluate(()=>{
 const api=RaveMap443,now=Date.now(),u='https://photos.example/a.jpg';
 const proof={status:'verified',image_url:u,commercial_reuse:true,license:'CC-BY-4.0',credit:'Photographe test',evidence_url:'https://photos.example/rights',verified_at:new Date(now-86400000).toISOString(),valid_until:new Date(now+86400000).toISOString()};
 const event=(url,p)=>({image_url:url,attribute_provenance:{image_rights_v586:p}});
 const cases=[api.eventMedia({image_url:u},'music'),api.media(u,'music',{photoProof:{url:u,credit:'fake',license:'fake'}}),
 api.eventMedia(event('https://photos.example/expired.jpg',{...proof,image_url:'https://photos.example/expired.jpg',valid_until:new Date(now-1).toISOString()}),'music',{detail:true}),
 api.eventMedia(event('https://photos.example/mismatch.jpg',proof),'music',{detail:true}),
 api.eventMedia(event(u,{...proof,verified_at:'2025-02-29T00:00:00Z'}),'music',{detail:true})];
 cases.forEach((x,i)=>{x.id='denied'+i;document.querySelector('main').append(x);});
 return cases.map(x=>[x.dataset.imageKind,x.querySelector('img')?.getAttribute('src'),x.querySelector('.rmMediaNote443').textContent]);
 });
 assert.deepEqual(result,Array.from({length:5},()=>['illustration','assets/categories/music.webp','']));await page.waitForTimeout(100);assert.equal(external.length,0);
 await page.evaluate(()=>{const now=Date.now();for(const [id,url] of [['allowed','https://photos.example/allowed.jpg'],['broken','https://photos.example/broken.jpg']]){
 const p={status:'verified',image_url:url,commercial_reuse:true,license:'CC-BY-4.0',credit:'Photographe test',evidence_url:'https://photos.example/rights',verified_at:new Date(now-86400000).toISOString(),valid_until:new Date(now+86400000).toISOString()};
 const el=RaveMap443.eventMedia({image_url:url,attribute_provenance:{image_rights_v586:p}},'music',{detail:true});el.id=id;document.querySelector('main').append(el);
 }});
 await page.waitForFunction(()=>document.querySelector('#allowed img')?.naturalWidth>0&&document.querySelector('#broken')?.dataset.imageKind==='illustration'&&document.querySelector('#broken img')?.naturalWidth>0);
 assert.equal(await page.locator('#allowed').getAttribute('data-image-kind'),'source');
 assert.equal(await page.locator('#allowed .rmMediaNote443').textContent(),'Photographe test · CC-BY-4.0');
 assert.equal(await page.locator('#broken .rmMediaNote443').textContent(),'');
 assert.deepEqual(external.sort(),['https://photos.example/allowed.jpg','https://photos.example/broken.jpg']);
 console.log('PASS '+name+' B01 authorized image and specific credit, expired/mismatched denied without requests, failed image local fallback');
 }finally{await browser.close();}
}
