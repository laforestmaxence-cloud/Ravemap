const uuid=s=>typeof s==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(s);
const geo=s=>typeof s==='string'&&/^FR-(?:\d{5}|2[AB]\d{3})$/.test(s);
const cat=s=>typeof s==='string'&&/^[a-z]{1,30}$/.test(s);
export function bindStore(storage,identity,locks,now=Date.now){
 const key=id=>'today:wish:v1:'+id, retired=id=>'today:c06:retired:'+id;
 function open(){const i=identity();const id=i?.id,epoch=i?.epoch;let closed=false;
 const valid=()=>!closed&&uuid(id)&&i.known===true&&identity()?.known===true&&identity()?.id===id&&identity()?.epoch===epoch&&storage.getItem(retired(id))!=='1';
 async function run(fn){if(!locks?.request||!uuid(id))return {ok:false};try{return await locks.request('today:groups:v1:'+id,()=>{if(!valid())return {ok:false};const t=now();if(!Number.isFinite(t))return {ok:false};const raw=storage.getItem(key(id));const old=raw==null?[]:JSON.parse(raw);if(!Array.isArray(old))return {ok:false};const rows=old.filter(r=>geo(r?.geoId)&&cat(r.category)&&Number.isFinite(r.expires)&&r.expires>t);const result=fn(rows,t);if(result.write||rows.length!==old.length){if(rows.length)storage.setItem(key(id),JSON.stringify(rows));else storage.removeItem(key(id));}return result;});}catch{return {ok:false};}}
 return {list:()=>run(rows=>({ok:true,rows:structuredClone(rows)})),vote:(g,c,consent)=>run((rows,t)=>{if(consent!==true||!geo(g)||!cat(c)||rows.some(r=>r.geoId===g&&r.category===c))return {ok:false};rows.push({geoId:g,category:c,expires:t+30*86400000});return {ok:true,write:true};}),withdraw:(g,c)=>run(rows=>{const n=rows.findIndex(r=>r.geoId===g&&r.category===c);if(n<0)return {ok:false};rows.splice(n,1);return {ok:true,write:true};}),revoke:()=>run(rows=>{rows.splice(0);return {ok:true,write:true};}),close(){closed=true;}};
 }
 async function erase(id){if(!uuid(id)||!locks?.request)return false;try{return await locks.request('today:groups:v1:'+id,()=>{storage.setItem(retired(id),'1');storage.removeItem(key(id));return true;});}catch{return false;}}
 return {open,erase};
}
