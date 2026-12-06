import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
export const SOURCE='https://geo.api.gouv.fr/communes?fields=nom,code,centre,codesPostaux&format=json';
export const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const codeOK=v=>typeof v==='string'&&/^(?:\d{5}|2[AB]\d{3})$/.test(v);
const postalOK=v=>typeof v==='string'&&/^\d{5}$/.test(v);
const nameOK=v=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=160;
const MAX=32*1024*1024;
export function validate(reference,bytes,expected){
 if(!Buffer.isBuffer(bytes)||bytes.length>MAX||! /^[a-f0-9]{64}$/.test(expected??'')||sha256(bytes)!==expected)throw Error('Empreinte source non conforme');
 if(!Array.isArray(reference)||reference.length>50000)throw Error('Référentiel invalide');
 const refs=new Map();for(const r of reference){if(r?.country!=='FR'||!codeOK(r.code)||!nameOK(r.label)||refs.has(r.code))throw Error('Identité de référence invalide');refs.set(r.code,r.label);}
 const input=JSON.parse(bytes.toString('utf8'));if(!Array.isArray(input)||input.length>50000)throw Error('Export source invalide');
 const counts=new Map();for(const r of input){if(codeOK(r?.code))counts.set(r.code,(counts.get(r.code)||0)+1);}
 const accepted=[],rejected=[],seen=new Set();
 for(const r of input){const code=r?.code;if(codeOK(code))seen.add(code);let reason;
  if(!codeOK(code))reason='invalid_code';else if(counts.get(code)!==1)reason='duplicate_code';else if(!refs.has(code))reason='unknown_code';else if(r.nom!==refs.get(code))reason='name_conflict';
  const p=r?.centre?.coordinates;
  if(!reason&&(!Array.isArray(r.codesPostaux)||!r.codesPostaux.length||!r.codesPostaux.every(postalOK)))reason='invalid_postal';
  if(!reason&&(r.centre?.type!=='Point'||!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||Math.abs(p[0])>180||Math.abs(p[1])>90))reason='invalid_point';
  if(reason){rejected.push({code:codeOK(code)?code:null,reason});continue;}
  accepted.push({code,name:r.nom,postal:[...new Set(r.codesPostaux)].sort(),lat:p[1],lng:p[0],pointKind:'centre'});
 }
 accepted.sort((a,b)=>a.code<b.code?-1:a.code>b.code?1:0);rejected.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b),'en'));
 const missing=[...refs.keys()].filter(k=>!seen.has(k)).sort();
 return {schema:1,source:SOURCE,sourceSha256:expected,referenceCount:refs.size,sourceCount:input.length,complete:!missing.length&&!rejected.length&&accepted.length===refs.size,accepted,rejected,missing};
}
export async function capture(fetcher=fetch){
 const res=await fetcher(SOURCE,{redirect:'error',signal:AbortSignal.timeout(60000)});
 if(!res.ok||res.url!==SOURCE||!/^application\/json(?:;|$)/i.test(res.headers.get('content-type')||''))throw Error('Réponse officielle invalide');
 const declared=Number(res.headers.get('content-length'));if(declared>MAX)throw Error('Export trop volumineux');
 const chunks=[];let size=0;for await(const chunk of res.body){size+=chunk.length;if(size>MAX)throw Error('Export trop volumineux');chunks.push(Buffer.from(chunk));}
 const bytes=Buffer.concat(chunks);if(!Array.isArray(JSON.parse(bytes.toString('utf8'))))throw Error('Export source invalide');return bytes;
}
async function main(){
 const [mode,...args]=process.argv.slice(2);
 if(mode==='capture'&&args.length===1){const bytes=await capture();await mkdir(args[0],{recursive:true});await writeFile(`${args[0]}/communes.json`,bytes,{flag:'wx'});await writeFile(`${args[0]}/capture.json`,JSON.stringify({source:SOURCE,sha256:sha256(bytes),bytes:bytes.length,capturedAt:new Date().toISOString()},null,2)+'\n',{flag:'wx'});return;}
 if(mode==='validate'&&args.length===5){const [reference,refHash,source,sourceHash,out]=args;const refBytes=await readFile(reference);if(sha256(refBytes)!==refHash)throw Error('Empreinte référentiel non conforme');const prefix='// API Découpage administratif';const content=refBytes.toString('utf8');if(!content.startsWith(prefix)||!content.includes('export default ['))throw Error('Référentiel inattendu');const rows=JSON.parse(content.slice(content.indexOf('export default [')+15).trim().replace(/;$/,''));const report=validate(rows,await readFile(source),sourceHash);report.referenceSha256=refHash;await writeFile(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});if(!report.complete)process.exitCode=2;return;}
 throw Error('Usage: capture <dossier neuf> | validate <referentiel.mjs> <sha256-ref> <communes.json> <sha256-source> <rapport.json>');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
