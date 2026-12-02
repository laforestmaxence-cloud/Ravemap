import test from 'node:test';
import assert from 'node:assert/strict';
import '../desire-memories-ui.js';
const now = Date.parse('2026-12-02T12:00:00Z');
function fixture(share) {
  const doc = {createElement: tag => ({tag, children: [], textContent: '', disabled: false,
    append(...children) { this.children.push(...children); }, setAttribute() {}})};
  const parent = doc.createElement('main');
  let account = 'a';
  const active = () => account === 'a';
  TodayMemoriesUI.mount(doc, parent, {visits:1, entries:[{event_id:'private-id',created_at:'2026-11-30T12:00:00Z',title:'private-title'}]}, active, share, now);
  const section = parent.children[0];
  const button = section.children.find(n => n.tag === 'button');
  const status = section.children.find(n => n.tag === 'span');
  return {button,status,switchAccount(){account='b';}};
}
test('D09 native share sends only aggregate on explicit click, suppresses duplicate, and unlocks after acceptance', async () => {
  const calls = [];
  let finish;
  const f = fixture(text => { calls.push(text); return new Promise(resolve => {finish=resolve;}); });
  assert.deepEqual(calls,[]);
  const pending = f.button.onclick();
  assert.equal(f.button.disabled,true);
  await f.button.onclick();
  assert.deepEqual(calls,['1 déclaration(s) enregistrée(s) en 2026 (UTC).']);
  finish(); await pending;
  assert.equal(f.button.disabled,false);
  assert.equal(f.status.textContent,'');
});
test('D09 cancellation is silent and allows another explicit attempt', async () => {
  let calls=0;
  const f=fixture(async()=>{calls++; throw Object.assign(new Error('cancelled'),{name:'AbortError'});});
  await f.button.onclick(); await f.button.onclick();
  assert.equal(calls,2); assert.equal(f.button.disabled,false); assert.equal(f.status.textContent,'');
});
test('D09 account change blocks stale clicks and late errors from old share', async () => {
  let calls=0, fail;
  const f=fixture(()=>{calls++; return new Promise((_,reject)=>{fail=reject;});});
  const pending=f.button.onclick(); f.switchAccount(); fail(Error('native failure')); await pending;
  await f.button.onclick();
  assert.equal(calls,1); assert.equal(f.status.textContent,''); assert.equal(f.button.disabled,true);
});
test('D09 genuine native failure is reported without exposing error details', async () => {
  const f=fixture(async()=>{throw Error('private detail');});
  await f.button.onclick(); assert.equal(f.status.textContent,'Partage indisponible.'); assert.equal(f.button.disabled,false);
});
