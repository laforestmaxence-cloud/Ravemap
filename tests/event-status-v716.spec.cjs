const {test,expect}=require('@playwright/test');
test('C02 V716 distinct event statuses on mobile',async({page})=>{
 await page.goto('/design-system/event-status-v716.html');
 for(const [value,label] of [['observed','Date annoncée'],['rescheduled','Événement reporté'],['cancelled','Événement annulé'],['withdrawn','Retiré du catalogue'],['unknown','Statut non confirmé']]){await page.selectOption('#state',value);await expect(page.locator('[data-status]')).toHaveText(label);}
 await expect(page.locator('#status')).toHaveAttribute('aria-live','polite');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
