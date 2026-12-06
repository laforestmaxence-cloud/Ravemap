const {test,expect}=require('@playwright/test');
test.use({viewport:{width:414,height:896},deviceScaleFactor:2,isMobile:true,hasTouch:true});
test('V750 live OpenStreetMap tiles render on mobile',async({page},testInfo)=>{
 test.setTimeout(90000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/demo-v475.html');
 await page.locator('#rmWelcomeSkip471').click();
 await page.locator('#navMap').click();
 await expect.poll(()=>page.locator('#map img.leaflet-tile-loaded').evaluateAll(imgs=>imgs.filter(i=>i.complete&&i.naturalWidth>0&&i.src.startsWith('https://tile.openstreetmap.org/')).length),{timeout:30000}).toBeGreaterThan(0);
 await expect(page.locator('#map .leaflet-control-attribution')).toContainText('OpenStreetMap');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(errors).toEqual([]);
 await page.screenshot({path:testInfo.outputPath('v750-iphone-online.png')});
 await testInfo.attach('v750-iphone-online',{path:testInfo.outputPath('v750-iphone-online.png'),contentType:'image/png'});
});
