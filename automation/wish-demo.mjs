// Disposable demo. Only synthetic accounts and loopback requests are accepted.
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID, generateKeyPairSync, sign} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {Readable} from 'node:stream';
import {pathToFileURL} from 'node:url';
import {wishService} from '../desire-wish-service.mjs';
import {wishLedger} from '../desire-wish-ledger.mjs';
import {wishExchange} from '../desire-wish-identity.mjs';
import communes from '../assets/ravewish-communes-fr.mjs';

export async function startWishDemo() {
  const db = new DatabaseSync(':memory:');
  const service = wishService(wishLedger(db,{territories:communes.map(c=>'FR-'+c.code),categories:['art']}),db);
  const keys = generateKeyPairSync('ed25519');
  const exchange = wishExchange(service,keys.publicKey);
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
        const id=randomUUID(), iat=Date.now();
        const raw=JSON.stringify({sub:id,jti:randomUUID(),aud:'today-wish-isolated',iat,exp:iat+300000});
        const token=exchange(raw,sign(null,Buffer.from(raw),keys.privateKey).toString('base64url'));
        res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({id,token}));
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
