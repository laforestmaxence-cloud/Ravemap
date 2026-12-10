const {test,expect}=require('@playwright/test');
test('V783 opt-in lab simulates and filters without changing V77 catalogue',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 const path='/demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1&catalog-provider-enriched=1&catalog-provider-series=1';
 await page.goto(path);await expect(page.locator('#rmLab783')).toBeHidden();
 await page.goto(path+'&catalog-provider-lab=1');
 const skip=page.locator('#rmWelcomeSkip471');if(await skip.isVisible())await skip.click();
 const host=page.locator('#rmLab783');await expect(host).toBeVisible();await host.locator('summary').click();
 await host.locator('[data-size]').selectOption('240');await host.locator('[data-run]').click();
 await expect(host.locator('[data-summary]')).toContainText('240 lignes');
 await expect(host.locator('[data-summary]')).toContainText('Conforme en simulation : 20');
 await host.locator('[data-filter]').selectOption('eligible');await expect(host.locator('li')).toHaveCount(20);
 await host.locator('[data-filter]').selectOption('rejected');await expect(host.locator('li')).toHaveCount(20);
 await host.locator('[data-more]').click();await expect(host.locator('li')).toHaveCount(40);
 expect(await page.evaluate(()=>events.length)).toBe(18);
});
