const {test,expect}=require('@playwright/test');
test('V765 imported demo catalogue renders and filters',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1');
 await page.locator('#rmWelcomeSkip471').click();
 await expect(page.locator('#catalogReview760')).toContainText('90 événements fictifs');
 const result=await page.evaluate(()=>({count:events.length,mapped:events.filter(e=>coordinates(e)).length,visible:visibleEvents.length}));
 expect(result.count).toBe(90);expect(result.mapped).toBe(90);expect(result.visible).toBeGreaterThan(0);
 await page.evaluate(()=>{document.getElementById('search').value='Concert jazz Lille';applyFilters();});
 expect(await page.evaluate(()=>visibleEvents.map(e=>e.id))).toEqual(['fixture-demo-0-0']);
 await page.evaluate(()=>openEventDetail(visibleEvents[0]));
 await expect(page.locator('#eventDetail')).toBeVisible();
 await expect(page.locator('#eventDetailBody')).toContainText('Lille');
});

test('V767 practical and schedule filters combine and reset in enriched demo',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1&catalog-enriched=1');
 await page.locator('#rmWelcomeSkip471').click();
 await expect(page.locator('#catalogReview760')).toContainText('96 événements fictifs');
 const counts=await page.evaluate(()=>{const p=document.getElementById('v34_pets'),a=document.getElementById('v34_access'),d=document.getElementById('rmDuration767');const initial=visibleEvents.length;p.value='yes';applyFilters();const pets=visibleEvents.length;const petsOk=visibleEvents.every(e=>RaveMap766.practical(e,'pets')===true);a.value='yes';applyFilters();const accessOk=visibleEvents.every(e=>RaveMap766.practical(e,'accessibility')===true);p.value=a.value='all';d.value='long';applyFilters();const long=visibleEvents.length;const longOk=visibleEvents.every(e=>Date.parse(e.end_at)-Date.parse(e.start_at)>=86400000);document.getElementById('resetButton').click();return {initial,pets,petsOk,accessOk,long,longOk,reset:d.value};});
 expect(counts.pets).toBeGreaterThan(0);expect(counts.pets).toBeLessThan(counts.initial);expect(counts.petsOk).toBe(true);expect(counts.accessOk).toBe(true);expect(counts.long).toBeGreaterThan(0);expect(counts.longOk).toBe(true);expect(counts.reset).toBe('all');
});

test('V768 guided user trial is opt-in and report remains local',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1&catalog-enriched=1');
 await expect(page.locator('#rmTestOpen768')).toBeHidden();
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1&catalog-enriched=1&user-test=1');
 await page.locator('#rmWelcomeSkip471').click();
 await page.locator('#rmTestOpen768').click();
 await expect(page.locator('#rmTest768')).toBeVisible();
 await page.locator('#rmTest_map768').selectOption('Réussi');
 await page.locator('#rmTest_filters768').selectOption('Difficile');
 await expect(page.locator('#rmTestProgress768')).toHaveText('2 / 5 parcours essayés');
 await page.locator('#rmTestNote768').fill('Exemple <test>');
 await page.locator('#rmTestGenerate768').click();
 await expect(page.locator('#rmTestReport768')).toHaveValue(/Explorer la carte et toucher une épingle : Réussi/);
 await expect(page.locator('#rmTestReport768')).toHaveValue(/Remarque : Exemple <test>/);
 await page.locator('#rmTestClose768').click();
 await expect(page.locator('#rmTest768')).toBeHidden();
 await page.locator('#rmTestOpen768').click();
 await expect(page.locator('#rmTest_map768')).toHaveValue('Réussi');
 await page.locator('#rmTestReset768').click();
 await expect(page.locator('#rmTestProgress768')).toHaveText('0 / 5 parcours essayés');
 await expect(page.locator('#rmTestResult768')).toBeHidden();
 await expect(page.locator('#rmTestNote768')).toHaveValue('');
});

