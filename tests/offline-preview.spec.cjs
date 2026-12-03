const {test, expect} = require('@playwright/test');

test('la démo hors ligne montre les pays et les sorties locales sans requête externe', async ({page, baseURL}) => {
  const external = [];
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(url => url.origin !== new URL(baseURL).origin, route => {
    external.push(route.request().url());
    return route.abort();
  });
  await page.goto('/apercu-hors-ligne.html');
  await page.getByRole('link',{name:'Ouvrir la démonstration hors ligne'}).click();
  await page.locator('#rmWelcomeSkip471').click();
  await page.locator('#navMap').click();
  await expect(page.locator('#map .leaflet-control-attribution')).toContainText('Sans rues');
  await expect.poll(() => page.evaluate(() => rmTileLayers470.get(map).layer.getLayers().length)).toBe(175);
  await page.evaluate(() => {
    map.fitBounds(events.map(coordinates).filter(Boolean),{animate:false});
  });
  await expect.poll(() => page.evaluate(() => markerCache.size)).toBe(16);
  await expect.poll(() => page.evaluate(() => events.filter(isOnline407).length)).toBe(1);
  await page.locator('#navAgenda').click();
  await expect(page.locator('#agendaSection')).toBeVisible();
  expect(await page.evaluate(() => events.length)).toBe(17);
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

test('fermer les aperçus rend le focus à l’épingle d’origine', async ({page,baseURL})=>{
  const origin=new URL(baseURL).origin;
  await page.route(url=>url.origin!==origin,route=>route.abort());
  await page.goto('/demo-v475.html?offline=1');
  await page.locator('#rmWelcomeSkip471').click();
  const input=page.locator('#smartSearch');
  await input.fill('Atelier');
  await input.press('Enter');
  await page.getByRole('button',{name:'Voir le résultat sur la carte',exact:true}).click();
  const pin=page.locator('#map .leaflet-marker-icon[title="[TEST] Atelier de poterie"]');
  const preview=page.locator('#mapPreview');
  for(const key of ['Escape','Enter']){
    await pin.click();
    const dismiss=preview.getByRole('button',{name:'Fermer les aperçus'});
    await dismiss.press(key);
    await expect(preview).toBeHidden();
    await expect(pin).toBeFocused();
  }
});

test('la carte reprend le focus quand l’aperçu actif sort de la zone chargée',async({page,baseURL})=>{
  const origin=new URL(baseURL).origin;
  await page.route(url=>url.origin!==origin,route=>route.abort());
  await page.goto('/demo-v475.html?offline=1');
  await page.locator('#rmWelcomeSkip471').click();
  const input=page.locator('#smartSearch');
  await input.fill('poterie');
  await input.press('Enter');
  await page.getByRole('button',{name:'Voir le résultat sur la carte',exact:true}).click();
  const pin=page.locator('#map').getByTitle('[TEST] Atelier de poterie',{exact:true});
  await expect.poll(()=>page.evaluate(()=>map.getZoom())).toBe(13);
  await pin.press('Enter');
  const preview=page.locator('#mapPreview');
  await expect(preview.getByRole('button',{name:'Voir la fiche'})).toBeFocused();
  await expect(preview.getByText('1 sortie',{exact:true})).toBeVisible();
  await page.evaluate(()=>map.setView([45,1],13,{animate:false}));
  await expect.poll(()=>page.evaluate(()=>markerCache.size)).toBe(0);
  await expect(preview).toBeHidden();
  await expect(page.locator('#map')).toBeFocused();
});

test('fermer un aperçu dont l’épingle est en cache hors écran conserve le cadrage',async({page,baseURL})=>{
  const origin=new URL(baseURL).origin;
  await page.route(url=>url.origin!==origin,route=>route.abort());
  await page.goto('/demo-v475.html?offline=1');
  await page.locator('#rmWelcomeSkip471').click();
  await page.locator('#navMap').click();
  await page.waitForFunction(()=>events.length===17);
  await page.evaluate(()=>map.setView(coordinates(events.find(e=>e.id==='demo-7')),16,{animate:false}));
  const pin=page.locator('#map').getByTitle('[TEST] Exposition',{exact:true});
  await pin.press('Enter');
  const preview=page.locator('#mapPreview');
  await expect(preview).toBeVisible();
  await page.evaluate(()=>map.panBy([Math.round(map.getSize().x*0.6),0],{animate:false}));
  const center=await page.evaluate(()=>{
    const marker=markerCache.get('demo-7').marker;
    if(map.getBounds().contains(marker.getLatLng()))throw Error('Épingle encore visible');
    return map.getCenter();
  });
  await preview.getByRole('button',{name:'Fermer les aperçus'}).press('Enter');
  await expect(page.locator('#map')).toBeFocused();
  expect(await page.evaluate(()=>map.getCenter())).toEqual(center);
});
