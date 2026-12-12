// V81.6: fail-closed assessment of measured capacity. No database or provider calls.
import {cadencePlan815} from '../supabase/functions/auto-sync-v353/page-policy.mjs';
const HOUR=3600000,TARGET=50000;
const integer=v=>Number.isSafeInteger(v)&&v>=0;
const fail=()=>{throw Error('Invalid capacity evidence');};
export function capacity816(s,{now=Date.now(),quota=null}={}){
 const fields=['total_rows','active','expired','automatic','due','resumable','locked','failing','runs','failed','imported','detected','duplicates','database_bytes','raw_bytes','review_bytes','events_bytes','event_sources_bytes','review_rows','review_without_raw','exact_matches','differing','identical_review_payload_bytes'];
 if(!s||!fields.every(k=>integer(s[k]))||!Number.isFinite(s.p95_seconds)||s.p95_seconds<0||!Number.isSafeInteger(now))fail();
 const observed=Date.parse(s.observed_at);
 if(!Number.isFinite(observed)||observed>now||s.active+s.expired>s.total_rows||s.due>s.automatic||s.resumable>s.automatic||s.locked>s.automatic||s.failing>s.automatic||s.failed>s.runs||s.imported+s.duplicates>s.detected||s.exact_matches+s.review_without_raw+s.differing!==s.review_rows||s.identical_review_payload_bytes>s.review_bytes)fail();
 const freeDbBytes=500000000,reserveBytes=50000000;
 const qt=Date.parse(quota?.observedAt);
 const quotaValid=quota!==null&&quota.plan==='free'&&Number.isFinite(qt)&&qt<=now&&now-qt<=HOUR&&['dbBilledBytes','edgeUsed','edgeProjected','egressUsedBytes','egressProjectedBytes','openAgendaDailyReadBytes','openAgendaProjectedDailyReadBytes'].every(k=>integer(quota[k]));
 const blockers=[];
 if(now-observed>HOUR)blockers.push('stale-snapshot');
 if(s.database_bytes>freeDbBytes-reserveBytes)blockers.push('physical-db-headroom');
 if(!quotaValid)blockers.push('usage-dashboard-unconfirmed');
 else{
  if(quota.dbBilledBytes>freeDbBytes-reserveBytes)blockers.push('billed-db-headroom');
  if(quota.edgeUsed+quota.edgeProjected>450000)blockers.push('edge-headroom');
  if(quota.egressUsedBytes+quota.egressProjectedBytes>4500000000)blockers.push('egress-headroom');
  if(quota.openAgendaDailyReadBytes+quota.openAgendaProjectedDailyReadBytes>450000000)blockers.push('provider-headroom');
 }
 if(s.locked||s.failing)blockers.push('robot-busy-or-failing');
 const cadence=cadencePlan815({runs:s.runs,failed:s.failed,imported:s.imported,detected:s.detected,p95Seconds:s.p95_seconds,due:s.due,quotaConfirmed:!blockers.length});
 if(!cadence.eligible)blockers.push('insufficient-robot-evidence');
 return {observedAt:s.observed_at,target:TARGET,activeOccurrences:s.active,expired:s.expired,minimumRemaining:Math.max(0,TARGET-s.active),progressUpperBound:Math.min(1,s.active/TARGET),database:{physicalBytes:s.database_bytes,conservativeFreeBytes:freeDbBytes,headroomBytes:freeDbBytes-s.database_bytes,identicalReviewPayloadBytes:s.identical_review_payload_bytes,reviewOnlyRows:s.review_without_raw,differingRows:s.differing,physicalSavingsCertified:false},cadence:{...cadence,canApply:!blockers.length&&cadence.eligible,blockers},writesAllowed:false};
}
// Generates a proposal only. No execution. Callers must independently revalidate evidence.
export function reversibleCadence816(snapshot,options){
 const report=capacity816(snapshot,options);
 if(!report.cadence.canApply)return {ready:false,apply:null,rollback:null};
 const command=(from,to)=>"BEGIN; DO $$ DECLARE jid bigint; BEGIN SELECT jobid INTO STRICT jid FROM cron.job WHERE jobname='ravemap-auto-sync' AND active AND username=current_user AND database=current_database() AND schedule='"+from+"' FOR UPDATE; PERFORM cron.alter_job(jid,schedule:='"+to+"'); END $$; COMMIT;";
 return {ready:true,apply:command('5 * * * *','5,35 * * * *'),rollback:command('5,35 * * * *','5 * * * *'),requiresIndependentReview:true};
}
