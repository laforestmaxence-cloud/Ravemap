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
 await expect(page.locator('#eventDetail')).toHaveClass(/rmDetail733/);
 await expect(page.locator('#eventDetail .detailTop span')).toHaveText('Retour · Carte');
 await expect(page.locator('#eventDetail .rmIllustration733')).toBeVisible();
 expect(await page.locator('#eventDetail .rmEventSocial513 button').evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().height>=48))).toBe(true);
 expect(await page.evaluate(()=>document.querySelector('.rmPractical462').compareDocumentPosition(document.querySelector('.rmDetailAbout462'))===Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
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

test('V750 light welcome, stable categories and navigation',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.goto('/demo-v475.html?offline=1');await expect(page.locator('#rmWelcome471')).toBeVisible();
 await expect(page.locator('html')).toHaveAttribute('data-rm-theme','light');await expect(page.locator('.rmWelcomeSteps730')).toHaveText('8 questions · à ton rythme');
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

test('V732 immersive map collapses search without losing active filters or view',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await page.locator('#navMap').click();await expect.poll(()=>page.evaluate(()=>events.length)).toBe(17);
 await page.locator('#rmGeoDirectory727').click();await page.locator('#destination').fill('75116');await page.locator('#suggestions').getByRole('button',{name:/Paris · INSEE 75056/}).click();
 await page.locator('[data-radius="25"]').click();await page.locator('#filterButton').click();await page.locator('#clearAll').click();
 await page.locator('[data-category721=music]').click();await page.locator('[data-category721=nature]').click();await page.selectOption('#rmBudget720','20');await page.locator('#rmFilterDismiss474').click();
 await page.evaluate(()=>map.setView([48.832,2.315],13,{animate:false}));await expect.poll(()=>page.evaluate(()=>markerCache.has('demo-3'))).toBe(true);
 const toggle=page.locator('#rmMapSearchToggle732'),search=page.locator('#rmMapSearchPanel732'),cats=page.locator('#quickCats');
 const original=await page.evaluate(()=>{window.originalDestination732=document.getElementById('destination');window.originalQuick732=document.querySelector('[data-quick-category482=music]');return {area:JSON.stringify(area),radius,categories:[...selectedCategories].sort(),budget:document.getElementById('rmBudget720').value,query:document.getElementById('destination').value,context:document.getElementById('rmContext726').textContent,view:RaveMap732.snapshot(map),mapTop:document.getElementById('map').getBoundingClientRect().top+scrollY,height:document.getElementById('map').clientHeight};});
 await expect(toggle).toHaveAttribute('aria-expanded','true');await toggle.click();await expect(toggle).toHaveAttribute('aria-expanded','false');
 await expect(search).toBeHidden();await expect(cats).toBeHidden();await expect(page.locator('#filterButton')).toBeVisible();await expect(page.locator('#rmContext726')).toHaveText(original.context);
 const compact=await page.evaluate(()=>({view:RaveMap732.snapshot(map),mapTop:document.getElementById('map').getBoundingClientRect().top+scrollY,height:document.getElementById('map').clientHeight}));
 expect(compact.mapTop).toBeLessThan(original.mapTop-60);expect(compact.height).toBeGreaterThanOrEqual(original.height);expect(compact.view.zoom).toBe(original.view.zoom);
 expect(await page.evaluate(p=>map.distance([p.lat,p.lng],map.getCenter()),original.view)).toBeLessThan(25);
 expect(await page.evaluate(()=>({area:JSON.stringify(area),radius,categories:[...selectedCategories].sort(),budget:document.getElementById('rmBudget720').value,query:document.getElementById('destination').value}))).toEqual({area:original.area,radius:original.radius,categories:original.categories,budget:original.budget,query:original.query});
 await page.locator('#navAgenda').click();await expect(search).toBeVisible();await expect(cats).toBeVisible();await expect(toggle).toBeHidden();
 await page.locator('#navMap').click();await expect(toggle).toHaveAttribute('aria-expanded','false');await expect(search).toBeHidden();
 await toggle.click();await expect(search).toBeVisible();await expect(cats).toBeVisible();await expect(toggle).toHaveAttribute('aria-expanded','true');
 expect(await page.evaluate(()=>window.originalDestination732===document.getElementById('destination')&&window.originalQuick732===document.querySelector('[data-quick-category482=music]'))).toBe(true);
 await expect(page.locator('#destination')).toHaveValue(original.query);await expect(page.locator('[data-radius="25"]')).toHaveAttribute('aria-pressed','true');await expect(page.locator('[data-quick-category482=music]')).toHaveAttribute('aria-pressed','true');
 await page.evaluate(()=>map.setView([48.832,2.315],13,{animate:false}));await expect.poll(()=>page.evaluate(()=>markerCache.has('demo-3'))).toBe(true);await page.evaluate(()=>markerCache.get('demo-3').marker.fire('click'));
 const sheet=page.locator('#mapPreview'),grip=sheet.locator('.rmSheetGrip724');await expect(sheet).toBeVisible();await expect(grip).toHaveAttribute('aria-expanded','false');
 await expect.poll(()=>page.evaluate(()=>Math.abs(parseFloat(document.getElementById('mapPreview').style.getPropertyValue('--rm-nav-height490'))-document.querySelector('nav[aria-label="Navigation principale"]').getBoundingClientRect().height))).toBeLessThan(1);
 expect(await sheet.locator('.rmRailHead444 button').evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().width>=44&&b.getBoundingClientRect().height>=44))).toBe(true);
 await grip.click();await expect(grip).toHaveAttribute('aria-expanded','true');expect(await sheet.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.clientHeight<=innerHeight*.58+2)).toBe(true);
 await grip.press('Enter');await expect(grip).toHaveAttribute('aria-expanded','false');expect(await sheet.evaluate(e=>e.clientHeight<=innerHeight*.34+2)).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);expect(external).toEqual([]);
});

