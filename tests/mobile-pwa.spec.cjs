const {test,expect}=require('@playwright/test');
test('mobile navigation and PWA assets',async({page,request})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/index.html');
 await expect(page.locator('#rmWelcome471')).toBeVisible();
 await page.locator('#rmWelcomeSkip471').click();
 await expect(page.locator('#rmWelcome471')).not.toBeVisible();
 await expect(page.locator('#navMap')).toBeVisible();
 await page.locator('#navMap').click();
 await expect(page.locator('#mapSection')).toBeVisible();
 await page.locator('#navAgenda').click();
 await expect(page.locator('#agendaSection')).toBeVisible();
 const m=await request.get('/manifest.webmanifest');expect(m.ok()).toBeTruthy();
 const manifest=await m.json();expect(manifest.display).toBe('standalone');
 for(const icon of manifest.icons){const r=await request.get('/'+icon.src);expect(r.ok()).toBeTruthy();if(icon.type==='image/png'){const b=await r.body();expect(b.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');const [w,h]=icon.sizes.split('x').map(Number);expect(b.readUInt32BE(16)).toBe(w);expect(b.readUInt32BE(20)).toBe(h);}}
 expect(errors).toEqual([]);
});
test('offline fallback does not cache account data',async({page,context,browserName})=>{
 test.skip(browserName==='webkit','Service worker offline emulation is checked in Chromium');
 await page.goto('/index.html');
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 const keys=await page.evaluate(async()=>{const names=await caches.keys();return (await Promise.all(names.filter(n=>n.startsWith('ravemap-public-')).map(async n=>(await (await caches.open(n)).keys()).map(r=>r.url)))).flat();});
 expect(keys.some(k=>k.endsWith('/offline.html'))).toBe(true);
 expect(keys.every(k=>!k.includes('supabase')&&!k.includes('index.html'))).toBe(true);
 await context.setOffline(true);await page.goto('/index.html?offline-test=1');await expect(page.getByRole('heading',{name:'Un instant hors réseau'})).toBeVisible();
});