test('V769 hour buckets partition visible demo events and reset restores results',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1&catalog-enriched=1');
 await page.locator('#rmWelcomeSkip471').click();
 await expect(page.locator('#catalogReview760')).toContainText('96 événements fictifs');
 const outcome=await page.evaluate(()=>{
  const hours=document.getElementById('rmHours767'),duration=document.getElementById('rmDuration767');
  const ids=()=>visibleEvents.map(e=>e.id).sort(),baseline=ids(),parts=[],valid=[];
  const set=(el,value)=>{el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));};
  for(const [period,lo,hi] of [['night',0,6],['morning',6,12],['afternoon',12,18],['evening',18,24]]){
   set(hours,period);parts.push(...ids());
   valid.push(visibleEvents.every(e=>{const h=Number(new Intl.DateTimeFormat('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:e.venues.timezone}).format(new Date(e.start_at)));return h>=lo&&h<hi;}));
  }
  set(hours,'all');set(duration,'long');const long=ids();
  set(hours,'evening');const intersection=ids();const intersectionValid=visibleEvents.every(e=>long.includes(e.id)&&Date.parse(e.end_at)-Date.parse(e.start_at)>=86400000);
  document.getElementById('resetButton').click();
  return {baseline,union:parts.sort(),valid,intersection,intersectionValid,reset:ids(),hour:hours.value,duration:duration.value};
 });
 expect(outcome.baseline.length).toBeGreaterThan(0);
 expect(outcome.valid).toEqual([true,true,true,true]);
 expect(outcome.union).toEqual(outcome.baseline);
 expect(outcome.intersectionValid).toBe(true);
 expect(outcome.hour).toBe('all');expect(outcome.duration).toBe('all');
 expect(outcome.reset).toEqual(outcome.baseline);
});
test('V769 test mode stays gated and report is discarded on reload',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1&user-test=1');
 await expect(page.locator('#rmTestOpen768')).toBeHidden();
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1&catalog-enriched=1&user-test=1');
 const skip=page.locator('#rmWelcomeSkip471');if(await skip.isVisible())await skip.click();
 await expect(page.locator('#rmPreviewVersion769')).toContainText('V76.9');
 await page.locator('#rmTestOpen768').click();
 await page.locator('#rmTest_map768').selectOption('Bloqué');
 await page.locator('#rmTestNote768').fill('Remarque fictive V769');
 await page.locator('#rmTestGenerate768').click();
 await expect(page.locator('#rmTestReport768')).toHaveValue(/Remarque fictive V769/);
 await page.locator('#rmTest_map768').selectOption('Réussi');
 await expect(page.locator('#rmTestResult768')).toBeHidden();
 await expect(page.locator('#rmTestReport768')).toHaveValue('');
 await page.reload();if(await skip.isVisible())await skip.click();
 await page.locator('#rmTestOpen768').click();
 await expect(page.locator('#rmTestProgress768')).toHaveText('0 / 5 parcours essayés');
 await expect(page.locator('#rmTestNote768')).toHaveValue('');
 await expect(page.locator('#rmTestResult768')).toBeHidden();
});

test('V771 normalized provider drafts reach map search list and detail without admitting data',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1');
 const skip=page.locator('#rmWelcomeSkip471');if(await skip.isVisible())await skip.click();
 await expect(page.locator('#catalogReview760')).toContainText('3 brouillons fictifs');
 await expect(page.locator('#catalogReview760')).toContainText('2 en revue');
 expect(await page.evaluate(()=>({count:events.length,mapped:events.filter(e=>coordinates(e)).length,visible:visibleEvents.length}))).toEqual({count:3,mapped:2,visible:3});
 await page.evaluate(()=>map.setView([50.6292,3.0573],10));
 await expect.poll(()=>page.evaluate(()=>Array.from(markerCache.values()).some(x=>x.event.title.includes('Concert acoustique pilote')))).toBe(true);
 await page.evaluate(()=>{document.getElementById('search').value='Concert acoustique pilote Lille';applyFilters();});
 expect(await page.evaluate(()=>visibleEvents.map(e=>e.venues.city))).toEqual(['Lille']);
 await page.evaluate(()=>openEventDetail(visibleEvents[0]));
 await expect(page.locator('#eventDetailBody')).toContainText('Structure OpenAgenda · brouillon non vérifié');
 await expect(page.locator('#eventDetailBody')).toContainText('ABC123');
 await page.locator('#eventDetailClose').click();
 await page.evaluate(()=>{document.getElementById('search').value='Rencontre pilote Seclin';applyFilters();});
 expect(await page.evaluate(()=>({count:visibleEvents.length,mapped:visibleEvents.filter(e=>coordinates(e)).length}))).toEqual({count:1,mapped:0});
 await page.locator('#viewAgenda').click();
 await page.locator('.eventTitleButton').filter({hasText:'Rencontre pilote'}).click();
 await expect(page.locator('#eventDetailBody')).toContainText('Coordonnées non renseignées ou invalides');
 await expect(page.locator('#eventDetailBody')).toContainText('Seclin');
});
test('V771 provider catalogue requires explicit demo opt-in and does not change legacy demo',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1');
 await expect(page.locator('#catalogReview760')).toContainText('90 événements fictifs');
 expect(await page.evaluate(()=>events.every(e=>!e.id.startsWith('fixture-provider-')))).toBe(true);
});