test('V734 tab navigation restores current preview, independent scroll and exact detail focus',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await expect.poll(()=>page.evaluate(()=>events.length)).toBe(17);
 await page.evaluate(()=>{map.setView([48.832,2.315],13,{animate:false});renderMarkers();});await expect.poll(()=>page.evaluate(()=>markerCache.has('demo-3'))).toBe(true);
 await page.evaluate(()=>markerCache.get('demo-3').marker.fire('click'));await expect(page.locator('#mapPreview')).toBeVisible();
 page.on('console',m=>{if(m.text().startsWith('V751_TRACE '))console.log(m.text());});
 await page.evaluate(()=>{const log=(event)=>{const c=map.getCenter(),d=map.getContainer().getBoundingClientRect();console.info('V751_TRACE '+JSON.stringify({event,lat:c.lat,lng:c.lng,zoom:map.getZoom(),width:d.width,height:d.height,view:currentView,hidden:document.getElementById('mapSection').hidden,scroll:scrollY}));};for(const e of ['movestart','move','moveend','resize','zoomend'])map.on(e,()=>log(e));for(const id of ['navMap','navAgenda']){const el=document.getElementById(id);el.addEventListener('click',()=>log(id+':before'),true);el.addEventListener('click',()=>log(id+':after'));}log('initial');});
 const prior=await page.evaluate(()=>{window.scrollTo(0,100);return {y:scrollY,map:RaveMap732.snapshot(map),filters:[...selectedCategories].sort(),area:JSON.stringify(area),radius};});
 await page.evaluate(()=>document.getElementById('navAgenda').click());await expect(page.locator('#mapPreview')).toBeHidden();
 const y=await page.evaluate(()=>{window.scrollTo(0,500);return scrollY;});expect(y).toBeGreaterThan(0);
 await page.evaluate(()=>document.getElementById('navMap').click());await expect(page.locator('#mapPreview')).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>rmPreviewId444)).toBe('demo-3');expect(await page.evaluate(()=>scrollY)).toBe(prior.y);
 expect(await page.evaluate(p=>map.distance([p.lat,p.lng],map.getCenter()),prior.map)).toBeLessThan(25);
 expect(await page.evaluate(()=>({filters:[...selectedCategories].sort(),area:JSON.stringify(area),radius}))).toEqual({filters:prior.filters,area:prior.area,radius:prior.radius});
 await page.evaluate(()=>document.getElementById('navAgenda').click());expect(await page.evaluate(()=>scrollY)).toBe(y);
 const opener=page.locator('#eventList>.eventCard .eventTitleButton').first();const id=await opener.getAttribute('data-rm-detail-key734');await opener.click();await expect(page.locator('#eventDetail')).toBeVisible();
 await page.evaluate(()=>applyFilters());await page.locator('#eventDetailClose').click();
 await expect.poll(()=>page.evaluate(()=>document.activeElement?.dataset?.rmDetailKey734)).toBe(id);
 await page.evaluate(()=>{selectedCategories.clear();applyFilters();document.getElementById('navMap').click();});await expect(page.locator('#mapPreview')).toBeHidden();expect(await page.evaluate(()=>rmPreviewId444)).toBeNull();
 expect(errors).toEqual([]);expect(external).toEqual([]);
});

