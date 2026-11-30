import {test, expect} from '@playwright/test';
const sizes=[{name:'iPhone SE',width:375,height:667},{name:'iPhone XR',width:414,height:896},{name:'iPhone 13',width:390,height:844}];
for(const size of sizes) for(const theme of ['light','dark','sunset']){
 test(size.name+' / '+theme,async({browser},info)=>{
  test.setTimeout(120000);
  const context=await browser.newContext({viewport:{width:size.width,height:size.height},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  const page=await context.newPage(),errors=[],blocked=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  await context.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin==='http://127.0.0.1:8765')return r.continue();blocked.push(u.origin);return r.abort();});
  const step=async(name,fn)=>{await test.step(name,async()=>{await fn();await page.screenshot({path:info.outputPath(name+'.png'),fullPage:true,animations:'disabled'});const overflow=await page.evaluate(()=>({page:document.documentElement.scrollWidth>innerWidth+2,dialogs:[...document.querySelectorAll('dialog[open]')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.id)}));expect.soft(overflow.page,name+' horizontal overflow').toBe(false);expect.soft(overflow.dialogs,name+' dialog overflow').toEqual([]);});};
  try{
   await page.goto('http://127.0.0.1:8765/demo-v475.html');
   await expect(page.locator('#rmWelcome471')).toBeVisible();
   await page.locator('#rmWelcomeSkip471').click();
   await page.locator('#navProfile').click();
   await page.locator('[data-rm-theme-choice="'+theme+'"]').click();
   await expect(page.locator('html')).toHaveAttribute('data-rm-theme',theme);
   await expect(page.locator('#map .leaflet-tile-pane')).toHaveAttribute('data-rm-map-theme',theme);
   expect(await page.evaluate(()=>{const s=rmTileLayers470.get(map);return {url:s.layer._url,filter:map.getPane('tilePane').style.filter,markerFilter:getComputedStyle(map.getPane('markerPane')).filter,attribution:map.attributionControl.getContainer().textContent};})).toMatchObject({url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',filter:theme==='light'?'none':expect.not.stringMatching(/^none$/),markerFilter:'none',attribution:expect.stringContaining('OpenStreetMap')});
   await page.evaluate(()=>{window.__auditTileLayer=rmTileLayers470.get(map).layer;rmMapTheme470(map,'dark');rmMapTheme470(map,'sunset');});
   expect(await page.evaluate(()=>rmTileLayers470.get(map).layer===window.__auditTileLayer)).toBe(true);
   await page.evaluate(t=>rmMapTheme470(map,t),theme);
   await page.locator('#accountClose').click();
   await step('map',async()=>{await expect(page.locator('#map .leaflet-marker-icon').first()).toBeVisible();await page.locator('#filterButton').click();await expect(page.locator('#filterPanel')).toBeVisible();await page.locator('#closeFilters').click();});
   await step('festivals',async()=>{await page.locator('#quickCats button').filter({hasText:'Festivals'}).click();await expect.poll(()=>page.evaluate(()=>visibleEvents.map(e=>e.title))).not.toContain('[TEST] Festival de Noël');await expect.poll(()=>page.evaluate(()=>visibleEvents.length)).toBeGreaterThan(0);});
   await step('detail',async()=>{await page.evaluate(()=>openEventDetail(visibleEvents[0]));await expect(page.locator('#eventDetail')).toBeVisible();});
   await page.locator('#eventDetail').evaluate(e=>e.close());
   await step('discover',async()=>{await page.locator('#navAgenda').click();await expect(page.locator('#agendaSection')).toBeVisible();});
   await step('desires',async()=>{await page.locator('.rmDesires445 summary').click();await expect(page.locator('.rmDesirePanel463')).toBeVisible();});
   await step('favorites',async()=>{await page.evaluate(()=>toggleFavorite(visibleEvents[0]));await page.locator('#navFavorites').click();await expect(page.locator('#favoritesList .rmSaved446').first()).toBeVisible();});
   await page.locator('#demoLogin475').click();
   if(await page.locator('#rmWelcome471').isVisible())await page.locator('#rmWelcomeSkip471').click();
   await expect.poll(()=>page.evaluate(()=>accountReady)).toBe(true);
   if(await page.locator('#rmWelcome471').isVisible())await page.locator('#rmWelcomeSkip471').click();
   await step('profile',async()=>{await page.locator('#navProfile').click();await expect(page.locator('#rmName446')).toContainText('Explorateur test');});
   await step('portrait',async()=>{await page.locator('#accountJourney').click();await expect(page.locator('#journeySheet')).toBeVisible();await page.screenshot({path:info.outputPath('portrait-open.png'),fullPage:true,animations:'disabled'});for(let i=0;i<8;i++){await page.locator('.journeyChoice').first().click();await page.locator('#journeyNext').click();}await page.locator('#journeyNext').click();await expect(page.locator('#journeySheet')).not.toBeVisible();});
   await step('journal',async()=>{await page.evaluate(()=>openExplore());await expect(page.locator('#exploreBody .exploreBadge')).toHaveCount(10);});
   await page.locator('#exploreClose').click();
   await step('community',async()=>{await page.evaluate(()=>openSocial());await expect(page.locator('#socialMatches .rmMatch467')).toHaveCount(1);});
   await step('groups',async()=>{await page.locator('#socialGroups').click();await expect(page.locator('#groupsList .rmGroup467')).toHaveCount(1);});
   await page.locator('#groupsClose').click();
   await step('proposal',async()=>{await page.locator('#navAdd').click();await page.getByRole('button',{name:'Créer une nouvelle sortie'}).click();await expect(page.locator('#proposalCategories button')).toHaveCount(16);});
   
  }finally{expect.soft(errors,'JavaScript errors').toEqual([]);expect.soft(blocked.filter(x=>x.includes('supabase')),'Supabase requests').toEqual([]);await info.attach('network-and-errors',{body:JSON.stringify({blocked,errors},null,2),contentType:'application/json'});await context.close();}
 });
}
