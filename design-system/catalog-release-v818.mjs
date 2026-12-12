// V81.8 release planning. No writes, no external calls. Evidence must be independently verified.
import {capacity816,reversibleCadence816} from './catalog-capacity-v816.mjs';
export const DEPENDENCIES818=Object.freeze([
 'public.ravemap_origin_claim_v413','public.ravemap_origin_finish_v413','public.ravemap_transverse_capture_v402','public.ravemap_transverse_finish_v400',
 'ravemap_quality_private.classify_transverse_v405','ravemap_quality_private.classify_transverse_v410','ravemap_quality_private.enrich_free_v411',
 'ravemap_quality_private.enrich_prices_v411','ravemap_quality_private.publish_online_v407','ravemap_quality_private.publish_transverse_occurrences_v404',
 'ravemap_quality_private.publish_transverse_v402','ravemap_quality_private.reconcile_transverse_v403','ravemap_quality_private.reconcile_transverse_v404',
 'ravemap_quality_private.refresh_prices_v412','ravemap_quality_private.relevance_cleanup_v409','ravemap_quality_private.transverse_tags_v409'
]);
const int=v=>Number.isSafeInteger(v)&&v>=0;
const digest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
export function release818(snapshot,{now=Date.now(),quota=null,proof=null}={}){
 const capacity=capacity816(snapshot,{now,quota});
 const blockers=[...capacity.cadence.blockers];
 const p=proof;
 const fields=['rawBefore','rawRestored','reviewBefore','reviewRestored','independentBefore','independentRestored'];
 const at=Date.parse(p?.observedAt);
 const consistent=p?.scope==='actual-controlled-cutover'&&Number.isFinite(at)&&at<=now&&now-at<=3600000&&at<=Date.parse(snapshot.observed_at)&&
  digest(p.archiveDigest)&&p.archiveDigest===p.restoreDigest&&
  fields.every(k=>int(p[k]))&&p.rawBefore===p.rawRestored&&p.reviewBefore===p.reviewRestored&&p.independentBefore===p.independentRestored&&
  p.independentBefore<=p.reviewBefore&&p.reviewBefore>0&&p.rawBefore>0&&p.permissionsParity===true&&p.queueParity===true&&p.legacyParity===true&&p.rollbackTested===true&&
  Array.isArray(p.dependencies)&&p.dependencies.length===DEPENDENCIES818.length&&new Set(p.dependencies).size===DEPENDENCIES818.length&&DEPENDENCIES818.every(k=>p.dependencies.includes(k));
 if(!consistent)blockers.push('actual-restoration-and-dependency-proof-missing');
 // Potential logical payload redundancy is not measured physical savings.
 const reductionNeeded=Math.max(0,snapshot.database_bytes-450000000);
 const logicalRemainder=Math.max(0,snapshot.database_bytes-snapshot.identical_review_payload_bytes);
 const plan=blockers.length?{ready:false,apply:null,rollback:null}:reversibleCadence816(snapshot,{now,quota});
 return {capacity,minimumPhysicalReductionBytes:reductionNeeded,illustrativeRemainderAfterLogicalDuplicates:logicalRemainder,physicalSavingsCertified:false,blockers,plan,writesAllowed:false};
}
// Stop signal for a future controlled 24h observation; does not execute rollback.
export function observe818({hours,failed,p95Seconds,databaseBytes,quotaWithinReserve,activeBefore,activeAfter}){
 if(![failed,databaseBytes,activeBefore,activeAfter].every(int)||!Number.isFinite(hours)||hours<0||!Number.isFinite(p95Seconds)||p95Seconds<0||typeof quotaWithinReserve!=='boolean')throw Error('Invalid observation');
 const rollback=failed>0||p95Seconds>30||databaseBytes>450000000||!quotaWithinReserve;
 return {rollback,complete:hours>=24,netActive:activeAfter-activeBefore,eligibleForFurtherIncrease:!rollback&&hours>=24&&activeAfter>activeBefore};
}