test('V735 accessible result counts and tactile cards preserve filter controls',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await page.locator('#navAgenda').click();await expect.poll(()=>page.evaluate(()=>events.length)).toBe(17);
 const panel=page.locator('#rmResults735'),jump=page.locator('#rmResultsJump735');
 await expect(panel).toBeVisible();await expect(jump).toBeEnabled();
 const expected=await page.evaluate(()=>RaveMap735.describe({groups:groupSeries408(visibleEvents).length,occurrences:visibleEvents.length,loading,error:!!loadError,capped}));
 await expect(panel.locator('[data-rm-result-title735]')).toHaveText(expected.title);await expect(panel.locator('[data-rm-result-note735]')).toHaveText(expected.note);
 await page.evaluate(()=>{window.originalJump735=document.getElementById('rmResultsJump735');});
 await jump.click();await expect(page.locator('#upcomingHeading')).toBeFocused();
 const card=page.locator('#eventList>.eventCard').first();await expect(card).toBeVisible();
 expect(await card.locator('.eventTitleButton,.eventActions button,.favoriteHeart').evaluateAll(bs=>bs.length>=3&&bs.every(b=>b.getBoundingClientRect().height>=48))).toBe(true);
 expect(await card.locator('.eventDetailButton').evaluate(b=>getComputedStyle(b).transitionDuration)).toBe('0s');
 await page.locator('#rmResultsFilters735').click();await expect(page.locator('#filterPanel')).toBeVisible();await page.locator('#clearAll').click();
 await expect(panel.locator('[data-rm-result-title735]')).toHaveText('Aucune sortie correspondante');await expect(jump).toBeDisabled();
 await page.locator('#selectAll').click();await expect(jump).toBeEnabled();await page.locator('#rmFilterDismiss474').click();
 expect(await page.evaluate(()=>window.originalJump735===document.getElementById('rmResultsJump735'))).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);expect(external).toEqual([]);
});

test('V736 quick filters share existing state and return to the correct opener',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await page.locator('#navAgenda').click();await expect.poll(()=>page.evaluate(()=>events.length)).toBe(17);
 const today=page.locator('[data-rm-period736=today]'),weekend=page.locator('[data-rm-period736=weekend]'),free=page.locator('[data-rm-free736]');
 const initial=await page.evaluate(()=>({cats:[...selectedCategories].sort(),area:JSON.stringify(area),radius}));
 await today.click();await free.click();await expect(today).toHaveAttribute('aria-pressed','true');await expect(free).toHaveAttribute('aria-pressed','true');
 expect(await page.evaluate(()=>[selectedPeriod,selectedPrice])).toEqual(['today','free']);
 await today.click();await expect(today).toHaveAttribute('aria-pressed','false');await expect(free).toHaveAttribute('aria-pressed','true');
 const opener=page.locator('#rmResultsFilters735');await opener.click();await expect(opener).toHaveAttribute('aria-expanded','true');
 await expect(page.locator('#priceFilter')).toHaveValue('free');await page.locator('#filterPanel [data-period=weekend]').click();await page.locator('#priceFilter').selectOption('paid');
 await expect(weekend).toHaveAttribute('aria-pressed','true');await expect(free).toHaveAttribute('aria-pressed','false');
 await page.locator('#closeFilters').click();await expect(opener).toBeFocused();await expect(opener).toHaveAttribute('aria-expanded','false');
 expect(await page.evaluate(()=>({cats:[...selectedCategories].sort(),area:JSON.stringify(area),radius}))).toEqual(initial);
 const input=page.locator('#smartSearch'),clear=page.locator('#rmClearSearch736');await expect(page.locator('#search')).toBeHidden();await expect(input).toBeVisible();await input.fill('concert');await expect(clear).toBeEnabled();await clear.click();await expect(input).toHaveValue('');await expect(input).toBeFocused();await expect(clear).toBeDisabled();expect(await page.evaluate(()=>activeSearchResults)).toBeNull();
 await input.fill('concert');await expect(clear).toBeEnabled();await page.locator('#resetButton').click();await expect(input).toHaveValue('');await expect(clear).toBeDisabled();
 await page.locator('#filterButton').click();await page.locator('#rmFilterDismiss474').click();await expect(page.locator('#filterButton')).toBeFocused();
 expect(await page.locator('#rmQuick736 button,#rmGeoMode727 button,#destinationButton,#rmClearSearch736').evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().height>=48))).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);expect(external).toEqual([]);
});

