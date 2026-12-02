const {test,expect}=require('@playwright/test');
test('une réponse perdue après écriture laisse une seule demande privée',async({page})=>{
  const {startWishDemo}=await import('../automation/wish-demo.mjs');
  const demo=await startWishDemo();
  try {
    await page.goto(demo.origin);
    await page.getByLabel('Rechercher une commune par nom ou code INSEE').fill('69123');
    await page.getByLabel('Commune de la demande').selectOption('FR-69123');
    await page.getByLabel('Nom de l’activité souhaitée').fill('Vannerie');
    await page.getByLabel('Type d’activité').selectOption('art');
    await page.getByLabel('J’accepte').check();
    await page.route('**/private/wishes',async route=>{
      const response=await route.fetch();
      expect(response.status()).toBe(200);
      await route.abort('failed');
    },{times:1});
    const save=page.getByRole('button',{name:'Enregistrer mon envie'});
    await save.click();
    await expect(page.getByRole('button',{name:'Actualiser mes demandes'})).toBeVisible();
    await save.click();
    await expect(page.getByRole('heading',{name:'Vannerie'})).toHaveCount(1);
    await page.getByRole('button',{name:'Voter pour cette demande'}).click();
    await expect(page.getByText('Vote enregistré',{exact:true})).toBeVisible();
  } finally {await demo.close();}
});
