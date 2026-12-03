const { test, expect } = require('@playwright/test');

test('fermer la fiche au clavier restitue l’aperçu et la position de la carte', async ({page,baseURL})=>{
  const origin = new URL(baseURL).origin;
  await page.route(url => url.origin !== origin, route => route.abort());
  await page.goto('/demo-v475.html?offline=1');
  await page.locator('#rmWelcomeSkip471').click();
  const search = page.locator('#smartSearch');
  await search.fill('poterie');
  await search.press('Enter');
  await page.getByRole('button',{name:'Voir le résultat sur la carte',exact:true}).click();

  const title = '[TEST] Atelier de poterie';
  const pin = page.locator('#map').getByTitle(title,{exact:true});
  await pin.press('Enter');
  const preview = page.getByRole('region',{name:'Aperçus des sorties sur la carte'});
  await expect(preview.getByText(title,{exact:true})).toBeVisible();
  const position = () => page.evaluate(()=>{
    const {lat,lng} = map.getCenter();
    return {lat,lng,zoom:map.getZoom()};
  });
  const initial = await position();
  const opener = preview.getByRole('button',{name:'Voir la fiche',exact:true});
  await expect(opener).toBeFocused();
  await opener.press('Enter');
  const detail = page.getByRole('dialog',{name:title,exact:true});
  await expect(detail).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(detail).toBeHidden();
  await expect(preview.getByText(title,{exact:true})).toBeVisible();
  await expect(opener).toBeFocused();
  expect(await position()).toEqual(initial);
});