test('V737 category tiles and geographic suggestion counts preserve the existing data and controls',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await page.locator('#navMap').click();await expect.poll(()=>page.evaluate(()=>events.length)).toBe(17);
 await page.locator('#filterButton').click();const grid=page.locator('#categoryGrid');await expect(grid.locator('button')).toHaveCount(16);await expect(grid.locator('.categoryIcon svg')).toHaveCount(16);await expect(page.locator('#rmCategoryHint737')).toContainText('plusieurs catégories');
 await page.locator('#clearAll').click();const music=grid.locator('[data-category721=music]');await music.focus();await page.evaluate(()=>{window.original737=document.activeElement;});await music.press('Space');await expect(music).toBeFocused();
 await grid.locator('[data-category721=nature]').click();await expect(grid.locator('[aria-pressed=true]')).toHaveCount(2);await expect(page.locator('#rmCategorySummary721')).toHaveText('2 catégories sélectionnées');
 expect(await page.evaluate(()=>window.original737===document.querySelector('[data-category721=music]'))).toBe(true);
 expect(await grid.locator('button').evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().height>=84&&b.scrollWidth<=b.clientWidth+1))).toBe(true);
 expect(await page.evaluate(()=>[...document.querySelectorAll('#categoryGrid button')].every(b=>b.children[1].textContent===CATEGORIES[b.dataset.category721].label))).toBe(true);
 await page.locator('#selectAll').click();await page.locator('#rmFilterDismiss474').click();
 await page.locator('#destination').fill('Par');const suggestions=page.locator('#suggestions');await expect(suggestions.locator('.suggestion')).toHaveCount(1);
 const expected=await page.evaluate(()=>RaveMap737.catalogueCount(RaveMap726.destinations(events,'Par',coordinates)[0]));
 await expect(suggestions.locator('.rmGeoCount737')).toHaveText(expected);expect(await suggestions.locator('button').first().evaluate(b=>b.getBoundingClientRect().height>=64)).toBe(true);
 await page.locator('#destination').press('ArrowDown');await expect(suggestions.locator('button').first()).toBeFocused();await page.locator('#destination').press('Escape');
 await page.locator('#rmGeoDirectory727').click();await page.locator('#destination').fill('13016');
 const city=suggestions.getByRole('button',{name:/Marseille · INSEE 13055/});await expect(city.locator('.rmGeoCoverage729')).toHaveAttribute('data-state','postal');await expect(city.locator('.rmGeoCount737')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);expect(external).toEqual([]);
});

