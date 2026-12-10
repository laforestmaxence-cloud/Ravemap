const {test,expect}=require('@playwright/test');
test('V797 national fixture review, withdrawal and regional filtering without changing map',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 const path='/demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1&catalog-provider-enriched=1&catalog-provider-series=1&catalog-provider-lab=1&catalog-provider-pilot=1';
 await page.goto(path);await expect(page.locator('#rmNational797')).toBeHidden();
 await page.goto(path+'&catalog-provider-national=1');const skip=page.locator('#rmWelcomeSkip471');if(await skip.isVisible())await skip.click();
 await page.locator('#rmLab783 summary').click();const h=page.locator('#rmNational797');await expect(h).toBeVisible();
 await expect(h.locator('[data-national-summary]')).toContainText('72 séances fictives · 18 régions');
 await h.locator('[data-national-region]').selectOption('06');await expect(h.locator('[data-national-count]')).toHaveText('4 résultat(s)');
 await h.locator('[data-national-rows] section').first().getByRole('button',{name:'Examiné en simulation'}).click();await expect(h.locator('[data-national-review]')).toContainText('1 examinées');
 await h.locator('[data-national-apply]').click();await expect(h.locator('[data-national-summary]')).toContainText('36 actives · 18 retirées · 18 annulées · 18 horaires modifiés');
 await expect(h.locator('[data-national-review]')).toContainText('0 examinées');
 await h.locator('[data-national-status]').selectOption('withdrawn');await expect(h.locator('[data-national-count]')).toHaveText('1 résultat(s)');
 await expect(h.locator('[data-national-rows]')).toContainText('Retiré de la source (pas une annulation)');
 await h.locator('[data-national-reset]').click();await expect(h.locator('[data-national-summary]')).toContainText('72 actives');expect(await page.evaluate(()=>events.length)).toBe(18);
});
