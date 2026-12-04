import test from 'node:test';
import assert from 'node:assert/strict';
import {bindStore} from '../desire-wish-store.mjs';
import {consentDuration} from '../desire-wish-model.mjs';
import {proposal} from '../desire-wish-confirm.mjs';

const id = '00000000-0000-0000-0000-000000000001';
const geo = 'FR-69123';
function device() {
  const values = new Map();
  const storage = {
    getItem: key => values.get(key),
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key)
  };
  let t = 100;
  const identity = {known: true, id, epoch: 1};
  const store = bindStore(storage, () => identity, {request: async (_key, fn) => fn()}, () => t);
  return {store, values, identity, advance: ms => { t += ms; }};
}

test('spelling variants share a request, different activities remain distinct and consent never renews automatically', async () => {
  const x = device(), s = x.store.open();
  assert.ok((await s.propose(geo, 'art', true, 'Atelier  céramique')).ok);
  assert.equal((await s.confirm(geo, 'art', true, 'atelier ceramique')).reason, 'stage');
  assert.equal((await s.propose(geo, 'art', true, 'Atelier ceramique')).reason, 'duplicate');
  assert.equal((await s.vote(geo, 'art', false, 'atelier ceramique')).reason, 'invalid');
  x.advance(20);
  assert.ok((await s.vote(geo, 'art', true, 'ATELIER CERAMIQUE')).ok);
  assert.ok((await s.vote(geo, 'art', true, 'Atelier danse')).ok);
  assert.ok((await s.confirm(geo, 'art', true, 'atelier céramique')).ok);
  s.close();
  const resumed = x.store.open();
  const first = (await resumed.list()).rows[0];
  assert.deepEqual(first, {geoId: geo, category: 'art', activity: 'Atelier céramique', stage: 'confirmed', expires: 100 + consentDuration});
  assert.ok((await resumed.withdraw(geo, 'art', 'atelier ceramique')).ok);
  assert.equal((await resumed.list()).rows[0].activity, 'Atelier danse');
  assert.ok((await resumed.revoke()).ok);
  assert.equal(x.values.size, 0);
});

test('legacy records are votes and corrupted local records remain erasable', async () => {
  const x = device(), s = x.store.open(), key = 'today:wish:v1:' + id;
  x.values.set(key, JSON.stringify([{geoId: geo, category: 'art', expires: 999}]));
  assert.equal((await s.list()).rows[0].stage, 'voted');
  assert.ok((await s.confirm(geo, 'art', true)).ok);
  x.values.set(key, 'corrupted');
  assert.deepEqual(await s.list(), {ok: false, reason: 'storage'});
  assert.ok((await s.revoke()).ok);
  assert.equal(x.values.has(key), false);
});

test('expiry and mutable auth objects invalidate pending confirmation without reviving a vote', async () => {
  const x = device(), s = x.store.open();
  await s.vote(geo, 'art', true);
  x.advance(consentDuration);
  assert.deepEqual(await s.confirm(geo, 'art', true), {ok: false, reason: 'expired'});
  assert.equal(x.values.size, 0);
  await s.vote(geo, 'art', true);
  x.identity.epoch++;
  assert.equal((await s.confirm(geo, 'art', true)).reason, 'session');
  assert.equal((await x.store.open().list()).rows[0].stage, 'voted');
});

test('private free text rejects URLs, coordinates, contacts and control characters', async () => {
  const s = device().store.open();
  for (const label of ['nom@site.fr', 'https://x.example', '48.123,-0.123', 'ab\u0000cd', 'a'.repeat(81)]) {
    assert.equal((await s.propose(geo, 'art', true, label)).reason, 'invalid');
  }
  assert.deepEqual((await s.list()).rows, []);
});

test('operator decision can lose its threshold after withdrawal and expires after approval', () => {
  const p = proposal({minimum: 2, expires: 100, now: 0});
  p.vote('first', true, 1); p.vote('second', true, 1);
  assert.ok(p.confirm(2, true));
  assert.ok(p.withdraw('second'));
  assert.equal(p.state(3).status, 'collecting');
  p.vote('third', true, 4);
  assert.equal(p.state(4).status, 'threshold_reached');
  assert.ok(p.confirm(5, true));
  assert.deepEqual(p.state(100), {count: 0, minimum: 2, status: 'expired', reservation: false});
});
