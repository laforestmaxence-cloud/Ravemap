const {test,expect}=require('@playwright/test');
test('V751 genuine OpenStreetMap tile loads in the map',async({page,baseURL,browserName})=>{
 test.skip(process.env.RAVEMAP_OSM_LIVE!=='1'||browserName!=='chromium','Explicit opt-in, one real tile only');
 let allowed=false, tileURL;
 page.on('response',r=>{if(r.url()===tileURL)console.log('V751_OSM_HTTP '+JSON.stringify({url:r.url(),status:r.status(),contentType:r.headers()['content-type']}));});
 page.on('requestfailed',r=>{if(r.url()===tileURL)console.log('V751_OSM_NETWORK '+JSON.stringify({url:r.url(),error:r.failure()?.errorText}));});
 page.on('console',m=>{if(m.text().startsWith('V751_OSM_TILE '))console.log(m.text());});
 await page.addInitScript(()=>{
  const report=(event,img)=>{if(img instanceof HTMLImageElement&&img.src.startsWith('https://tile.openstreetmap.org/'))console.info('V751_OSM_TILE '+JSON.stringify({event,url:img.src,complete:img.complete,width:img.naturalWidth,connected:img.isConnected}));};
  for(const event of ['load','error'])document.addEventListener(event,e=>report(event,e.target),true);
  new MutationObserver(records=>{for(const r of records)for(const [event,nodes] of [['added',r.addedNodes],['removed',r.removedNodes]])for(const n of nodes){report(event,n);if(n instanceof Element)for(const img of n.querySelectorAll('img'))report(event,img);}}).observe(document,{childList:true,subtree:true});
 });
 await page.route('https://tile.openstreetmap.org/**',route=>{
  // Startup switches from zoom 6 to zoom 5; do not spend the single request on discarded tiles.
  if(allowed||!/^https:\/\/tile\.openstreetmap\.org\/5\/\d+\/\d+\.png$/.test(route.request().url()))return route.abort();
  allowed=true;tileURL=route.request().url();console.log('V751_OSM_ALLOWED '+tileURL);return route.continue();
 });
 await page.goto('/demo-v475.html');
 await page.locator('#rmWelcomeSkip471').click();
 await expect.poll(()=>page.evaluate(()=>Array.from(document.querySelectorAll('img.leaflet-tile')).some(i=>i.src.startsWith('https://tile.openstreetmap.org/')&&i.complete&&i.naturalWidth>0)),{timeout:10000}).toBe(true);
 expect(tileURL).toMatch(/^https:\/\/tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/);
 await expect(page.locator('.leaflet-control-attribution')).toContainText('OpenStreetMap');
});
