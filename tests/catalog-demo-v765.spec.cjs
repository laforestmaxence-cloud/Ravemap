const {test,expect}=require('@playwright/test');
test('V765 imported demo catalogue renders and filters',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1');
 await page.locator('#rmWelcomeSkip471').click();
 await expect(page.locator('#catalogReview760')).toContainText('90 événements fictifs');
 const result=await page.evaluate(()=>({count:events.length,mapped:events.filter(e=>coordinates(e)).length,visible:visibleEvents.length}));
 expect(result.count).toBe(90);expect(result.mapped).toBe(90);expect(result.visible).toBeGreaterThan(0);
 await page.evaluate(()=>{document.getElementById('search').value='Concert jazz Lille';applyFilters();});
 expect(await page.evaluate(()=>visibleEvents.map(e=>e.id))).toEqual(['fixture-demo-0-0']);
 await page.evaluate(()=>openEventDetail(visibleEvents[0]));
 await expect(page.locator('#eventDetail')).toBeVisible();
 await expect(page.locator('#eventDetailBody')).toContainText('Lille');
});

test('V767 practical and schedule filters combine and reset in enriched demo',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1&catalog-enriched=1');
 await page.locator('#rmWelcomeSkip471').click();
 await expect(page.locator('#catalogReview760')).toContainText('96 événements fictifs');
 const counts=await page.evaluate(()=>{const p=document.getElementById('v34_pets'),a=document.getElementById('v34_access'),d=document.getElementById('rmDuration767');const initial=visibleEvents.length;p.value='yes';applyFilters();const pets=visibleEvents.length;const petsOk=visibleEvents.every(e=>RaveMap766.practical(e,'pets')===true);a.value='yes';applyFilters();const accessOk=visibleEvents.every(e=>RaveMap766.practical(e,'accessibility')===true);p.value=a.value='all';d.value='long';applyFilters();const long=visibleEvents.length;const longOk=visibleEvents.every(e=>Date.parse(e.end_at)-Date.parse(e.start_at)>=86400000);document.getElementById('resetButton').click();return {initial,pets,petsOk,accessOk,long,longOk,reset:d.value};});
 expect(counts.pets).toBeGreaterThan(0);expect(counts.pets).toBeLessThan(counts.initial);expect(counts.petsOk).toBe(true);expect(counts.accessOk).toBe(true);expect(counts.long).toBeGreaterThan(0);expect(counts.longOk).toBe(true);expect(counts.reset).toBe('all');
});

test('V768 guided user trial is opt-in and report remains local',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1&catalog-enriched=1');
 await expect(page.locator('#rmTestOpen768')).toBeHidden();
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1&catalog-enriched=1&user-test=1');
 await page.locator('#rmWelcomeSkip471').click();
 await page.locator('#rmTestOpen768').click();
 await expect(page.locator('#rmTest768')).toBeVisible();
 await page.locator('#rmTest_map768').selectOption('Réussi');
 await page.locator('#rmTest_filters768').selectOption('Difficile');
 await expect(page.locator('#rmTestProgress768')).toHaveText('2 / 5 parcours essayés');
 await page.locator('#rmTestNote768').fill('Exemple <test>');
 await page.locator('#rmTestGenerate768').click();
 await expect(page.locator('#rmTestReport768')).toHaveValue(/Explorer la carte et toucher une épingle : Réussi/);
 await expect(page.locator('#rmTestReport768')).toHaveValue(/Remarque : Exemple <test>/);
 await page.locator('#rmTestClose768').click();
 await expect(page.locator('#rmTest768')).toBeHidden();
 await page.locator('#rmTestOpen768').click();
 await expect(page.locator('#rmTest_map768')).toHaveValue('Réussi');
 await page.locator('#rmTestReset768').click();
 await expect(page.locator('#rmTestProgress768')).toHaveText('0 / 5 parcours essayés');
 await expect(page.locator('#rmTestResult768')).toBeHidden();
 await expect(page.locator('#rmTestNote768')).toHaveValue('');
});