test('V738 bottom navigation fits the screen and favorites restore focus after removal',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await expect.poll(()=>page.evaluate(()=>events.length===17&&authKnown&&!accountUser)).toBe(true);
 const nav=page.locator('nav[aria-label="Navigation principale"]'),buttons=nav.locator('button:not([hidden])');
 await expect(buttons).toHaveCount(5);await expect(page.locator('#navMap')).toHaveAttribute('aria-current','page');
 expect(await buttons.evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().height>=56&&b.getBoundingClientRect().width>=44))).toBe(true);
 expect(await buttons.first().evaluate(b=>getComputedStyle(b).transitionDuration)).toBe('0s');
 await expect.poll(()=>page.evaluate(()=>Math.abs(parseFloat(document.documentElement.style.getPropertyValue('--rm-nav-height738'))-document.querySelector('nav[aria-label="Navigation principale"]').getBoundingClientRect().height))).toBeLessThan(1);
 await page.locator('#navAgenda').click();await expect(page.locator('#navAgenda')).toHaveAttribute('aria-current','page');
 const hearts=page.locator('#eventList>.eventCard .favoriteHeart');await hearts.nth(0).click();await hearts.nth(1).click();await expect(page.locator('#favoriteCount')).toHaveText('2');
 await page.locator('#navFavorites').click();await expect(page.locator('#navFavorites')).toHaveAttribute('aria-current','page');
 const saved=page.locator('#favoritesList .favoriteHeart');await expect(saved).toHaveCount(2);const remaining=await saved.nth(1).getAttribute('data-favorite-id');
 await saved.first().focus();await saved.first().press('Space');await expect(saved).toHaveCount(1);await expect(saved.first()).toHaveAttribute('data-favorite-id',remaining);await expect(saved.first()).toBeFocused();await expect(page.locator('#favoriteCount')).toHaveText('1');
 await saved.first().press('Space');await expect(saved).toHaveCount(0);await expect(page.locator('#favoritesList .rmEmptyAction446')).toBeFocused();await expect(page.locator('#favoriteCount')).toHaveText('0');
 expect(await page.locator('#rmFavoriteQuery464').evaluate(b=>b.getBoundingClientRect().height>=48)).toBe(true);
 await page.locator('#navProfile').click();await expect(page.locator('#accountSheet')).toBeVisible();await page.locator('#accountClose').click();await expect(page.locator('#navFavorites')).toHaveAttribute('aria-current','page');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);expect(external).toEqual([]);
});

test('V739 private profile and portrait progress keep scoped controls and accessible focus',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await expect.poll(()=>page.evaluate(()=>events.length===17&&authKnown&&!accountUser)).toBe(true);
 await page.locator('#navProfile').click();const account=page.locator('#accountSheet');await expect(account).toBeVisible();await expect(page.locator('#rmGuest446')).toBeVisible();await expect(page.locator('#accountProfile')).toBeHidden();
 expect(await account.locator('.detailClose').evaluate(b=>b.getBoundingClientRect().height>=48)).toBe(true);expect(await account.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().width<=innerWidth+1)).toBe(true);
 await page.locator('#rmGuestJourney446').click();const journey=page.locator('#journeySheet'),progress=page.locator('#rmJourneyProgress739'),step=page.locator('#rmJourneyStep739');await expect(account).toBeHidden();await expect(journey).toBeVisible();
 await expect(step).toHaveText('Question 1 sur 8');await expect(progress).toHaveAttribute('aria-valuenow','0');await expect(page.locator('#journeyNext')).toBeDisabled();
 const first=journey.locator('.journeyChoice').first();await first.focus();await first.press('Space');await expect(first).toHaveAttribute('aria-pressed','true');await expect(first).toBeFocused();
 expect(await journey.locator('.journeyChoice').evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().height>=132&&b.scrollWidth<=b.clientWidth+1))).toBe(true);
 await page.locator('#journeyNext').click();await expect(step).toHaveText('Question 2 sur 8');await expect(progress).toHaveAttribute('aria-valuenow','1');await expect(journey.locator('.journeyBody h3')).toBeFocused();
 await page.locator('#journeyBack').click();await expect(first).toHaveAttribute('aria-pressed','true');await expect(progress).toHaveAttribute('aria-valuenow','0');
 await page.locator('#rmJourneyLater471').click();await expect(journey).toBeHidden();await page.locator('#navProfile').click();await page.locator('#rmGuestJourney446').click();await expect(first).toHaveAttribute('aria-pressed','true');await expect(step).toHaveText('Question 1 sur 8');
 for(let i=0;i<8;i++){await journey.locator('.journeyChoice').first().click();await page.locator('#journeyNext').click();}
 await expect(step).toHaveText('Portrait prêt à enregistrer');await expect(progress).toHaveAttribute('aria-valuenow','8');await expect(journey.locator('.journeyScore progress')).toHaveCount(5);
 expect(await journey.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);await page.locator('#journeyNext').click();await expect(journey).toBeHidden();expect(await page.evaluate(()=>validStyle(outingStyle))).toBe(true);
 expect(errors).toEqual([]);expect(external).toEqual([]);
});

