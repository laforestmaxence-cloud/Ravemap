(function(root){
'use strict';
function recap(records,owner,year,now){
 if(typeof owner!=='string'||!owner||!Number.isInteger(year)||year<1970||year>9999||!Number.isFinite(now))throw new Error('Invalid context');
 const seen=new Map();
 for(const r of records){if(!r||r.owner!==owner||typeof r.eventId!=='string'||!r.eventId.trim()||!['declared','verified'].includes(r.status)||r.cancelled!==false||!Number.isFinite(r.endedAt)||r.endedAt<0||r.endedAt>now||new Date(r.endedAt).getUTCFullYear()!==year)continue;const id=r.eventId.trim();const old=seen.get(id);if(!old||old.status==='declared'&&r.status==='verified')seen.set(id,r);}
 const verified=[...seen.values()].filter(r=>r.status==='verified').length;
 return {year,total:seen.size,verified,declared:seen.size-verified,challenge:{target:30,completed:Math.min(30,seen.size)},visibility:'private'};
}
root.TodayMemories=Object.freeze({recap});
})(typeof window==='undefined'?globalThis:window);
