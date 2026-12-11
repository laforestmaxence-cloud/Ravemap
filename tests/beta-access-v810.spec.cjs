const {test,expect}=require('@playwright/test');
test('V810 physical trial entry opens the existing offline beta on a narrow phone',async({page,baseURL})=>{
 await page.setViewportSize({width:414,height:896});
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/beta-v810.html');
 await expect(page.getByRole('heading',{name:'Teste la carte sur ton téléphone'})).toBeVisible();
 await expect(page.locator('#rmPhysical810 li')).toHaveCount(6);
 const launch=page.getByRole('link',{name:'Ouvrir la carte de test'});
 await expect(launch).toBeVisible();
 expect(await launch.evaluate(e=>e.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(414);
 await launch.click();
 await expect(page).toHaveURL(/demo-v475\.html\?offline=1.*beta-local=1/);
 await expect(page.locator('#rmWelcome471')).toBeHidden();
 await expect(page.locator('#rmBeta803')).toBeVisible();
 expect(await page.evaluate(()=>events.length)).toBe(18);
 await page.goBack();
 await expect(launch).toBeVisible();
});
