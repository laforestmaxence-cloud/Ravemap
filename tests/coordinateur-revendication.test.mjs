import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {emptyState} from '../automation/queue.mjs';

test('deux revendications du même bail ne partagent pas leur résultat temporaire', t => {
  const dir = mkdtempSync(join(tmpdir(), 'ravemap-same-lease-'));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  const cli = fileURLToPath(new URL('../automation/run.mjs', import.meta.url));
  const invoke = mode => spawnSync(process.execPath,[cli,mode,dir,dir,'same','a'.repeat(40)],{encoding:'utf8'});
  const succeed = mode => {
    const cmd = invoke(mode);
    assert.equal(cmd.status,0,cmd.stderr);
  };
  const state = join(dir,'state.json');
  writeFileSync(state,JSON.stringify(emptyState()));
  succeed('claim');
  succeed('run');
  succeed('claim');
  const claimed = readFileSync(state,'utf8');
  for (const mode of ['status','finish']) {
    const stale = invoke(mode);
    assert.notEqual(stale.status,0);
    assert.match(stale.stderr,/invalid result/);
  }
  assert.equal(readFileSync(state,'utf8'),claimed);
  succeed('run');
  succeed('finish');
  succeed('status');
  const path = join(dir,'result.json');
  const result = JSON.parse(readFileSync(path,'utf8'));
  writeFileSync(path, JSON.stringify({...result, details:{}}));
  const changed = invoke('status');
  assert.notEqual(changed.status,0);
  assert.match(changed.stderr,/stale completion/);
});
