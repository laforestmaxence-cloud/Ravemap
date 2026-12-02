// Local demand prototype: votes are not reservations or promises of supply.
export function aggregate(wishes,now){
 if(!Number.isFinite(now))throw Error('invalid time');
 const groups=new Map();
 for(const w of wishes){if(!w||w.consent!==true||w.withdrawn!==false||typeof w.owner!=='string'||!w.owner||typeof w.geoId!=='string'||!/^[A-Za-z0-9-]{1,80}$/.test(w.geoId)||typeof w.category!=='string'||!w.category.trim()||!Number.isFinite(w.expires)||w.expires<=now)continue;
 const key=JSON.stringify([w.geoId,w.category]);if(!groups.has(key))groups.set(key,{geoId:w.geoId,category:w.category,owners:new Set()});groups.get(key).owners.add(w.owner);}
 return [...groups.values()].map(g=>({geoId:g.geoId,category:g.category,count:g.owners.size,status:'interest_only'}));
}
