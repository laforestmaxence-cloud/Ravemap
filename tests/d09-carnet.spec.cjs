const {test,expect}=require('@playwright/test');
const {readFile}=require('node:fs/promises');

test('le carnet fictif retrouve sa balade déclarée et conserve le carnet voisin privé',async({page,baseURL})=>{
 const origin=new URL(baseURL).origin;
 await page.route(url=>url.origin!==origin,route=>route.abort());
 await page.goto('/demo-v475.html');
 await page.locator('#rmWelcomeSkip471').click();
 await page.getByRole('button',{name:'Compte fictif',exact:true}).click();
 await page.waitForFunction(()=>accountReady&&accountUser?.id==='demo-user');
 if(await page.locator('#rmWelcome471').isVisible())await page.locator('#rmWelcomeSkip471').click();
 await page.locator('#navAgenda').click();
 await page.getByRole('button',{name:'Ouvrir mon carnet',exact:true}).click();
 const journal=page.locator('#exploreBody');
 await expect(journal.getByRole('heading',{name:'Mon année avec Today — carnet privé'})).toBeVisible();
 const year=await page.evaluate(()=>new Date(Date.now()-4*3600000).getUTCFullYear());
 await journal.getByLabel('Année du carnet (UTC)').selectOption(String(year));
 await expect(journal.getByText('1 sortie(s) déclarée(s) avec une date de fin documentée.',{exact:false})).toBeVisible();
 await expect(journal.getByRole('progressbar',{name:'Défi des 30 expériences déclarées'})).toHaveJSProperty('value',1);
 await journal.getByText('Ma carte de vie · privée',{exact:true}).click();
 await expect(journal.getByRole('img',{name:'Lieux de mes sorties déclarées, toutes années confondues'}).locator('circle')).toHaveCount(1);
 await journal.getByText('B Prestige',{exact:true}).click();
 await expect(journal.getByText('Les déclarations du carnet donnent 0 point Prestige.')).toBeVisible();
 await expect(journal.getByText('[TEST] Atelier du voisin',{exact:false})).toHaveCount(0);
 expect(await page.evaluate(async()=>(await db.from('ravemap_exploration_log').select('event_id').eq('user_id','demo-peer')).data)).toEqual([]);
});

test('partage volontaire du bilan annuel, annulation et fermeture pendant le partage', async ({page,baseURL})=>{
 const origin=new URL(baseURL).origin;
 await page.route(url=>url.origin!==origin,route=>route.abort());
 await page.addInitScript(()=>{
   window.sharedRecaps=[];
   Object.defineProperty(navigator,'share',{value:data=>{
     window.sharedRecaps.push(data);
     return new Promise((resolve,reject)=>{window.finishShare=result=>{
       if(result==='ok') resolve();
       else reject(new DOMException('Fixture',result));
     };});
   }});
 });
 await page.goto('/demo-v475.html');
 await page.locator('#rmWelcomeSkip471').click();
 await page.getByRole('button',{name:'Compte fictif',exact:true}).click();
 await page.waitForFunction(()=>accountReady&&accountUser?.id==='demo-user');
 if(await page.locator('#rmWelcome471').isVisible())await page.locator('#rmWelcomeSkip471').click();
 await page.locator('#navAgenda').click();
 await page.getByRole('button',{name:'Ouvrir mon carnet',exact:true}).click();
 const journal=page.locator('#exploreBody');
 const button=journal.getByRole('button',{name:'Partager uniquement le nombre de sorties de cette année'});
 await expect(button).toBeVisible();
 const year=await page.evaluate(()=>new Date(Date.now()-4*3600000).getUTCFullYear());
 await journal.getByLabel('Année du carnet (UTC)').selectOption(String(year));
 expect(await page.evaluate(()=>window.sharedRecaps)).toEqual([]);
 await button.click();
 await expect(button).toBeDisabled();
 await button.evaluate(el=>el.click());
 expect(await page.evaluate(()=>window.sharedRecaps)).toEqual([{text:`Mon année avec Today · ${year} (UTC) · 1 sortie(s) déclarée(s) avec une date de fin documentée.`}]);
 await page.evaluate(()=>window.finishShare('ok'));
 await expect(button).toBeEnabled();
 await button.click();
 await page.evaluate(()=>window.finishShare('AbortError'));
 await expect(button).toBeEnabled();
 await expect(journal.getByText('Partage indisponible.')).toHaveCount(0);
 await button.click();
 await page.evaluate(async()=>{await db.auth.signOut();});
 await page.waitForFunction(()=>!accountUser && authKnown);
 await page.evaluate(()=>window.finishShare('NotAllowedError'));
 await expect(journal.getByText('Partage indisponible.')).toHaveCount(0);
 await expect(button).toHaveCount(0);
});

