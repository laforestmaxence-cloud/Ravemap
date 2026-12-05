// Fixture-only loopback review. A committed lot is staged in B05, never published here.
import {createServer} from 'node:http';
import {randomBytes,timingSafeEqual} from 'node:crypto';
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const states=new Set(['pending','refused','committed']);
const reasons=new Set(['KEY_UNKNOWN','KEY_OUTSIDE_WINDOW','KEY_REVOKED','PROOF_INVALID','B05_REJECTED']);
function summary(x){
 if(!x||!hex(x.ticket)||!states.has(x.state)||!Number.isInteger(x.attempts)||x.attempts<0||x.attempts>100||(x.state==='pending')!==(x.attempts===0)||(x.state==='refused'?!reasons.has(x.reason):x.reason!==null))throw Error('Invalid diagnostic');
 return {ticket:x.ticket,state:x.state,attempts:x.attempts,reason:x.reason};
}
function status(x){
 if(!x||!Array.isArray(x.rows)||x.rows.length>32||!Number.isInteger(x.bytes)||x.bytes<0||x.bytes>16777216)throw Error('Invalid diagnostics');
 const rows=x.rows.map(summary);if(new Set(rows.map(r=>r.ticket)).size!==rows.length)throw Error('Duplicate diagnostic');
 return {rows,capacity:{tickets:rows.length,maxTickets:32,bytes:x.bytes,maxBytes:16777216,full:rows.length===32||x.bytes===16777216}};
}
const html=`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Revue privée durable</title><style>body{font:16px system-ui;max-width:45rem;margin:2rem auto;padding:0 1rem;background:#18191c;color:#eee}input,button{font:inherit;padding:.6rem;margin:.3rem 0;max-width:100%;box-sizing:border-box}label{display:block}article{border:1px solid #666;padding:1rem;margin:1rem 0;border-radius:8px;overflow-wrap:anywhere}button{cursor:pointer}button:disabled{cursor:default}p{line-height:1.5}</style><h1>Revue privée durable</h1><p>Environnement synthétique B05. Aucun événement publié par cette interface.</p><label for="read">Jeton de lecture</label><input id="read" type="password" autocomplete="off"><label for="action">Jeton d’action (facultatif)</label><input id="action" type="password" autocomplete="off"><div><button id="open">Ouvrir la revue</button> <button id="refresh">Actualiser</button> <button id="close">Fermer la session</button></div><p role="status" id="status">Session fermée</p><p id="capacity"></p><main id="items"></main><script src="/review.js"></script></html>`;
const script=`(()=>{'use strict';let read='',action='',epoch=0,busy=false;const $=s=>document.querySelector(s),items=$('#items'),status=$('#status'),capacity=$('#capacity');const labels={KEY_UNKNOWN:'Clé inconnue',KEY_OUTSIDE_WINDOW:'Clé hors période',KEY_REVOKED:'Clé révoquée',PROOF_INVALID:'Preuve invalide',B05_REJECTED:'Transition B05 refusée'};const clear=()=>{items.replaceChildren();capacity.textContent=''};async function api(path,token,body){const r=await fetch(path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'});if(!r.ok)throw Error(String(r.status));return r.json()}async function refresh(){const n=++epoch;clear();status.textContent='Lecture en cours';try{const data=await api('/api/list',read,{});if(n!==epoch)return;capacity.textContent=data.capacity.tickets+' / 32 tickets · '+data.capacity.bytes+' / 16777216 octets'+(data.capacity.full?' — File saturée : aucun ticket supprimé':'');for(const row of data.rows){const card=document.createElement('article'),h=document.createElement('h2'),p=document.createElement('p'),id=document.createElement('p'),b=document.createElement('button');h.textContent=row.state==='committed'?'Validé en staging — non publié':row.state==='pending'?'En attente':labels[row.reason];id.textContent='Ticket : '+row.ticket;p.textContent='Tentatives : '+row.attempts;card.append(h,id,p);if(row.state!=='committed'&&row.attempts<100&&action){b.textContent='Relancer';b.disabled=busy;b.onclick=async()=>{if(busy||n!==epoch)return;busy=true;for(const btn of items.querySelectorAll('button'))btn.disabled=true;status.textContent='Vérification en cours';try{await api('/api/retry',action,{ticket:row.ticket});if(n===epoch){busy=false;await refresh()}}catch{if(n===epoch){clear();status.textContent='Résultat non confirmé. Actualisez avant toute nouvelle tentative.'}}finally{busy=false}};card.append(b)}items.append(card)}status.textContent='Revue autorisée'}catch{if(n===epoch){clear();status.textContent='Accès refusé ou revue indisponible. Actualisez pour réessayer.'}}}$('#open').onclick=()=>{if(busy)return;read=$('#read').value;action=$('#action').value;$('#read').value=$('#action').value='';refresh()};$('#refresh').onclick=()=>{if(!busy)refresh()};$('#close').onclick=()=>{++epoch;read=action='';$('#read').value=$('#action').value='';clear();status.textContent='Session fermée'};})();`;
export async function startImportReview707(queue){
 if(typeof queue?.status!=='function'||typeof queue.retry!=='function')throw Error('Review configuration required');
 const readToken=randomBytes(32).toString('hex'),actionToken=randomBytes(32).toString('hex');let origin,reads=0;const actions=new Set();
 function send(res,code,body,type='application/json'){if(res.destroyed||res.writableEnded)return;res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'",'Referrer-Policy':'no-referrer'});res.end(type==='application/json'?JSON.stringify(body):body);}
 const matches=(value,token)=>{const a=Buffer.from(value||''),b=Buffer.from('Bearer '+token);return a.length===b.length&&timingSafeEqual(a,b);};
 const server=createServer(async(req,res)=>{
  if(!origin||req.headers.host!==new URL(origin).host)return send(res,403,{error:'DENIED'});
  if(req.method==='GET'&&req.url==='/review.html')return send(res,200,html,'text/html');
  if(req.method==='GET'&&req.url==='/review.js')return send(res,200,script,'text/javascript');
  if(req.method!=='POST'||!['/api/list','/api/retry'].includes(req.url))return send(res,404,{error:'NOT_FOUND'});
  const retry=req.url==='/api/retry';
  if(!matches(req.headers.authorization,retry?actionToken:readToken)||(req.headers.origin&&req.headers.origin!==origin)||req.headers['content-type']!=='application/json')return send(res,403,{error:'DENIED'});
  let body;try{const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>256)return send(res,413,{error:'INVALID_REQUEST'});chunks.push(chunk);}body=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return send(res,400,{error:'INVALID_REQUEST'});}
  if(!body||typeof body!=='object'||Array.isArray(body)||(!retry&&Object.keys(body).length!==0)||(retry&&(Object.keys(body).length!==1||!hex(body.ticket))))return send(res,400,{error:'INVALID_REQUEST'});
  if(!retry){if(reads>=4)return send(res,429,{error:'BUSY'});reads++;try{return send(res,200,status(await queue.status()));}catch{return send(res,503,{error:'UNAVAILABLE'});}finally{reads--;}}
  if(actions.has(body.ticket))return send(res,409,{error:'IN_PROGRESS'});
  if(actions.size>=2)return send(res,429,{error:'BUSY'});
  actions.add(body.ticket);try{const result=summary(await queue.retry(body.ticket));if(result.ticket!==body.ticket||result.state==='pending')throw Error('Unconfirmed');return send(res,200,result);}catch{return send(res,503,{error:'OUTCOME_UNCONFIRMED'});}finally{actions.delete(body.ticket);}
 });
 server.requestTimeout=10000;server.headersTimeout=5000;server.maxConnections=32;
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});origin='http://127.0.0.1:'+server.address().port;
 return {origin,readToken,actionToken,close:()=>new Promise((resolve,reject)=>{server.close(e=>e?reject(e):resolve());server.closeAllConnections();})};
}
