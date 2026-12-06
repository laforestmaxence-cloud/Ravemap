const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
test('V718 taxonomy agrees with host and mobile preview returns focus',async({page})=>{
 const host=fs.readFileSync('index.html','utf8').match(/const CATEGORIES = \{([\s\S]*?)\n\};/)[1];const keys=[...host.matchAll(/^\s*(\w+):\{label:/gm)].map(x=>x[1]);
 await page.goto('/design-system/discover-v718.html');await expect(page.locator('#categories button')).toHaveCount(16);expect(await page.locator('#categories button').evaluateAll(bs=>bs.map(b=>b.dataset.cat))).toEqual(keys);
 await page.locator('[data-cat=nature]').click();await page.locator('[data-cat=sport]').click();await page.selectOption('#price','10');await expect(page.locator('#count')).toHaveText('1 résultat(s)');await page.locator('[data-id=fixture-113]').click();await expect(page.locator('#preview')).toBeVisible();await expect(page.locator('[data-field=date]')).toContainText('décembre');expect(await page.locator('#preview').evaluate(e=>e.getBoundingClientRect().height<=innerHeight*.35)).toBe(true);await page.locator('#close').click();await expect(page.locator('[data-id=fixture-113]')).toBeFocused();await page.locator('#reset').click();await expect(page.locator('#count')).toHaveText('13 résultat(s)');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
