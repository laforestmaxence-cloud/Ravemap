import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createHmac, randomBytes } from 'node:crypto';
import { setTimeout } from 'node:timers/promises';
import { once } from 'node:events';

const [databaseContainer] = process.argv.slice(2);
assert.equal(databaseContainer, 'ravemap-geo-test');
const database = 'ravemap_v588_datatourisme_test';
const apiContainer = 'ravemap-datatourisme-api-' + randomBytes(6).toString('hex');
const secret = randomBytes(32).toString('hex');
const endpoint = 'http://127.0.0.1:3185';
const admin = 'ab000000-0000-0000-0000-000000000002';
const member = 'ab000000-0000-0000-0000-000000000003';
const uri = 'https://data.datatourisme.fr/1/abcd-1234';

function token(sub, key = secret) {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const claims = { role: 'authenticated', sub, exp: Math.floor(Date.now() / 1000) + 60 };
  const message = encode({ typ: 'JWT', alg: 'HS256' }) + '.' + encode(claims);
  return message + '.' + createHmac('sha256', key).update(message).digest('base64url');
}

function request(path, headers = [], body) {
  const argumentsForBody = body ? ['--post-data', JSON.stringify(body)] : [];
  return spawnSync('docker', [
    'exec', databaseContainer, 'wget', '-Y', 'off', '-T', '2', '-S', '-O', '-',
    ...headers.flatMap(value => ['--header', value]), ...argumentsForBody, endpoint + path,
  ], { encoding: 'utf8', timeout: 5000 });
}

function review(jwt, expectedStatus) {
  const headers = ['Content-Type: application/json'];
  if (jwt) headers.push('Authorization: Bearer ' + jwt);
  const result = request('/rpc/ravemap_datatourisme_admin_review_v595', headers, { p_uri: uri });
  assert.ifError(result.error);
  assert.equal(Number(result.stderr.match(/HTTP\/1\.1 (\d+)/)?.[1]), expectedStatus, result.stderr);
  return result.stdout;
}

const psql = ['exec', databaseContainer, 'psql', '-X', '-U', 'postgres', '-d', database,
  '-v', 'ON_ERROR_STOP=1', '-Atq', '-c'];

execFileSync('docker', [
  'run', '--detach', '--rm', '--name', apiContainer, '--network', 'container:' + databaseContainer,
  '-e', 'PGRST_JWT_SECRET',
  '-e', 'PGRST_DB_URI=postgres://ravemap_test_authenticator@127.0.0.1:5432/' + database,
  '-e', 'PGRST_DB_SCHEMAS=public', '-e', 'PGRST_DB_ANON_ROLE=anon',
  '-e', 'PGRST_SERVER_HOST=127.0.0.1', '-e', 'PGRST_SERVER_PORT=3185',
  'postgrest/postgrest:v12.2.3',
], { stdio: 'inherit', env: { ...process.env, PGRST_JWT_SECRET: secret } });

try {
  let ready = false;
  for (let attempt = 0; attempt < 20; attempt++) {
    if (request('/').status === 0) {
      ready = true;
      break;
    }
    await setTimeout(250);
  }
  assert.ok(ready, 'The isolated API did not become ready');

  const adminJwt = token(admin);
  assert.equal(review(null, 401), '');
  assert.equal(review(token(member), 403), '');
  assert.equal(review(token(admin, 'fixture-invalid-signing-key'), 401), '');
  const rows = JSON.parse(review(adminJwt, 200));
  assert.equal(rows.length, 2);
  assert.ok(rows.every(row => row.source_uri === uri && typeof row.observation_id === 'string'
    && row.source_updated === '2026-08-01'));
  const capture = spawn('docker', [
    'exec', '-i', '-e', 'PGAPPNAME=ravemap-review-capture', ...psql.slice(1, -1),
  ], { stdio: ['pipe', 'ignore', 'inherit'], timeout: 90000 });
  const captureDone = once(capture, 'exit');
  capture.stdin.on('error', () => {}); // The exit code reports an early psql failure.
  capture.stdin.write(`
    SET idle_in_transaction_session_timeout='90s';
    BEGIN;
    SELECT public.ravemap_capture_datatourisme_v354(jsonb_build_array(
      (public.fixture_v588('2026-09-01', 'concurrent review')->0)
        || jsonb_build_object('Periodes_regroupees', '2027-04-01<->2027-04-01')
    ));
    SELECT 595 AS writer_ready;
  `);
  try {
    let captureOpen = false;
    for (let attempt = 0; attempt < 30; attempt++) {
      const current = execFileSync('docker', [...psql, `SELECT EXISTS (
        SELECT FROM pg_stat_activity WHERE application_name = 'ravemap-review-capture'
        AND state = 'idle in transaction' AND query = 'SELECT 595 AS writer_ready;');`], { encoding: 'utf8' });
      if (current.trim() === 't') {
        captureOpen = true;
        break;
      }
      await setTimeout(50);
    }
    assert.ok(captureOpen, 'Concurrent observation was never held open');
    assert.deepEqual(JSON.parse(review(adminJwt, 200)), rows);
  } finally {
    capture.stdin.end('COMMIT;\n\\q\n');
    const [exitCode] = await captureDone;
    assert.equal(exitCode, 0, 'Concurrent observation capture failed');
  }

  const refreshed = JSON.parse(review(adminJwt, 200));
  assert.deepEqual(refreshed.map(row => row.period_start), rows.map(row => row.period_start));
  assert.ok(refreshed.every((row, i) => row.source_updated === '2026-09-01'
    && row.observation_id !== rows[i].observation_id));

  execFileSync('docker', [...psql, `DELETE FROM public.admins WHERE user_id = '${admin}'`]);
  assert.equal(review(adminJwt, 403), '');
  console.log('PASS B02 PostgREST authorizes the administrator and rejects guest, member, invalid JWT and revoked administrator; concurrent evidence becomes visible only after commit');
} finally {
  execFileSync('docker', ['rm', '-f', apiContainer]);
}