test('V772 enriched provider catalogue shows unknowns and combines practical and duration filters',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1&catalog-provider-enriched=1');
 const skip=page.locator('#rmWelcomeSkip471');if(await skip.isVisible())await skip.click();
 await expect(page.locator('#catalogReview760')).toContainText('12 brouillons fictifs');
 await expect(page.locator('#rmPreviewVersion769')).toContainText('V77.2');
 const result=await page.evaluate(()=>{
  const a=document.getElementById('v34_access'),p=document.getElementById('v34_pets'),d=document.getElementById('rmDuration767');
  const initial=visibleEvents.length,mapped=events.filter(e=>coordinates(e)).length;
  a.value=p.value='yes';applyFilters();const practical=visibleEvents.length,practicalOk=visibleEvents.every(e=>RaveMap766.practical(e,'pets')===true&&RaveMap766.practical(e,'accessibility')===true);
  d.value='long';applyFilters();const long=visibleEvents.length,longOk=visibleEvents.every(e=>Date.parse(e.end_at)-Date.parse(e.start_at)>=86400000);
  document.getElementById('resetButton').click();return {initial,mapped,practical,practicalOk,long,longOk,reset:visibleEvents.length};
 });
 expect(result).toEqual({initial:12,mapped:10,practical:3,practicalOk:true,long:1,longOk:true,reset:12});
 await page.evaluate(()=>{document.getElementById('search').value='Visite patrimoine pilote Seclin';applyFilters();openEventDetail(visibleEvents[0]);});
 await expect(page.locator('#eventDetailBody')).toContainText('Coordonnées non renseignées ou invalides');
 await expect(page.locator('#eventDetailBody')).toContainText('Tarif (simulation)');
 await expect(page.locator('#eventDetailBody')).toContainText('à confirmer');
});

test('V773 geographical search keeps missing map points and supports locality codes and regions',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1&catalog-provider-enriched=1&catalog-provider-geo=1');
 const skip=page.locator('#rmWelcomeSkip471');if(await skip.isVisible())await skip.click();
 await expect(page.locator('#rmPreviewVersion769')).toContainText('V77.3');
 const outcome=await page.evaluate(()=>{
  const q=document.getElementById('search');
  const search=value=>{q.value=value;applyFilters();return visibleEvents.map(e=>e.venues.city).sort();};
  const code=search('59113'),mixed=search('peinture 59'),region=search('Île-de-France'),unknown=search('75000');
  q.value='';applyFilters();return {code,mixed,region,unknown,mapped:events.filter(e=>coordinates(e)).length};
 });
 expect(outcome).toEqual({code:['Seclin','Seclin','Seclin'],mixed:['Lille'],region:['Paris'],unknown:[],mapped:10});
 const places=await page.evaluate(()=>findPlaces('62',new AbortController().signal));
 expect(places.map(x=>x.name)).toEqual(['Arras']);
 await page.evaluate(async()=>{const p=await findPlaces('59113',new AbortController().signal);await choosePlace(p[0]);});
 expect(await page.evaluate(()=>visibleEvents.map(e=>e.venues.city))).toEqual(['Seclin','Seclin','Seclin']);
 await page.evaluate(()=>openEventDetail(visibleEvents.find(e=>!coordinates(e))));
 await expect(page.locator('#eventDetailBody')).toContainText('59113');
 await expect(page.locator('#eventDetailBody')).toContainText('Hauts-de-France');
 await expect(page.locator('#eventDetailBody')).toContainText('Coordonnées non renseignées ou invalides');
});

