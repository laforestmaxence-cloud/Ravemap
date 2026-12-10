const {test,expect}=require('@playwright/test');
test('V806 opt-in local onboarding creates and deletes fixture invitations without network or admission',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 const path='/demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1&catalog-provider-enriched=1&catalog-provider-series=1&catalog-provider-lab=1&catalog-provider-pilot=1&catalog-provider-national=1&catalog-provider-trial=1&beta-local=1';
 await page.goto(path);await expect(page.locator('#rmOnboarding806')).toBeHidden();
 await page.goto(path+'&beta-onboarding=1');await expect(page.locator('#rmWelcome471')).toBeHidden();
 const h=page.locator('#rmOnboarding806');await h.locator('summary').click();await expect(h.locator('[data-onboard-plan]')).toContainText('0 / 7');
 await h.locator('[data-onboard-proofs] input').first().check();await expect(h.locator('[data-onboard-plan]')).toContainText('1 / 7');
 await h.getByRole('button',{name:'Inscrire Alice fictive',exact:true}).click();await h.getByRole('button',{name:'Inscrire Bob fictif',exact:true}).click();
 await h.getByRole('button',{name:'Simuler une invitation Alice → Bob'}).click();await h.getByRole('button',{name:'Bob accepte'}).click();await expect(h.locator('[data-onboard-invites]')).toContainText('acceptée');
 await h.getByRole('button',{name:'Supprimer Bob fictif'}).click();await expect(h.locator('[data-onboard-counts]')).toHaveText('1 profils fictifs · 0 invitations fictives');
 await h.locator('[data-onboard-check]').click();await expect(h.locator('[data-onboard-security]')).toContainText('6 / 6');
 await h.locator('[data-onboard-reset]').click();await expect(h.locator('[data-onboard-counts]')).toHaveText('0 profils fictifs · 0 invitations fictives');expect(await page.evaluate(()=>events.length)).toBe(18);
});
