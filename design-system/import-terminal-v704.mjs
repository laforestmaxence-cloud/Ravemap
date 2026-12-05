// Fixture contract only: no real provider mapping, licence or network access.
import {createHash,verify} from 'node:crypto';
const fail=()=>{throw Error('Invalid terminal import or event proof');};
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k.split(',').sort().join(',');
const id=x=>typeof x==='string'&&/^[A-Za-z0-9._:-]{1,120}$/.test(x);
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const stamp=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
export const digest704=x=>createHash('sha256').update(x).digest('hex');
function decode(x,max){if(typeof x!=='string'||x.length>Math.ceil(max*4/3)||!/^[A-Za-z0-9_-]+$/.test(x))fail();const b=Buffer.from(x,'base64url');if(b.length>max||b.toString('base64url')!==x)fail();return b;}
function parse(b){try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));}catch{fail();}}
function signed(e,key,max){if(!exact(e,'body,signature'))fail();const b=decode(e.body,max),s=decode(e.signature,64);if(s.length!==64||!verify(null,b,key,s))fail();return {data:parse(b),hash:digest704(b)};}
export function verifyTerminal704(bundle,{key,source,origin,now}={}){
 if(key?.type!=='public'||key.asymmetricKeyType!=='ed25519'||!id(source)||typeof origin!=='string'||!/^https:\/\/[a-z0-9.-]+\.invalid\/$/.test(origin)||!Number.isSafeInteger(now)||!exact(bundle,'manifest,pages')||!Array.isArray(bundle.pages)||bundle.pages.length>32)fail();
 const {data:m,hash:batchHash}=signed(bundle.manifest,key,32768);
 if(!exact(m,'schema,kind,source,origin,batch,scope,issued,terminal,pages,observations')||m.schema!==1||m.kind!=='synthetic-terminal'||m.source!==source||m.origin!==origin||!id(m.batch)||!id(m.scope)||!stamp(m.issued)||Date.parse(m.issued)>now||now-Date.parse(m.issued)>86400000||m.terminal!==true||!Array.isArray(m.pages)||m.pages.length!==bundle.pages.length||m.pages.length<1||!Number.isSafeInteger(m.observations)||m.observations<0||m.observations>1000)fail();
 const rows=[],seenProof=new Set(),seenCursor=new Set();let cursor=null,total=0;
 for(let i=0;i<m.pages.length;i++){
  const d=m.pages[i],b=decode(bundle.pages[i],262144);total+=b.length;if(total>4*1024*1024||!exact(d,'index,sha256,count')||d.index!==i||!hex(d.sha256)||d.sha256!==digest704(b)||!Number.isSafeInteger(d.count)||d.count<0)fail();
  const p=parse(b);if(!exact(p,'schema,source,batch,index,cursor,next,items')||p.schema!==1||p.source!==source||p.batch!==m.batch||p.index!==i||p.cursor!==cursor||!Array.isArray(p.items)||p.items.length!==d.count)fail();
  if(i===m.pages.length-1){if(p.next!==null)fail();}else{if(!id(p.next)||seenCursor.has(p.next)||p.items.length===0)fail();seenCursor.add(p.next);}
  cursor=p.next;
  for(const envelope of p.items){const {data:e,hash:proofId}=signed(envelope,key,16384);if(seenProof.has(proofId))fail();seenProof.add(proofId);
   if(!exact(e,'schema,kind,source,origin,occurrence,identityKind,updated,observed,status,signal,predecessor,title,start,end,venue,department,url,license')||e.schema!==1||e.kind!=='synthetic-event'||e.source!==source||e.origin!==origin||e.identityKind!=='stable-occurrence'||!id(e.occurrence)||![e.updated,e.observed,e.start,e.end].every(stamp)||e.updated>e.observed||e.observed>m.issued||e.end<=e.start||typeof e.title!=='string'||!e.title.trim()||e.title.length>250||!id(e.venue)||typeof e.department!=='string'||!/^(2[AB]|[0-9]{2,3})$/.test(e.department)||typeof e.url!=='string'||e.url.length>2048||!e.url.startsWith(origin)||new URL(e.url).origin+'/'!==origin||/[\s\\]/u.test(e.url)||!exact(e.license,'id,scope,expires')||e.license.id!=='fixture-event-only'||e.license.scope!=='event'||!stamp(e.license.expires)||Date.parse(e.license.expires)<=now)fail();
   if(!({scheduled:['scheduled','reinstated'],cancelled:['cancelled'],postponed:['postponed']}[e.status]||[]).includes(e.signal)|| (e.signal==='scheduled'?e.predecessor!==null:!hex(e.predecessor)))fail();
   rows.push({proofId,...e});
  }
 }
 if(rows.length!==m.observations)fail();
 rows.sort((a,b)=>a.updated.localeCompare(b.updated)||a.proofId.localeCompare(b.proofId));
 return {schema:1,batch:m.batch,source,origin,scope:m.scope,batchHash,keyId:digest704(key.export({type:'spki',format:'der'})),observations:rows.length,bundle,rows};
}
