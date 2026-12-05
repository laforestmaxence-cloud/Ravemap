import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fixture704,now} from '../design-system/import-terminal-v704.fixture.mjs';
import {verifyTerminal704} from '../design-system/import-terminal-v704.mjs';
import {trust705,review705} from '../design-system/import-trust-v705.mjs';
import {startImportReview705} from '../design-system/import-review-v705.http.mjs';
test('private V705 HTTP review rejects unauthenticated and foreign origins, redacts and revalidates',async()=>{
 const f=fixture704(),{key,source,origin}=f.options,der=key.export({type:'spki',format:'der'}),keyId=createHash('sha256').update(der).digest('hex');const entry={source,origin,authority:'fixture-admin',authorization:'fixture-contract-v1',from:now-60000,until:now+60000,revoked:null,spki:der.toString('base64url')};
 const q=review705(),empty=trust705([],verifyTerminal704),policy=trust705([entry],verifyTerminal704);const rejected=q.submit(f.batch('private',[[f.event({title:'SECRET_FIXTURE_705'})]]),{keyId,source,origin},empty,now);const api=await startImportReview705({review:q.review,policy:()=>policy,now:()=>now});
 const req=(path,body,headers={})=>fetch(api.origin+path,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)}),auth={Authorization:'Bearer '+api.token};
 try{assert.equal((await req('/api/list',{})).status,403);assert.equal((await req('/api/list',{}, {...auth,Origin:'https://foreign.invalid'})).status,403);assert.equal((await req('/api/list',{raw:'x'.repeat(300)},auth)).status,413);const response=await req('/api/list',{},auth);assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');const raw=await response.text();assert.ok(!raw.includes('SECRET_FIXTURE_705'));assert.equal(JSON.parse(raw)[0].reason,'KEY_UNKNOWN');assert.deepEqual(await (await req('/api/retry',{ticket:rejected.ticket},auth)).json(),{status:'verified'});assert.equal(api.candidate(rejected.ticket).rows[0].title,'SECRET_FIXTURE_705');assert.deepEqual(await (await req('/api/retry',{ticket:rejected.ticket},auth)).json(),{status:'duplicate'});assert.equal((await (await req('/api/list',{},auth)).json())[0].attempts,2);}
 finally{await api.close()}
});
