const {test,expect}=require('@playwright/test');
const {execFileSync}=require('node:child_process');const {createHash}=require('node:crypto');const fs=require('node:fs');const path=require('node:path');
test('V708 paired operator HTTP review revokes both access tokens at closure',async({page,context,request})=>{
 test.setTimeout(180000);const name=`b05-v701-${process.pid}-${Date.now()}`;let api;
 const docker=(args,input)=>execFileSync('docker',args,{input,encoding:'utf8',timeout:60000});const sql=q=>docker(['exec','-i',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-U','postgres'],q).trim();
 try{docker(['run','-d','--name',name,'--network','none','-e','POSTGRES_HOST_AUTH_METHOD=trust','postgres:17-alpine']);let ready=false;for(let i=0;i<40;i++){try{docker(['exec',name,'pg_isready','-h','127.0.0.1','-U','postgres']);ready=true;break;}catch{await new Promise(r=>setTimeout(r,500));}}if(!ready)throw Error('Postgres unavailable');
 for(const p of ['catalog-registry-v701.sql','catalog-registry-v702.sql','import-terminal-v704.sql','import-trust-v705.sql','import-retry-v706.sql','import-review-v707.sql','import-session-v708.sql','import-session-pair-v708.sql'])sql(fs.readFileSync(path.join(__dirname,'..','design-system',p),'utf8'));
 const {fixture704}=await import('../design-system/import-terminal-v704.fixture.mjs');const {disposableRetry706}=await import('../design-system/import-retry-v706.adapter.mjs');
 const f=fixture704(),{key,source,origin}=f.options,der=key.export({type:'spki',format:'der'}),keyId=createHash('sha256').update(der).digest('hex'),now=Number(sql('SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint'));
 const policy={keyId,source,origin,authority:'fixture-admin',authorization:'fixture-v707',from:now-60000,until:now+3600000,revoked:null,spki:der.toString('base64url'),scope:'event'},worker=await disposableRetry706(name),bundle=f.batch('v707-browser',[[f.event({occurrence:'v707-browser',title:'PRIVATE_BROWSER_707',updated:new Date(now-3000).toISOString(),observed:new Date(now-1000).toISOString()})]],{manifest:{issued:new Date(now-500).toISOString()}}),q=await worker.submit(bundle,{keyId,source,origin});expect((await worker.retry(q.ticket)).reason).toBe('KEY_UNKNOWN');
 const {disposablePair708}=await import('../design-system/import-session-pair-v708.adapter.mjs');const {startImportReview708}=await import('../design-system/import-review-v708.http.mjs');const gate=await disposablePair708(name),pair=await gate.provision({operator:'fixture-browser-pair'});
 api=await startImportReview708(gate.review);await context.route(url=>url.origin!==api.origin,r=>r.abort());await page.goto(api.origin+'/review.html');
 await page.locator('#read').fill(pair.readToken);await page.locator('#action').fill(pair.actionToken);await page.locator('#open').click();await expect(page.getByRole('status')).toHaveText('Revue autorisée');await expect(page.locator('article')).toContainText('Clé inconnue');
 sql(`SET ROLE b05_trust_admin705; SELECT b05_stage.register705(convert_from(decode('${Buffer.from(JSON.stringify(policy)).toString('base64')}','base64'),'UTF8')::jsonb,0)`);
 await page.getByRole('button',{name:'Relancer'}).click();await expect(page.locator('article')).toContainText('Validé en staging — non publié');await expect(page.locator('body')).not.toContainText('PRIVATE_BROWSER_707');
 await page.locator('#close').click();await expect(page.getByRole('status')).toHaveText('Session fermée');await expect(page.locator('article')).toHaveCount(0);
 const denied=await request.post(api.origin+'/api/list',{headers:{Authorization:'Bearer '+pair.readToken},data:{}});expect(denied.status()).toBe(503);
 const deniedAction=await request.post(api.origin+'/api/retry',{headers:{Authorization:'Bearer '+pair.readToken,'X-Review-Action':pair.actionToken},data:{ticket:q.ticket}});expect(deniedAction.status()).toBe(503);
 expect(sql(`SELECT count(*) FROM b05_stage.session708 WHERE session_id IN ('${pair.readId}','${pair.actionId}') AND revoked_at IS NOT NULL`)).toBe('2');
 }finally{if(api)await api.close();try{docker(['rm','-f',name]);}catch{}}
});
