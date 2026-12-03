const {test,expect} = require('@playwright/test');

test('le clavier peut composer une recherche avant son envoi', async ({page,baseURL}) => {
  const origin = new URL(baseURL).origin;
  await page.route(url => url.origin !== origin, route => route.abort());
  await page.goto('/demo-v475.html?offline=1');
  await page.locator('#rmWelcomeSkip471').click();
  await page.evaluate(() => {
    const rpc = db.rpc.bind(db);
    window.searchCalls = [];
    db.rpc = (name,args) => {
      if (name !== 'ravemap_v290_search') return rpc(name,args);
      window.searchCalls.push(args.search_query);
      return Promise.resolve({data:[],error:null});
    };
  });
  const input = page.locator('#smartSearch');
  await input.focus();
  await input.dispatchEvent('compositionstart');
  await input.evaluate(el => {
    el.value = 'とう';
    el.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}));
  });
  await input.dispatchEvent('keydown',{key:'Enter',isComposing:true});
  // Advance beyond the debounce while the user is still choosing a candidate.
  await page.waitForTimeout(420);
  expect(await page.evaluate(() => window.searchCalls)).toEqual([]);
  await input.evaluate(el => {
    el.value = '東京';
    el.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'東京'}));
    el.dispatchEvent(new InputEvent('input',{bubbles:true}));
  });
  await input.press('Enter');
  await page.waitForTimeout(420);
  expect(await page.evaluate(() => window.searchCalls)).toEqual(['東京']);
});

test('une recherche de proximité sans centre peut être quittée au clavier', async ({page,baseURL}) => {
  const origin = new URL(baseURL).origin;
  await page.route(url => url.origin !== origin, route => route.abort());
  await page.goto('/demo-v475.html?offline=1');
  await page.locator('#rmWelcomeSkip471').click();
  const input = page.getByRole('searchbox',{name:'Rechercher une sortie'});
  await input.fill('moins de 30 km');
  await input.press('Enter');
  const panel = page.locator('.smartResults');
  await expect(panel.getByText(/Choisis un centre géographique/)).toBeVisible();
  await panel.getByRole('button',{name:'Quitter la recherche'}).press('Enter');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('');
  await expect(panel).toBeHidden();
});

test('Échap dans les résultats conserve la saisie et revient au champ', async ({page,baseURL}) => {
  const origin = new URL(baseURL).origin;
  await page.route(url => url.origin !== origin, route => route.abort());
  await page.goto('/demo-v475.html?offline=1');
  await page.locator('#rmWelcomeSkip471').click();
  const input = page.getByRole('searchbox',{name:'Rechercher une sortie'});
  await input.fill('Yoga');
  await input.press('Enter');
  const panel = page.locator('#smartSearchResults');
  await expect(panel.getByRole('button',{name:'Quitter la recherche'})).toBeVisible();
  await page.evaluate(()=>{
    window.searchRetries = 0;
    const rpc = db.rpc.bind(db);
    db.rpc = (name,args)=>{
      if(name==='ravemap_v290_search')window.searchRetries++;
      return rpc(name,args);
    };
  });
  await panel.getByRole('button',{name:'Quitter la recherche'}).press('Escape');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('Yoga');
  await expect(panel).toBeHidden();
  expect(await page.evaluate(()=>window.searchRetries)).toBe(0);
});

test('le clavier atteint la vue choisie depuis les résultats de recherche',async({page,baseURL})=>{
  const origin=new URL(baseURL).origin;
  await page.route(url=>url.origin!==origin,route=>route.abort());
  await page.goto('/demo-v475.html?offline=1');
  await page.locator('#rmWelcomeSkip471').click();
  const input=page.locator('#smartSearch');
  for(const [action,title] of [
    ['Voir les 2 résultats dans l’agenda','Découvrir les sorties'],
    ['Voir le résultat sur la carte','Explorer la carte'],
  ]){
    await input.fill('Atelier');
    await input.press('Enter');
    await page.getByRole('button',{name:action,exact:true}).press('Enter');
    const heading=page.getByRole('heading',{name:title,exact:true});
    await expect(heading).toBeFocused();
    await expect(page.locator('#smartSearchResults')).toBeHidden();
  }
});

test('fermer la fiche d’un aperçu restitue la requête et le focus au champ', async ({page,baseURL})=>{
  const origin = new URL(baseURL).origin;
  await page.route(url=>url.origin!==origin,route=>route.abort());
  await page.goto('/demo-v475.html?offline=1');
  await page.locator('#rmWelcomeSkip471').click();
  const input = page.locator('#smartSearch');
  await input.fill('Atelier');
  await input.press('Enter');
  const preview = page.locator('#smartSearchResults').getByRole('button',{name:/\[TEST\] Atelier de poterie/});
  await preview.press('Enter');
  const dialog = page.getByRole('dialog',{name:'[TEST] Atelier de poterie',exact:true});
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button',{name:'Fermer la fiche'}).press('Enter');
  await expect(input).toHaveValue('Atelier');
  await expect(input).toBeFocused();
  await expect(page.locator('#smartSearchResults')).toBeHidden();
});
