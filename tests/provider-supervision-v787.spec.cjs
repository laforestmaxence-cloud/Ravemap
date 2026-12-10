const {test,expect}=require('@playwright/test');
test('V787 supervision stays opt-in, updates and filters the same synthetic import without mutating map catalogue',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 const path='/demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1&catalog-provider-enriched=1&catalog-provider-series=1&catalog-provider-lab=1';
 await page.goto(path);await expect(page.locator('#rmSupervision787')).toBeHidden();
 await page.goto(path+'&catalog-provider-supervision=1');
 const skip=page.locator('#rmWelcomeSkip471');if(await skip.isVisible())await skip.click();
 const lab=page.locator('#rmLab783'),host=page.locator('#rmSupervision787');await lab.locator('summary').click();await expect(host).toBeVisible();
 const before=await page.evaluate(()=>events.map(e=>e.id));
 await lab.locator('[data-size]').selectOption('240');await lab.locator('[data-run]').click();
 await expect(host.locator('[data-quality]')).toContainText('18 séances V77');
 await host.locator('[data-apply]').click();await expect(host.locator('[data-quality]')).toContainText('20 changements simulés');
 await expect(host.locator('[data-apply]')).toBeDisabled();
 await host.locator('[data-change]').selectOption('cancelled');await expect(host.locator('[data-count]')).toHaveText('5 résultat(s)');
 await expect(host.locator('[data-rows]')).toContainText('Nouveau : non confirmé');
 await host.locator('[data-status]').selectOption('replay');await expect(host.locator('[data-count]')).toHaveText('0 résultat(s)');
 await host.locator('[data-reset]').click();await expect(host.locator('[data-quality]')).toContainText('0 changements simulés');
 expect(await page.evaluate(()=>events.map(e=>e.id))).toEqual(before);expect(before).toHaveLength(18);
});
