const {test,expect}=require('@playwright/test');
test('V721 stable category controls, shared radius and matching detail on the historical map',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await page.locator('#navMap').click();await expect.poll(()=>page.evaluate(()=>events.length)).toBe(17);
 await page.evaluate(()=>map.setView([48.832,2.315],13,{animate:false}));await page.locator('#filterButton').click();await expect(page.locator('#categoryGrid button')).toHaveCount(16);
 await page.locator('#clearAll').click();await expect(page.locator('#rmCategorySummary721')).toHaveText('Aucune catégorie sélectionnée');
 const music=page.locator('[data-category721=music]');await music.focus();await page.evaluate(()=>{window.originalMusic721=document.activeElement;});await music.press('Space');await expect(music).toHaveAttribute('aria-pressed','true');expect(await page.evaluate(()=>document.activeElement===window.originalMusic721&&window.originalMusic721.isConnected)).toBe(true);
 await page.locator('[data-category721=nature]').click();await expect(music).toHaveAttribute('aria-pressed','true');await expect(page.locator('#rmCategorySummary721')).toHaveText('2 catégories sélectionnées');
 await page.selectOption('#rmRadius720','10');await expect(page.locator('#rmZone720')).toHaveText('Aucun rayon actif.');await page.locator('#rmUseCenter720').click();await expect.poll(()=>page.evaluate(()=>area?.type==='radius'&&radius===10)).toBe(true);
 const center=await page.evaluate(()=>[area.lat,area.lng]);await page.locator('#filterButton').click();await expect(page.locator('#rmRadius720')).toHaveValue('10');await page.selectOption('#rmRadius720','100');await expect(page.locator('#rmZone720')).toContainText('Rayon actif : 100 km');expect(await page.evaluate(()=>[area.lat,area.lng])).toEqual(center);
 await page.locator('#rmFilterDismiss474').click();await page.locator('[data-radius="25"]').click();await expect(page.locator('[data-radius="25"]')).toHaveAttribute('aria-pressed','true');await page.locator('#filterButton').click();await expect(page.locator('#rmRadius720')).toHaveValue('25');await page.locator('#rmFilterDismiss474').click();
 await page.evaluate(()=>map.setView([48.832,2.315],13,{animate:false}));await expect.poll(()=>page.evaluate(()=>markerCache.has('demo-3'))).toBe(true);await page.evaluate(()=>markerCache.get('demo-3').marker.fire('click'));
 await expect(page.locator('#mapPreview')).toBeVisible();await expect(page.locator('#mapPreview')).toBeVisible();expect(await page.locator('#mapPreview').evaluate(e=>e.clientHeight<=innerHeight*.42+2)).toBe(true);const panel=page.locator('#mapPreview'),grip=panel.locator('.rmSheetGrip724');
 await expect(grip).toHaveAttribute('aria-expanded','false');
 await expect(panel.locator('.categoryBadge')).toHaveText(await page.evaluate(()=>getCategory(markerCache.get('demo-3').event).label));
 const next725=panel.getByRole('button',{name:'Sortie suivante'}),prev725=panel.getByRole('button',{name:'Sortie précédente'});
 await expect(next725).toBeEnabled();await next725.click();
 expect(await page.evaluate(()=>rmPreviewId444)).not.toBe('demo-3');
 await prev725.click();expect(await page.evaluate(()=>rmPreviewId444)).toBe('demo-3');
 const viewBefore=await page.evaluate(()=>[map.getCenter().lat,map.getCenter().lng,map.getZoom(),rmPreviewId444]);
 await page.evaluate(()=>{window.originalDetail724=document.querySelector('#mapPreview .eventDetailButton');});
 await grip.click();await expect(grip).toHaveAttribute('aria-expanded','true');
 expect(await panel.evaluate(e=>e.clientHeight<=innerHeight*.58+2&&e.scrollWidth<=e.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>document.querySelector('#mapPreview .eventDetailButton')===window.originalDetail724)).toBe(true);
 expect(await page.evaluate(()=>[map.getCenter().lat,map.getCenter().lng,map.getZoom(),rmPreviewId444])).toEqual(viewBefore);
 await grip.focus();await grip.press('Enter');await expect(grip).toHaveAttribute('aria-expanded','false');await expect(grip).toBeFocused();
 expect(await panel.evaluate(e=>e.clientHeight<=innerHeight*.34+2&&e.scrollTop===0)).toBe(true);
 await page.locator('#mapPreview .eventDetailButton').click();await expect(page.locator('#eventDetailTitle')).toContainText('Randonnée en forêt');await expect(page.locator('.rmFixtureNotice721')).toContainText('Sortie fictive');
 await expect(page.locator('#eventDetail')).toHaveClass(/rmDetail722/);await expect(page.locator('.rmNav722 button')).toHaveCount(3);
 await expect(page.locator('.rmDetailHeadline462 + .rmEventSocial513')).toHaveCount(1);
 const pageY=await page.evaluate(()=>window.scrollY);await page.locator('.rmNav722').getByRole('button',{name:'Réservation'}).click();await expect(page.locator('.rmBooking443')).toBeFocused();expect(await page.evaluate(()=>window.scrollY)).toBe(pageY);
 expect(await page.locator('.rmDetailHero462').evaluate(e=>{const a=e.getBoundingClientRect(),b=e.closest('dialog').getBoundingClientRect();return a.left>=b.left-1&&a.right<=b.right+1;})).toBe(true);
 expect(await page.locator('#eventDetail').evaluate(d=>d.scrollWidth<=d.clientWidth+1)).toBe(true);
 await page.locator('#eventDetailClose').click();await expect(page.locator('#mapPreview .eventDetailButton')).toBeFocused();await page.locator('#mapPreview .eventDetailButton').click();await expect(page.locator('.rmNav722')).toHaveCount(1);await expect(page.locator('#rmDetailStyle722')).toHaveCount(1);await page.locator('#eventDetailClose').click();
 const gestures=await page.evaluate(()=>{const card=document.createElement('div'),target=document.createElement('span'),steps=[];card.append(target);RaveMap723.bindRail(card,RaveMap719.swipeStep,n=>steps.push(n));function emit(type,x,y,n=1){const a={identifier:1,clientX:x,clientY:y};const e=new Event(type,{bubbles:true});Object.defineProperties(e,{touches:{value:type==='touchend'?[]:n===1?[a]:[a,{...a,identifier:2}]},changedTouches:{value:[a]}});target.dispatchEvent(e);}emit('touchstart',100,100);emit('touchmove',90,150);emit('touchend',0,102);emit('touchstart',100,100);emit('touchmove',80,102,2);emit('touchend',0,100);emit('touchstart',100,100);emit('touchcancel',100,100);emit('touchend',0,100);emit('touchstart',100,100);emit('touchend',0,102);return steps;});expect(gestures).toEqual([1]);
 await page.evaluate(()=>map.setView(markerCache.get('demo-3').marker.getLatLng(),17,{animate:false}));
 await expect.poll(()=>page.evaluate(()=>markerCache.get('demo-3')?.marker?.getElement()?.classList.contains('rmSelected725')||false)).toBe(true);
 expect(await page.evaluate(()=>markerCache.get('demo-3').marker.getElement().getAttribute('aria-pressed'))).toBe('true');
 expect(await page.evaluate(()=>markerCache.get('demo-3').marker.getElement().getBoundingClientRect().width)).toBe(44);
 await panel.getByRole('button',{name:'Fermer les aperçus'}).click();await expect(panel).toBeHidden();
 expect(await page.evaluate(()=>document.querySelectorAll('#map .rmSelected725').length)).toBe(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);expect(external).toEqual([]);
});

