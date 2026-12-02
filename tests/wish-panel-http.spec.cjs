const {test,expect}=require('@playwright/test');
test('une réponse perdue après écriture laisse une seule demande privée',async({page})=>{
  const {startWishDemo}=await import('../automation/wish-demo.mjs');
  const demo=await startWishDemo();
  try {
    await page.goto(demo.origin);
    await page.getByLabel('Rechercher une commune par nom ou code INSEE').fill('69123');
    await page.getByLabel('Commune de la demande').selectOption('FR-69123');
    await page.getByLabel('Nom de l’activité souhaitée').fill('Vannerie');
    await page.getByLabel('Type d’activité').selectOption('art');
    await page.getByLabel('J’accepte').check();
    await page.route('**/private/wishes',async route=>{
      const response=await route.fetch();
      expect(response.status()).toBe(200);
      await route.abort('failed');
    },{times:1});
    const save=page.getByRole('button',{name:'Enregistrer mon envie'});
    await save.click();
    await expect(page.getByRole('button',{name:'Actualiser mes demandes'})).toBeVisible();
    await save.click();
    await expect(page.getByRole('heading',{name:'Vannerie'})).toHaveCount(1);
    await page.getByRole('button',{name:'Voter pour cette demande'}).click();
    await expect(page.getByText('Vote enregistré',{exact:true})).toBeVisible();
  } finally {await demo.close();}
});

test('le compte fictif retrouve sa demande après expiration et refuse un renouvellement trop tardif',async({page})=>{
  const {startWishDemo}=await import('../automation/wish-demo.mjs');
  let clock=Date.now();
  const demo=await startWishDemo({now:()=>clock});
  try {
    await page.goto(demo.origin);
    await page.getByLabel('Rechercher une commune par nom ou code INSEE').fill('69123');
    await page.getByLabel('Commune de la demande').selectOption('FR-69123');
    await page.getByLabel('Nom de l’activité souhaitée').fill('Vannerie');
    await page.getByLabel('Type d’activité').selectOption('art');
    await page.getByLabel('J’accepte').check();
    await page.getByRole('button',{name:'Enregistrer mon envie'}).click();
    await expect(page.getByText('Envie enregistrée',{exact:true})).toBeVisible();
    clock+=300001;
    const renewed=page.waitForResponse(r=>r.url()===demo.origin+'/demo-renew');
    await page.getByRole('button',{name:'Voter pour cette demande'}).click();
    expect((await renewed).status()).toBe(200);
    await expect(page.getByText('Vote enregistré',{exact:true})).toBeVisible();
    expect(await page.evaluate(()=>[localStorage.length,sessionStorage.length,document.cookie])).toEqual([0,0,'']);
    clock+=1800000;
    const denied=page.waitForResponse(r=>r.url()===demo.origin+'/demo-renew');
    await page.getByRole('button',{name:'Confirmer mon intérêt'}).click();
    expect((await denied).status()).toBe(401);
    await expect(page.getByText('Intérêt confirmé',{exact:true})).toHaveCount(0);
  } finally {await demo.close();}
});

test('fermer la session invalide les deux jetons de la démo',async({page})=>{
  const {startWishDemo}=await import('../automation/wish-demo.mjs');
  const demo=await startWishDemo();
  try{
    const issued=page.waitForResponse(r=>r.url()===demo.origin+'/demo-session');
    await page.goto(demo.origin);
    const credentials=await (await issued).json();
    await page.getByRole('button',{name:'Fermer la session fictive'}).click();
    await expect(page.getByText('Session fictive fermée.')).toBeVisible();
    const statuses=await page.evaluate(async({refresh,token})=>{
      const post=(path,bearer)=>fetch(path,{method:'POST',headers:{authorization:'Bearer '+bearer,'content-type':'application/json'},body:'{"action":"list"}'});
      return [(await post('/demo-renew',refresh)).status,(await post('/private/wishes',token)).status];
    },credentials);
    expect(statuses).toEqual([401,401]);
  } finally {await demo.close();}
});

