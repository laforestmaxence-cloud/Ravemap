// Disposable demo. Only synthetic accounts and loopback requests are accepted.
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID, randomBytes, createHash, generateKeyPairSync, sign} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {Readable} from 'node:stream';
import {pathToFileURL} from 'node:url';
import {wishService} from '../desire-wish-service.mjs';
import {wishLedger} from '../desire-wish-ledger.mjs';
import {wishExchange} from '../desire-wish-identity.mjs';
import communes from '../assets/ravewish-communes-fr.mjs';

export async function startWishDemo({now = Date.now} = {}) {
  const db = new DatabaseSync(':memory:');
  const service = wishService(wishLedger(db,{territories:communes.map(c=>'FR-'+c.code),categories:['art'],now}),db,{now,onErase(owner){
    db.prepare('DELETE FROM demo_erased WHERE expires<=?').run(now());
    db.prepare('INSERT INTO demo_erased SELECT digest,expires FROM demo_refresh WHERE owner=? AND expires>?').run(owner,now());
    db.prepare('DELETE FROM demo_refresh WHERE owner=?').run(owner);
  }});
  const keys = generateKeyPairSync('ed25519');
  const exchange = wishExchange(service,keys.publicKey,now);
  const digest = value => createHash('sha256').update(value).digest('hex');
  db.exec('CREATE TABLE demo_refresh (digest TEXT PRIMARY KEY, owner TEXT NOT NULL, expires INTEGER NOT NULL, access_digest TEXT NOT NULL)');
  db.exec(`CREATE TRIGGER demo_refresh_removed AFTER DELETE ON demo_refresh BEGIN
    DELETE FROM wish_session WHERE digest=OLD.access_digest;
  END;
  CREATE TRIGGER demo_refresh_rotated AFTER UPDATE OF access_digest ON demo_refresh BEGIN
    DELETE FROM wish_session WHERE digest=OLD.access_digest;
  END;`);
  db.exec('CREATE TABLE demo_erased (digest TEXT PRIMARY KEY, expires INTEGER NOT NULL)');
  function issue(id,deadline=Infinity) {
    const iat=now();
    const raw=JSON.stringify({sub:id,jti:randomUUID(),aud:'today-wish-isolated',iat,exp:Math.min(iat+300000,deadline)});
    return exchange(raw,sign(null,Buffer.from(raw),keys.privateKey).toString('base64url'));
  }
  const files = new Set(['/desire-wish-ui.mjs','/desire-wish-model.mjs','/desire-wish-store.mjs','/desire-wish-http.mjs','/assets/ravewish-communes-fr.mjs','/automation/wish-demo-client.mjs']);
  let origin;
  const server = createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'");
    if ('http://'+req.headers.host !== origin || (req.method==='POST' && req.headers.origin!==origin)) {
      res.writeHead(403);return res.end();
    }
    try {
      if(req.method==='GET' && req.url==='/') {
        res.setHeader('Content-Type','text/html; charset=utf-8');
        return res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RaveWish privé</title><h1>RaveWish · compte fictif</h1><main></main><script type="module" src="/automation/wish-demo-client.mjs"></script></html>');
      }
      if(req.method==='GET' && files.has(req.url)) {
        res.setHeader('Content-Type','text/javascript');
        return res.end(await readFile(new URL('..'+req.url,import.meta.url)));
      }
      if(req.method==='POST' && req.url==='/demo-session') {
        const id=randomUUID(), refresh=randomBytes(32).toString('hex'), token=issue(id);
        db.prepare('DELETE FROM demo_refresh WHERE expires<=?').run(now());
        db.prepare('INSERT INTO demo_refresh VALUES (?,?,?,?)').run(digest(refresh),id,now()+1800000,digest(token));
        res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({id,token,refresh}));
      }
      if(req.method==='POST' && req.url==='/demo-erased') {
        const match=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || '');
        const receipt=match && db.prepare('SELECT 1 FROM demo_erased WHERE digest=? AND expires>?').get(digest(match[1]),now());
        res.writeHead(receipt?204:404);return res.end();
      }
      if(req.method==='POST' && ['/demo-renew','/demo-end'].includes(req.url)) {
        const match=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || '');
        const key=match && digest(match[1]);
        const row=key && db.prepare('SELECT * FROM demo_refresh WHERE digest=? AND expires>?').get(key,now());
        if(!row){res.writeHead(401);return res.end();}
        if(req.url==='/demo-end'){
          db.prepare('DELETE FROM demo_refresh WHERE digest=?').run(key);
          res.writeHead(204);return res.end();
        }
        const token=issue(row.owner,row.expires);
        db.prepare('UPDATE demo_refresh SET access_digest=? WHERE digest=?').run(digest(token),key);
        res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({id:row.owner,token}));
      }
      if(req.method==='POST' && req.url==='/private/wishes') {
        const response=await service.handle(new Request(origin+req.url,{method:'POST',headers:req.headers,body:Readable.toWeb(req),duplex:'half'}));
        res.writeHead(response.status,Object.fromEntries(response.headers));return res.end(await response.text());
      }
      res.writeHead(404);res.end();
    } catch {res.writeHead(503);res.end();}
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  origin='http://127.0.0.1:'+server.address().port;
  return {origin,async close(){server.closeAllConnections();await new Promise(r=>server.close(r));db.close();}};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) console.log((await startWishDemo()).origin);