test('V740 community panels preserve guest gates and simulated invitation controls',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await expect.poll(()=>page.evaluate(()=>events.length===17&&authKnown&&!accountUser)).toBe(true);
 await page.locator('#navAdd').click();const proposal=page.locator('#proposalSheet');await expect(proposal).toBeVisible();await expect(page.locator('#proposalStatus')).toContainText('Connecte-toi');await expect(page.locator('#proposalForm')).toBeHidden();
 await page.locator('#proposalClose').click();await page.locator('#navProfile').click();await page.locator('#rmCommunity441').click();const social=page.locator('#socialSheet');await expect(social).toBeVisible();await expect(page.locator('#socialForm')).toBeHidden();await expect(page.locator('#socialGuest')).toBeVisible();
 await page.locator('#socialGroups').click();const groups=page.locator('#groupsSheet');await expect(groups).toBeVisible();await expect(page.locator('#groupsStatus')).toContainText('Connecte-toi');await expect(page.locator('#groupsList button')).toHaveCount(1);expect(await page.locator('#groupsList button').evaluate(b=>b.getBoundingClientRect().height>=48)).toBe(true);await page.locator('#groupsClose').click();
 await page.evaluate(()=>{if(document.getElementById('accountSheet').open)document.getElementById('accountSheet').close();rmInviteSheet513(events[0],document.createElement('p'));});
 const invite=page.locator('.rmInviteSheet513');await expect(invite).toBeVisible();await expect(invite.locator('.rmInviteNote740')).toContainText('aucun message réel');await expect(invite.locator('.tasteButton')).toBeDisabled();await expect(invite.locator('.tasteButton')).toContainText('simulation');expect(await invite.locator('input[type=search]').evaluate(b=>b.getBoundingClientRect().height>=48)).toBe(true);expect(await invite.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
 await invite.getByRole('button',{name:'Fermer',exact:true}).click();await expect(invite).toHaveCount(0);expect(errors).toEqual([]);expect(external).toEqual([]);
});
test('V740 authenticated laboratory proposal uses existing five steps without submitting',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await expect.poll(()=>page.evaluate(()=>authKnown)).toBe(true);
 await page.locator('#demoLogin475').click();await expect.poll(()=>page.evaluate(()=>!!accountUser&&accountReady)).toBe(true);const welcome=page.locator('#rmWelcome471');if(await welcome.isVisible())await page.locator('#rmWelcomeSkip471').click();
 await page.locator('#navAdd').click();await page.getByRole('button',{name:'Créer une nouvelle sortie',exact:true}).click();
 const bar=page.locator('#rmProposalProgress740');await expect(bar).toHaveAttribute('aria-valuenow','1');await page.locator('#proposalCategories button').first().click();await page.locator('#proposalNext').click();await expect(bar).toHaveAttribute('aria-valuenow','2');await expect(page.locator('[data-proposal-step="1"] h3')).toBeFocused();
 await page.locator('#proposalName').fill('Sortie de test non publiée');await page.locator('#proposalBack').click();await expect(bar).toHaveAttribute('aria-valuenow','1');await page.locator('#proposalNext').click();await expect(page.locator('#proposalName')).toHaveValue('Sortie de test non publiée');await page.locator('#proposalClose').click();await expect(page.locator('#proposalSheet')).toBeHidden();
});

