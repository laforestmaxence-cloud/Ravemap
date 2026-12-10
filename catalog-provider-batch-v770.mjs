// Read-only synthetic batch bridge into the existing catalogue quality diagnostic.
import {prepareProviderDrafts770} from './catalog-provider-drafts-v770.mjs';
import {diagnoseCatalog} from './catalog-v760.mjs';
import {createHash} from 'node:crypto';
const identity=d=>JSON.stringify([d.source,d.sourceIdentity.originAgenda,d.sourceIdentity.eventUid,d.sourceIdentity.timingId]);
const id=key=>'fixture-provider-'+createHash('sha256').update(key).digest('hex').slice(0,40);
export function reviewProviderBatch770(batch,{now}={}){
 if(!Array.isArray(batch)||batch.length>100||!Number.isFinite(Date.parse(now)))throw new TypeError('Invalid fixture review batch');
 const unique=new Map(),conflicts=new Set(),review=[],replays=new Set();
 for(const [index,item] of batch.entries()){
  const p=prepareProviderDrafts770(item?.provider,item?.input);
  if(!p.drafts.length){review.push({index,reason:p.reason,rows:p.reviewRows});continue;}
  for(const d of p.drafts){
   const key=identity(d),fingerprint=JSON.stringify(d);
   if(unique.has(key)){
    if(unique.get(key).fingerprint!==fingerprint)conflicts.add(key);else replays.add(key);
   }else unique.set(key,{draft:d,fingerprint});
  }
 }
 for(const key of conflicts){unique.delete(key);review.push({id:id(key),reason:'CONFLICTING_OCCURRENCE'});}
 const drafts=[...unique.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([key,{draft}])=>({...draft,id:id(key)}));
 const diagnostic=diagnoseCatalog(drafts.map(d=>({source:d.source,occurrenceId:d.id,region:null,provenanceRef:null,licenseRef:null,lat:d.venues.latitude,lon:d.venues.longitude,startAt:d.start_at,updatedAt:null,status:'review-only'})),{now});
 return {mode:'fixture-review-only',drafts,review,replayedIdentities:replays.size,conflictingIdentities:conflicts.size,diagnostic,publicationAllowed:false,providerAdmission:false,photoRights:false};
}
