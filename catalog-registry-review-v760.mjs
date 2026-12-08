import {verify} from './catalog-manifest-v703.mjs';
import {diagnoseCatalog} from './catalog-v760.mjs';
// B05 snapshot parity is not B01 licensing or B02 provider admission.
// This read-only bridge never promotes the registry's synthetic verification to real rights.
export function reviewRegistry(snapshot,{now,locations=[],maxAgeDays=30}={}){
 const clock=Date.parse(now);if(!Number.isFinite(clock)||!Array.isArray(locations))throw new TypeError('Invalid review input');
 const {audit,provenance}=verify(snapshot,clock),byKey=new Map();
 for(const row of locations){if(!row||typeof row.source!=='string'||typeof row.occurrence!=='string')throw new TypeError('Invalid location key');const key=JSON.stringify([row.source,row.occurrence]);if(byKey.has(key))throw new Error('Ambiguous location');byKey.set(key,row);}
 const proofs=new Map(provenance.map(p=>[p.key,p.proofIds]));
 const rows=audit.records.map(r=>{const current=r.current||r.history.at(-1),loc=byKey.get(r.key);return {source:current.source,occurrenceId:current.occurrence,region:current.department,provenanceRef:proofs.get(r.key)?.join(','),licenseRef:null,lat:loc?.lat,lon:loc?.lon,updatedAt:current.updated,startAt:current.start,status:r.state==='scheduled'?'active':r.state};});
 return {diagnostic:diagnoseCatalog(rows,{now,maxAgeDays}),registryCounts:audit.counts,duplicateCandidates:audit.review,states:audit.records.map(r=>({key:r.key,state:r.state,freshness:r.freshness})),admission:{B01:'pending',B02:'pending',B05:'snapshot-verified'},publicationAllowed:false};
}