test('V741 group read failure can be retried without replaying a write',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await expect.poll(()=>page.evaluate(()=>authKnown)).toBe(true);
 await page.locator('#demoLogin475').click();await expect.poll(()=>page.evaluate(()=>!!accountUser&&accountReady)).toBe(true);if(await page.locator('#rmWelcome471').isVisible())await page.locator('#rmWelcomeSkip471').click();
 await page.evaluate(()=>{window.read741=0;window.write741=0;const original=db.rpc.bind(db);db.rpc=async(name,args)=>{if(name==='ravemap_v302_groups'&&++window.read741===1)return {data:null,error:{message:'Lecture de test indisponible'}};if(name==='ravemap_v302_action')window.write741++;return original(name,args);};openGroups();});
 const panel=page.locator('#rmgroupsRead741'),retry=panel.locator('button');await expect(panel).toHaveAttribute('data-state741','error');await expect(retry).toBeVisible();expect(await retry.evaluate(b=>b.getBoundingClientRect().height>=48)).toBe(true);
 await retry.click();await expect(panel).toBeHidden();expect(await page.evaluate(()=>[window.read741,window.write741])).toEqual([2,0]);await page.locator('#groupsClose').click();
 expect(errors).toEqual([]);expect(external).toEqual([]);
});

test('V742 pending identical search is not repeated and stale completion is ignored',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await expect.poll(()=>page.evaluate(()=>events.length===17&&!loading)).toBe(true);
 await page.evaluate(()=>{window.calls742=[];window.releases742=[];const rpc=db.rpc.bind(db);db.rpc=(name,args)=>name==='ravemap_v290_search'?new Promise(resolve=>{window.calls742.push(args.search_query);window.releases742.push(()=>resolve({data:[],error:null}));}):rpc(name,args);});
 const input=page.locator('#smartSearch'),panel=page.locator('.smartResults');await input.fill('poterie');await input.press('Enter');await expect.poll(()=>page.evaluate(()=>window.calls742.length)).toBe(1);await expect(panel).toHaveAttribute('aria-busy','true');
 await input.press('Enter');await input.press('Enter');expect(await page.evaluate(()=>window.calls742.length)).toBe(1);
 await input.fill('reggae');await input.press('Enter');await expect.poll(()=>page.evaluate(()=>window.calls742.length)).toBe(2);await page.evaluate(()=>window.releases742[0]());await expect(panel).toHaveAttribute('aria-busy','true');
 await page.evaluate(()=>window.releases742[1]());await expect(panel).toHaveAttribute('aria-busy','false');await expect(panel).toHaveAttribute('data-search742','ready');await input.press('Enter');await expect.poll(()=>page.evaluate(()=>window.calls742.length)).toBe(3);await page.evaluate(()=>window.releases742[2]());await expect(panel).toHaveAttribute('aria-busy','false');
 await page.locator('#rmClearSearch736').click();await expect(panel).toBeHidden();await expect(page.locator('.rmRefresh469')).toBeEnabled();expect(errors).toEqual([]);expect(external).toEqual([]);
});

test('V743 batched agenda pagination preserves cards, ordering and keyboard focus',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await expect.poll(()=>page.evaluate(()=>events.length===17&&!loading)).toBe(true);
 await page.evaluate(()=>{const sample=events.find(e=>coordinates(e)&&!e.attribute_provenance?.transverse_v402?.uid);if(!sample)throw Error('Missing fixture');const start=Date.now()+86400000;events=Array.from({length:105},(_,i)=>({...sample,id:'v743-'+String(i).padStart(3,'0'),title:'Sortie V743 '+i,start_at:new Date(start+i*60000).toISOString(),end_at:new Date(start+i*60000+3600000).toISOString(),attribute_provenance:{}}));selectedCategories=new Set(Object.keys(CATEGORIES));selectedGenres375.clear();selectedPeriod='all';selectedPrice='all';area=null;activeSearchResults=null;showView('agenda');});
 const cards=page.locator('#eventList>.eventCard'),more=page.getByRole('button',{name:'Afficher plus de sorties',exact:true});await expect(cards).toHaveCount(50);await expect(cards.first().locator('.eventTitleButton')).toHaveText('Sortie V743 0');
 await page.evaluate(()=>{window.firstCard743=document.querySelector('#eventList>.eventCard');});
 await more.click();await expect(cards).toHaveCount(100);await expect(cards.nth(50).locator('.eventTitleButton')).toHaveText('Sortie V743 50');await expect(cards.nth(50).locator('.eventTitleButton')).toBeFocused();
 expect(await page.evaluate(()=>window.firstCard743===document.querySelector('#eventList>.eventCard'))).toBe(true);
 await more.click();await expect(cards).toHaveCount(105);await expect(cards.nth(100).locator('.eventTitleButton')).toBeFocused();await expect(cards.last().locator('.eventTitleButton')).toHaveText('Sortie V743 104');await expect(more).toHaveCount(0);
 await cards.last().locator('.eventTitleButton').click();await expect(page.locator('#eventDetail')).toBeVisible();expect(errors).toEqual([]);expect(external).toEqual([]);
});

