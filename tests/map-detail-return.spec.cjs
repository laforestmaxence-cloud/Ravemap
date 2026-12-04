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

test('déplacer la carte conserve l’aperçu jusqu’à la sortie de son épingle',async({page,baseURL})=>{
  const origin=new URL(baseURL).origin;
  await page.route(url=>url.origin!==origin,route=>route.abort());
  await page.goto('/demo-v475.html?offline=1');
  await page.locator('#rmWelcomeSkip471').click();
  await page.locator('#navMap').click();
  await page.waitForFunction(()=>events.length===17);
  const selection=await page.evaluate(()=>{
    const event=events.find(item=>item.id==='demo-7');
    map.setView(coordinates(event),15,{animate:false});
    return {id:String(event.id),title:event.title};
  });
  const pin=page.locator('#map').getByTitle(selection.title,{exact:true});
  await pin.press('Enter');
  const preview=page.getByRole('region',{name:'Aperçus des sorties sur la carte'});
  await expect(preview.getByText(selection.title,{exact:true})).toBeVisible();
  const detailButton=preview.getByRole('button',{name:'Voir la fiche',exact:true});
  await expect(detailButton).toBeFocused();
  const previous=await page.evaluate(()=>Array.from(markerCache.keys()));
  expect(previous.length).toBeGreaterThan(1);
  await page.evaluate(()=>{
    const size=map.getSize();
    map.panBy([Math.round(size.x*0.42),-Math.round(size.y*0.42)],{animate:false});
  });
  await expect.poll(()=>page.evaluate(ids=>ids.some(id=>!markerCache.has(id)),previous)).toBe(true);
  expect(await page.evaluate(id=>{
    const marker=markerCache.get(id);
    return !!marker && map.getBounds().contains(marker.marker.getLatLng());
  },selection.id)).toBe(true);
  await expect(preview.getByText(selection.title,{exact:true})).toBeVisible();
  await expect(detailButton).toBeFocused();
  const neighbors=await page.evaluate(id=>events.filter(event=>{
    const point=coordinates(event);
    return event.id!==id && point && map.getBounds().contains(point);
  }).map(event=>event.title),selection.id);
  expect(neighbors.length).toBeGreaterThan(0);
  const next=preview.getByRole('button',{name:'Sortie suivante',exact:true});
  const prev=preview.getByRole('button',{name:'Sortie précédente',exact:true});
  const visited=[];
  for(let index=0;index<neighbors.length;index++){
    await expect(next).toBeEnabled();
    const destination=await next.getAttribute('aria-description');
    await next.press('Enter');
    const title=await preview.locator('.previewCopy strong').innerText();
    expect(destination).toContain(title);
    visited.push(title);
    const placeDate=await preview.locator('.previewCopy small').first().innerText();
    const description=title+' '+placeDate;
    await expect(detailButton).toHaveAccessibleDescription(description);
    await expect(preview.locator('[data-favorite-id]')).toHaveAccessibleDescription(description);
  }
  const heart=preview.getByRole('button',{name:'Ajouter aux favoris'});
  const neighborId=await heart.getAttribute('data-favorite-id');
  expect(neighborId).not.toBe(selection.id);
  await heart.press('Enter');
  await expect(preview.getByRole('button',{name:'Retirer des favoris'})).toHaveAttribute('aria-pressed','true');
  expect(visited.sort()).toEqual(neighbors.sort());
  await expect(next).toBeDisabled();
  await expect(next).not.toHaveAttribute('aria-description',/.+/);
  for(let index=0;index<neighbors.length;index++)await prev.press('Enter');
  await expect(preview.getByText(selection.title,{exact:true})).toBeVisible();
  await expect(prev).toBeDisabled();
  await expect(preview.getByRole('button',{name:'Ajouter aux favoris'})).toHaveAttribute('data-favorite-id',selection.id);
  await page.evaluate(()=>map.panBy([map.getSize().x*2,0],{animate:false}));
  await expect.poll(()=>page.evaluate(id=>markerCache.has(id),selection.id)).toBe(false);
  await expect(preview).toBeHidden();
  await page.locator('#navFavorites').click();
  await expect(page.locator('#favoritesList [data-favorite-id]')).toHaveAttribute('data-favorite-id',neighborId);
  await expect(page.locator('#favoriteCount')).toHaveText('1');
});

test('le dernier voisin disparaît au zoom et le clavier revient à l’épingle',async({page,baseURL})=>{
  const origin=new URL(baseURL).origin;
  await page.route(url=>url.origin!==origin,route=>route.abort());
  await page.goto('/demo-v475.html?offline=1');
  await page.locator('#rmWelcomeSkip471').click();
  await page.locator('#navMap').click();
  await page.waitForFunction(()=>events.length===17);
  const title=await page.evaluate(()=>{
    const event=events.find(item=>item.id==='demo-7');
    map.setView(coordinates(event),15,{animate:false});
    return event.title;
  });
  const pin=page.locator('#map').getByTitle(title,{exact:true});
  await pin.press('Enter');
  const preview=page.getByRole('region',{name:'Aperçus des sorties sur la carte'});
  const next=preview.getByRole('button',{name:'Sortie suivante',exact:true});
  const prev=preview.getByRole('button',{name:'Sortie précédente',exact:true});
  const close=preview.getByRole('button',{name:'Fermer les aperçus',exact:true});
  await expect(next).toBeEnabled();
  await next.focus();
  await expect(next).toBeFocused();
  await page.evaluate(()=>map.setZoom(18,{animate:false}));
  await expect(next).toBeDisabled();
  await expect(prev).toBeDisabled();
  await expect(preview.getByText(title,{exact:true})).toBeVisible();
  await expect(close).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(preview).toBeHidden();
  await expect(pin).toBeFocused();
});
