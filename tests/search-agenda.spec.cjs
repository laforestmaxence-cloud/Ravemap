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

test('les dix aperçus donnent accès aux dix-sept résultats dans l’agenda', async ({page,baseURL})=>{
  const origin=new URL(baseURL).origin;
  await page.route(url=>url.origin!==origin,route=>route.abort());
  await page.goto('/demo-v475.html?offline=1');
  await page.locator('#rmWelcomeSkip471').click();
  const input=page.locator('#smartSearch');
  await input.fill('TEST');
  await input.press('Enter');
  const panel=page.locator('#smartSearchResults');
  await expect(panel.getByText('ÉVÉNEMENTS TROUVÉS · 10 sur 17',{exact:true})).toBeVisible();
  await expect(panel.getByRole('button',{name:/\[TEST\]/})).toHaveCount(10);
  const title='[TEST] Repas collectif';
  await expect(panel.getByRole('button',{name:/Repas collectif/})).toHaveCount(0);
  await panel.getByRole('button',{name:'Voir les 17 résultats dans l’agenda',exact:true}).click();
  const agenda=page.locator('#agendaSection');
  await expect(agenda).toBeVisible();
  const more=agenda.getByRole('button',{name:'Afficher plus de sorties'});
  while(await more.isVisible()) await more.click();
  await expect(agenda.locator('.eventTitleButton')).toHaveCount(17);
  await agenda.locator('.eventTitleButton').filter({hasText:title}).click();
  await expect(page.getByRole('dialog',{name:title,exact:true})).toBeVisible();
});

test('fermer la onzième fiche restitue le focus et la liste des sorties payantes',async({page,baseURL})=>{
  const origin=new URL(baseURL).origin;
  await page.route(url=>url.origin!==origin,route=>route.abort());
  await page.goto('/demo-v475.html?offline=1');
  await page.locator('#rmWelcomeSkip471').click();
  await page.locator('#filterButton').click();
  const price=page.locator('#priceFilter');
  await price.selectOption('paid');
  await page.locator('#closeFilters').click();
  const input=page.locator('#smartSearch');
  await input.fill('TEST');
  await input.press('Enter');
  await page.getByRole('button',{name:'Voir les 11 résultats dans l’agenda',exact:true}).click();
  const agenda=page.locator('#agendaSection');
  const titles=agenda.locator('.eventTitleButton');
  await expect(titles).toHaveCount(11);
  const before=await titles.allTextContents();
  const opener=titles.nth(10);
  await expect(opener).toHaveText('[TEST] Atelier en ligne');
  await opener.click();
  const dialog=page.getByRole('dialog',{name:'[TEST] Atelier en ligne',exact:true});
  await dialog.getByRole('button',{name:'Fermer la fiche',exact:true}).click();
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  await expect(titles).toHaveText(before);
  await expect(input).toHaveValue('TEST');
  await expect(price).toHaveValue('paid');
});

for (const scenario of [
  {name:'date seule', fields:{ravemap_v274_date_precision:[{local_date:'2030-05-02'}]}, date:/2 mai 2030 · Horaire non communiqué$/},
  {name:'début seul', fields:{period_start:'2030-05-02'}, date:/^Période inconnue$/},
  {name:'fin seule', fields:{period_end:'2030-05-05'}, date:/^Période inconnue$/},
  {name:'période', fields:{period_start:'2030-05-02',period_end:'2030-05-05'}, date:/Du .*2 mai 2030 au .*5 mai 2030 · Jours et horaires à confirmer$/}
]) {
  test('la fiche restitue le focus après consultation · '+scenario.name,async({page,baseURL})=>{
    const origin=new URL(baseURL).origin;
    await page.route(url=>url.origin!==origin,route=>route.abort());
    await page.goto('/demo-v475.html?offline=1');
    await page.locator('#rmWelcomeSkip471').click();
    await page.locator('#navAgenda').click();
    await page.waitForFunction(()=>!loading && visibleEvents.length>0);
    await page.evaluate(fields=>{
      const event={...visibleEvents[0],id:'date-seule',title:'Concert sans horaire',
        start_at:'2030-05-01T22:00:00Z',end_at:'2030-05-02T21:59:00Z',
        venues:{timezone:'Europe/Paris'},...fields};
      visibleEvents=[event];
      renderAgenda();
    },scenario.fields);
    const opener=page.locator('#agendaSection .eventTitleButton').filter({hasText:'Concert sans horaire'});
    await opener.click();
    const dialog=page.getByRole('dialog',{name:'Concert sans horaire'});
    const advice=scenario.fields.ravemap_v274_date_precision
      ? /Les horaires précis doivent être vérifiés/
      : /Vérifiez les jours et les horaires auprès de la source/;
    await expect(dialog.getByText(advice)).toBeVisible();
    const date=scenario.date;
    await expect(dialog.locator('.rmDetailHeadline462 span').first()).toHaveText(date);
    await expect(dialog.locator('.detailFact').filter({has:page.getByText('Quand',{exact:true})}).locator('span')).toHaveText(date);
    await expect(dialog.getByText('Fin annoncée',{exact:true})).toHaveCount(0);
    await dialog.getByRole('button',{name:'Fermer la fiche',exact:true}).click();
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });
}

test.describe('horaire précis et fuseau du lieu inconnu',()=>{
  test.use({timezoneId:'Asia/Tokyo'});
  for(const timezone of ['Unknown/Zone',null]){
    test('la fiche affiche le début et la fin en UTC · '+timezone,async({page,baseURL})=>{
      const origin=new URL(baseURL).origin;
      await page.route(url=>url.origin!==origin,route=>route.abort());
      await page.goto('/demo-v475.html?offline=1');
      await page.locator('#rmWelcomeSkip471').click();
      await page.locator('#navAgenda').click();
      await page.waitForFunction(()=>!loading && visibleEvents.length>0);
      await page.evaluate(timezone=>{
        visibleEvents=[{...visibleEvents[0],id:'concert-utc',title:'Concert nocturne',
          start_at:'2030-05-01T23:15:00Z',end_at:'2030-05-02T01:30:00Z',venues:{timezone}}];
        renderAgenda();
      },timezone);
      const start=/1 mai.*23:15.*(?:UTC|GMT).*Fuseau du lieu non confirmé.*2 mai.*08:15 sur ton appareil/;
      await expect(page.locator('#agendaSection .eventCard .eventInfo').first()).toContainText(start);
      await page.locator('#agendaSection .eventTitleButton').filter({hasText:'Concert nocturne'}).click();
      const dialog=page.getByRole('dialog',{name:'Concert nocturne'});
      await expect(dialog.locator('.rmDetailHeadline462 span').first()).toHaveText(start);
      const fact=label=>dialog.locator('.detailFact').filter({has:page.getByText(label,{exact:true})}).locator('span');
      await expect(fact('Quand')).toHaveText(start);
      await expect(fact('Fin annoncée')).toHaveText(/2 mai.*01:30.*(?:UTC|GMT).*Fuseau du lieu non confirmé$/);
    });
  }
});
