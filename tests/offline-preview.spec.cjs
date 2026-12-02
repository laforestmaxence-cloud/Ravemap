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