for (const close of [false,true]) {
  test(close ? 'une fermeture neutralise une réponse de renouvellement retardée' :
    'une réponse de renouvellement perdue permet une reprise sans doublon',async({page})=>{
    const {startWishDemo}=await import('../automation/wish-demo.mjs');
    let clock=Date.now();
    const demo=await startWishDemo({now:()=>clock});
    const issued=Promise.withResolvers(), release=Promise.withResolvers();
    try {
      await page.goto(demo.origin);
      await page.getByLabel('Rechercher une commune par nom ou code INSEE').fill('69123');
      await page.getByLabel('Commune de la demande').selectOption('FR-69123');
      await page.getByLabel('Type d’activité').selectOption('art');
      await page.getByLabel('Nom de l’activité souhaitée').fill('Vannerie');
      await page.getByLabel('J’accepte').check();
      const save=page.getByRole('button',{name:'Enregistrer mon envie'});
      clock+=300001;
      await page.route('**/demo-renew',async route=>{
        const response=await route.fetch();
        issued.resolve((await response.json()).token);
        if(close){await release.promise;await route.fulfill({response});}
        else await route.abort('failed');
      },{times:1});
      await save.click();
      const stale=await issued.promise;
      if(close){
        const late=page.waitForResponse(r=>r.url()===demo.origin+'/demo-renew');
        await page.getByRole('button',{name:'Fermer la session fictive'}).click();
        await expect(page.getByText('Session fictive fermée.')).toBeVisible();
        release.resolve();await late;
        await expect(save).toHaveCount(0);
      }else{
        await expect(page.getByRole('button',{name:'Actualiser mes demandes'})).toBeVisible();
        await save.click();
        await expect(page.getByRole('heading',{name:'Vannerie'})).toHaveCount(1);
        await expect(page.getByText('Envie enregistrée',{exact:true})).toBeVisible();
      }
      expect(await page.evaluate(async token=>(await fetch('/private/wishes',{method:'POST',
        headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:'{"action":"list"}'})).status,stale)).toBe(401);
    } finally {release.resolve();await demo.close();}
  });
}

test('la fermeture reste récupérable après la perte de son accusé de réception',async({page})=>{
  const {startWishDemo}=await import('../automation/wish-demo.mjs');
  const demo=await startWishDemo();
  try {
    await page.goto(demo.origin);
    await page.route('**/demo-end',async route=>{
      const response=await route.fetch();
      expect(response.status()).toBe(204);
      await route.abort('failed');
    },{times:1});
    await page.getByRole('button',{name:'Fermer la session fictive'}).click();
    await expect(page.getByLabel('Nom de l’activité souhaitée')).toHaveCount(0);
    const denied=page.waitForResponse(r=>r.url()===demo.origin+'/demo-end');
    await page.getByRole('button',{name:'Réessayer de fermer la session fictive'}).click();
    expect((await denied).status()).toBe(401);
    await expect(page.getByText('Session fictive fermée.')).toBeVisible();
  } finally {await demo.close();}
});

test('effacement confirmé malgré une réponse perdue, accès voisin préservé',async({page,context})=>{
  const {startWishDemo}=await import('../automation/wish-demo.mjs');
  const demo=await startWishDemo();
  const neighbor=await context.newPage();
  async function login(p){
    const session=p.waitForResponse(r=>r.url()===demo.origin+'/demo-session');
    await p.goto(demo.origin);
    return (await session).json();
  }
  async function post(p,path,bearer,body){
    return p.evaluate(async({path,bearer,body})=>{
      const r=await fetch(path,{method:'POST',headers:{authorization:'Bearer '+bearer,'content-type':'application/json'},body:JSON.stringify(body)});
      return {status:r.status,data:await r.json().catch(()=>null)};
    },{path,bearer,body});
  }
  try{
    const a=await login(page), b=await login(neighbor);
    for(const [p,account] of [[page,a],[neighbor,b]]){
      const vote=await post(p,'/private/wishes',account.token,{action:'vote',geoId:'FR-69123',category:'art',activity:'Gravure',consent:true});
      expect(vote.status).toBe(200);
    }
    await page.route('**/private/wishes',async route=>{
      if(route.request().postDataJSON().action!=='erase')return route.continue();
      expect((await route.fetch()).status()).toBe(200);
      await route.abort('failed');
    });
    page.once('dialog',dialog=>dialog.accept());
    await page.getByRole('button',{name:'Supprimer le compte fictif'}).click();
    await expect(page.getByText('Compte fictif supprimé.')).toBeVisible();
    expect((await post(page,'/private/wishes',a.token,{action:'list'})).status).toBe(401);
    expect((await post(page,'/demo-renew',a.refresh)).status).toBe(401);
    expect((await post(neighbor,'/demo-erased',b.refresh)).status).toBe(404);
    const renewed=await post(neighbor,'/demo-renew',b.refresh);
    expect(renewed.status).toBe(200);
    const retained=await post(neighbor,'/private/wishes',renewed.data.token,{action:'list'});
    expect(retained.data.rows.map(r=>r.activity)).toEqual(['Gravure']);
  }finally{await neighbor.close();await demo.close();}
});
