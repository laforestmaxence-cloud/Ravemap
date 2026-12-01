import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readdir } from 'node:fs/promises';

const owner = '00000000-0000-0000-0000-000000000001';
const member = '00000000-0000-0000-0000-000000000002';
const origin = 'http://127.0.0.1:5000';
const bucket = 'ravemap-private-media';
const key = owner + '/10000000-0000-0000-0000-000000000001.png';
const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=', 'base64');

function token(sub, is_anonymous = false) {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const message = encode({ alg: 'HS256', typ: 'JWT' }) + '.' + encode({
    role: 'authenticated', sub, is_anonymous, exp: Math.floor(Date.now() / 1000) + 300,
  });
  return message + '.' + createHmac('sha256', process.env.AUTH_JWT_SECRET).update(message).digest('base64url');
}

async function request(path, { method = 'GET', bearer, type, body } = {}) {
  const headers = {};
  if (bearer) headers.authorization = 'Bearer ' + bearer;
  if (type) headers['content-type'] = type;
  const response = await fetch(origin + path, { method, headers, body, signal: AbortSignal.timeout(10000) });
  return { status: response.status, bytes: Buffer.from(await response.arrayBuffer()) };
}

function expectStatus(result, allowed) {
  assert.ok(allowed.includes(result.status), `Unexpected status ${result.status}: ${result.bytes.toString().slice(0, 300)}`);
}

const ownerToken = token(owner);
const memberToken = token(member);
const object = '/object/' + bucket + '/' + key;
const privateDownload = '/object/authenticated/' + bucket + '/' + key;
const upload = { method: 'POST', bearer: ownerToken, type: 'image/png', body: image };
expectStatus(await request(object, upload), [200, 201]);
const own = await request(privateDownload, { bearer: ownerToken });
expectStatus(own, [200]);
assert.deepEqual(own.bytes, image);
expectStatus(await request(privateDownload, { bearer: memberToken }), [400, 403, 404]);
expectStatus(await request(privateDownload, { bearer: token(owner, true) }), [400, 403, 404]);
expectStatus(await request('/object/public/' + bucket + '/' + key), [400, 403, 404]);
expectStatus(await request(object, { method: 'PUT', bearer: ownerToken, type: 'image/png', body: image }), [400, 403, 404]);
expectStatus(await request(object.replace('000000000001.png', '000000000002.png'), {
  ...upload, type: 'text/plain',
}), [400, 415]);
expectStatus(await request(object.replace('000000000001.png', '000000000003.png'), {
  ...upload, body: Buffer.alloc(5242881),
}), [400, 413]);
expectStatus(await request(object, { method: 'DELETE', bearer: memberToken }), [400, 403, 404]);
expectStatus(await request(privateDownload, { bearer: ownerToken }), [200]);

const signPath = '/object/sign/' + bucket + '/' + key;
const signOptions = {
  method: 'POST', bearer: ownerToken, type: 'application/json', body: JSON.stringify({ expiresIn: 60 }),
};
expectStatus(await request(signPath, { ...signOptions, bearer: memberToken }), [400, 403, 404]);
const signed = await request(signPath, signOptions);
expectStatus(signed, [200]);
const signedPath = JSON.parse(signed.bytes).signedURL;
assert.ok(signedPath.startsWith('/object/sign/'));
const signedDownload = await request(signedPath);
expectStatus(signedDownload, [200]);
assert.deepEqual(signedDownload.bytes, image);
expectStatus(await request(object, { method: 'DELETE', bearer: ownerToken }), [200, 204]);
expectStatus(await request(privateDownload, { bearer: ownerToken }), [400, 404]);
expectStatus(await request(signedPath), [400, 404]);
const remaining = await readdir('/tmp/ravemap-objects', { recursive: true, withFileTypes: true });
assert.equal(remaining.filter(entry => entry.isFile()).length, 0);
console.log('PASS A07 Storage HTTP private upload/download, MIME and size limits, deletion and signed URL invalidation');
