import './catalog-quality-v700.js';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9._:-]{1,160}$/.test(x);
const stamp=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===keys.split(',').sort().join(',');
const key=(x)=>JSON.stringify([x.source,x.occurrence]);
export function readRegistry(text,{now,staleMs}={}){
 if(typeof text!=='string'||text.length>64*1024*1024)throw Error('Export size');
 const lines=text.endsWith('\n')?text.slice(0,-1).split('\n'):text.split('\n');
 if(lines.length>200000)throw Error('Export row limit');
 const proofs=new Map(),states=new Map();
 for(const line of lines){if(line.length>16384||!line)throw Error('Malformed JSONL');const x=JSON.parse(line);
  if(x.kind==='observation'){
   if(!exact(x,'kind,proofId,origin,row')||!id(x.proofId)||proofs.has(x.proofId)||!exact(x.row,'source,occurrence,updated,observed,status,title,start,end,venue,department,verified,url')||x.row.verified!==true||typeof x.origin!=='string'||!/^https:\/\/[a-z0-9.-]+\/$/.test(x.origin)||typeof x.row.url!=='string'||!x.row.url.startsWith(x.origin)||new URL(x.row.url).origin+'/'!==x.origin)throw Error('Invalid provenance');
   proofs.set(x.proofId,x.row);
  }else if(x.kind==='state'){
   if(!exact(x,'kind,source,occurrence,state,updated,observed,currentProof')||!id(x.source)||!id(x.occurrence)||!stamp(x.updated)||!stamp(x.observed)||!['scheduled','cancelled','postponed','review'].includes(x.state)||states.has(key(x)))throw Error('Invalid state');states.set(key(x),x);
  }else throw Error('Unknown export row');
 }
 const audit=globalThis.TodayCatalogQuality700.analyze([...proofs.values()],{now,staleMs});
 if(audit.counts.invalid||audit.counts.unverified||audit.records.length!==states.size)throw Error('Incomplete or invalid export');
 const provenance=new Map();for(const [proofId,row] of proofs){const k=key(row);if(!provenance.has(k))provenance.set(k,[]);provenance.get(k).push(proofId);}
 for(const r of audit.records){const s=states.get(r.key),latest=r.history.at(-1);if(!s||s.state!==r.state||s.updated!==latest.updated||s.observed!==latest.observed)throw Error('SQL/Node state mismatch');
  if(r.state==='review'){if(s.currentProof!==null)throw Error('Conflict proof mismatch');}
  else{const p=proofs.get(s.currentProof);if(!p||key(p)!==r.key||Object.keys(r.current).some(k=>p[k]!==r.current[k]))throw Error('Current provenance mismatch');}
 }
 return {audit,provenance:[...provenance].map(([key,ids])=>({key,proofIds:ids.sort()})).sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0)};
}
