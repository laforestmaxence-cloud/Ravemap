const {test,expect}=require('@playwright/test');
test('V799 trial local results, technical check and persistent no-go without catalogue mutation',async({page,baseURL})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 const path='/demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1&catalog-provider-enriched=1&catalog-provider-series=1&catalog-provider-lab=1&catalog-provider-pilot=1&catalog-provider-national=1';
 await page.goto(path);await expect(page.locator('#rmTrial799')).toBeHidden();
 await page.goto(path+'&catalog-provider-trial=1');const skip=page.locator('#rmWelcomeSkip471');if(await skip.isVisible())await skip.click();
 await page.locator('#rmLab783 summary').click();const h=page.locator('#rmTrial799');await expect(h).toBeVisible();
 const ids=await page.evaluate(()=>events.map(e=>e.id));await expect(h.locator('select[data-trial799-task]')).toHaveCount(8);
 await h.locator('[data-trial799-task="map"]').selectOption('Réussi');await h.locator('[data-trial799-task="region"]').selectOption('Bloqué');
 await expect(h.locator('[data-trial799-progress]')).toContainText('2 / 8 parcours essayés');await h.locator('[data-trial799-run]').click();
 await expect(h.locator('[data-trial799-tech]')).toContainText('réussi en simulation');await expect(h.locator('[data-trial799-gates] li')).toHaveCount(6);
 await expect(h.locator('[data-trial799-launch]')).toHaveText('Lancement officiel : NON AUTORISÉ');
 await expect(h.locator('[data-trial799-report]')).toHaveValue(/Bloqué : 1/);
 await h.locator('[data-trial799-reset]').click();await expect(h.locator('[data-trial799-progress]')).toContainText('0 / 8');
 expect(await page.evaluate(()=>events.map(e=>e.id))).toEqual(ids);expect(errors).toEqual([]);
});
