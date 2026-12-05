const {test,expect}=require('@playwright/test');
test('C02/C03 V717 combined filters and detail on mobile',async({page})=>{
 await page.goto('/design-system/discover-v717.html');await expect(page.locator('#count')).toHaveText('3 résultats');
 await page.locator('[value=nature]').check();await page.locator('[value=concert]').check();await page.selectOption('#price','10');await page.selectOption('#km','10');await expect(page.locator('#count')).toHaveText('1 résultat');
 await page.locator('[data-id=fixture-2]').click();await expect(page.locator('#detail')).toBeVisible();await expect(page.locator('[data-field=price]')).toHaveText('Gratuit');await page.locator('#close').click();await expect(page.locator('[data-id=fixture-2]')).toBeFocused();
 await page.locator('#reset').click();await expect(page.locator('#count')).toHaveText('3 résultats');await page.locator('#inactive').check();await expect(page.locator('#count')).toHaveText('6 résultats');await page.locator('[data-id=fixture-6]').click();await expect(page.locator('[data-field=status]')).toHaveText('Retiré du catalogue');await page.locator('#close').click();
 await page.locator('#from').fill('2026-12-08');await page.locator('#to').fill('2026-12-06');await expect(page.locator('#error')).not.toBeEmpty();await expect(page.locator('#count')).toHaveText('0 résultats');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
