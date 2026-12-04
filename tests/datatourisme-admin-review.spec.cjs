const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.route('**/review-fixture', route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><html lang="fr"><main></main></html>',
  }));
  await page.goto('/review-fixture');
  await page.evaluate(async () => {
    const { mountDatatourismeReview } = await import('/design-system/datatourisme-admin-review-v595.mjs');
    window.lookups = [];
    window.disposeReview = mountDatatourismeReview(document.querySelector('main'), {
      rpc(name, args) {
        return new Promise(resolve => window.lookups.push({ name, args, resolve }));
      },
    });
  });
});

async function search(page, id) {
  await page.getByLabel('URI du lieu touristique').fill(`https://example.invalid/${id}`);
  await page.getByRole('button', { name: 'Rechercher' }).click();
}

test('displays the exact observation and treats source text as text', async ({ page }) => {
  await search(page, 'poi');
  const lookup = await page.evaluate(() => {
    const { name, args, resolve } = window.lookups[0];
    resolve({ data: { rows: [{
      source_uri: args.p_uri,
      period_start: '2027-03-01',
      period_end: '2027-03-02',
      observation_id: '9007199254740993',
      producer: '<img src="/unexpected" onerror="alert(1)">',
      reason: 'period_missing_from_newer_observation',
    }], next:null, revision:'fixture' } });
    return { name, args };
  });
  expect(lookup).toEqual({
    name: 'ravemap_datatourisme_review_page_v628',
    args: { p_uri: 'https://example.invalid/poi', p_offset:0, p_revision:null },
  });
  const table = page.getByRole('table');
  await expect(table.getByText('9007199254740993', { exact: true })).toBeVisible();
  await expect(table.getByText('Période absente d’une observation plus récente')).toBeVisible();
  await expect(table.getByText('<img src="/unexpected" onerror="alert(1)">')).toBeVisible();
  await expect(table.locator('img')).toHaveCount(0);
});

test('clears private results and ignores superseded requests', async ({ page }) => {
  await search(page, 'first');
  await search(page, 'second');
  await page.evaluate(() => {
    window.lookups[1].resolve({ error: { code: '42501' } });
    window.lookups[0].resolve({ data: [{ producer: 'Earlier result' }] });
  });
  await expect(page.getByRole('status')).toHaveText('Accès administrateur requis.');
  await expect(page.getByRole('table')).toHaveCount(0);
  await search(page, 'empty');
  await page.evaluate(() => window.lookups[2].resolve({ data: {rows:[],next:null,revision:'none'} }));
  await expect(page.getByRole('status')).toHaveText('Aucun écart à examiner.');
  await search(page, 'pending');
  await page.evaluate(() => {
    window.disposeReview();
    window.lookups[3].resolve({ data: [{ producer: 'Disposed session' }] });
  });
  await expect(page.locator('main')).toBeEmpty();
});

test('la pagination suit le POI soumis et efface les preuves après modification de la revue', async ({page})=>{
  await search(page,'alpha');
  await page.evaluate(()=>{
    const first=window.lookups[0];
    first.resolve({data:{rows:Array.from({length:25},(_,i)=>({source_uri:first.args.p_uri,
      observation_id:'7000',producer:'Lieu A '+(i+1),period_start:'2027-01-01'})),next:25,revision:'revision-a'}});
  });
  await page.getByLabel('URI du lieu touristique').fill('https://example.invalid/beta');
  await page.getByRole('button',{name:'Suivant'}).click();
  const args=await page.evaluate(()=>{
    const second=window.lookups[1];
    second.resolve({data:{rows:[{producer:'Lieu A 26',observation_id:'7000'}],next:null,revision:'revision-a'}});
    return second.args;
  });
  expect(args).toEqual({p_uri:'https://example.invalid/alpha',p_offset:25,p_revision:'revision-a'});
  await expect(page.getByRole('status')).toHaveText('Périodes 26 à 26.');
  await page.getByRole('button',{name:'Précédent'}).click();
  await page.evaluate(()=>window.lookups[2].resolve({error:{code:'PT409'}}));
  await expect(page.getByRole('status')).toHaveText('La revue a changé. Relance la recherche.');
  await expect(page.getByRole('table')).toHaveCount(0);
});