test('V774 recurring catalogue groups list and lets detail select an exact occurrence',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1&catalog-provider-enriched=1&catalog-provider-series=1');
 const skip=page.locator('#rmWelcomeSkip471');if(await skip.isVisible())await skip.click();
 await expect(page.locator('#rmPreviewVersion769')).toContainText('V77.4');
 expect(await page.evaluate(()=>({count:events.length,mapped:events.filter(e=>coordinates(e)).length,groups:groupSeries408(visibleEvents).length}))).toEqual({count:18,mapped:14,groups:12});
 await page.evaluate(()=>{document.getElementById('search').value='Concert acoustique pilote Lille';applyFilters();showView('agenda');});
 await expect(page.locator('.eventTitleButton').filter({hasText:'Concert acoustique pilote'})).toHaveCount(1);
 await page.locator('.eventTitleButton').filter({hasText:'Concert acoustique pilote'}).click();
 const sessions=page.locator('#rmSessions774 button');
 await expect(sessions).toHaveCount(3);
 const chosen=await sessions.nth(1).getAttribute('data-session-id');
 await sessions.nth(1).click();
 await expect(page.locator('#rmSessions774 button[aria-pressed="true"]')).toHaveAttribute('data-session-id',chosen);
 await expect(page.locator('#eventDetailBody')).toContainText('ABD101');
 await page.locator('#eventDetailClose').click();
 await page.evaluate(()=>{document.getElementById('rmHours767').value='evening';applyFilters();});
 expect(await page.evaluate(()=>visibleEvents.map(e=>e.sourceIdentity.timingId))).toEqual(['ABD102']);
 await page.locator('.eventTitleButton').filter({hasText:'Concert acoustique pilote'}).click();
 await expect(page.locator('#rmSessions774')).toHaveCount(0);
 await expect(page.locator('#eventDetailBody')).toContainText('ABD102');
});

test('V775 simulated updates keep exact favorites while removing inactive sessions from discovery',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1&catalog-provider-enriched=1&catalog-provider-series=1&catalog-provider-changes=1');
 const skip=page.locator('#rmWelcomeSkip471');if(await skip.isVisible())await skip.click();
 await expect(page.locator('#rmPreviewVersion769')).toContainText('V77.5');
 await expect.poll(()=>page.evaluate(()=>authKnown)).toBe(true);
 const tids=['ABD101','ABD103','ABD102','ABD105'];
 const ids=await page.evaluate(tids=>tids.map(t=>events.find(e=>e.sourceIdentity.timingId===t).id),tids);
 for(const id of ids){
  await page.evaluate(id=>openEventDetail(events.find(e=>e.id===id)),id);
  await page.locator('#eventDetail [data-favorite-id="'+id+'"]').click();
  await expect(page.locator('#eventDetail [data-favorite-id="'+id+'"]')).toHaveAttribute('aria-pressed','true');
  await page.locator('#eventDetailClose').click();
 }
 await page.locator('#rmApplyChanges775').click();
 await expect(page.locator('#catalogReview760')).toContainText('4 mises à jour simulées');
 expect(await page.evaluate(ids=>({total:events.length,visible:visibleEvents.length,retained:ids.every(id=>favoriteIds.has(id)),inactiveVisible:visibleEvents.filter(RaveMap775.inactive).length}),ids)).toEqual({total:18,visible:16,retained:true,inactiveVisible:0});
 await page.locator('#navFavorites').click();
 await expect(page.locator('#favoritesList .rmChange775')).toHaveCount(4);
 await expect(page.locator('#favoritesList')).toContainText('Séance annulée');
 await expect(page.locator('#favoritesList')).toContainText('nouvelle date inconnue');
 await page.evaluate(id=>openEventDetail(events.find(e=>e.id===id)),ids[0]);
 await expect(page.locator('#eventDetailBody')).toContainText('Ancien début (simulation)');
 await expect(page.locator('#eventDetailBody')).toContainText('Séance annulée');
 await expect(page.locator('#eventDetailBody').getByRole('button',{name:'Voir sur la carte'})).toHaveCount(0);
 await page.locator('#eventDetailClose').click();
 await page.evaluate(id=>openEventDetail(events.find(e=>e.id===id)),ids[2]);
 await expect(page.locator('#eventDetailBody')).toContainText('Séance reportée à une nouvelle date');
 await expect(page.locator('#eventDetail [data-favorite-id="'+ids[2]+'"]')).toHaveAttribute('aria-pressed','true');
});

