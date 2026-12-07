const {test,expect}=require('@playwright/test');
for(const fail of [true,false]){
 test('V751 '+(fail?'complete tile failure uses local geography':'successful tiles retain OpenStreetMap'),async({page,baseURL})=>{
  let requests=0;
  await page.route(url=>url.hostname==='tile.openstreetmap.org',async route=>{
   requests++;
   if(fail)return route.abort();
   return route.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64')});
  });
  await page.route(url=>url.origin!==new URL(baseURL).origin&&url.hostname!=='tile.openstreetmap.org',r=>r.abort());
  await page.goto('/demo-v475.html');
  await page.locator('#rmWelcomeSkip471').click();
  await page.locator('#navMap').click();
  await expect.poll(()=>requests).toBeGreaterThan(0);
  if(fail){
   await expect(page.locator('.leaflet-control-attribution').first()).toContainText('Secours hors ligne');
   await expect.poll(()=>page.evaluate(()=>map.getPane('tilePane').querySelectorAll('path').length)).toBeGreaterThan(0);
  }else{
   await expect(page.locator('#map .leaflet-tile-loaded').first()).toBeVisible();
   await expect(page.locator('#map .leaflet-control-attribution')).not.toContainText('Secours hors ligne');
  }
  await expect.poll(()=>page.evaluate(()=>markerCache.size)).toBeGreaterThan(0);
 });
}
