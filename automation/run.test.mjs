import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { emptyState } from './queue.mjs';

test('a recovered invocation cannot complete with a result for a different revision', t => {
  const root = mkdtempSync(join(tmpdir(), 'ravemap-queue-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cli = fileURLToPath(new URL('./run.mjs', import.meta.url));
  const output = join(root, 'out');
  const statePath = join(root, 'state.json');
  const owner = 'test:1';
  const original = 'a'.repeat(40);
  const updated = 'b'.repeat(40);
  const invoke = (mode, revision) => spawnSync(process.execPath, [
    cli, mode, root, output, owner, revision,
  ], { encoding: 'utf8' });
  const readState = () => JSON.parse(readFileSync(statePath, 'utf8'));

  writeFileSync(statePath, JSON.stringify(emptyState()));
  assert.equal(invoke('claim', original).status, 0);
  assert.notEqual(invoke('status', original).status, 0, 'claimed check requires its result');
  for (const [mode, revision] of [['run', original], ['claim', updated]]) {
    const command = invoke(mode, revision);
    assert.equal(command.status, 0, command.stderr);
  }
  const claimed = readState();
  const rejected = invoke('finish', updated);
  assert.notEqual(rejected.status, 0);
  assert.match(rejected.stderr, /invalid result/);
  assert.deepEqual(readState(), claimed);
  assert.match(invoke('status', updated).stderr, /invalid result/);

  for (const mode of ['run', 'finish', 'status']) {
    const command = invoke(mode, updated);
    assert.equal(command.status, 0, command.stderr);
  }
  assert.equal(readState().entries['frontend-baseline'].status, 'done');
  const report = JSON.parse(readFileSync(join(root, 'latest.json'), 'utf8'));
  assert.equal(report.result.commit, updated);
});

test('a paused invocation does not report a result left by a previous claim', t => {
  const root = mkdtempSync(join(tmpdir(), 'ravemap-queue-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cli = fileURLToPath(new URL('./run.mjs', import.meta.url));
  const output = join(root, 'out');
  const statePath = join(root, 'state.json');
  const invoke = mode => spawnSync(process.execPath, [
    cli, mode, root, output, 'test:2', 'a'.repeat(40),
  ], { encoding: 'utf8' });
  writeFileSync(statePath, JSON.stringify(emptyState()));
  assert.equal(invoke('claim').status, 0);
  assert.equal(invoke('run').status, 0);

  writeFileSync(statePath, JSON.stringify({ ...emptyState(), paused: true }));
  for (const mode of ['claim', 'run', 'finish', 'status']) {
    const command = invoke(mode);
    assert.equal(command.status, 0, command.stderr);
  }
  const report = JSON.parse(readFileSync(join(root, 'latest.json'), 'utf8'));
  assert.equal(report.decision, 'paused');
  assert.equal(report.result, null);
  const decisionPath = join(output, 'decision.json');
  const decision = JSON.parse(readFileSync(decisionPath, 'utf8'));
  writeFileSync(decisionPath, JSON.stringify({...decision, status:'unknown'}));
  for (const mode of ['run','finish','status']) {
    const invalid = invoke(mode);
    assert.notEqual(invalid.status, 0);
    assert.match(invalid.stderr, /invalid decision status/);
  }
  assert.deepEqual(JSON.parse(readFileSync(join(root, 'latest.json'), 'utf8')), report);
  writeFileSync(decisionPath, JSON.stringify(decision));
  const nextOutput=join(root,'next');
  const nextClaim=spawnSync(process.execPath,[cli,'claim',root,nextOutput,'second','b'.repeat(40)]);
  assert.equal(nextClaim.status,0);
  assert.match(invoke('finish').stderr,/foreign decision/);
  assert.deepEqual(JSON.parse(readFileSync(join(root,'latest.json'),'utf8')),report);
});

test('a reclaimed task requires a fresh result even on the same revision and owner', t => {
  const root = mkdtempSync(join(tmpdir(), 'ravemap-queue-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cli = fileURLToPath(new URL('./run.mjs', import.meta.url));
  const output = join(root, 'out');
  const statePath = join(root, 'state.json');
  const revision = 'a'.repeat(40);
  const invoke = mode => spawnSync(process.execPath, [
    cli, mode, root, output, 'test:3', revision,
  ], { encoding: 'utf8' });
  const readState = () => JSON.parse(readFileSync(statePath, 'utf8'));

  writeFileSync(statePath, JSON.stringify(emptyState()));
  assert.equal(invoke('claim').status, 0);
  assert.equal(invoke('run').status, 0);

  const expired = readState();
  expired.lease.until = Date.now() - 1;
  writeFileSync(statePath, JSON.stringify(expired));
  assert.equal(invoke('claim').status, 0);
  const reclaimed = readState();
  assert.equal(reclaimed.entries['frontend-baseline'].attempts, 2);
  const rejected = invoke('finish');
  assert.notEqual(rejected.status, 0);
  assert.match(rejected.stderr, /invalid result/);
  assert.deepEqual(readState(), reclaimed);
  assert.equal(invoke('run').status, 0);
  assert.equal(invoke('finish').status, 0);
  assert.equal(readState().entries['frontend-baseline'].status, 'done');
});

for (const ok of [true, false]) {
test(`finish repairs a missing report after a ${ok ? 'successful' : 'failed'} check, until another claim`, t => {
  const root = mkdtempSync(join(tmpdir(), 'ravemap-repair-'));
  t.after(() => rmSync(root, { recursive:true, force:true }));
  const cli = fileURLToPath(new URL('./run.mjs', import.meta.url));
  const revision = 'c'.repeat(40);
  const statePath = join(root, 'state.json');
  const reportPath = join(root, 'latest.json');
  const invoke = (mode, owner = 'first') => spawnSync(process.execPath, [
    cli, mode, root, join(root, owner), owner, revision,
  ], { encoding:'utf8' });
  const succeed = (mode, owner) => {
    const result = invoke(mode, owner);
    assert.equal(result.status, 0, result.stderr);
  };

  writeFileSync(statePath, JSON.stringify(emptyState()));
  succeed('claim');
  succeed('run');
  const resultPath = join(root,'first','result.json');
  if (!ok) {
    const result = JSON.parse(readFileSync(resultPath,'utf8'));
    delete result.details;
    writeFileSync(resultPath,JSON.stringify({...result,ok:false,error:'temporary fixture failure'}));
  }
  mkdirSync(reportPath + '.tmp');
  const interrupted = invoke('finish');
  assert.notEqual(interrupted.status, 0);
  assert.match(interrupted.stderr, /EISDIR/);
  const committed = readFileSync(statePath,'utf8');
  const entry = JSON.parse(committed).entries['frontend-baseline'];
  assert.equal(entry.status, ok ? 'done' : 'pending');
  assert.equal(entry.attempts, 1);
  if (!ok) assert.ok(entry.notBefore > Date.now());
  rmSync(reportPath + '.tmp', { recursive:true });
  succeed('finish');
  assert.equal(readFileSync(statePath,'utf8'), committed);
  const report = readFileSync(reportPath,'utf8');
  assert.deepEqual(JSON.parse(report).result, JSON.parse(readFileSync(join(root,'first','result.json'),'utf8')));
  const task = JSON.parse(report).queue.find(row => row.id === 'frontend-baseline');
  assert.equal(task.status, entry.status);
  assert.equal(task.reason, ok ? 'done' : 'backoff');
  assert.equal(invoke('status').status, ok ? 0 : 1);

  rmSync(reportPath);
  const oldResult = readFileSync(resultPath);
  rmSync(resultPath);
  succeed('claim','second');
  assert.equal(readFileSync(reportPath,'utf8'), report);
  writeFileSync(resultPath,oldResult);
  const newState = readFileSync(statePath,'utf8');
  assert.notEqual(invoke('finish').status, 0);
  assert.equal(readFileSync(statePath,'utf8'), newState);
  assert.equal(readFileSync(reportPath,'utf8'), report);
});
}
