// V81.3: pure protocol guards for the historical auto-sync worker. No transport.
export function validCursor813(cursor){
 return Array.isArray(cursor)&&cursor.length>0&&cursor.length<=10&&cursor.every(v=>(typeof v==='string'||typeof v==='number'&&Number.isFinite(v))&&String(v).length<=300);
}
export function checkPage813(page,size){
 if(!Number.isSafeInteger(size)||size<1||size>100||!page||!Array.isArray(page.events)||page.events.length>size||!Object.hasOwn(page,'after')||!(page.after===null||validCursor813(page.after))||page.events.length===0&&page.after!==null)throw Error('Reponse OpenAgenda invalide ou pagination incomplete.');
 return page;
}
export function runBounds813(job,source){
 const bounded=(v,fallback,max)=>Number.isSafeInteger(v)&&v>0?Math.min(v,max):fallback;
 return {maxEvents:bounded(job?.max_events,20,300),pageSize:bounded(source?.page_size,20,100),maxPages:bounded(source?.max_pages_per_run,1,3)};
}

 // V81.5: bound the actual historical worker's per-page time budget, no retry storm.
 export function pageTimeout815(elapsedMs){
  if(!Number.isFinite(elapsedMs)||elapsedMs<0)throw Error('Invalid elapsed time');
  return Math.max(0,Math.min(20000,45000-elapsedMs));
 }
 export function pageNext815(page,seen){
  if(!(seen instanceof Set))throw Error('Invalid cursor registry');
  if(page.after===null)return null;
  const fingerprint=JSON.stringify(page.after);
  if(seen.has(fingerprint))throw Error('Curseur repete : pagination interrompue.');
  return fingerprint;
 }
 export function cadencePlan815({runs,failed,imported,detected,p95Seconds,due,quotaConfirmed=false}){
  if(![runs,failed,imported,detected,due].every(x=>Number.isSafeInteger(x)&&x>=0)||failed>runs||imported>detected||!Number.isFinite(p95Seconds)||p95Seconds<0||typeof quotaConfirmed!=='boolean')throw Error('Invalid capacity evidence');
  const currentMinutes=60, candidateMinutes=30;
  const eligible=runs>=24&&failed===0&&p95Seconds<=30&&due>=24&&detected>0;
  return {currentMinutes,candidateMinutes,eligible,quotaConfirmed,canApply:eligible&&quotaConfirmed,additionalInvocationsPerDay:24,observedImportYield:detected?imported/detected:null,reason:!eligible?'insufficient-safe-evidence':!quotaConfirmed?'quota-not-confirmed':'bounded-candidate'};
 }
