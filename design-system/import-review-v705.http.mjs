// Loopback-only synthetic review UI. No production auth, no SQL write or publication.
import {createServer} from 'node:http';
import {randomBytes,timingSafeEqual} from 'node:crypto';
const html=`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Revue privée des imports</title><style>body{font:16px system-ui;max-width:42rem;margin:2rem auto;padding:0 1rem;background:#18191c;color:#eee}input,button{font:inherit;padding:.6rem;margin:.3rem 0}article{border:1px solid #666;padding:1rem;margin:1rem 0;border-radius:8px;overflow-wrap:anywhere}button{cursor:pointer}p{line-height:1.5}</style><h1>Revue privée des imports</h1><p>Prototype synthétique : vérification uniquement, aucune publication.</p><label for="token">Jeton de revue</label><br><input id="token" type="password" autocomplete="off"><br><button id="open">Ouvrir la revue</button> <button id="refresh">Actualiser</button><p role="status" id="status">Session fermée</p><main id="items"></main><script src="/review.js"></script></html>`;
const script=`(()=>{'use strict';let token='',epoch=0;const status=document.querySelector('#status'),items=document.querySelector('#items'),input=document.querySelector('#token');const labels={KEY_UNKNOWN:'Clé inconnue',KEY_OUTSIDE_WINDOW:'Clé hors période',KEY_REVOKED:'Clé révoquée',PROOF_INVALID:'Preuve invalide'};async function api(path,body){const r=await fetch(path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'});if(!r.ok)throw Error('Revue indisponible');return r.json()}async function refresh(){const n=++epoch;items.replaceChildren();try{const rows=await api('/api/list',{});if(n!==epoch)return;for(const row of rows){const a=document.createElement('article'),h=document.createElement('h2'),p=document.createElement('p'),b=document.createElement('button');h.textContent=row.state==='verified'?'Preuve vérifiée — non publiée':labels[row.reason]||'Import refusé';p.textContent='Tentatives : '+row.attempts;a.append(h,p);if(row.state!=='verified'){b.textContent='Revérifier';b.onclick=async()=>{b.disabled=true;try{await api('/api/retry',{ticket:row.ticket});await refresh()}catch{status.textContent='Revue indisponible';b.disabled=false}};a.append(b)}items.append(a)}status.textContent='Revue autorisée'}catch{if(n===epoch){items.replaceChildren();status.textContent='Accès refusé ou revue indisponible'}}}document.querySelector('#open').onclick=()=>{token=input.value;input.value='';refresh()};document.querySelector('#refresh').onclick=refresh})();`;
export async function startImportReview705({review,policy,now}){
 if(typeof review?.list!=='function'||typeof review.retry!=='function'||typeof policy!=='function'||typeof now!=='function')throw Error('Review configuration required');
 const token=randomBytes(32).toString('hex');let origin;const verified=new Map();
 function send(res,status,body,type='application/json'){res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'",'Referrer-Policy':'no-referrer'});res.end(type==='application/json'?JSON.stringify(body):body);}
 const server=createServer(async(req,res)=>{try{
  if(!origin||req.headers.host!==new URL(origin).host)return send(res,403,{error:'denied'});
  if(req.method==='GET'&&req.url==='/review.html')return send(res,200,html,'text/html');
  if(req.method==='GET'&&req.url==='/review.js')return send(res,200,script,'text/javascript');
  if(req.method!=='POST'||!['/api/list','/api/retry'].includes(req.url))return send(res,404,{error:'not found'});
  const auth=Buffer.from(req.headers.authorization||''),expected=Buffer.from('Bearer '+token);if(auth.length!==expected.length||!timingSafeEqual(auth,expected)||(req.headers.origin&&req.headers.origin!==origin)||req.headers['content-type']!=='application/json')return send(res,403,{error:'denied'});
  let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>256)return send(res,413,{error:'invalid request'});}
  const body=JSON.parse(raw);if(!body||typeof body!=='object'||Array.isArray(body))return send(res,400,{error:'invalid request'});
  if(req.url==='/api/list'&&Object.keys(body).length===0)return send(res,200,review.list());
  if(req.url==='/api/retry'&&Object.keys(body).length===1&&typeof body.ticket==='string'&&/^[a-f0-9]{64}$/.test(body.ticket)){
   const result=review.retry(body.ticket,policy(),now());if(result.status==='verified')verified.set(body.ticket,result.candidate);
   return send(res,200,{status:result.status});
  }
  return send(res,400,{error:'invalid request'});
 }catch{return send(res,400,{error:'review unavailable'});}});
 server.requestTimeout=10000;server.headersTimeout=5000;
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});origin='http://127.0.0.1:'+server.address().port;
 // Only the trusted server-side owner may retrieve a candidate, never the HTTP client.
 return {origin,token,candidate:ticket=>verified.get(ticket),close:()=>new Promise((resolve,reject)=>{server.close(e=>e?reject(e):resolve());server.closeAllConnections();})};
}
