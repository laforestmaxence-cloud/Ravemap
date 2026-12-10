const {test,expect}=require('@playwright/test');
test('V793 pilot preview is opt-in and reports only the verified synthetic staging snapshot',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 const path='/demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1&catalog-provider-enriched=1&catalog-provider-series=1&catalog-provider-lab=1';
 await page.goto(path);await expect(page.locator('#rmPilot793')).toBeHidden();
 await page.goto(path+'&catalog-provider-pilot=1');const skip=page.locator('#rmWelcomeSkip471');if(await skip.isVisible())await skip.click();
 await page.locator('#rmLab783 summary').click();const h=page.locator('#rmPilot793');await expect(h).toBeVisible();
 await expect(h.locator('[data-pilot-candidates] li')).toHaveCount(2);await h.locator('[data-pilot-show]').click();
 await expect(h.locator('[data-pilot-summary]')).toContainText('8 entrées fictives · 1 brouillon en revue');
 expect(await page.evaluate(()=>events.length)).toBe(18);
});