test('V776 local favorite alerts can be acknowledged without removing history or favorites',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1&catalog-provider-enriched=1&catalog-provider-series=1&catalog-provider-changes=1&catalog-provider-alerts=1');
 const skip=page.locator('#rmWelcomeSkip471');if(await skip.isVisible())await skip.click();
 await expect(page.locator('#rmPreviewVersion769')).toContainText('V77.6');
 await expect.poll(()=>page.evaluate(()=>authKnown)).toBe(true);
 const ids=await page.evaluate(()=>events.filter(e=>['ABD101','ABD102'].includes(e.sourceIdentity.timingId)).map(e=>e.id));
 for(const id of ids){await page.evaluate(id=>openEventDetail(events.find(e=>e.id===id)),id);await page.locator('#eventDetail [data-favorite-id="'+id+'"]').click();await page.locator('#eventDetailClose').click();}
 await page.locator('#rmApplyChanges775').click();
 await expect(page.locator('#rmHistoryOpen776')).toContainText('2 nouvelle(s) alerte(s)');
 await page.locator('#navFavorites').click();
 await expect(page.locator('#favoritesList .rmUnread776')).toHaveCount(2);
 await page.locator('#rmFavoriteHistory776').click();
 await expect(page.locator('#rmHistoryRows776 section')).toHaveCount(2);
 await page.locator('#rmHistoryRows776').getByRole('button',{name:'Marquer comme lu',exact:true}).first().click();
 await expect(page.locator('#rmFavoriteAlertCount776')).toContainText('1 changement(s) non lu(s)');
 await page.locator('#rmHistoryReadAll776').click();
 await expect(page.locator('#rmFavoriteAlertCount776')).toContainText('Aucun nouveau changement');
 await page.locator('#rmHistoryOnlyFavorites776').uncheck();
 await expect(page.locator('#rmHistoryRows776 section')).toHaveCount(4);
 await expect(page.locator('#rmHistoryRows776')).toContainText('Aucune nouvelle date confirmée');
 await page.locator('#rmHistoryClose776').click();
 await expect(page.locator('#favoritesList .rmUnread776')).toHaveCount(0);
 expect(await page.evaluate(ids=>ids.every(id=>favoriteIds.has(id)),ids)).toBe(true);
});

