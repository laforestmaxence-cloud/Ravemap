import {test} from 'node:test';
import assert from 'node:assert/strict';
import {queueWarnings} from './resume-queue.mjs';

const report = queue => ({version:1,commit:'a'.repeat(40),queue});
test('resume preserves failed checks, retry delays and dependency failures', () => {
  const output = queueWarnings(report([
    {id:'geo',status:'failed',reason:'failed',attempts:3},
    {id:'import',status:'pending',reason:'failed_dependency',attempts:0},
    {id:'photos',status:'pending',reason:'backoff',attempts:2},
    {id:'good',status:'done',reason:'done',attempts:1}
  ])).join('\n');
  assert.match(output,/geo — failed \(3/);
  assert.match(output,/import — failed_dependency/);
  assert.match(output,/photos — backoff \(2/);
  assert.doesNotMatch(output,/good/);
});
test('an absent report cannot be presented as a healthy queue', () => {
  assert.throws(()=>queueWarnings({}));
  assert.match(queueWarnings(report([]))[1],/Aucun échec/);
});

test('un arrêt manuel reste visible après récupération du bail expiré', () => {
  const stopped = {...report([]), decision:'paused', recovered:'geo'};
  const summary = queueWarnings(stopped).join('\n');
  assert.match(summary,/Arrêt manuel actif/);
  assert.match(summary,/Bail expiré récupéré pour geo/);
  assert.doesNotMatch(summary,/Aucun échec/);
  const expired = report([{id:'media', status:'running', reason:'lease_expired', attempts:1}]);
  assert.match(queueWarnings(expired).join('\n'),/media — lease_expired/);
});
