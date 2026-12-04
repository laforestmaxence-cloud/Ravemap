const {test,expect}=require('@playwright/test');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const leaflet = 'https://unpkg.com/leaflet@1.9.4/dist/';
const clusters = 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/';
const browserAssets = new Map([
 ...['leaflet.js', 'leaflet.css', 'images/layers.png', 'images/layers-2x.png', 'images/marker-icon.png',
  'images/marker-icon-2x.png', 'images/marker-shadow.png'].map(file => [leaflet + file, 'leaflet/dist/' + file]),
 ...['leaflet.markercluster.js', 'MarkerCluster.css', 'MarkerCluster.Default.css']
  .map(file => [clusters + file, 'leaflet.markercluster/dist/' + file]),
]);
const demoSupabase = readFileSync(join(__dirname, '../demo-v475.js'), 'utf8') +
 '\nwindow.supabase = { createClient: () => window.RaveMapDemo475.db };';

test.beforeEach(async ({ context, baseURL }) => {
 const localOrigin = new URL(baseURL).origin;
 await context.route(url => url.origin !== localOrigin, async route => {
  const url = route.request().url();
  const asset = browserAssets.get(url);
  if (asset) return route.fulfill({ path: join(__dirname, '../node_modules', asset) });
  if (url === 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2') {
   return route.fulfill({ contentType: 'application/javascript', body: demoSupabase });
  }
  return route.abort();
 });
});

