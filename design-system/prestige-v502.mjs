// Offline prototype. Inputs must eventually originate from trusted server records.
export const thresholds=Object.freeze([0,20,50,90,140,200,280,380,500,650,850,1100,1400,1800,2300,3000,4000,5500]);
export const ranks=Object.freeze(['Bronze I','Bronze II','Bronze III','Argent I','Argent II','Argent III','Or I','Or II','Or III','Platine I','Platine II','Platine III','Diamant I','Diamant II','Diamant III','Maître I','Maître II','Légendaire']);
export function progression(records,{now,limits=thresholds}={}){
 if(!Number.isFinite(now)||!Array.isArray(limits)||limits.length!==ranks.length||limits[0]!==0||limits.some((x,i)=>!Number.isSafeInteger(x)||x<0||(i>0&&x<=limits[i-1])))throw new Error('Invalid configuration');
 const seen=new Set(),days=new Map();let points=0,accepted=0;
 const ordered=records.slice().sort((a,b)=>a.endedAt-b.endedAt||String(a.eventId).localeCompare(String(b.eventId)));
 for(const r of ordered){
 if(typeof r.eventId!=='string'||!r.eventId.trim()||r.status!=='verified'||r.cancelled!==false||!Number.isFinite(r.endedAt)||r.endedAt<0||r.endedAt>now)continue;
 const id=r.eventId.trim();if(seen.has(id))continue;seen.add(id);
 const day=Math.floor(r.endedAt/86400000);const count=days.get(day)||0;if(count>=3)continue;
 days.set(day,count+1);points+=10;accepted++;
 }
 let index=0;while(index+1<limits.length&&points>=limits[index+1])index++;
 return {points,accepted,rank:ranks[index],next:limits[index+1]??null};
}
