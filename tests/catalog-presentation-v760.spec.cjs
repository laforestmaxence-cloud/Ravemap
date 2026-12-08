const {test,expect}=require('@playwright/test');
test('V76 shared presentation is wired into the offline map and catalogue',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1');
 await page.locator('#rmWelcomeSkip471').click();
 await page.locator('#navMap').click();
 const value=await page.evaluate(()=>{
  const e={start_at:'2026-12-31T22:00:00Z',end_at:'2026-12-31T23:30:00Z',venues:{timezone:'Europe/Paris',address:'10 rue Test',latitude:'0',longitude:'1'}};
  return {label:formatEventDate(e),location:RaveMap760.locationLabel(e.venues),coords:coordinates(e),invalid:coordinates({...e,venues:{latitude:true,longitude:1}})};
 });
 expect(value.label).toContain('2026');expect(value.label).toContain('2027');expect(value.location).toBe('10 rue Test');expect(value.coords).toEqual([0,1]);expect(value.invalid).toBeNull();
 await expect(page.locator('#map')).toBeVisible();
});
