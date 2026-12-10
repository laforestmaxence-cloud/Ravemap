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

test('V767 practical and schedule filters combine and reset in enriched demo',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1&catalog-enriched=1');
 await page.locator('#rmWelcomeSkip471').click();
 await expect(page.locator('#catalogReview760')).toContainText('96 événements fictifs');
 const counts=await page.evaluate(()=>{const p=document.getElementById('v34_pets'),a=document.getElementById('v34_access'),d=document.getElementById('rmDuration767');const initial=visibleEvents.length;p.value='yes';applyFilters();const pets=visibleEvents.length;const petsOk=visibleEvents.every(e=>RaveMap766.practical(e,'pets')===true);a.value='yes';applyFilters();const accessOk=visibleEvents.every(e=>RaveMap766.practical(e,'accessibility')===true);p.value=a.value='all';d.value='long';applyFilters();const long=visibleEvents.length;const longOk=visibleEvents.every(e=>Date.parse(e.end_at)-Date.parse(e.start_at)>=86400000);document.getElementById('resetButton').click();return {initial,pets,petsOk,accessOk,long,longOk,reset:d.value};});
 expect(counts.pets).toBeGreaterThan(0);expect(counts.pets).toBeLessThan(counts.initial);expect(counts.petsOk).toBe(true);expect(counts.accessOk).toBe(true);expect(counts.long).toBeGreaterThan(0);expect(counts.longOk).toBe(true);expect(counts.reset).toBe('all');
});