test('V726 offline catalogue search and shared map/list context',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await page.locator('#navMap').click();await expect.poll(()=>page.evaluate(()=>events.length)).toBe(17);
 await page.locator('#destination').fill('Par');await expect(page.locator('#suggestions .suggestion')).toHaveCount(1);await expect(page.locator('#suggestions')).toContainText('Paris · FR');
 await page.locator('#destination').press('ArrowDown');await expect(page.locator('#suggestions .suggestion')).toBeFocused();await page.locator('#suggestions .suggestion').press('Enter');
 await expect(page.locator('#rmContext726')).toContainText('Paris · FR');expect(await page.evaluate(()=>area.type)).toBe('catalogue-city');
 await expect(page.locator('#rmContext726')).toHaveText('Paris · FR · 17 sortie(s) · 16 localisée(s)');const shared=await page.locator('#rmContext726').innerText();await page.locator('#navAgenda').click();await expect(page.locator('#rmContext726')).toHaveText(shared);
 await page.locator('#eventList .rmList726').first().click();await expect(page.locator('#mapPreview')).toBeVisible();await expect(page.locator('#rmContext726')).toHaveText(shared);
 await page.locator('#destination').fill('Arras');await expect(page.locator('#suggestions')).toContainText('Aucune ville correspondante');expect(await page.evaluate(()=>area.type)).toBe('catalogue-city');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);expect(external).toEqual([]);
});

