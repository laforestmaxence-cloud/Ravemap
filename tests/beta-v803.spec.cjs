const {test,expect}=require('@playwright/test');
test('V803 local launcher and feedback on iPhone 11 CSS viewport preserve existing map and privacy',async({page,baseURL})=>{
 await page.setViewportSize({width:414,height:896});await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1');await expect(page.locator('#rmBeta803')).toBeHidden();
 await page.goto('/beta-v800.html');await expect(page.locator('#rmBetaLaunch800')).toBeVisible();await page.locator('#rmBetaLaunch800').click();
 const skip=page.locator('#rmWelcomeSkip471');if(await skip.isVisible())await skip.click();
 const host=page.locator('#rmBeta803');await expect(host).toBeVisible();await expect(host).not.toHaveAttribute('open','');await host.locator('summary').click();
 await expect(host.locator('[data-beta803-task]')).toHaveCount(8);await host.locator('[data-beta803-device]').selectOption('iPhone 11');
 await host.locator('[data-beta803-task="mobile"]').selectOption('Bloqué');await host.locator('[data-beta803-note="mobile"]').fill('Carte à vérifier');
 await expect(host.locator('[data-beta803-progress]')).toContainText('1 / 8');await expect(host.locator('[data-beta803-report]')).toHaveValue(/Appareil déclaré : iPhone 11[\s\S]*Carte à vérifier/);
 expect(await page.evaluate(()=>events.length)).toBe(18);
 expect(await host.locator('[data-beta803-task="mobile"]').evaluate(e=>e.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
 await host.locator('[data-beta803-reset]').click();await expect(host.locator('[data-beta803-progress]')).toContainText('0 / 8');
 await host.locator('[data-beta803-task="map"]').selectOption('Réussi');await page.reload();if(await skip.isVisible())await skip.click();await host.locator('summary').click();await expect(host.locator('[data-beta803-progress]')).toContainText('0 / 8');
});
