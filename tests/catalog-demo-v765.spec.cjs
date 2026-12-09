const {test,expect}=require('@playwright/test');
test('V765 imported demo catalogue renders and filters',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1');
 await page.locator('#rmWelcomeSkip471').click();
 await expect(page.locator('#catalogReview760')).toContainText('90 événements fictifs');
 const result=await page.evaluate(()=>({count:events.length,mapped:events.filter(e=>coordinates(e)).length,visible:visibleEvents.length}));
 expect(result.count).toBe(90);expect(result.mapped).toBe(90);expect(result.visible).toBeGreaterThan(0);
 await page.evaluate(()=>{document.getElementById('search').value='Concert jazz Lille';applyFilters();});
 expect(await page.evaluate(()=>visibleEvents.map(e=>e.id))).toEqual(['fixture-demo-0-0']);
 await page.evaluate(()=>openEventDetail(visibleEvents[0]));
 await expect(page.locator('#eventDetail')).toBeVisible();
 await expect(page.locator('#eventDetailBody')).toContainText('Lille');
});
