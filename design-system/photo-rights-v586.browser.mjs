import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {readFileSync} from 'node:fs';
const script=readFileSync(new URL('../ravemap-v443.js',import.meta.url),'utf8');
for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]]){
 const browser=await engine.launch({headless:true});
 try {
 const page=await browser.newPage();const external=[];
 await page.route('**/*',async r=>{const u=r.request().url();if(u.startsWith('https://photos.example/'))external.push(u);await r.abort();});
 await page.setContent('<base href="https://offline.invalid/"><main></main>');await page.addScriptTag({content:script});
 const result=await page.evaluate(()=>{const api=RaveMap443,u='https://photos.example/a.jpg';const denied=api.eventMedia({image_url:u},'music');document.querySelector('main').append(denied);const legacy=api.media(u,'music',{photoProof:{url:u,credit:'fake',license:'fake'}});document.querySelector('main').append(legacy);return [denied,legacy].map(x=>[x.dataset.imageKind,x.querySelector('img')?.getAttribute('src'),x.querySelector('.rmMediaNote443').textContent]);});
 assert.deepEqual(result,[['illustration','assets/categories/music.webp',''],['illustration','assets/categories/music.webp','']]);await page.waitForTimeout(100);assert.equal(external.length,0);
 console.log('PASS '+name+' B01 denied image never requested, legacy fallback and no generic label');
 }finally{await browser.close();}
}
