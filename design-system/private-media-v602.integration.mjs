import assert from 'node:assert/strict';
import { openLedger } from './private-media-ledger-v615.mjs';
import { createHash, createHmac } from 'node:crypto';
import {objectFilesAbsent,reconcileRetiredFile} from './private-media-object-files-v619.mjs';
import {join} from 'node:path';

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
const ledger = openLedger('/tmp/storage-integration-ledger.sqlite');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const objectName = key.slice(owner.length+1);
const neighboringName = '10000000-0000-0000-0000-000000000004.png';
const neighborPath = '/object/' + bucket + '/' + owner + '/' + neighboringName;
const bucketDirectory = join('/tmp/ravemap-objects','ravemap-fixture','ravemap-fixture',bucket);
const accountDir = account => join(bucketDirectory,account);
async function observe(account, bearer, generation, name=objectName) {
  const path = '/object/authenticated/' + bucket + '/' + account + '/' + name;
  const result = await request(path, {bearer});
  const proof = {account, id:name, generation};
  if (result.status === 200) {
    return {...proof, kind:'present', authoritative:true, bytes:result.bytes.length, digest:hash(result.bytes)};
  }
  // Storage masks missing and inaccessible objects. Neither proves that a delayed writer is fenced.
  return {...proof, kind:'unknown', authoritative:false};
}
async function verifyAfterRestart() {
  assert.equal(ledger.get(owner,objectName).state,'deleting');
  expectStatus(await request(object,upload),[400,403]);
  expectStatus(await request(privateDownload,{bearer:ownerToken}),[400,404]);
  assert.equal(ledger.usage(owner),image.length*2);
  const sibling = object.replace('/'+owner+'/', '/'+member+'/');
  expectStatus(await request(sibling,{...upload,bearer:memberToken}),[200,201]);
  assert.equal(await objectFilesAbsent(accountDir(member),objectName),false);
  assert.equal(await objectFilesAbsent(accountDir(owner),neighboringName),false);
  assert.equal(await objectFilesAbsent(accountDir(owner),objectName),true);
  // The harness queries the private tombstones and the Storage catalog, after
  // stopping old writers. The account directory contains a second live private object.
  const receipt = ledger.get(owner,objectName);
  const retiredKeys = new Set(process.env.RETIRED_EMPTY_KEYS.split('\n'));
  assert.equal(await reconcileRetiredFile(ledger,receipt,bucketDirectory,new Set()),'review');
  assert.equal(ledger.usage(owner),image.length*2);
  assert.equal(await reconcileRetiredFile(ledger,receipt,bucketDirectory,retiredKeys),'release');
  assert.equal(await reconcileRetiredFile(ledger,receipt,bucketDirectory,retiredKeys),'noop');
  assert.equal(ledger.usage(owner),image.length);
  assert.equal(ledger.get(owner,neighboringName).state,'stored');
  for (const [account,name,bearer] of [[owner,neighboringName,ownerToken],[member,objectName,memberToken]]) {
    const surviving=await request('/object/authenticated/'+bucket+'/'+account+'/'+name,{bearer});
    expectStatus(surviving,[200]);
    assert.deepEqual(surviving.bytes,image);
  }
  expectStatus(await request(sibling,{method:'DELETE',bearer:memberToken}),[200,204]);
  console.log('PASS fenced retry after restart, isolated names and confirmed one-time quota release');
}

async function verifyInitialUpload() {
  ledger.account(owner,image.length*2);
  assert.equal(ledger.reserve(owner,neighboringName,image.length,hash(image)),'reserved');
  const neighborUpload=ledger.begin(owner,neighboringName,1,'upload');
  expectStatus(await request(neighborPath,upload),[200,201]);
  const neighborProof=await observe(owner,ownerToken,neighborUpload.generation,neighboringName);
  assert.equal(ledger.reconcile(owner,neighboringName,neighborProof),'mark_stored');
  assert.equal(ledger.reserve(owner,objectName,image.length,hash(image)),'reserved');
  const uploading = ledger.begin(owner,objectName,1,'upload');
  expectStatus(await request(object, upload), [200, 201]);
  assert.equal(ledger.reconcile(owner,objectName,await observe(owner,memberToken,uploading.generation)),'review');
  assert.equal(ledger.reconcile(owner,objectName,await observe(owner,ownerToken,uploading.generation)),'mark_stored');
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
  assert.equal(await objectFilesAbsent(accountDir(owner),objectName),false);
  const deleting = ledger.begin(owner,objectName,ledger.get(owner,objectName).generation,'delete');
  expectStatus(await request(object, { method: 'DELETE', bearer: ownerToken }), [200, 204]);
  expectStatus(await request(privateDownload, { bearer: ownerToken }), [400, 404]);
  expectStatus(await request(signedPath), [400, 404]);
  assert.equal(ledger.reconcile(owner,objectName,await observe(owner,ownerToken,deleting.generation)),'review');
  assert.equal(ledger.usage(owner),image.length*2);
  assert.equal(await objectFilesAbsent(accountDir(owner),objectName),true);
  console.log('PASS A07 Storage HTTP private upload/download, MIME and size limits, deletion and signed URL invalidation');
}

try {
  if (process.argv.includes('--after-restart')) await verifyAfterRestart();
  else await verifyInitialUpload();
} finally { ledger.close(); }
