const {test,expect}=require('@playwright/test');
test('V789 explicit scale mode runs integrated acceptance and preserves map catalogue',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 const path='/demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1&catalog-provider-enriched=1&catalog-provider-series=1&catalog-provider-lab=1&catalog-provider-supervision=1';
 await page.goto(path);await expect(page.locator('#rmScale789')).toBeHidden();
 await page.goto(path+'&catalog-provider-scale=1');const skip=page.locator('#rmWelcomeSkip471');if(await skip.isVisible())await skip.click();
 const host=page.locator('#rmScale789');await page.locator('#rmLab783 summary').click();await expect(host).toBeVisible();
 const before=await page.evaluate(()=>events.map(e=>e.id));await host.locator('[data-scale-size]').selectOption('24000');await host.locator('[data-scale-run]').click();
 await expect(host.locator('[data-scale-status]')).toContainText('24000 lignes · 2000 changements · 8 contrôles réussis');
 await expect(host.locator('[data-scale-checks] li')).toHaveCount(8);await expect(host.locator('[data-scale-report]')).toHaveValue(/Aucun fournisseur contacté/);
 expect(await page.evaluate(()=>events.map(e=>e.id))).toEqual(before);expect(before).toHaveLength(18);
 await host.locator('[data-scale-size]').selectOption('2400');await expect(host.locator('[data-scale-report]')).toHaveValue('');
});
