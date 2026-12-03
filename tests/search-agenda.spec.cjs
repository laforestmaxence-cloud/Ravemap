const { test, expect } = require('@playwright/test');

test('les résultats sans coordonnées restent consultables dans l’agenda', async ({page,baseURL})=>{
  const origin = new URL(baseURL).origin;
  await page.route(url=>url.origin!==origin,route=>route.abort());
  await page.goto('/demo-v475.html?offline=1');
  await page.locator('#rmWelcomeSkip471').click();
  const input = page.locator('#smartSearch');
  await input.fill('Atelier');
  await input.press('Enter');
  const panel = page.locator('#smartSearchResults');
  await expect(panel.getByRole('button',{name:'Voir le résultat sur la carte',exact:true})).toBeVisible();
  await panel.getByRole('button',{name:'Voir les 2 résultats dans l’agenda',exact:true}).click();
  const agenda = page.locator('#agendaSection');
  await expect(agenda).toBeVisible();
  await expect(agenda.locator('.eventTitleButton').filter({hasText:'[TEST] Atelier en ligne'})).toBeVisible();
  await expect(agenda.locator('.eventTitleButton').filter({hasText:'[TEST] Atelier de poterie'})).toBeVisible();
  await expect(agenda.getByText('[TEST] Concert jazz',{exact:true})).toHaveCount(0);
});

test('revenir de la carte à l’agenda retrouve aussi la sortie en ligne', async ({page,baseURL})=>{
  const origin = new URL(baseURL).origin;
  await page.route(url=>url.origin!==origin,route=>route.abort());
  await page.goto('/demo-v475.html?offline=1');
  await page.locator('#rmWelcomeSkip471').click();
  const input=page.locator('#smartSearch');
  await input.fill('Atelier');
  await input.press('Enter');
  await page.getByRole('button',{name:'Voir le résultat sur la carte',exact:true}).click();
  await expect(page.locator('#mapSection')).toBeVisible();
  await page.locator('#navAgenda').click();
  const titles=page.locator('#agendaSection .eventTitleButton');
  await expect(titles).toHaveCount(2);
  await expect(titles.filter({hasText:'[TEST] Atelier en ligne'})).toBeVisible();
});
