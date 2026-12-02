import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {readFileSync} from 'node:fs';
const script=readFileSync(new URL('../ravemap-v443.js',import.meta.url),'utf8');
const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=','base64');
if(process.env.RAVEMAP_PHOTO_BROWSER && !['Chromium','WebKit'].includes(process.env.RAVEMAP_PHOTO_BROWSER))throw Error('Unknown photo test browser');
for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]]){
 if(process.env.RAVEMAP_PHOTO_BROWSER && name!==process.env.RAVEMAP_PHOTO_BROWSER)continue;
 const browser=await engine.launch({headless:true,executablePath:name==='Chromium'?process.env.RAVEMAP_CHROMIUM_PATH:undefined});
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
 // The eager image is already cached, the lazy one has never been near the viewport.
 await page.clock.install({time:new Date('2026-12-01T10:00:00Z')});
 await page.evaluate(()=>{
  const main=document.querySelector('main');
  for(const [id,lazy] of [['short-lived',false],['below-fold',true],['reattached',false]]){
   const url='https://photos.example/'+id+'.jpg';
   const rights={status:'verified',image_url:url,commercial_reuse:true,license:'CC-BY-4.0',
    credit:'Crédit test',evidence_url:'https://photos.example/rights',verified_at:'2026-12-01T09:00:00Z',valid_until:'2026-12-01T10:00:10Z'};
   const el=RaveMap443.eventMedia({image_url:url,attribute_provenance:{image_rights_v586:rights}},'music',{detail:!lazy});
   el.id=id;
   if(lazy)el.style.cssText='display:block;position:absolute;top:20000px;width:200px;height:100px';
   if(id==='reattached')window.pendingPhotoFixture=el;
   else main.append(el);
  }
 });
 await page.waitForFunction(()=>document.querySelector('#short-lived img')?.naturalWidth>0);
 assert.equal(await page.locator('#short-lived').getAttribute('data-image-kind'),'source');
 await page.clock.fastForward(11000);
 await page.evaluate(()=>{document.querySelector('main').append(window.pendingPhotoFixture);document.querySelector('#below-fold').scrollIntoView();});
 for(const id of ['short-lived','below-fold','reattached']){
  assert.equal(await page.locator('#'+id+' img').getAttribute('src'),'assets/categories/music.webp');
  assert.equal(await page.locator('#'+id+' .rmMediaNote443').textContent(),'');
 }
 assert.deepEqual(external.sort(),['https://photos.example/allowed.jpg','https://photos.example/broken.jpg','https://photos.example/short-lived.jpg']);
 await page.evaluate(()=>{
  const el=document.querySelector('#short-lived');
  el.remove();document.querySelector('main').append(el);
 });
 assert.equal(await page.locator('#short-lived img').getAttribute('src'),'assets/categories/music.webp');
 // A retained event can receive a withdrawn proof followed by a newly reviewed URL.
 await page.evaluate(()=>{
  const url='https://photos.example/original.jpg';
  const proof={status:'verified',image_url:url,commercial_reuse:true,license:'CC-BY-4.0',
   credit:'Auteur initial',evidence_url:'https://photos.example/rights',verified_at:'2026-12-01T09:00:00Z',valid_until:'2026-12-02T10:00:00Z'};
  const event={image_url:url,attribute_provenance:{image_rights_v586:proof}};
  const card=RaveMap443.eventMedia(event,'music',{detail:true});
  card.id='changing';document.querySelector('main').append(card);
  window.replacePhotoFixture=(url,verified)=>{
   event.image_url=url;
   event.attribute_provenance.image_rights_v586={...proof,image_url:url,status:verified?'verified':'withdrawn',credit:'Nouvel auteur'};
  };
 });
 await page.waitForFunction(()=>document.querySelector('#changing img').naturalWidth>0);
 await page.evaluate(()=>{
  window.replacePhotoFixture('https://photos.example/unreviewed.jpg',false);
  document.dispatchEvent(new Event('visibilitychange'));
 });
 assert.equal(await page.locator('#changing img').getAttribute('src'),'assets/categories/music.webp');
 await page.evaluate(()=>{
  window.replacePhotoFixture('https://photos.example/replacement.jpg',true);
  window.dispatchEvent(new Event('pageshow'));
 });
 assert.equal(await page.locator('#changing img').getAttribute('src'),'https://photos.example/replacement.jpg');
 assert.equal(await page.locator('#changing .rmMediaNote443').textContent(),'Nouvel auteur · CC-BY-4.0');
 assert.ok(!external.includes('https://photos.example/unreviewed.jpg'));
 console.log('PASS '+name+' B01 reviewed credit, local fallback, and expiry for visible, lazy and reattached cards');
 }finally{await browser.close();}
}
