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
  const service = wishService(ledger,db,{now});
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

test('two instances consume once, and a restarted instance purges only expired grants', async t => {
  const {mkdtempSync,rmSync} = await import('node:fs');
  const {tmpdir} = await import('node:os');
  const {join} = await import('node:path');
  const dir = mkdtempSync(join(tmpdir(),'wish-grants-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file = join(dir,'private.sqlite');
  const issuer = generateKeyPairSync('ed25519');
  let clock = 50;
  function instance() {
    const db = new DatabaseSync(file);
    const service = wishService(wishLedger(db,{territories:[],categories:[]}),db,{now:()=>clock});
    return {db, service, exchange:wishExchange(service,issuer.publicKey,()=>clock)};
  }
  function grant(expires) {
    const raw = JSON.stringify({aud:'today-wish-isolated',sub:randomUUID(),jti:randomUUID(),iat:clock,exp:expires});
    return [raw,sign(null,Buffer.from(raw),issuer.privateKey).toString('base64url')];
  }
  const first = instance(), second = instance(), original = grant(100), longer = grant(150);
  try {
    const previous = first.exchange(...original);
    assert.ok(previous);
    const list = token => new Request('http://localhost/private/wishes',{method:'POST',
      headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:'{"action":"list"}'});
    assert.equal((await second.service.handle(list(previous))).status,200);
    assert.equal(second.exchange(...original),null);
    first.db.exec("CREATE TRIGGER fail_rotation BEFORE DELETE ON wish_session BEGIN SELECT RAISE(ABORT,'fixture'); END");
    assert.equal(second.exchange(...longer,previous),null);
    assert.equal((await first.service.handle(list(previous))).status,200);
    first.db.exec('DROP TRIGGER fail_rotation');
    assert.ok(second.exchange(...longer,previous));
    assert.equal((await first.service.handle(list(previous))).status,401);
  } finally {first.db.close();second.db.close();}
  const restarted = instance();
  try {
    assert.equal(restarted.exchange(...original),null);
    clock = 100;
    assert.ok(restarted.exchange(...grant(200)));
    assert.deepEqual(restarted.db.prepare('SELECT expires FROM wish_used_grant ORDER BY expires').all().map(row=>row.expires),[150,200]);
    assert.equal(restarted.exchange(...longer),null);
    restarted.db.exec('BEGIN');
    assert.equal(restarted.exchange(...grant(200)),null);
    restarted.db.exec('ROLLBACK');
  } finally {restarted.db.close();}
});
