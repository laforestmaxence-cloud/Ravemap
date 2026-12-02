import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync, randomUUID, sign} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {wishLedger} from '../desire-wish-ledger.mjs';
import {wishService} from '../desire-wish-service.mjs';
import {wishExchange} from '../desire-wish-identity.mjs';

test('signed identity exchange rotates accounts, rejects repeated grants and expires credentials', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(()=>db.close());
  let clock = 100;
  const now = () => clock;
  const ledger = wishLedger(db,{territories:['FR-69123'],categories:['art'],now});
  const service = wishService(ledger,{now});
  const issuer = generateKeyPairSync('ed25519');
  const exchange = wishExchange(service,issuer.publicKey,now);
  const a = randomUUID(), b = randomUUID();
  function grant(sub, overrides={}, key=issuer.privateKey) {
    const raw = JSON.stringify({sub,jti:randomUUID(),aud:'today-wish-isolated',iat:100,exp:500,...overrides});
    return [raw,sign(null,Buffer.from(raw),key).toString('base64url')];
  }
  const post = (token,body) => service.handle(new Request('http://localhost/private/wishes',{
    method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(body)
  }));
  const first = grant(a), old = exchange(...first);
  assert.equal(exchange(...first),null);
  for (const bad of [grant(a,{aud:'other'}),grant(a,{iat:101}),grant(a,{exp:400000}),grant(a,{},generateKeyPairSync('ed25519').privateKey)])
    assert.equal(exchange(...bad,old),null);
  assert.equal((await post(old,{action:'vote',geoId:'FR-69123',category:'art',consent:true})).status,200);
  const renewed = exchange(...grant(a),old);
  assert.equal((await post(old,{action:'list'})).status,401);
  assert.equal((await (await post(renewed,{action:'list'})).json()).rows.length,1);
  const switched = exchange(...grant(b),renewed);
  assert.equal((await post(renewed,{action:'list'})).status,401);
  assert.deepEqual((await (await post(switched,{action:'list'})).json()).rows,[]);
  clock = 500;
  assert.equal((await post(switched,{action:'list'})).status,401);
  assert.equal(exchange(...first),null);
});
