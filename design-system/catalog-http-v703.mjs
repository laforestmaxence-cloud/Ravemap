// Fixture-only HTTP adapter; no production URL, credential or database connection accepted.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {pack,verify} from '../catalog-manifest-v703.mjs';
const exec=promisify(execFile),id=x=>typeof x==='string'&&/^[A-Za-z0-9._:-]{1,160}$/.test(x),hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const roles={reader:'b05_review_reader702',reviewer:'b05_reviewer702'};
const sqlSnapshot=`WITH e AS MATERIALIZED (SELECT * FROM b05_stage.export702), agg AS (SELECT coalesce(string_agg(line::text,E'\\n' ORDER BY kind,sort_key COLLATE "C")||E'\\n','') jsonl,count(*) FILTER(WHERE kind='observation') observations,count(*) FILTER(WHERE kind='state') states,encode(sha256(convert_to(coalesce(jsonb_agg(line ORDER BY sort_key COLLATE "C") FILTER(WHERE kind='observation')::text,'[]'),'UTF8')),'hex') version FROM e) SELECT jsonb_build_object('jsonl',jsonl,'observations',observations,'states',states,'version',version,'journal',(SELECT coalesce(jsonb_agg(to_jsonb(r) ORDER BY pair_key,revision),'[]') FROM b05_stage.review702 r)) FROM agg;`;
export async function dockerRegistry(name){
 if(!/^b05-v701-[0-9]+-[0-9]+$/.test(name))throw Error('Disposable container required');
 const {stdout}=await exec('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',name]);if(stdout.trim()!=='none')throw Error('Network isolation required');
 async function query(role,sql){if(!Object.hasOwn(roles,role))throw Error('Role');return (await exec('docker',['exec',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-U','postgres','-c',`SET ROLE ${roles[role]}; ${sql}`],{timeout:10000,maxBuffer:80*1024*1024})).stdout.trim();}
 return {snapshot:async role=>JSON.parse(await query(role,sqlSnapshot)),decide:async(role,d)=>{if(role!=='reviewer'||!validDecision(d))throw Error('Denied');try{await query(role,`INSERT INTO b05_stage.review702(snapshot,left_proof,right_proof,expected_revision,decision) VALUES ('${d.snapshot}','${d.leftProof}','${d.rightProof}',${d.expectedRevision},'${d.decision}');`);return true;}catch{return false;}}};
}
function validDecision(d){return d&&Object.keys(d).sort().join(',')==='decision,expectedRevision,leftProof,rightProof,snapshot'&&hex(d.snapshot)&&id(d.leftProof)&&id(d.rightProof)&&d.leftProof!==d.rightProof&&Number.isSafeInteger(d.expectedRevision)&&d.expectedRevision>=0&&d.expectedRevision<2147483647&&['separate','verify'].includes(d.decision);}
function pairsFor(snapshot,packed,now){const {audit}=verify(packed,now),byKey=new Map(audit.records.map(r=>[r.key,r])),states=new Map();for(const line of packed.jsonl.trim().split('\n').filter(Boolean)){const r=JSON.parse(line);if(r.kind==='state')states.set(JSON.stringify([r.source,r.occurrence]),r);}
 const journal=Array.isArray(snapshot.journal)?snapshot.journal:[];const revisions=new Map();for(const r of journal){const keys=JSON.parse(r.pair_key).map(x=>JSON.stringify(x)).sort();const k=JSON.stringify(keys);const old=revisions.get(k);if(!old||old.revision<r.revision)revisions.set(k,r);}
 const pairs=[];for(const group of audit.review){if(group.keys.length>100)continue;for(let i=0;i<group.keys.length;i++)for(let j=i+1;j<group.keys.length;j++){const a=group.keys[i],b=group.keys[j],left=byKey.get(a).current,right=byKey.get(b).current;if(left.title!==right.title)continue;const last=revisions.get(JSON.stringify([a,b].sort()));pairs.push({title:left.title,leftLabel:left.source+' · '+left.occurrence,rightLabel:right.source+' · '+right.occurrence,leftProof:states.get(a).currentProof,rightProof:states.get(b).currentProof,revision:last?.revision??0,lastDecision:last?.decision??null});if(pairs.length>1000)throw Error('Review limit');}}
 return {pairs,journal:journal.map(({snapshot,left_proof,right_proof,revision,reviewer,decided_at,decision})=>({snapshot,leftProof:left_proof,rightProof:right_proof,revision,reviewer,decidedAt:decided_at,decision}))};
}
export async function startReview({registry,now=Date.now,reader=randomBytes(32).toString('hex'),reviewer=randomBytes(32).toString('hex')}){
 if(!hex(reader)||!hex(reviewer)||reader===reviewer)throw Error('Invalid fixture tokens');
 const roleOf=req=>{const token=req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];if(!token)return null;return ['reader','reviewer'].find(r=>timingSafeEqual(Buffer.from(token),Buffer.from(r==='reader'?reader:reviewer)))??null;};
 let origin;const server=createServer(async(req,res)=>{const send=(status,value)=>{res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(JSON.stringify(value));};try{
 if(req.headers.host!==new URL(origin).host||(req.headers.origin&&req.headers.origin!==origin))return send(403,{error:'denied'});
 if(req.method==='GET'&&['/review.html','/catalog-review-v703.js'].includes(req.url)){const file=req.url==='/review.html'?'../tests/catalog-review-v703-fixture.html':'../catalog-review-v703.js';const content=await readFile(new URL(file,import.meta.url));res.writeHead(200,{'content-type':req.url.endsWith('.html')?'text/html; charset=utf-8':'application/javascript; charset=utf-8','cache-control':'no-store','content-security-policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'"});return res.end(content);}
 const role=roleOf(req);if(!role)return send(401,{error:'identity'});
 if(req.method==='GET'&&req.url==='/api/snapshot'){const t=now(),snapshot=await registry.snapshot(role),packed=pack(snapshot,t);return send(200,{...packed,...pairsFor(snapshot,packed,t),role});}
 if(req.method==='POST'&&req.url==='/api/decisions'){if(role!=='reviewer')return send(403,{error:'denied'});if(req.headers['content-type']!=='application/json')return send(415,{error:'format'});let chunks=[],size=0;for await(const chunk of req){size+=chunk.length;if(size>4096){send(413,{error:'size'});return;}chunks.push(chunk);}let d;try{d=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return send(400,{error:'format'});}if(!validDecision(d))return send(400,{error:'format'});return await registry.decide(role,d)?send(201,{ok:true}):send(409,{error:'unconfirmed'});}
 return send(404,{error:'not_found'});
 }catch{return send(503,{error:'unavailable'});}});
 server.requestTimeout=15000;await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});origin=`http://127.0.0.1:${server.address().port}`;return {origin,reader,reviewer,close:()=>new Promise(resolve=>server.close(resolve))};
}
