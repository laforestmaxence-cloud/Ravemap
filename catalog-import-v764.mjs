import {verifyCapture711} from './design-system/provider-admission-v711.mjs';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const clean=x=>typeof x==='string'?x.trim():'';
const instant=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,19)===x.slice(0,19);
export function importFixture764(captures,{dossier,policy,now}={}){
 if(!Array.isArray(captures)||!captures.length||captures.length>100)throw Error('Invalid batch');
 const rows=new Map(),rejected=[],proofs=[],conflicts=new Set();let expected=null,total=null,received=0;
 for(const [index,c] of captures.entries()){
  const proof=verifyCapture711(dossier,policy,c.bytes,c.envelope,{scope:'fixture-catalog',now});
  const page=JSON.parse(c.bytes.toString('utf8'));
  if(page.schema!==1||page.cursor!==expected||!Array.isArray(page.events)||page.events.length>1000||!Number.isSafeInteger(page.total)||page.total<0||page.total>100000||index>0&&page.total!==total||page.next!==null&&page.next!=='page-'+(index+2)||index<captures.length-1&&page.next===null)throw Error('Invalid page chain');
  total=page.total;expected=page.next;received+=page.events.length;proofs.push(proof.attestationHash);
  for(const e of page.events){
   const id=clean(e?.id),title=clean(e?.title),city=clean(e?.city);
   if(!/^fixture-[a-z0-9-]{1,60}$/.test(id)||!title||!city||!instant(e.start_at)||!instant(e.end_at)||Date.parse(e.end_at)<Date.parse(e.start_at)||e.status!=='scheduled'){rejected.push({id:id||null,reason:'invalid-or-ambiguous'});continue;}
   const point=Number.isFinite(e.lat)&&Number.isFinite(e.lon)&&Math.abs(e.lat)<=90&&Math.abs(e.lon)<=180&&(e.lat!==0||e.lon!==0);
   const row={id,title,description:clean(e.description),start_at:e.start_at,end_at:e.end_at,venues:{city,address:clean(e.address),latitude:point?e.lat:null,longitude:point?e.lon:null},synthetic:true};
   const fingerprint=hash(JSON.stringify(row));
   if(rows.has(id)&&rows.get(id).fingerprint!==fingerprint)conflicts.add(id);
   if(!rows.has(id))rows.set(id,{row,fingerprint,proof:proof.attestationHash});
  }
 }
 if(expected!==null||received!==total)throw Error('Incomplete batch');
 for(const id of conflicts){rows.delete(id);rejected.push({id,reason:'conflicting-identity'});}
 return {events:[...rows.values()].map(x=>({...x.row,fixtureProof:x.proof})),rejected,proofs,received,publicationAllowed:false,mode:'fixture-only'};
}
