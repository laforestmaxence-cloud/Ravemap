import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {wishLedger} from '../desire-wish-ledger.mjs';
import {wishService} from '../desire-wish-service.mjs';

test('private service authenticates concurrent votes, isolates rows and fences erased accounts', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  let time = 100;
  const geoId = 'FR-69123', category = 'art';
  const ledger = wishLedger(db, {territories:[geoId], categories:[category], now:()=>time});
  const host = wishService(ledger,db,{now:()=>time});
  const owner = randomUUID(), a = host.issue(owner,500), b = host.issue(randomUUID(),500);
  const post = (token,body) => host.handle(new Request('http://localhost/private/wishes',{
    method:'POST', headers:{authorization:'Bearer '+token,'content-type':'application/json'}, body:JSON.stringify(body)
  }));
  const vote = {action:'vote',geoId,category,consent:true,activity:'Gravure'};
  assert.equal((await post('invalid',vote)).status,401);
  assert.equal((await post(a,{...vote, owner})).status,400);
  const responses = await Promise.all([post(a,vote),post(a,vote),post(b,vote)]);
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,200,409]);
  assert.equal(ledger.operator.review().rows.length,0);
  assert.equal((await post(a,{action:'review'})).status,400);
  assert.equal((await post(a,{action:'erase'})).status,200);
  assert.equal((await post(a,{action:'list'})).status,401);
  assert.throws(()=>host.issue(owner.toUpperCase(),500),/Account unavailable/);
  assert.equal(db.prepare('SELECT count(*) n FROM wish_session WHERE owner=?').get(owner).n,0);
  const other = await post(b,{action:'list'});
  assert.equal(other.headers.get('cache-control'),'no-store');
  assert.equal((await other.json()).rows.length,1);
  time = 500;
  assert.equal((await post(b,vote)).status,401);
});

test('loopback HTTP rechecks a revoked session when a delayed request finishes', async t => {
  const {createServer} = await import('node:http');
  const {Readable} = await import('node:stream');
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const ledger = wishLedger(db, {territories:['FR-69123'], categories:['art']});
  const host = wishService(ledger,db);
  const token = host.issue(randomUUID(), Date.now()+60000);
  const started = Promise.withResolvers();
  const server = createServer(async (req,res) => {
    const pending = host.handle(new Request('http://localhost'+req.url, {
      method:req.method, headers:req.headers, body:Readable.toWeb(req), duplex:'half'
    }));
    started.resolve();
    const response = await pending;
    res.writeHead(response.status,Object.fromEntries(response.headers));
    res.end(await response.text());
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  t.after(() => new Promise(resolve=>server.close(resolve)));
  const {request} = await import('node:http');
  const complete = Promise.withResolvers();
  const client = request({hostname:'127.0.0.1', port:server.address().port, path:'/private/wishes', method:'POST',
    headers:{authorization:'Bearer '+token,'content-type':'application/json'}}, res => {
    res.resume();
    complete.resolve(res.statusCode);
  });
  client.on('error',complete.reject);
  client.write('{"action":"vote",');
  await started.promise;
  host.invalidate(token);
  client.end('"geoId":"FR-69123","category":"art","consent":true}');
  assert.equal(await complete.promise,401);
  assert.equal(db.prepare('SELECT count(*) AS n FROM wish_member').get().n,0);
});

test('the private review threshold is recalculated when a member withdraws', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const geoId = 'FR-69123', category = 'art';
  const ledger = wishLedger(db, {territories:[geoId], categories:[category], minimum:2});
  const host = wishService(ledger,db);
  const tokens = Array.from({length:10},()=>host.issue(randomUUID(),Date.now()+60000));
  function submit(token, action) {
    const body = {action,geoId,category,activity:'Gravure'};
    if (action !== 'withdraw') body.consent = true;
    return host.handle(new Request('http://localhost/private/wishes',{method:'POST',
      headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(body)}));
  }
  for(const token of tokens.slice(1)) assert.equal((await submit(token,'vote')).status,200);
  assert.deepEqual(ledger.operator.review().rows,[]);
  assert.equal((await submit(tokens[0],'vote')).status,200);
  const [row] = ledger.operator.review().rows;
  assert.ok(row);
  assert.ok(!JSON.stringify(row).includes('Gravure'));
  assert.ok(ledger.operator.approve(row.id,true).ok);
  assert.equal((await submit(tokens[0],'withdraw')).status,200);
  assert.deepEqual(ledger.operator.review().rows,[]);
});

test('a failed account cleanup preserves the vote and both active sessions until retry',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  const ledger=wishLedger(db,{territories:['FR-69123'],categories:['art']});
  let fail=true;
  const host=wishService(ledger,db,{onErase(){if(fail)throw Error('fixture');}});
  const owner=randomUUID(), first=host.issue(owner,Date.now()+60000), second=host.issue(owner,Date.now()+60000);
  const post=(token,body)=>host.handle(new Request('http://localhost/private/wishes',{method:'POST',
    headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(body)}));
  assert.equal((await post(first,{action:'vote',geoId:'FR-69123',category:'art',consent:true})).status,200);
  assert.equal((await post(first,{action:'erase'})).status,503);
  assert.equal((await (await post(second,{action:'list'})).json()).rows.length,1);
  fail=false;
  assert.equal((await post(first,{action:'erase'})).status,200);
  assert.equal((await post(second,{action:'list'})).status,401);
  assert.equal(db.prepare('SELECT count(*) n FROM wish_member').get().n,0);
});
