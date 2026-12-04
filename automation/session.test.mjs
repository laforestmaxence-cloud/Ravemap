import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planSession, roadmapRows } from './session.mjs';

const rows = roadmapRows([
  '| A01 | J0 | EN COURS | tâche 1 |',
  '| A02 | J1 | PROTO | tâche 2 |',
  '| A03 | J1 | À ARBITRER | décision |',
  '| A04 | J0 | ACQUIS hors production | déjà vérifiée |',
  '| A05 | J0 | BLOQUÉ | intervention |',
].join('\n'));
const step = (id, fields={}) => ({id, priority:10, next:'contrôle isolé', depends:[], ...fields});
const ids = steps => steps.map(s => s.id);

test('jalon puis priorité avec ordre stable pour les ex æquo', () => {
  const backlog = [step('A02-b'), step('A01-a',{priority:999}), step('A02-a'), step('A02-c',{priority:1})];
  assert.deepEqual(ids(planSession(rows,backlog).ready), ['A01-a','A02-c','A02-a','A02-b']);
});
test('un blocage et ses dépendances laissent avancer les tâches indépendantes', () => {
  const backlog = [step('A01-a',{blocked:'attente de fixture'}), step('A01-b',{depends:['A01-a']}),
    step('A01-c',{depends:['A01-b']}), step('A02-a')];
  let plan=planSession(rows,backlog);
  assert.deepEqual(ids(plan.ready), ['A02-a']);
  assert.deepEqual(ids(plan.waiting), ['A01-a','A01-b','A01-c']);
  backlog[0]=step('A01-a',{done:'test local sur SHA vérifié'});
  plan=planSession(rows,backlog);
  assert.deepEqual(ids(plan.ready), ['A01-b','A02-a']);
  assert.deepEqual(ids(plan.complete), ['A01-a']);
});
test('une décision, une tâche acquise et un blocage maître ne sont pas sélectionnés', () => {
  const plan=planSession(rows,[step('A03-a'),step('A04-a'),step('A05-a')]);
  assert.deepEqual(plan.ready,[]);
  assert.deepEqual(ids(plan.remaining),['A01','A02']);
});
test('refuse les références inconnues, doublons, cycles et preuves vides', () => {
  for (const bad of [[step('Z99-a')], [step('A01-a'),step('A01-a')],
    [step('A01-a',{depends:['A02-x']})], [step('A01-a',{depends:['A02-a']}),step('A02-a',{depends:['A01-a']})],
    [step('A01-a',{done:'   '})], [step('A01-a',{done:'sha',blocked:'attente'})]]) {
    assert.throws(()=>planSession(rows,bad));
  }
});
test('chaque ligne de la roadmap réelle reste visible à la reprise', () => {
  const read = path => readFileSync(new URL(path,import.meta.url),'utf8');
  const actual = roadmapRows(read('../design-system/ROADMAP-MASTER.md'));
  const work = JSON.parse(read('./session-work.json'));
  const plan = planSession(actual, work);
  const covered = new Set([...work.map(item => item.id.split('-')[0]), ...ids(plan.remaining)]);
  assert.deepEqual(covered,new Set(actual.keys()));
  assert.ok(actual.has('H05'));
});


test('refuse une preuve terminée dont une dépendance reste en attente', () => {
  assert.throws(() => planSession(rows,[step('A01-a'),step('A01-b',{depends:['A01-a'],done:'preuve'})]), /Preuve incohérente/);
});
test('refuse les dépendances répétées', () => {
  assert.throws(() => planSession(rows,[step('A01-a'),step('A01-b',{depends:['A01-a','A01-a']})]), /Étape invalide/);
});
test('expose une cause racine transitive unique sans bloquer une tâche indépendante', () => {
  const plan=planSession(rows,[step('A01-a',{blocked:'fixture absente'}),step('A01-b',{depends:['A01-a']}),step('A01-c',{depends:['A01-a','A01-b']}),step('A02-a')]);
  assert.deepEqual(ids(plan.ready),['A02-a']);
  assert.deepEqual(plan.waiting.find(x=>x.id==='A01-c').rootBlockers,['A01-a — fixture absente']);
});


test('reports both a direct blocker and upstream blockers', () => {
  const plan=planSession(rows,[step('A01-a',{blocked:'fixture absente'}),step('A01-b',{blocked:'accès indisponible',depends:['A01-a']})]);
  assert.deepEqual(plan.waiting.find(x=>x.id==='A01-b').rootBlockers,['A01-b — accès indisponible','A01-a — fixture absente']);
});