test('V727 official offline directory identifies communes independently of events',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await page.locator('#navMap').click();await expect.poll(()=>page.evaluate(()=>events.length)).toBe(17);
 await page.locator('#rmGeoDirectory727').click();await expect(page.locator('#rmGeoDirectory727')).toHaveAttribute('aria-pressed','true');
 const input=page.locator('#destination'),suggestions=page.locator('#suggestions');
 await input.fill('Seclin');await expect(suggestions.getByRole('button',{name:/Seclin · INSEE 59560/})).toBeVisible();
 await expect(suggestions.getByRole('button',{name:/Noyelles-lès-Seclin · INSEE 59437/})).toBeVisible();
 expect(await page.evaluate(()=>rmDirectory727.size)).toBe(34969);
 await suggestions.getByRole('button',{name:/Seclin · INSEE 59560/}).click();
 await expect(page.locator('#rmContext726')).toContainText('Seclin · mairie (INSEE 59560)');expect(await page.evaluate(()=>[area.lat,area.lng])).toEqual([50.545174,3.025484]);
 await expect(page.locator('#geoMessage')).toContainText('pas centre géographique');
 const previous=await page.evaluate(()=>JSON.stringify(area));
 await input.fill('INSEE 59437');await expect(suggestions.getByRole('button',{name:/Noyelles-lès-Seclin/}).locator('.rmGeoCoverage729')).toHaveAttribute('data-state','identity');await suggestions.getByRole('button',{name:/Noyelles-lès-Seclin/}).click();await expect(page.locator('#geoMessage')).toContainText('Coordonnées non disponibles');expect(await page.evaluate(()=>JSON.stringify(area))).toBe(previous);
 await input.fill('59800');await suggestions.getByRole('button',{name:/Lille · INSEE 59350/}).click();expect(await page.evaluate(()=>[area.lat,area.lng])).toEqual([50.63089,3.07086]);
 await input.fill('62000');await suggestions.getByRole('button',{name:/Arras · INSEE 62041/}).click();expect(await page.evaluate(()=>[area.lat,area.lng])).toEqual([50.293056,2.778515]);
 await page.locator('#navAgenda').click();await expect(page.locator('#rmContext726')).toContainText('Arras · mairie');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);expect(external).toEqual([]);
});

test('V728 extended postal directory and active radius recenter',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await page.locator('#navMap').click();await expect.poll(()=>page.evaluate(()=>events.length)).toBe(17);
 await page.locator('#rmGeoDirectory727').click();const input=page.locator('#destination'),suggestions=page.locator('#suggestions');
 await input.fill('75116');await expect(suggestions.getByRole('button',{name:/Paris · INSEE 75056/}).locator('.rmGeoCoverage729')).toHaveAttribute('data-state','ready');await suggestions.getByRole('button',{name:/Paris · INSEE 75056/}).click();expect(await page.evaluate(()=>[area.lat,area.lng])).toEqual([48.857018,2.352848]);
 await expect(page.locator('#rmRecenter728')).toBeVisible();expect(await page.evaluate(()=>areaOrigin728.getLatLng().lat)).toBe(48.857018);
 await page.locator('[data-radius="25"]').click();expect(await page.evaluate(()=>areaCircle.getRadius())).toBe(25000);
 const previous=await page.evaluate(()=>JSON.stringify(area));await page.evaluate(()=>map.setView([45,4],10,{animate:false}));await page.locator('#rmRecenter728').click();
 await expect.poll(()=>page.evaluate(()=>map.getBounds().contains([area.lat,area.lng]))).toBe(true);expect(await page.evaluate(()=>JSON.stringify(area))).toBe(previous);expect(await page.evaluate(()=>radius)).toBe(25);
 await input.fill('13016');await expect(suggestions.getByRole('button',{name:/Marseille · INSEE 13055/}).locator('.rmGeoCoverage729')).toHaveAttribute('data-state','postal');await suggestions.getByRole('button',{name:/Marseille · INSEE 13055/}).click();await expect(page.locator('#geoMessage')).toContainText('Coordonnées non disponibles');expect(await page.evaluate(()=>JSON.stringify(area))).toBe(previous);
 await input.fill('59100');await suggestions.getByRole('button',{name:/Roubaix · INSEE 59512/}).click();expect(await page.evaluate(()=>[area.lat,area.lng])).toEqual([50.691216,3.174044]);
 await page.locator('#clearArea').click();await expect(page.locator('#rmRecenter728')).toBeHidden();expect(await page.evaluate(()=>areaOrigin728===null&&areaCircle===null)).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);expect(external).toEqual([]);
});

