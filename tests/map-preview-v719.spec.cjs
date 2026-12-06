const {test,expect}=require('@playwright/test');
test('V719 historical offline map keeps valid preview and removes filtered selection',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await page.locator('#navMap').click();
 await page.evaluate(()=>map.fitBounds(events.map(coordinates).filter(Boolean),{animate:false}));
 await expect.poll(()=>page.evaluate(()=>markerCache.size)).toBe(16);
 const fixture=await page.evaluate(()=>{const item=[...markerCache.values()].find(x=>map.getBounds().contains([x.coords[0],x.lng]));item.marker.fire('click');return {id:String(item.event.id),category:categoryId(item.event),title:item.event.title};});
 await expect(page.locator('#mapPreview')).toBeVisible();await expect(page.locator('#mapPreview .previewCopy strong')).toHaveText(fixture.title);
 expect(await page.locator('#categoryGrid button').count()).toBe(16);
 await page.evaluate(c=>{selectedCategories=new Set([c]);applyFilters();},fixture.category);
 await expect(page.locator('#mapPreview .previewCopy strong')).toHaveText(fixture.title);
 expect(await page.evaluate(()=>rmPreviewId444)).toBe(fixture.id);
 expect(await page.locator('#mapPreview').evaluate(e=>e.getBoundingClientRect().height<=innerHeight*.35)).toBe(true);
 await page.locator('#mapPreview .eventDetailButton').click();await expect(page.locator('#eventDetailTitle')).toHaveText(fixture.title);await page.locator('#eventDetailClose').click();
 await page.evaluate(()=>{selectedCategories.clear();applyFilters();});await expect(page.locator('#mapPreview')).toBeHidden();expect(await page.evaluate(()=>rmPreviewId444)).toBeNull();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);expect(external).toEqual([]);
});
