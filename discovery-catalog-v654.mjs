import {adapt} from './seo-catalog-adapter.mjs';
// Shared verified geography contract; never trust incoming cityKey or cityLabel.
export function discoveryCatalog(events, geography, now=Date.now()){
 if(!Number.isFinite(now))throw Error('Invalid clock');
 const {rows,rejected}=adapt(events,geography), counts=new Map(), labels=new Map();
 for(const e of events)counts.set(e?.id,(counts.get(e?.id)||0)+1);
 for(const r of rows){const key=r.country.toLowerCase()+'-'+r.geoId.toLowerCase();if(!labels.has(key))labels.set(key,new Set());labels.get(key).add(r.city.trim());}
 const byId=new Map(rows.map(r=>[r.id,r]));
 const result=[];
 for(const e of events){const r=byId.get(e?.id);if(!r||counts.get(e.id)!==1||r.end<=now)continue;
 const cityKey=r.country.toLowerCase()+'-'+r.geoId.toLowerCase();if(labels.get(cityKey).size!==1)continue;
 result.push({...e,cityKey,cityLabel:r.city.trim()});}
 return {events:result,rejected};
}