test('les déclarations incomplètes préservent les souvenirs datés et les lieux documentés', async ({page,baseURL})=>{
 const origin=new URL(baseURL).origin;
 await page.route(url=>url.origin!==origin,route=>route.abort());
 await page.goto('/demo-v475.html');
 await page.locator('#rmWelcomeSkip471').click();
 await page.getByRole('button',{name:'Compte fictif',exact:true}).click();
 await page.waitForFunction(()=>accountReady&&accountUser?.id==='demo-user');
 const year=await page.evaluate(async()=>{
   const date=hours=>new Date(Date.now()-hours*3600000).toISOString();
   for(const [id,changes] of [
     ['demo-0',{title:'Souvenir sans coordonnées',start_at:date(6),end_at:date(4),venues:null}],
     ['demo-1',{title:'Souvenir sans date',start_at:date(6),end_at:null}],
   ]){
     const changed=await db.from('events').update(changes).eq('id',id);
     if(changed.error)throw Error(changed.error.message);
     const added=await db.from('ravemap_exploration_log').insert({user_id:'demo-user',event_id:id,created_at:date(2)});
     if(added.error)throw Error(added.error.message);
   }
   return new Date(date(4)).getUTCFullYear();
 });
 if(await page.locator('#rmWelcome471').isVisible())await page.locator('#rmWelcomeSkip471').click();
 await page.locator('#navAgenda').click();
 await page.getByRole('button',{name:'Ouvrir mon carnet',exact:true}).click();
 const journal=page.locator('#exploreBody');
 await journal.getByLabel('Année du carnet (UTC)').selectOption(String(year));
 await expect(journal.getByText(/Au moins 2 sortie\(s\) déclarée\(s\) avec une date de fin documentée/)).toBeVisible();
 await expect(journal.getByRole('progressbar',{name:'Défi des 30 expériences déclarées'})).toHaveJSProperty('value',2);
 await expect(journal.getByText(/Souvenir sans coordonnées · participation déclarée/)).toBeVisible();
 await expect(journal.getByText(/Souvenir sans date · participation déclarée/)).toHaveCount(0);
 await page.evaluate(()=>{
   const create=URL.createObjectURL;
   URL.createObjectURL=function(){
     URL.createObjectURL=create;
     throw Error('fixture');
   };
 });
 const exportButton=journal.getByRole('button',{name:'Exporter mes souvenirs de cette année'});
 await exportButton.click();
 await expect(journal.getByRole('status').filter({hasText:'Export indisponible'})).toBeVisible();
 const [download]=await Promise.all([
   page.waitForEvent('download'),
   journal.getByRole('button',{name:'Exporter mes souvenirs de cette année'}).click(),
 ]);
 await expect(journal.getByText('Export indisponible. Tu peux réessayer.')).toHaveCount(0);
 expect(download.suggestedFilename()).toBe(`today-souvenirs-${year}.json`);
 const exported=JSON.parse(await readFile(await download.path(),'utf8'));
 expect(exported).toEqual({anneeUTC:year,partiel:true,souvenirs:expect.any(Array)});
 expect(exported.souvenirs).toHaveLength(2);
 for(const souvenir of exported.souvenirs){
   expect(souvenir).toEqual({dateFinUTC:expect.any(String),titre:expect.any(String),participation:'déclarée'});
   expect(new Date(souvenir.dateFinUTC).getUTCFullYear()).toBe(year);
 }
 expect(exported.souvenirs.map(souvenir=>souvenir.titre)).toContain('Souvenir sans coordonnées');
 await journal.getByText('Ma carte de vie · privée',{exact:true}).click();
 await expect(journal.getByRole('img',{name:'Lieux de mes sorties déclarées, toutes années confondues'}).locator('circle')).toHaveCount(1);
});

