const {test,expect}=require('@playwright/test');
test('V809 local launch preparation is opt-in and never admits real members',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 const path='/demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1&catalog-provider-enriched=1&catalog-provider-series=1&catalog-provider-lab=1&catalog-provider-pilot=1&catalog-provider-national=1&catalog-provider-trial=1&beta-local=1&beta-onboarding=1';
 await page.goto(path);await expect(page.locator('#rmLaunch809')).toBeHidden();
 await page.goto(path+'&beta-launch-plan=1');await expect(page.locator('#rmWelcome471')).toBeHidden();
 const h=page.locator('#rmLaunch809');await h.locator('summary').click();
 await expect(h.locator('[data-launch809-draft]')).toHaveValue(/BROUILLON — NON DIFFUSÉ/);await h.locator('[data-launch809-channel]').selectOption('community');await expect(h.locator('[data-launch809-draft]')).toHaveValue(/petites villes/);
 await h.locator('[data-launch809-size]').selectOption('1200');await h.locator('[data-launch809-simulate]').click();await expect(h.locator('[data-launch809-founders]')).toContainText('1000 places fictives réservées · 200 hors quota');
 await h.locator('[data-launch809-run]').click();await expect(h.locator('[data-launch809-decision]')).toContainText('7 / 7 contrôles locaux réussis · Lancement : NON AUTORISÉ');await expect(h.locator('[data-launch809-gates] li')).toHaveCount(9);
 await h.locator('[data-launch809-reset]').click();await expect(h.locator('[data-launch809-founders]')).toContainText('0 inscription réelle');expect(await page.evaluate(()=>events.length)).toBe(18);
});