test('V777 mobile history filters and touch controls keep acknowledgement scoped to displayed alerts',async({page,baseURL})=>{
 await page.setViewportSize({width:375,height:667});
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1&catalog-provider-enriched=1&catalog-provider-series=1&catalog-provider-changes=1&catalog-provider-alerts=1&catalog-provider-mobile=1');
 const skip=page.locator('#rmWelcomeSkip471');if(await skip.isVisible())await skip.click();
 await expect(page.locator('#rmPreviewVersion769')).toContainText('V77.7');
 await expect.poll(()=>page.evaluate(()=>authKnown)).toBe(true);
 const ids=await page.evaluate(()=>events.filter(e=>['ABD101','ABD102'].includes(e.sourceIdentity.timingId)).map(e=>e.id));
 for(const id of ids){await page.evaluate(id=>openEventDetail(events.find(e=>e.id===id)),id);await page.locator('#eventDetail [data-favorite-id="'+id+'"]').click();await page.locator('#eventDetailClose').click();}
 await page.locator('#rmApplyChanges775').click();
 await page.locator('#rmHistoryOpen776').click();
 await expect(page.locator('#rmHistoryRows776 section')).toHaveCount(4);
 await expect(page.locator('#rmHistoryCount776')).toContainText('2 non lu(s)');
 const dimensions=await page.locator('#rmHistory776').evaluate(d=>({w:d.getBoundingClientRect().width,h:d.getBoundingClientRect().height,viewportW:innerWidth,viewportH:innerHeight,close:d.querySelector('#rmHistoryClose776').getBoundingClientRect().height,scroll:d.querySelector('#rmHistoryRows776').scrollHeight,client:d.querySelector('#rmHistoryRows776').clientHeight}));
 expect(dimensions.w).toBeLessThanOrEqual(dimensions.viewportW+1);
 expect(dimensions.h).toBeLessThanOrEqual(dimensions.viewportH+1);
 expect(dimensions.close).toBeGreaterThanOrEqual(44);
 expect(dimensions.scroll).toBeGreaterThan(dimensions.client);
 await page.locator('#rmHistoryOnlyUnread777').check();
 await expect(page.locator('#rmHistoryRows776 section')).toHaveCount(2);
 await page.locator('#rmHistoryKind777').selectOption('cancelled');
 await expect(page.locator('#rmHistoryRows776 section')).toHaveCount(1);
 await page.locator('#rmHistoryReadAll776').click();
 await expect(page.locator('#rmHistoryRows776 section')).toHaveCount(0);
 await expect(page.locator('#rmHistoryReadAll776')).toBeDisabled();
 await page.locator('#rmHistoryKind777').selectOption('all');
 await expect(page.locator('#rmHistoryRows776 section')).toHaveCount(1);
 await page.locator('#rmHistoryOnlyUnread777').uncheck();
 await expect(page.locator('#rmHistoryRows776 section')).toHaveCount(4);
 await page.locator('#rmHistoryClose776').click();
 await expect(page.locator('#rmHistoryOpen776')).toBeFocused();
 expect(await page.evaluate(ids=>ids.every(id=>favoriteIds.has(id)),ids)).toBe(true);
});

test('V778 opt-in synthetic user trial has seven tasks and private self-reported summary',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 const path='/demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1&catalog-provider-enriched=1&catalog-provider-series=1&catalog-provider-changes=1&catalog-provider-alerts=1&catalog-provider-mobile=1';
 await page.goto(path);
 await expect(page.locator('#rmTestOpen768')).toBeHidden();
 await page.goto(path+'&user-test=1');
 const skip=page.locator('#rmWelcomeSkip471');if(await skip.isVisible())await skip.click();
 await expect(page.locator('#rmPreviewVersion769')).toContainText('V77.8');
 await page.locator('#rmTestOpen768').click();
 await expect(page.locator('#rmTest768 select[data-trial-id]')).toHaveCount(7);
 await expect(page.locator('#rmTestProgress768')).toHaveText('0 / 7 parcours essayés');
 await expect(page.locator('#rmTestNote768')).toBeHidden();
 await page.locator('#rmTrial778_geo').selectOption('Réussi');
 await page.locator('#rmTrial778_sessions').selectOption('Difficile');
 await page.locator('#rmTestClose768').click();
 await expect(page.locator('#rmTestOpen768')).toBeFocused();
 await page.locator('#rmTestOpen768').click();
 await expect(page.locator('#rmTestProgress768')).toHaveText('2 / 7 parcours essayés');
 await page.locator('#rmTestGenerate768').click();
 await expect(page.locator('#rmTestReport768')).toHaveValue(/V77\.8.*[\s\S]*2 \/ 7 parcours essayés/);
 await page.locator('#rmTrial778_history').selectOption('Bloqué');
 await expect(page.locator('#rmTestResult768')).toBeHidden();
 await page.locator('#rmTestReset768').click();
 await expect(page.locator('#rmTestProgress768')).toHaveText('0 / 7 parcours essayés');
 await page.locator('#rmTrial778_map').selectOption('Réussi');
 await page.reload();if(await skip.isVisible())await skip.click();
 await page.locator('#rmTestOpen768').click();
 await expect(page.locator('#rmTestProgress768')).toHaveText('0 / 7 parcours essayés');
});