test('deux exports successifs suivent le changement d’année du carnet', async ({page,baseURL})=>{
 const origin=new URL(baseURL).origin;
 await page.route(url=>url.origin!==origin,route=>route.abort());
 await page.goto('/demo-v475.html');
 await page.locator('#rmWelcomeSkip471').click();
 await page.getByRole('button',{name:'Compte fictif',exact:true}).click();
 await page.waitForFunction(()=>accountReady&&accountUser?.id==='demo-user');
 const {year,olderEnd}=await page.evaluate(async()=>{
   const year=new Date(Date.now()-4*3600000).getUTCFullYear();
   const olderEnd=new Date(Date.UTC(year-1,11,31,23,59)).toISOString();
   const edit=await db.from('events').update({title:'Dernière sortie de décembre',
     start_at:new Date(Date.UTC(year-1,11,31,20)).toISOString(),end_at:olderEnd}).eq('id','demo-0');
   if(edit.error)throw Error(edit.error.message);
   const declaration=await db.from('ravemap_exploration_log').insert({user_id:'demo-user',event_id:'demo-0',created_at:new Date().toISOString()});
   if(declaration.error)throw Error(declaration.error.message);
   return {year,olderEnd};
 });
 if(await page.locator('#rmWelcome471').isVisible())await page.locator('#rmWelcomeSkip471').click();
 await page.locator('#navAgenda').click();
 await page.getByRole('button',{name:'Ouvrir mon carnet',exact:true}).click();
 const journal=page.locator('#exploreBody');
 for(const [selected,title] of [[year,'[TEST] Balade passée'],[year-1,'Dernière sortie de décembre']]){
   await journal.getByLabel('Année du carnet (UTC)').selectOption(String(selected));
   const [file]=await Promise.all([page.waitForEvent('download'),
     journal.getByRole('button',{name:'Exporter mes souvenirs de cette année'}).click()]);
   expect(file.suggestedFilename()).toBe(`today-souvenirs-${selected}.json`);
   const data=JSON.parse(await readFile(await file.path(),'utf8'));
   expect(data).toEqual({anneeUTC:selected,partiel:false,souvenirs:[
     {titre:title,participation:'déclarée',dateFinUTC:selected===year?expect.any(String):olderEnd},
   ]});
   expect(new Date(data.souvenirs[0].dateFinUTC).getUTCFullYear()).toBe(selected);
 }
});

test('le bouton conservé du carnet ne crée plus de fichier après la déconnexion', async ({page,baseURL})=>{
 const origin=new URL(baseURL).origin;
 await page.route(url=>url.origin!==origin,route=>route.abort());
 await page.goto('/demo-v475.html');
 await page.locator('#rmWelcomeSkip471').click();
 await page.getByRole('button',{name:'Compte fictif',exact:true}).click();
 await page.waitForFunction(()=>accountReady&&accountUser?.id==='demo-user');
 if(await page.locator('#rmWelcome471').isVisible())await page.locator('#rmWelcomeSkip471').click();
 await page.locator('#navAgenda').click();
 await page.getByRole('button',{name:'Ouvrir mon carnet',exact:true}).click();
 const button=page.getByRole('button',{name:'Exporter mes souvenirs de cette année'});
 await expect(button).toBeVisible();
 const previous=await button.elementHandle();
 await page.evaluate(async()=>{await db.auth.signOut();});
 await page.waitForFunction(()=>!accountUser&&authKnown);
 await expect(button).toHaveCount(0);
 const result=await previous.evaluate(element=>{
   const create=URL.createObjectURL;
   let created=0;
   URL.createObjectURL=function(file){created++;return create.call(URL,file);};
   try{
     element.click();
     return {created,connected:element.isConnected};
   }finally{URL.createObjectURL=create;}
 });
 expect(result).toEqual({created:0,connected:false});
 await previous.dispose();
});