test('V744 captured filters and Leaflet viewport projection preserve exact results',async({page,baseURL})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));await page.route(url=>url.origin!==new URL(baseURL).origin,r=>{external.push(r.request().url());return r.abort();});
 await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await expect.poll(()=>page.evaluate(()=>events.length===17&&!loading)).toBe(true);
 const report=await page.evaluate(()=>{
  const original=events.slice(),now=Date.now();const pool=Array.from({length:1000},(_,i)=>({...original[i%original.length],id:'v744-'+i,start_at:new Date(now+(i%11)*86400000).toISOString(),end_at:new Date(now+(i%11)*86400000+3600000).toISOString()}));let checked=0;
  for(const period of ['all','today','week','weekend'])for(const price of ['all','free','paid']){selectedPeriod=period;selectedPrice=price;
   const pass=RaveMap744.capture(id=>document.getElementById(id).value,dateRange,normalize);
   const before=pool.filter(e=>matchesOtherFilters(e)).map(e=>e.id),after=pool.filter(e=>matchesOtherFilters(e,pass)).map(e=>e.id);if(JSON.stringify(before)!==JSON.stringify(after))throw Error('Filter mismatch');checked+=pool.length;
  }
  selectedPeriod='all';selectedPrice='all';applyFilters();let projections=0;
  for(const center of [-180,-20,0,180,360]){const b=L.latLngBounds([-20,center-15],[20,center+15]),v=RaveMap744.viewport(b,center);for(let i=0;i<1000;i++){const c=[(i*7919%18001)/100-90,(i*3571%36001)/100-180],lng=c[1]+360*Math.round((center-c[1])/360);if(v.project(c)!==(b.contains([c[0],lng])?lng:null))throw Error('Leaflet mismatch');projections++;}}
  return {checked,projections};
 });
 expect(report).toEqual({checked:12000,projections:5000});
 await page.locator('#navMap').click();await page.evaluate(()=>{map.setView([48.85,2.35],11,{animate:false});renderMarkers();});expect(await page.evaluate(()=>{const b=map.getBounds().pad(.25),center=map.getCenter().lng,expected=new Set();for(const e of visibleEvents){const c=coordinates(e);if(c&&b.contains([c[0],c[1]+360*Math.round((center-c[1])/360)]))expected.add(String(e.id));}return JSON.stringify([...markerCache.keys()])===JSON.stringify([...expected]);})).toBe(true);
 expect(errors).toEqual([]);expect(external).toEqual([]);
});

for(const zoom of [5,6,10,13,19])test('V751 Leaflet resize preserves center within 25m at zoom '+zoom,async({page})=>{
 await page.goto('/demo-v475.html?offline=1');await page.locator('#rmWelcomeSkip471').click();await expect.poll(()=>page.evaluate(()=>events.length)).toBe(17);
 const result=await page.evaluate(z=>{map.setView([46.604167162931844,2.39501953125],z,{animate:false,reset:true});const prior=RaveMap732.snapshot(map);const el=map.getContainer();const old=el.style.height;try{el.style.height=(el.clientHeight+3)+'px';RaveMap732.resize(map,prior,()=>{});return {distance:map.distance([prior.lat,prior.lng],map.getCenter()),zoom:map.getZoom()};}finally{el.style.height=old;}},zoom);
 expect(result.zoom).toBe(zoom);expect(result.distance).toBeLessThan(25);
});
