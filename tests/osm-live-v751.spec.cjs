const {test,expect}=require('@playwright/test');
test('V751 genuine OpenStreetMap tile loads in the map',async({page,baseURL,browserName})=>{
 test.skip(process.env.RAVEMAP_OSM_LIVE!=='1'||browserName!=='chromium','Explicit opt-in, one real tile only');
 let allowed=false, tileURL;
 await page.route('https://tile.openstreetmap.org/**',route=>{
  if(allowed)return route.abort();
  allowed=true;tileURL=route.request().url();return route.continue();
 });
 await page.goto('/demo-v475.html');
 await page.locator('#rmWelcomeSkip471').click();
 await expect.poll(()=>page.evaluate(()=>Array.from(document.querySelectorAll('img.leaflet-tile')).some(i=>i.src.startsWith('https://tile.openstreetmap.org/')&&i.complete&&i.naturalWidth>0)),{timeout:10000}).toBe(true);
 expect(tileURL).toMatch(/^https:\/\/tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/);
 await expect(page.locator('.leaflet-control-attribution')).toContainText('OpenStreetMap');
});
