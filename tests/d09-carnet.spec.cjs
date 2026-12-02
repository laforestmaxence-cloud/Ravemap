const {test,expect}=require('@playwright/test');

test('le carnet fictif retrouve sa balade déclarée et conserve le carnet voisin privé',async({page,baseURL})=>{
 const origin=new URL(baseURL).origin;
 await page.route(url=>url.origin!==origin,route=>route.abort());
 await page.goto('/demo-v475.html');
 await page.locator('#rmWelcomeSkip471').click();
 await page.getByRole('button',{name:'Compte fictif',exact:true}).click();
 await page.waitForFunction(()=>accountReady&&accountUser?.id==='demo-user');
 if(await page.locator('#rmWelcome471').isVisible())await page.locator('#rmWelcomeSkip471').click();
 await page.locator('#navAgenda').click();
 await page.getByRole('button',{name:'Ouvrir mon carnet',exact:true}).click();
 const journal=page.locator('#exploreBody');
 await expect(journal.getByRole('heading',{name:'Mon année avec Today — carnet privé'})).toBeVisible();
 const year=await page.evaluate(()=>new Date(Date.now()-4*3600000).getUTCFullYear());
 await journal.getByLabel('Année du carnet (UTC)').selectOption(String(year));
 await expect(journal.getByText('1 sortie(s) déclarée(s) avec une date de fin documentée.',{exact:false})).toBeVisible();
 await expect(journal.getByRole('progressbar',{name:'Défi des 30 expériences déclarées'})).toHaveJSProperty('value',1);
 await journal.getByText('Ma carte de vie · privée',{exact:true}).click();
 await expect(journal.getByRole('img',{name:'Lieux de mes sorties déclarées, toutes années confondues'}).locator('circle')).toHaveCount(1);
 await journal.getByText('B Prestige',{exact:true}).click();
 await expect(journal.getByText('Les déclarations du carnet donnent 0 point Prestige.')).toBeVisible();
 await expect(journal.getByText('[TEST] Atelier du voisin',{exact:false})).toHaveCount(0);
 expect(await page.evaluate(async()=>(await db.from('ravemap_exploration_log').select('event_id').eq('user_id','demo-peer')).data)).toEqual([]);
});