test('mobile navigation and PWA assets',async({page,request})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/index.html');
 await expect(page.locator('#rmWelcome471')).toBeVisible();
 await page.locator('#rmWelcomeSkip471').click();
 await expect(page.locator('#rmWelcome471')).not.toBeVisible();
 await expect(page.locator('#navMap')).toBeVisible();
 await page.locator('#navMap').click();
 await expect(page.locator('#mapSection')).toBeVisible();
 await page.locator('#navAgenda').click();
 await expect(page.locator('#agendaSection')).toBeVisible();
 const m=await request.get('/manifest.webmanifest');expect(m.ok()).toBeTruthy();
 const manifest=await m.json();expect(manifest.display).toBe('standalone');
 for(const icon of manifest.icons){const r=await request.get('/'+icon.src);expect(r.ok()).toBeTruthy();if(icon.type==='image/png'){const b=await r.body();expect(b.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');const [w,h]=icon.sizes.split('x').map(Number);expect(b.readUInt32BE(16)).toBe(w);expect(b.readUInt32BE(20)).toBe(h);}}
 expect(errors).toEqual([]);
});
test('offline fallback does not cache account data',async({page,context,browserName})=>{
 test.skip(browserName==='webkit','Service worker offline emulation is checked in Chromium');
 await page.goto('/index.html');
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 const keys=await page.evaluate(async()=>{const names=await caches.keys();return (await Promise.all(names.filter(n=>n.startsWith('ravemap-public-')).map(async n=>(await (await caches.open(n)).keys()).map(r=>r.url)))).flat();});
 expect(keys.some(k=>k.endsWith('/offline.html'))).toBe(true);
 expect(keys.every(k=>!k.includes('supabase')&&!k.includes('index.html'))).toBe(true);
 await context.setOffline(true);await page.goto('/index.html?offline-test=1');await expect(page.getByRole('heading',{name:'Un instant hors réseau'})).toBeVisible();
});

for (const path of ['/index.html','/demo-v475.html']) {
 test('event details tolerate partial date precision on '+path, async ({page})=>{
  await page.goto(path);
  const event = {id:'calendar-fixture',title:'Sortie de test',category_id:'culture',
   start_at:'2026-05-01T22:30:00Z',end_at:'2026-05-02T00:00:00Z',venues:{timezone:'Europe/Paris'}};
  const dialog = page.locator('#eventDetail');
  for(const [precision,dayOnly] of [[{},false],[[null,{local_date:'2026-05-02'}],true]]){
   await page.evaluate(row=>openEventDetail(row),{...event,ravemap_v274_date_precision:precision});
   await expect(dialog).toBeVisible();
   await expect(dialog.locator('.rmDetailHeadline462 span').first()).toHaveText(dayOnly
    ? /2 mai 2026 · Horaire non communiqué/ : /00:30/);
   await expect(dialog.getByText('Fin annoncée',{exact:true})).toHaveCount(dayOnly ? 0 : 1);
   await dialog.evaluate(element=>element.close());
  }
 });
}

test.describe('venue dates across the international date line',()=>{
 test.use({timezoneId:'Europe/Paris'});
 for(const path of ['/index.html','/demo-v475.html']){
  test('agenda and map agree on venue and device days for '+path, async ({page})=>{
   await page.clock.setFixedTime(new Date('2030-04-15T07:00:00Z'));
   await page.goto(path);
   await page.waitForFunction(()=>typeof showMapPreview==='function' && !loading);
   const names=await page.evaluate(()=>{
    const rows=['Pacific/Pago_Pago','Pacific/Kiritimati'].map((timezone,i)=>({
     id:'time-zone-'+i,title:'Sortie fuseau '+i,category_id:'culture',
     start_at:'2030-04-15T10:30:00Z',end_at:'2030-04-15T12:30:00Z',
     venues:{name:'Salle',city:'Ville '+i,timezone,latitude:48,longitude:2}
    }));
    selectedPeriod='today';
    visibleEvents=rows.filter(matchesDate);
    if(available343(rows,'today').length!==2)throw Error('Le filtre de disponibilité diffère du calendrier de l’appareil');
    renderAgenda();
    return rows.map(row=>row.title);
   });
   for(const [i,day] of [[0,'14 avril'],[1,'16 avril']]){
    const card=page.locator('#eventList article.eventCard').filter({has:page.getByRole('button',{name:names[i],exact:true,includeHidden:true})});
    const agenda=await card.locator('.eventInfo span').first().textContent();
    expect(agenda).toContain(day);
    expect(agenda).toMatch(/15 avril.*sur ton appareil/);
    await page.evaluate(index=>showMapPreview(visibleEvents[index]),i);
    const map=await page.locator('#mapPreview .previewCopy small').first().textContent();
    expect(map).toContain(agenda.replace(/^📅 /,''));
   }
  });
 }
});

test('activity suggestion and retry keep the search open until the response arrives',async({page})=>{
 await page.goto('/index.html');
 await page.locator('#rmWelcomeSkip471').click();
 await page.evaluate(()=>{
  const rpc=db.rpc.bind(db);
  let calls=0;
  db.rpc=async(name,args)=>{
   if(name!=='ravemap_v290_search')return rpc(name,args);
   if(args.search_query!=='Yoga')return {data:[],error:null};
   const attempt=++calls;
   // Confirm handling after the click has bubbled and the suggestion was replaced.
   await new Promise(resolve=>setTimeout(resolve,30));
   return attempt===1 ? {data:{},error:null} : {data:[],error:null};
  };
 });
 const input=page.locator('#smartSearch');
 await input.fill('yog');
 await page.getByRole('button',{name:/Yoga.*Rechercher cette activité/}).click();
 await expect(input).toHaveValue('Yoga');
 await expect(page.getByText('La recherche est momentanément indisponible.')).toBeVisible();
 await page.getByRole('button',{name:'Réessayer',exact:true}).click();
 await expect(page.getByText('Aucun événement publié ne correspond à cette recherche et aux filtres actifs.')).toBeVisible();
 await expect(input).toHaveValue('Yoga');
 await page.getByRole('button',{name:'Quitter la recherche',exact:true}).click();
 await expect(input).toBeFocused();
 await expect(input).toHaveValue('');
 await expect(page.locator('.smartResults')).toBeHidden();
});

test('demo search loads all discovery controls and keeps preferences in demo memory',async({page})=>{
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 const key='today:c06:v1:guest';
 await page.addInitScript(key=>localStorage.setItem(key,'{"enabled":true}'),key);
 await page.goto('/demo-v475.html');
 await page.locator('#rmWelcomeSkip471').click();
 await page.getByText('Mes préférences de découverte',{exact:true}).click();
 const personalize=page.getByLabel('Personnaliser les recommandations',{exact:true});
 await expect(personalize).toBeEnabled();
 await expect(personalize).not.toBeChecked();
 await personalize.check();
 expect(await page.evaluate(key=>JSON.parse(demoStorage475.getItem(key)).enabled,key)).toBe(true);
 expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe('{"enabled":true}');
 await page.locator('#smartSearch').fill('poterie');
 await expect(page.getByText('RaveWish — demander une activité',{exact:true})).toHaveCount(1);
 expect(errors).toEqual([]);
});

test('recherche au clavier après une suggestion et un effacement avec tarif gratuit',async({page})=>{
 await page.goto('/demo-v475.html');
 await page.locator('#rmWelcomeSkip471').click();
 await page.locator('#filterButton').click();
 const price=page.locator('#priceFilter');
 await price.selectOption('free');
 await page.locator('#closeFilters').click();
 const input=page.locator('#smartSearch');
 const results=page.locator('.smartResults');
 await input.fill('yog');
 await results.getByRole('button',{name:/Yoga.*Rechercher cette activité/}).click();
 await expect(input).toHaveValue('Yoga');
 await expect(results.getByRole('button',{name:/\[TEST\] Yoga/})).toBeVisible();
 await results.getByRole('button',{name:'Quitter la recherche'}).click();
 await expect(input).toHaveValue('');
 await expect(results).toBeHidden();
 await input.fill('Festival');
 await input.press('Enter');
 await expect(results.getByRole('button',{name:/\[TEST\] Festival reggae indépendant/})).toBeVisible();
 await expect(results.getByRole('button',{name:/\[TEST\] Festival de Noël/})).toHaveCount(0);
 await expect(price).toHaveValue('free');
});

test('une réponse RPC tardive respecte la recherche suivante et la fermeture du panneau',async({page})=>{
 await page.goto('/demo-v475.html');
 await page.locator('#rmWelcomeSkip471').click();
 await page.evaluate(()=>{
  const rpc=db.rpc.bind(db);
  window.recherchesSuspendues={};
  db.rpc=async(name,args)=>{
   if(name!=='ravemap_v290_search'||!['Yoga','jazz'].includes(args.search_query))return rpc(name,args);
   const reponse=await rpc(name,args);
   return new Promise(resolve=>{
    window.recherchesSuspendues[args.search_query]=()=>resolve(args.search_query==='Yoga'?reponse:{data:null,error:{message:'fixture'}});
   });
  };
 });
 const input=page.locator('#smartSearch');
 const panel=page.locator('.smartResults');
 const current=panel.getByRole('button',{name:/\[TEST\] Atelier de poterie/});
 await input.fill('Yoga');
 await input.press('Enter');
 await page.waitForFunction(()=>typeof window.recherchesSuspendues.Yoga==='function');
 await input.fill('poterie');
 await input.press('Enter');
 await expect(current).toBeVisible();
 await page.evaluate(()=>window.recherchesSuspendues.Yoga());
 await expect(current).toBeVisible();
 await expect(panel.getByRole('button',{name:/\[TEST\] Yoga/})).toHaveCount(0);
 await input.fill('jazz');
 await input.press('Enter');
 await page.waitForFunction(()=>typeof window.recherchesSuspendues.jazz==='function');
 await input.press('Escape');
 await expect(panel).toBeHidden();
 const valueAfterClose=await input.inputValue();
 await page.evaluate(()=>window.recherchesSuspendues.jazz());
 await expect(panel).toBeHidden();
 await expect(panel).toBeEmpty();
 await expect(input).toHaveValue(valueAfterClose);
});

test('une recherche mixte ouvre ses lieux sur la carte puis rétablit le catalogue',async({page})=>{
 await page.goto('/demo-v475.html');
 await page.locator('#rmWelcomeSkip471').click();
 const input=page.locator('#smartSearch');
 const results=page.locator('.smartResults');
 await input.fill('atelier');
 await input.press('Enter');
 await expect(results.getByRole('button',{name:/\[TEST\] Atelier de poterie/})).toBeVisible();
 await expect(results.getByRole('button',{name:/\[TEST\] Atelier en ligne/})).toBeVisible();
 await results.getByRole('button',{name:/Voir .*résultat.*sur la carte/i}).click();
 await expect(page.locator('#mapSection')).toBeVisible();
 await expect(results).toBeHidden();
 await expect.poll(()=>page.evaluate(()=>visibleEvents.map(event=>event.title))).toEqual(['[TEST] Atelier de poterie']);
 await expect.poll(()=>page.evaluate(()=>markerCache.size)).toBe(1);
 await page.getByRole('button',{name:'Réinitialiser les filtres'}).click();
 await expect(input).toHaveValue('');
 await expect.poll(()=>page.evaluate(()=>visibleEvents.length)).toBe(16);
 await expect.poll(()=>page.evaluate(()=>markerCache.size)).toBeGreaterThan(1);
 await page.locator('#navAgenda').click();
 await expect.poll(()=>page.evaluate(()=>visibleEvents.length)).toBe(17);
});

test.describe('passage au mois précédent en Californie',()=>{
 test.use({timezoneId:'America/Los_Angeles'});
 for(const path of ['/index.html','/demo-v475.html']){
  test('l’agenda et l’aperçu carte indiquent les deux dates sur '+path,async({page})=>{
   await page.clock.setFixedTime(new Date('2030-04-30T23:00:00Z'));
   await page.goto(path);
   await page.waitForFunction(()=>typeof showMapPreview==='function' && !loading);
   await page.evaluate(()=>{
    const event={id:'concert-californie',title:'Concert de nuit',category_id:'culture',
     start_at:'2030-05-01T01:30:00Z',end_at:'2030-05-01T03:30:00Z',
     venues:{city:'Oakland',latitude:37.8,longitude:-122.3}};
    const rows=[event,{...event,id:'inverse',end_at:'2030-05-01T00:30:00Z'}];
    selectedPeriod='today';
    visibleEvents=rows.filter(matchesDate);
    const available=available343(rows,'today');
    if(available.length!==1 || available[0]!==event)throw Error('Disponibilité incorrecte pour un intervalle inversé');
    renderAgenda();
    showMapPreview(event);
   });
   await expect(page.locator('#eventList article.eventCard')).toHaveCount(1);
   const expected=/1 mai.*01:30.*(?:UTC|GMT).*Fuseau du lieu non confirmé.*30 avril.*18:30 sur ton appareil/;
   await expect(page.locator('#eventList article.eventCard .eventInfo span').first()).toHaveText(expected);
   await expect(page.locator('#mapPreview .previewCopy small').first()).toHaveText(expected);
  });
 }
});

test.describe('disponibilité à minuit',()=>{
 test.use({timezoneId:'Europe/Paris'});
 for(const path of ['/index.html','/demo-v475.html']){
  test('demain commence à minuit sur '+path,async({page})=>{
   await page.clock.setFixedTime(new Date('2030-04-30T20:00:00Z'));
   await page.goto(path);
   const result=await page.evaluate(()=>{
    selectedPeriod='tomorrow';
    const midnight='2030-04-30T22:00:00Z';
    const rows=[
     {id:'veille',start_at:'2030-04-30T21:00:00Z',end_at:midnight},
     {id:'ponctuel',start_at:midnight,end_at:midnight},
     {id:'traverse',start_at:'2030-04-30T21:00:00Z',end_at:'2030-04-30T22:01:00Z'}
    ];
    return [rows.filter(matchesDate),available343(rows,'tomorrow')].map(list=>list.map(e=>e.id));
   });
   expect(result).toEqual([['ponctuel','traverse'],['ponctuel','traverse']]);
  });
  test('une fin manquante reste à vérifier sur '+path,async({page})=>{
   await page.clock.setFixedTime(new Date('2030-04-30T22:00:00Z'));
   await page.goto(path);
   const result=await page.evaluate(()=>{
    selectedPeriod='today';
    const start_at='2030-04-30T21:30:00Z';
    const rows=[
     {id:'fin-inconnue',start_at:'2030-04-30T22:30:00Z',end_at:null},
     {id:'termine',start_at,end_at:'2030-04-30T22:00:00Z'},
     {id:'en-cours',start_at,end_at:'2030-04-30T22:30:00Z'}
    ];
    return [rows.filter(matchesDate),available343(rows,'today')].map(list=>list.map(e=>e.id));
   });
   expect(result).toEqual([['en-cours'],['en-cours']]);
  });
 }
});

for(const path of ['/index.html','/demo-v475.html']){
 test('les favoris indisponibles restent enregistrés sur '+path,async({page})=>{
  const ids=['sans-fin','termine','inverse','valide','absent','annule'];

  await page.clock.setFixedTime(new Date('2030-05-01T12:00:00Z'));
  await page.goto(path);
  await page.waitForFunction(()=>!loading && authKnown);
  await page.evaluate(ids=>{
   for(const id of ids)toggleFavorite({id});
   const row=(id,start,end)=>({id,title:id,category_id:'culture',start_at:start,end_at:end});
   const future='2030-05-01T14:00:00Z',later='2030-05-01T16:00:00Z';
   const valid=row('valide',future,later);
   events=[row('sans-fin',future,null),row('termine','2030-05-01T10:00:00Z','2030-05-01T12:00:00Z'),
    row('inverse',later,future),row('valide',future,null),valid,valid,
    {...row('annule',future,later),event_status:'cancelled'}];
   showView('favorites');
  },ids);
  await expect(page.locator('#favoritesList .rmSaved446')).toHaveCount(1);
  await expect(page.locator('#favoritesList .rmSaved446')).toContainText('valide');
  await expect(page.locator('#favoritesUnavailable')).toContainText('5 favori(s)');
  await page.locator('#rmWelcomeSkip471').click();
  const search=page.locator('#rmFavoriteQuery464');
  await search.fill('sans-fin');
  await expect(page.locator('#favoritesList .rmSaved446')).toHaveCount(0);
  await page.evaluate(()=>{
   events.find(e=>e.id==='sans-fin').end_at='2030-05-01T16:00:00Z';
   applyFilters();
  });
  await expect(search).toHaveValue('sans-fin');
  await expect(page.locator('#favoritesList .rmSaved446')).toHaveCount(1);
  await expect(page.locator('#favoritesList')).toContainText('sans-fin');
  await expect(page.locator('#favoritesUnavailable')).toContainText('4 favori(s)');
  const opener=page.locator('#favoritesList .rmDiscoverTitle445');
  await opener.click();
  const dialog=page.getByRole('dialog',{name:'sans-fin',exact:true});
  await dialog.getByRole('button',{name:'Fermer la fiche',exact:true}).click();
  await expect(opener).toBeFocused();
  await opener.click();
  await page.evaluate(()=>applyFilters());
  await dialog.getByRole('button',{name:'Fermer la fiche',exact:true}).click();
  await expect(opener).toBeFocused();
  await expect(search).toHaveValue('sans-fin');
  const category=page.locator('#rmFavoriteFilters446 [aria-pressed="false"]').first();
  await category.click();
  const selected=page.locator('#rmFavoriteFilters446 [aria-pressed="true"]');
  const selectedId=await selected.getAttribute('data-favorite-category464');
  await opener.click();
  await page.evaluate(()=>{
   for(const e of events)e.end_at=null;
   applyFilters();
  });
  await expect(selected).toHaveAttribute('data-favorite-category464',selectedId);
  await dialog.getByRole('button',{name:'Fermer la fiche',exact:true}).click();
  await expect(search).toBeFocused();
  await selected.focus();
  await page.evaluate(()=>applyFilters());
  await expect(selected).toBeFocused();
  await expect(selected).toHaveText(/ · 0$/);
  await expect(search).toHaveValue('sans-fin');
  await page.getByRole('button',{name:'Effacer les filtres'}).click();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');
  await expect(selected).toHaveAttribute('data-favorite-category464','all');
  expect(await page.evaluate(()=>JSON.parse((typeof demoStorage475==='undefined'?localStorage:demoStorage475).getItem('ravemap_favorites_v292')))).toEqual(ids);
 });
}

for(const path of ['/index.html','/demo-v475.html']){
 test('retirer le dernier favori depuis sa fiche sur '+path,async({page})=>{
  await page.goto(path);
  await page.locator('#rmWelcomeSkip471').click();
  await page.waitForFunction(()=>!loading && authKnown && available343(events,'all').length>0);
  const title=await page.evaluate(()=>{
   const event=available343(events,'all')[0];
   toggleFavorite(event);
   showView('favorites');
   return event.title;
  });
  const opener=page.locator('#favoritesList .rmDiscoverTitle445');
  await opener.click();
  const dialog=page.getByRole('dialog',{name:title,exact:true});
  await dialog.getByRole('button',{name:'Retirer des favoris',exact:true}).click();
  await expect(dialog.getByRole('button',{name:'Ajouter aux favoris',exact:true})).toHaveAttribute('aria-pressed','false');
  await dialog.getByRole('button',{name:'Ajouter aux favoris',exact:true}).click();
  await dialog.getByRole('button',{name:'Fermer la fiche',exact:true}).click();
  await expect(opener).toHaveCount(1);
  await expect(opener).toHaveText(title);
  await expect(opener).toBeFocused();
  await expect(page.locator('#favoriteCount')).toHaveText('1');
  await opener.click();
  await dialog.getByRole('button',{name:'Retirer des favoris',exact:true}).click();
  await dialog.getByRole('button',{name:'Fermer la fiche',exact:true}).click();
  await expect(opener).toHaveCount(0);
  await expect(page.locator('#favoriteCount')).toHaveText('0');
  await expect(page.locator('#rmFavoriteQuery464')).toBeFocused();
  await expect(page.getByRole('heading',{name:'Garde tes coups de cœur'})).toBeVisible();
  await page.getByRole('button',{name:'Découvrir des sorties',exact:true}).click();
  await expect(page.locator('#agendaSection')).toBeVisible();
  await expect(page.locator('#navAgenda')).toBeFocused();
  await expect(page.locator('#navAgenda')).toHaveAttribute('aria-current','page');
  await page.evaluate(()=>{
   toggleFavorite(available343(events,'all')[0]);
   showView('favorites');
  });
  const heart=page.locator('#favoritesList').getByRole('button',{name:'Retirer des favoris'});
  await heart.focus();
  await page.keyboard.press('Enter');
  await expect(opener).toHaveCount(0);
  await expect(page.locator('#rmFavoriteQuery464')).toBeFocused();
 });
}

for(const path of ['/index.html','/demo-v475.html']){
 test('deux favoris homonymes restent distincts sur '+path,async({page})=>{
  await page.clock.setFixedTime(new Date('2030-05-01T12:00:00Z'));
  await page.goto(path);
  await page.locator('#rmWelcomeSkip471').click();
  await page.waitForFunction(()=>!loading && authKnown);
  await page.evaluate(()=>{
   events=['Lille','Lyon'].map(city=>({id:'concert-'+city,title:'Concert de printemps',
    category_id:'music',start_at:'2030-05-01T18:00:00Z',end_at:'2030-05-01T20:00:00Z',
    venues:{city,timezone:'Europe/Paris'}}));
   events.push({...events[0],id:'concert-web',attribute_provenance:{online_v407:{mode:'online'}}});
   events.push({...events[0],id:'concert-salle',venues:{city:'  ',name:'Salle Orion',timezone:'Europe/Paris',latitude:48,longitude:2}});
   events.forEach(toggleFavorite);
   showView('favorites');
  });
  const cards=page.locator('#favoritesList .rmSaved446');
  await expect(cards).toHaveCount(4);
  for(const city of ['Lille','Lyon','En ligne','Salle Orion']){
   const card=cards.filter({hasText:city});
   await expect(card.getByRole('button',{name:'Concert de printemps',exact:true})).toHaveAccessibleDescription(new RegExp('1 mai.*'+city));
   await expect(card.getByRole('button',{name:'Retirer des favoris'})).toHaveAccessibleDescription(new RegExp('Concert de printemps.*1 mai.*'+city));
  }
  const room=cards.filter({hasText:'Salle Orion'});
  await room.locator('.rmDiscoverTitle445').click();
  const roomDetail=page.getByRole('dialog',{name:'Concert de printemps'});
  await expect(roomDetail.locator('.rmDetailHeadline462')).toContainText('Salle Orion');
  await expect(roomDetail.locator('.detailFacts')).toContainText('Salle Orion');
  await roomDetail.getByRole('button',{name:'Fermer la fiche'}).click();
  const query=page.locator('#rmFavoriteQuery464');
  await query.fill('concert lille');
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('Lille');
  await query.fill('concert en ligne');
  await expect(cards).toHaveCount(1);
  const online=cards.filter({hasText:'En ligne'});
  await online.locator('.rmDiscoverTitle445').click();
  const webDetail=page.getByRole('dialog',{name:'Concert de printemps'});
  await expect(webDetail.locator('.rmDetailHeadline462')).toContainText(/1 mai.*Activité en ligne/);
  await expect(webDetail.locator('.detailFacts')).toContainText('aucun déplacement nécessaire');
  await webDetail.getByRole('button',{name:'Fermer la fiche'}).click();
  await query.fill('');
  const lyon=cards.filter({hasText:'Lyon'});
  await lyon.locator('.rmDiscoverTitle445').click();
  const dialog=page.getByRole('dialog',{name:'Concert de printemps'});
  await expect(dialog.locator('.rmDetailHeadline462')).toContainText('Lyon');
  await page.evaluate(()=>applyFilters());
  await dialog.getByRole('button',{name:'Fermer la fiche'}).click();
  await expect(lyon.locator('.rmDiscoverTitle445')).toBeFocused();
  await lyon.getByRole('button',{name:'Retirer des favoris'}).click();
  await page.evaluate(()=>applyFilters());
  await expect(cards).toHaveCount(3);
  await expect(cards.filter({hasText:'Lille'})).toHaveCount(1);
  await expect(online).toHaveCount(1);
  await expect(page.locator('#favoriteCount')).toHaveText('3');
  await page.evaluate(()=>{
   showView('agenda');
   const room=events.find(event=>event.id==='concert-salle');
   visibleEvents=[room];
   renderAgenda();
  });
  await expect(page.locator('#eventList article.eventCard .eventInfo')).toContainText('Salle Orion');
  await page.evaluate(()=>{
   showView('map');
   showMapPreview(events.find(event=>event.id==='concert-salle'));
  });
  await expect(page.locator('#mapPreview .previewCopy small').first()).toContainText('Salle Orion');
 });
}

for(const path of ['/index.html','/demo-v475.html']){
 test('adresse seule d’une sortie sur '+path,async({page})=>{
  await page.clock.setFixedTime(new Date('2030-05-01T12:00:00Z'));
  await page.goto(path);
  await page.locator('#rmWelcomeSkip471').click();
  await page.waitForFunction(()=>!loading && authKnown);
  const address='12 rue des Écoles';
  await page.evaluate(address=>{
   const event={id:'concert-adresse',title:'Concert de quartier',category_id:'music',
    start_at:'2030-05-01T18:00:00Z',end_at:'2030-05-01T20:00:00Z',
    venues:{address,timezone:'Europe/Paris'}};
   const online={...event,id:'concert-web',attribute_provenance:{online_v407:{mode:'online'}}};
   events=[event,online];
   events.forEach(toggleFavorite);
   showView('favorites');
  },address);
  await page.locator('#rmFavoriteQuery464').fill('concert 12 ecoles');
  await expect(page.locator('#favoritesList .rmSaved446')).toHaveCount(1);
  const title=page.locator('#favoritesList .rmDiscoverTitle445');
  await expect(title).toHaveAccessibleDescription(new RegExp(address));
  await title.click();
  const dialog=page.getByRole('dialog',{name:'Concert de quartier'});
  await expect(dialog.locator('.rmDetailHeadline462')).toContainText(address);
  await expect(dialog.locator('.detailFact').filter({has:page.getByText('Où',{exact:true})}).locator('span')).toHaveText(address);
  await expect(dialog.getByRole('button',{name:'Voir sur la carte'})).toHaveCount(0);
  await dialog.getByRole('button',{name:'Fermer la fiche'}).click();
  await expect(title).toBeFocused();
  for(const [latitude,longitude,expected] of [[false,'2',0],['48',[2],0],['0','2',1]]){
   await page.evaluate(([latitude,longitude])=>{
    Object.assign(events[0].venues,{latitude,longitude});
    applyFilters();
   },[latitude,longitude]);
   await title.click();
   await expect(dialog.getByRole('button',{name:'Voir sur la carte'})).toHaveCount(expected);
   await dialog.getByRole('button',{name:'Fermer la fiche'}).click();
  }
  await title.click();
  await dialog.getByRole('button',{name:'Voir sur la carte'}).click();
  const preview=page.locator('#mapPreview');
  await expect(preview).toBeVisible();
  await expect(preview.locator('[data-favorite-id]')).toHaveAttribute('data-favorite-id','concert-adresse');
  await expect(preview.locator('.previewCopy')).toContainText(address);
  await expect.poll(()=>page.evaluate(()=>map.getCenter().distanceTo([0,2]))).toBeLessThan(10);
  const details=preview.getByRole('button',{name:'Voir la fiche'});
  await expect(details).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button',{name:'Fermer la fiche'}).click();
  await expect(details).toBeFocused();
  await page.locator('#navFavorites').click();
  await expect(preview).toBeHidden();
  await expect(page.locator('#rmFavoriteQuery464')).toHaveValue('concert 12 ecoles');
  await expect(page.locator('#favoritesList .rmSaved446')).toHaveCount(1);
  await expect(page.locator('#favoritesList [data-favorite-id]')).toHaveAttribute('data-favorite-id','concert-adresse');
  await expect(title).toBeFocused();
  await title.click();
  await dialog.getByRole('button',{name:'Voir sur la carte'}).click();
  await preview.getByRole('button',{name:'Retirer des favoris'}).click();
  await expect(preview.getByRole('button',{name:'Ajouter aux favoris'})).toHaveAttribute('aria-pressed','false');
  await page.locator('#navFavorites').click();
  await expect(page.locator('#favoriteCount')).toHaveText('1');
  await expect(page.locator('#favoritesList .rmSaved446')).toHaveCount(0);
  await expect(page.locator('#rmFavoriteQuery464')).toHaveValue('concert 12 ecoles');
  await expect(page.locator('#rmFavoriteQuery464')).toBeFocused();
  await page.getByRole('button',{name:'Effacer les filtres'}).click();
  await expect(page.locator('#favoritesList [data-favorite-id]')).toHaveAttribute('data-favorite-id','concert-web');
 });
}

for(const path of ['/index.html','/demo-v475.html']){
 test('ajouter un favori depuis la carte sur '+path,async({page})=>{
  await page.goto(path);
  await page.locator('#rmWelcomeSkip471').click();
  await page.waitForFunction(()=>!loading && authKnown && available343(events,'all').some(e=>coordinates(e)));
  const id=await page.evaluate(()=>{
   const event=available343(events,'all').find(e=>coordinates(e));
   showView('map');
   showMapPreview(event);
   return String(event.id);
  });
  const preview=page.locator('#mapPreview');
  const description=await preview.locator('.previewCopy').evaluate(copy=>[
   copy.querySelector('strong').textContent,copy.querySelector('small').textContent
  ].join(' '));
  await expect(preview.getByRole('button',{name:'Voir la fiche'})).toHaveAccessibleDescription(description);
  await expect(preview.getByRole('button',{name:'Ajouter aux favoris'})).toHaveAccessibleDescription(description);
  await preview.getByRole('button',{name:'Ajouter aux favoris'}).click();
  await expect(preview.getByRole('button',{name:'Retirer des favoris'})).toHaveAttribute('aria-pressed','true');
  await page.locator('#navFavorites').click();
  await expect(page.locator('#favoriteCount')).toHaveText('1');
  const title=page.locator('#favoritesList .rmDiscoverTitle445');
  await expect(title).toBeFocused();
  await title.click();
  await expect(page.locator('#eventDetail [data-favorite-id]')).toHaveAttribute('data-favorite-id',id);
 });
}
