import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, execFile } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const exec = promisify(execFile);

test('one Git ref can fence a displaced writer and publish code with its lease', async t => {
  const repository = mkdtempSync(join(tmpdir(), 'ravemap-writer-'));
  t.after(() => rmSync(repository, { recursive: true, force: true }));
  const ref = 'refs/heads/development-fixture';
  const git = (args, input) => execFileSync('git', [
    '-C', repository, '-c', 'user.name=RaveMap Test', '-c', 'user.email=test@example.invalid',
    ...args,
  ], { input, encoding: 'utf8' }).trim();
  const update = (commit, expected) => exec('git', [
    '-C', repository, 'update-ref', ref, commit, expected,
  ]);
  git(['init', '--bare', '--quiet']);
  function candidate(previous, lease, code) {
    const lockBlob = git(['hash-object', '-w', '--stdin'], JSON.stringify(lease));
    const codeBlob = git(['hash-object', '-w', '--stdin'], code);
    const tree = git(['mktree'], `100644 blob ${codeBlob}\tapp.js\n100644 blob ${lockBlob}\tlease.json\n`);
    return git(['commit-tree', tree, ...(previous ? ['-p', previous] : []), '-m', 'Fixture']);
  }

  const release = { owner: null, epoch: 0 };
  const threshold = 'fixture code';
  const start = candidate(null, release, threshold);
  await update(start, '0'.repeat(start.length));
  const contenders = ['A', 'B'].map(owner => ({
    owner,
    commit: candidate(start, { owner, epoch: 1 }, threshold),
  }));
  const outcomes = await Promise.allSettled(contenders.map(({ commit }) => update(commit, start)));
  assert.equal(outcomes.filter(result => result.status === 'fulfilled').length, 1);

  const first = git(['rev-parse', ref]);
  const owner = JSON.parse(git(['show', `${first}:lease.json`])).owner;
  const nextOwner = contenders.find(contender => contender.owner !== owner).owner;
  // The trusted coordinator has found the first lease expired and reassigns it.
  const second = candidate(first, { owner: nextOwner, epoch: 2 }, threshold);
  await update(second, first);

  const stale = candidate(first, { owner, epoch: 1 }, 'stale writer code');
  await assert.rejects(update(stale, first), /is at .* but expected/);
  assert.equal(git(['show', `${ref}:app.js`]), threshold);

  const updated = candidate(second, { owner: null, epoch: 3 }, 'reviewed code');
  await update(updated, second);
  assert.deepEqual(JSON.parse(git(['show', `${ref}:lease.json`])), { owner: null, epoch: 3 });
  assert.equal(git(['show', `${ref}:app.js`]), 'reviewed code');
});
