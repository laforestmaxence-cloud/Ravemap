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
