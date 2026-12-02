import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {wishLedger} from '../desire-wish-ledger.mjs';
import {wishService} from '../desire-wish-service.mjs';

test('private service authenticates concurrent votes, isolates rows and fences erased accounts', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  let time = 100;
  const geoId = 'FR-69123', category = 'art';
  const ledger = wishLedger(db, {territories:[geoId], categories:[category], now:()=>time});
  const host = wishService(ledger,{now:()=>time});
  const owner = randomUUID(), a = host.issue(owner,500), b = host.issue(randomUUID(),500);
  const post = (token,body) => host.handle(new Request('http://localhost/private/wishes',{
    method:'POST', headers:{authorization:'Bearer '+token,'content-type':'application/json'}, body:JSON.stringify(body)
  }));
  const vote = {action:'vote',geoId,category,consent:true,activity:'Gravure'};
  assert.equal((await post('invalid',vote)).status,401);
  assert.equal((await post(a,{...vote, owner})).status,400);
  const responses = await Promise.all([post(a,vote),post(a,vote),post(b,vote)]);
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,200,409]);
  assert.equal(ledger.operator.review().rows.length,0);
  assert.equal((await post(a,{action:'review'})).status,400);
  assert.equal((await post(a,{action:'erase'})).status,200);
  assert.equal((await post(a,{action:'list'})).status,401);
  assert.equal((await post(host.issue(owner,500),vote)).status,401);
  const other = await post(b,{action:'list'});
  assert.equal(other.headers.get('cache-control'),'no-store');
  assert.equal((await other.json()).rows.length,1);
  time = 500;
  assert.equal((await post(b,vote)).status,401);
});