test('V730 Ember Noir welcome, stable categories and navigation',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.goto('/demo-v475.html?offline=1');await expect(page.locator('#rmWelcome471')).toBeVisible();
 await expect(page.locator('html')).toHaveAttribute('data-rm-theme','dark');await expect(page.locator('.rmWelcomeSteps730')).toHaveText('8 questions · à ton rythme');
 expect(await page.locator('#rmWelcome471').evaluate(d=>d.scrollWidth<=d.clientWidth+1)).toBe(true);
 await page.locator('#rmWelcomeSkip471').click();await page.locator('#navMap').click();await expect.poll(()=>page.evaluate(()=>events.length)).toBe(17);
 await expect(page.locator('#quickCats button')).toHaveCount(17);
 const last=page.locator('#quickCats button').last();await last.focus();await page.evaluate(()=>{window.quickOriginal730=document.activeElement;window.quickLeft730=document.getElementById('quickCats').scrollLeft;});
 await last.press('Space');await expect(last).toHaveAttribute('aria-pressed','true');await expect(last).toBeFocused();
 expect(await page.evaluate(()=>window.quickOriginal730===document.activeElement&&window.quickOriginal730.isConnected&&Math.abs(document.getElementById('quickCats').scrollLeft-window.quickLeft730)<=1)).toBe(true);
 await page.locator('#quickCats [data-quick-category482=all]').click();
 await expect(page.locator('#quickCats [data-quick-category482=all]')).toHaveAttribute('aria-pressed','true');
 await page.locator('#navAgenda').click();await expect(page.locator('#navAgenda')).toHaveAttribute('aria-current','page');await page.locator('#navMap').click();await expect(page.locator('#navMap')).toHaveAttribute('aria-current','page');
 expect(await page.locator('nav[aria-label="Navigation principale"] button:visible').evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().height>=44&&b.getBoundingClientRect().width>=44))).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);expect(external).toEqual([]);
});

test('V731 editorial discovery shows honest visual labels and direct list access',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await page.locator('#navAgenda').click();await expect.poll(()=>page.evaluate(()=>events.length)).toBe(17);
 await expect(page.locator('.rmEditorialIntro461>small')).toHaveText('EXPLORER · RAVEMAP');await expect(page.locator('.rmCover461 .rmIllustration731')).toBeVisible();
 await expect(page.locator('.rmCover461 .rmMedia443')).toHaveAttribute('data-image-kind','illustration');
 const hero=page.locator('.rmCover461'),image=hero.locator('img');expect(await image.getAttribute('src')).toMatch(/^assets\/categories\//);
 await hero.locator('.rmCoverTitle461').click();await expect(page.locator('#eventDetail')).toBeVisible();await page.locator('#eventDetailClose').click();
 await page.locator('.rmAllShortcut731').click();await expect(page.locator('#upcomingHeading')).toBeFocused();
 await expect(page.locator('#eventList>.eventCard').first().locator('.rmIllustration731')).toBeVisible();
 expect(await page.locator('.rmAllShortcut731').evaluate(b=>b.getBoundingClientRect().height>=44)).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);expect(external).toEqual([]);
});