test('V776 alert mode initializes without uncaught startup errors',async({page,baseURL})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1&catalog-provider-enriched=1&catalog-provider-series=1&catalog-provider-changes=1&catalog-provider-alerts=1');
 await expect(page.locator('#rmPreviewVersion769')).toContainText('V77.6');
 await expect(page.locator('#rmHistoryOpen776')).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>authKnown)).toBe(true);
 expect(errors).toEqual([]);
});

test('V779 integrated acceptance: from geographical search to saved changed occurrence and private trial report',async({page,baseURL})=>{
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const url='/demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1&catalog-provider-enriched=1&catalog-provider-series=1&catalog-provider-changes=1&catalog-provider-alerts=1&catalog-provider-mobile=1&user-test=1';
 await page.goto(url);
 const skip=page.locator('#rmWelcomeSkip471');if(await skip.isVisible())await skip.click();
 await expect(page.locator('#rmPreviewVersion769')).toContainText('V77.8');
 await expect.poll(()=>page.evaluate(()=>authKnown)).toBe(true);
 await page.evaluate(()=>{document.getElementById('search').value='peinture 59';applyFilters();});
 expect(await page.evaluate(()=>visibleEvents.map(e=>e.venues.city))).toEqual(['Lille']);
 await page.evaluate(()=>{document.getElementById('search').value='Concert acoustique pilote Lille';applyFilters();showView('agenda');});
 await page.locator('.eventTitleButton').filter({hasText:'Concert acoustique pilote'}).click();
 const buttons=page.locator('#rmSessions774 button');
 await expect(buttons).toHaveCount(3);
 const cancelledId=await buttons.nth(1).getAttribute('data-session-id');
 await buttons.nth(1).click();
 await expect(page.locator('#eventDetailBody')).toContainText('ABD101');
 await page.locator('#eventDetail [data-favorite-id="'+cancelledId+'"]').click();
 await page.locator('#eventDetailClose').click();
 await page.locator('#rmApplyChanges775').click();
 expect(await page.evaluate(id=>({saved:favoriteIds.has(id),visible:visibleEvents.some(e=>e.id===id),retained:events.some(e=>e.id===id&&RaveMap775.inactive(e))}),cancelledId)).toEqual({saved:true,visible:false,retained:true});
 await page.locator('#navFavorites').click();
 await expect(page.locator('#favoritesList')).toContainText('Séance annulée');
 await page.locator('#rmFavoriteHistory776').click();
 await page.locator('#rmHistoryOnlyUnread777').check();
 await expect(page.locator('#rmHistoryRows776 section')).toHaveCount(1);
 await page.locator('#rmHistoryReadAll776').click();
 await expect(page.locator('#rmHistoryRows776 section')).toHaveCount(0);
 await page.locator('#rmHistoryClose776').click();
 await page.locator('#rmTestOpen768').click();
 await expect(page.locator('#rmTestProgress768')).toHaveText('0 / 7 parcours essayés');
 await page.locator('#rmTrial778_changes').selectOption('Réussi');
 await page.locator('#rmTestGenerate768').click();
 await expect(page.locator('#rmTestReport768')).toHaveValue(/1 \/ 7 parcours essayés/);
 await page.locator('#rmTestClose768').click();
 expect(await page.evaluate(id=>favoriteIds.has(id),cancelledId)).toBe(true);
 expect(errors).toEqual([]);
});
