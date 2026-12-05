// Offline fixture contract, not a live API client or a proof of provider snapshot immutability.
import {createHash,createPublicKey} from 'node:crypto';
import {dossier711,verifyCapture711} from './provider-admission-v711.mjs';
const fail=()=>{throw Error('Page contract refused');};
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k;
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const id=x=>typeof x==='string'&&/^fixture-[a-z0-9-]{1,60}$/.test(x);
const count=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max;
const hash=x=>createHash('sha256').update(x).digest('hex');
const cursor=x=>x===null||(Array.isArray(x)&&x.length>=1&&x.length<=10&&x.every(v=>typeof v==='string'&&v.length>=1&&v.length<=128||Number.isSafeInteger(v)));
export function scope712(s){if(!exact(s,'batch,dossierHash,format,origin,pageSize,window')||!id(s.batch)||!hex(s.dossierHash)||!['oa-after','dt-meta'].includes(s.format)||typeof s.origin!=='string'||!/^https:\/\/fixture-[a-z0-9-]+\.invalid\/$/.test(s.origin)||!count(s.pageSize,100)||s.pageSize===0||!exact(s.window,'from,until')||!Number.isSafeInteger(s.window.from)||!Number.isSafeInteger(s.window.until)||s.window.from<0||s.window.until<=s.window.from)fail();return hash(JSON.stringify({batch:s.batch,dossierHash:s.dossierHash,format:s.format,origin:s.origin,pageSize:s.pageSize,window:{from:s.window.from,until:s.window.until}}));}
const dtURL=(s,page)=>new URL('objects?page='+page+'&page_size='+s.pageSize+'&scope='+scope712(s),s.origin).href;
const uid=x=>typeof x==='string'&&/^[1-9][0-9]{0,15}$/.test(x);
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(x);
export function parsePage712(s,raw){
 scope712(s);if(!Buffer.isBuffer(raw)||raw.length<1||raw.length>131072)fail();let p;try{const str=raw.toString('utf8');if(!Buffer.from(str).equals(raw))fail();p=JSON.parse(str);}catch{fail();}
 if(!exact(p,'batch,index,previous,request,response,scopeHash')||p.batch!==s.batch||p.scopeHash!==scope712(s)||!count(p.index,32)||p.index===0||(p.index===1?p.previous!==null:!hex(p.previous)))fail();
 let total,next,ids,signals;
 if(s.format==='oa-after'){
  const r=p.response;if(!cursor(p.request)||!exact(r,'after,events,total')||!cursor(r.after)||!count(r.total,3200)||!Array.isArray(r.events)||r.events.length>s.pageSize)fail();
  total=r.total;next=r.after;ids=[];signals=[];for(const e of r.events){if(!exact(e,'kind,uid')||!uid(e.uid)||!['event','removed-record','cancelled-event'].includes(e.kind))fail();ids.push(e.uid);signals.push(e.kind==='removed-record'?'withdrawal-review':e.kind==='cancelled-event'?'event-status-review':'event-review');}
 }else{
  const r=p.response,m=r?.meta;if(!Number.isInteger(p.request)||p.request!==p.index||!exact(r,'meta,objects')||!exact(m,'next,page,page_size,previous,total,total_pages')||m.page!==p.index||m.page_size!==s.pageSize||!count(m.total,3200)||m.total_pages!==Math.max(1,Math.ceil(m.total/s.pageSize))||m.total_pages>32||p.index>m.total_pages||m.previous!==(p.index===1?null:dtURL(s,p.index-1))||m.next!==(p.index===m.total_pages?null:dtURL(s,p.index+1))||!Array.isArray(r.objects)||r.objects.length!==Math.min(s.pageSize,Math.max(0,m.total-(p.index-1)*s.pageSize)))fail();
  total=m.total;next=m.next===null?null:p.index+1;ids=[];signals=[];for(const e of r.objects){if(!exact(e,'uuid')||!uuid(e.uuid))fail();ids.push(e.uuid);signals.push('poi-review');}
 }
 if(new Set(ids).size!==ids.length||ids.length>total||(next!==null&&ids.length===0))fail();
 return {index:p.index,previous:p.previous,request:p.request,next,total,ids,signals,pageHash:hash(raw),bytes:raw.length};
}
export function chain712(s,pages){
 scope712(s);if(!Array.isArray(pages)||pages.length>32)fail();let next=s.format==='oa-after'?null:1,previous=null,total=null,terminal=false,seen=new Set(),cursors=new Set();const rows=[];
 for(const raw of pages){const p=parsePage712(s,raw);if(terminal||p.index!==rows.length+1||p.previous!==previous||JSON.stringify(p.request)!==JSON.stringify(next)||(total!==null&&p.total!==total))fail();for(const id of p.ids){if(seen.has(id))fail();seen.add(id);}total=p.total;if(seen.size>total||(p.next===null?seen.size!==total:seen.size>=total||total-seen.size>(32-p.index)*s.pageSize))fail();if(p.next!==null){const key=JSON.stringify(p.next);if(cursors.has(key)||key===JSON.stringify(p.request))fail();cursors.add(key);}next=p.next;previous=p.pageHash;terminal=next===null;rows.push(p);}
 return {scopeHash:scope712(s),pages:rows.length,records:seen.size,total,next,previous,terminal,publication:false,photoRights:false,providerSignature:false,rows};
}
// The SQL-anchored SPKI is read from the trusted current policy, not from an envelope.
export function verifyPage712(d,s,anchor,raw,envelope,now){
 if(!exact(anchor,'dossierHash,from,issuer,revision,spki,spkiHash,until')||anchor.dossierHash!==dossier711(d).digest||anchor.dossierHash!==s.dossierHash||d.origin!==s.origin||!count(anchor.revision,1024)||anchor.revision<1||typeof anchor.spki!=='string'||!/^302a300506032b6570032100[0-9a-f]{64}$/.test(anchor.spki)||hash(Buffer.from(anchor.spki,'hex'))!==anchor.spkiHash)fail();
 const key=createPublicKey({key:Buffer.from(anchor.spki,'hex'),format:'der',type:'spki'}),policy={dossierHash:anchor.dossierHash,key,keyId:anchor.issuer,from:anchor.from,until:anchor.until};if(!exact(envelope,'body,signature'))fail();const page=parsePage712(s,raw),receipt=verifyCapture711(d,policy,raw,{body:envelope.body,signature:envelope.signature},{scope:'fixture-page-v712',now});return {page,receipt,keyHash:anchor.spkiHash,revision:anchor.revision};
}
export function fixturePage712(s,index,previous,request,response){return Buffer.from(JSON.stringify({batch:s.batch,index,previous,request,response,scopeHash:scope712(s)}));}
