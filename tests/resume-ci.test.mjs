import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const resume = fileURLToPath(new URL('../automation/resume.sh', import.meta.url));
const sha = 'a'.repeat(40);

function runFixture(t, scenario) {
  const dir = mkdtempSync(join(tmpdir(), 'ravemap-resume-ci-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  const bin = join(dir, 'bin');
  mkdirSync(bin);
  function mock(name, source) {
    writeFileSync(join(bin, name), '#!/usr/bin/env bash\nset -eu\n' + source, {mode:0o755});
  }
  mock('git', `case "$1" in
    rev-parse) pwd ;;
    status) exit 0 ;;
    ls-remote) printf '%s\\t%s\\n' "$SHA" "$4" ;;
    *) exit 2 ;;
  esac`);
  mock('node', `case "$1" in
    automation/resume-queue.mjs) cat >/dev/null; echo queue-read ;;
    automation/writer-session.mjs) echo lease-read ;;
    automation/session.mjs) echo plan-read ;;
    *) exit 2 ;;
  esac`);
  mock('gh', `case "$*" in
    "pr list "*) echo '[]' ;;
    *automation-state/latest.json*) echo '{}' ;;
    "api --paginate repos/laforestmaxence-cloud/Ravemap/commits/$SHA/check-runs?per_page=100")
      cat page-1
      if [[ "$SCENARIO" == interrupted ]]; then exit 1; fi
      cat page-2 ;;
    *) exit 2 ;;
  esac`);
  const check = (name,status,conclusion) => ({
    name,status,conclusion,head_sha:sha,html_url:'https://example.invalid/'+name,
  });
  const pages = [
    [check('node','completed','success'),check('sql','completed','skipped')],
    [check('lint','completed','neutral'),check('browser','in_progress',null)],
  ];
  if (scenario === 'foreign') pages[1][0].head_sha = 'b'.repeat(40);
  if (scenario === 'failed') pages[1].push(check('media','completed','timed_out'));
  pages.forEach((check_runs,i) => writeFileSync(join(dir,'page-'+(i+1)),JSON.stringify({check_runs})+'\n'));
  const result = spawnSync('bash', [resume], {
    cwd:dir, encoding:'utf8', env:{...process.env,PATH:bin+':'+process.env.PATH,SHA:sha,SCENARIO:scenario},
  });
  assert.ifError(result.error);
  assert.match(result.stdout,/queue-read\nlease-read\nplan-read/);
  return result;
}

test('les contrôles neutres, ignorés et en cours restent visibles sur deux pages', t => {
  const result = runFixture(t,'normal');
  assert.equal(result.status,0,result.stderr);
  assert.equal(result.stderr,'');
  const runs=JSON.parse(result.stdout.split('\n').find(line=>line.startsWith('[{')));
  assert.deepEqual(runs.map(run=>run.name),['node','sql','lint','browser']);
});

test('un échec en deuxième page signale uniquement le contrôle concerné', t => {
  const result = runFixture(t,'failed');
  assert.equal(result.status,1);
  assert.equal(result.stderr.trim(),'CI à examiner : media — timed_out — https://example.invalid/media');
});

test('une pagination interrompue écarte les résultats incomplets', t => {
  const result = runFixture(t,'interrupted');
  assert.equal(result.status,1);
  assert.match(result.stderr,new RegExp('Lecture des CI indisponible au SHA '+sha));
  assert.doesNotMatch(result.stdout,/example\.invalid/);
});

test('un contrôle associé à un autre commit invalide la lecture entière', t => {
  const result = runFixture(t,'foreign');
  assert.equal(result.status,1);
  assert.match(result.stderr,/SHA de contrôle inattendu/);
  assert.doesNotMatch(result.stdout,/example\.invalid/);
});
