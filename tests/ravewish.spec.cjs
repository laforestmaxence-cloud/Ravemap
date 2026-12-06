const {test, expect} = require('@playwright/test');
const {join} = require('node:path');
const {readFileSync} = require('node:fs');

const accountId = 'c0000000-0000-4000-8000-000000000001';
const key = 'today:wish:v1:' + accountId;
const demo = readFileSync(join(__dirname, '../demo-v475.js'), 'utf8');
// The synthetic account and libraries must stay intercepted after reload on WebKit.
test.use({serviceWorkers:'block'});
test.beforeEach(async ({context, baseURL}) => {
 const local = new URL(baseURL).origin;
 await context.route(url => url.origin !== local, async route => {
  const url = new URL(route.request().url());
  if (url.href === 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2')
   return route.fulfill({contentType:'application/javascript', body:demo + '\nwindow.supabase={createClient:()=>window.RaveMapDemo475.db};'});
  const assets = {
   '/leaflet@1.9.4/dist/leaflet.js':'leaflet/dist/leaflet.js',
   '/leaflet@1.9.4/dist/leaflet.css':'leaflet/dist/leaflet.css',
   '/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js':'leaflet.markercluster/dist/leaflet.markercluster.js',
   '/leaflet.markercluster@1.5.3/dist/MarkerCluster.css':'leaflet.markercluster/dist/MarkerCluster.css',
   '/leaflet.markercluster@1.5.3/dist/MarkerCluster.Default.css':'leaflet.markercluster/dist/MarkerCluster.Default.css'
  };
  if (url.hostname === 'unpkg.com' && assets[url.pathname])
   return route.fulfill({path:join(__dirname, '../node_modules', assets[url.pathname])});
  return route.abort();
 });
});

async function syntheticLogin(page) {
 await page.waitForFunction(() => typeof authKnown !== 'undefined' && authKnown && !loading);
 await page.evaluate(id => {
  accountUser = {id};
  accountEpoch++;
  window.dispatchEvent(new Event('today-c06-identity'));
 }, accountId);
}
async function requestActivity(panel, name) {
 await panel.getByLabel('Rechercher une commune par nom ou code INSEE').fill('69123');
 await expect(panel.getByLabel('Commune de la demande').locator('option[value="FR-69123"]')).toHaveCount(1);
 await panel.getByLabel('Commune de la demande').selectOption('FR-69123');
 await panel.getByLabel('Type d’activité').selectOption('workshop');
 await panel.getByLabel('Nom de l’activité souhaitée').fill(name);
 await panel.getByLabel('J’accepte').check();
 await panel.getByRole('button', {name:'Enregistrer mon envie'}).click();
 await expect(panel.getByText('Envie enregistrée', {exact:true})).toBeVisible();
}

test('une recherche sans résultat mène à une demande privée, conservée puis révoquée après confirmation', async ({page}) => {
 await page.goto('/index.html');
 await page.locator('#rmWelcomeSkip471').click();
 await syntheticLogin(page);
 await page.evaluate(() => { db.rpc = async () => ({data:[], error:null}); });
 await page.locator('#smartSearch').fill('Vannerie');
 await page.getByRole('button', {name:/Demander cette activité avec RaveWish/}).click();
 const panel = page.locator('details').filter({has:page.locator('summary').getByText('RaveWish — demander une activité', {exact:true})}).last();
 await expect(panel.getByLabel('Nom de l’activité souhaitée')).toHaveValue('Vannerie');
 await requestActivity(panel, 'Vannerie');
 await panel.getByRole('button', {name:'Voter pour cette demande'}).click();
 await panel.getByRole('button', {name:'Confirmer mon intérêt'}).click();
 await expect(panel.getByText('Intérêt confirmé', {exact:true})).toBeVisible();
 await page.reload();
 await syntheticLogin(page);
 await page.locator('#rmAdvanced750 > summary').click();
 await panel.locator(':scope > summary').click();
 await expect(panel.getByText('Intérêt confirmé', {exact:true})).toBeVisible();
 await panel.getByRole('button', {name:'Révoquer mon intérêt et effacer la demande'}).click();
 await expect(panel.getByText('Aucune demande en cours.')).toBeVisible();
 expect(await page.evaluate(k => localStorage.getItem(k), key)).toBeNull();
});

test('une panne du répertoire laisse accessibles les demandes et leur effacement', async ({page}) => {
 await page.goto('/offline.html');
 await page.evaluate(async ({id,key}) => {
  const {bindWishPanel} = await import('/desire-wish-ui.mjs');
  localStorage.setItem(key,JSON.stringify([{geoId:'FR-69123',category:'workshop',expires:Date.now()+86400000}]));
  const host=document.createElement('main');document.body.replaceChildren(host);
  bindWishPanel(document,host,{identity:()=>({known:true,id,epoch:1}),storage:localStorage,locks:navigator.locks,
   categories:[{id:'workshop',label:'Ateliers'}],loadCommunes:async()=>{throw Error('offline');}}).open();
 }, {id:accountId,key});
 await expect(page.getByText(/répertoire des communes est indisponible/)).toBeVisible();
 await expect(page.getByText('Vote enregistré',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Effacer toutes mes demandes'}).click();
 await page.getByRole('button',{name:'Annuler'}).click();
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).not.toBeNull();
 await page.getByRole('button',{name:'Effacer toutes mes demandes'}).click();
 await page.getByRole('button',{name:'Confirmer l’effacement'}).click();
 await expect(page.getByText('Aucune demande en cours.')).toBeVisible();
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBeNull();
});

test('la déconnexion pendant le chargement masque les données de l’ancienne session', async ({page}) => {
 await page.goto('/offline.html');
 await page.evaluate(async ({id,key}) => {
  const {bindWishPanel}=await import('/desire-wish-ui.mjs');
  localStorage.setItem(key,JSON.stringify([{geoId:'FR-69123',category:'workshop',activity:'Souvenir privé',expires:Date.now()+60000}]));
  const host=document.createElement('main');document.body.replaceChildren(host);
  let identity={known:true,id,epoch:1},release;
  const directory=new Promise(resolve=>{release=resolve;});
  const ui=bindWishPanel(document,host,{identity:()=>identity,storage:localStorage,locks:navigator.locks,
   categories:[{id:'workshop',label:'Ateliers'}],loadCommunes:()=>directory});
  window.finishWishLoad=async()=>{identity={known:false,id:null,epoch:2};await ui.refresh();release([]);};
  ui.open();
 }, {id:accountId,key});
 await expect(page.getByText('Chargement de tes demandes…')).toBeVisible();
 await page.evaluate(()=>window.finishWishLoad());
 await expect(page.getByText(/Connecte-toi/)).toBeVisible();
 await expect(page.getByText('Souvenir privé')).toHaveCount(0);
});
