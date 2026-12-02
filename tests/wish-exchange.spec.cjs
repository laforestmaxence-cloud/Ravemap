const {test,expect} = require('@playwright/test');
const {createServer} = require('node:http');
const {generateKeyPairSync,randomUUID,sign} = require('node:crypto');
const {DatabaseSync} = require('node:sqlite');
const {Readable} = require('node:stream');

test('le navigateur renouvelle sa session signée puis change de compte', async ({page}) => {
  const {wishLedger} = await import('../desire-wish-ledger.mjs');
  const {wishService} = await import('../desire-wish-service.mjs');
  const {wishExchange} = await import('../desire-wish-identity.mjs');
  const db = new DatabaseSync(':memory:');
  const service = wishService(wishLedger(db,{territories:['FR-69123'],categories:['art']}),db);
  const issuer = generateKeyPairSync('ed25519');
  const exchange = wishExchange(service,issuer.publicKey);
  function grant(owner) {
    const iat = Date.now();
    const raw = JSON.stringify({aud:'today-wish-isolated',sub:owner,jti:randomUUID(),iat,exp:iat+60000});
    return {raw,signature:sign(null,Buffer.from(raw),issuer.privateKey).toString('base64url')};
  }
  const server = createServer(async (req,res) => {
    if(req.method==='GET' && req.url==='/') {
      res.writeHead(200,{'content-type':'text/html'});return res.end('<title>Fixture RaveWish</title>');
    }
    if(req.method!=='POST'){res.writeHead(404);return res.end();}
    const request = new Request('http://localhost'+req.url,{
      method:'POST',headers:req.headers,body:Readable.toWeb(req),duplex:'half'
    });
    if(req.url==='/exchange') {
      const {raw,signature,previous} = await request.json();
      const token = exchange(raw,signature,previous);
      res.writeHead(token?200:401,{'content-type':'application/json','cache-control':'no-store'});
      return res.end(JSON.stringify({token}));
    }
    const reply = await service.handle(request);
    res.writeHead(reply.status,Object.fromEntries(reply.headers));res.end(await reply.text());
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
    await page.goto('http://127.0.0.1:'+server.address().port);
    const a = randomUUID();
    const result = await page.evaluate(async grants=>{
      async function post(path,body,token) {
        const reply = await fetch(path,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+(token||'')},body:JSON.stringify(body)});
        return {status:reply.status,data:await reply.json()};
      }
      const first = (await post('/exchange',grants[0])).data.token;
      const vote = await post('/private/wishes',{action:'vote',geoId:'FR-69123',category:'art',consent:true},first);
      const second = (await post('/exchange',{...grants[1],previous:first})).data.token;
      const mine = await post('/private/wishes',{action:'list'},second);
      const third = (await post('/exchange',{...grants[2],previous:second})).data.token;
      const stale = await post('/private/wishes',{action:'list'},second);
      const fresh = await post('/private/wishes',{action:'list'},third);
      return [vote.status,mine.data.rows.length,stale.status,fresh.data.rows.length];
    },[grant(a),grant(a),grant(randomUUID())]);
    expect(result).toEqual([200,1,401,0]);
  } finally {server.closeAllConnections();await new Promise(resolve=>server.close(resolve));db.close();}
});
