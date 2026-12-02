import {aggregate} from './desire-wish.mjs';
// Private local prototype; no public statistics or cross-account lookup.
export function session(owner,now){
 if(typeof owner!=='string'||!owner||typeof now!=='function')throw Error('invalid identity');
 const rows=new Map();let active=true;
 const key=(geoId,category)=>JSON.stringify([geoId,category]);
 return {vote(geoId,category,consent){if(!active||consent!==true||typeof geoId!=='string'||!/^[A-Z]{2}-[A-Za-z0-9-]{1,60}$/.test(geoId)||typeof category!=='string'||!/^[a-z]{1,30}$/.test(category))return false;const k=key(geoId,category),t=now();if(!Number.isFinite(t))return false;if(rows.get(k)?.expires>t)return false;rows.set(k,{owner,geoId,category,consent:true,withdrawn:false,expires:t+30*86400000});return true;},withdraw(geoId,category){return active&&rows.delete(key(geoId,category));},list(){return active?[...rows.values()].filter(r=>r.expires>now()).map(({geoId,category,expires})=>({geoId,category,expires})):[];},close(){active=false;rows.clear();}};
}
// Suppression alone cannot prevent differencing attacks; keep output internal.
export function internalSummary(rows,now){return aggregate(rows,now).filter(r=>r.count>=10).map(({geoId,category,count})=>({geoId,category,band:count>=50?'50+':count>=20?'20-49':'10-19'}));}
