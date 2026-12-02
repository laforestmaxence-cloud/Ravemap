import {libraryChange} from './travel-library-v681.mjs';
const keys=['codes','first','last','radius','budget','wants','dates','total','choices','excluded'];
const validId=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x);
const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const money=x=>x===null||(Number.isFinite(x)&&x>=0&&x<=1000000&&Math.abs(x*100-Math.round(x*100))<1e-7);
export function validateTrip(v){
 if(!v||Object.keys(v).length!==keys.length||keys.some(k=>!Object.hasOwn(v,k)))throw Error('Programme invalide');
 const {codes,first,last,radius,budget,wants,dates,total,choices,excluded}=v;
 const ids=(a,max)=>Array.isArray(a)&&a.length<=max&&a.every(validId)&&new Set(a).size===a.length;
 if(!ids(codes,100)||!codes.length||!day(first)||!day(last)||first>last||!Number.isFinite(radius)||radius<0||radius>500||!money(budget)||!money(total)||!ids(wants,14)||!ids(excluded,1000)||!Array.isArray(dates)||dates.length!==codes.length||dates.some(d=>!Array.isArray(d)||d.length!==2||!d.every(day)||d[0]<first||d[1]>last||d[0]>d[1])||!Array.isArray(choices)||choices.length!==codes.length||!ids(choices.filter(x=>x!==null),100)||choices.some(x=>x!==null&&excluded.includes(x)))throw Error('Programme invalide');
 return structuredClone(v);
}
export function versionedChange(old,action){
 const s=structuredClone(old??{trips:[],history:[]});const t=s.trips.find(t=>t.id===action.id);
 if(action.kind==='restore'){
  const version=t?.versions?.find(v=>v.version===action.version);if(!version)throw Error('Version absente');
  action={kind:'save',id:t.id,name:version.name,value:version.value};
 }
 if(action.kind==='save')validateTrip(action.value);
 if(action.kind==='duplicate')validateTrip(s.trips.find(t=>t.id===action.source)?.value);
 const next=libraryChange(s,action);const row=next.trips.find(t=>t.id===action.id);
 if(row&&(action.kind==='save'||action.kind==='duplicate')){
  const previous=t?.versions??[];const version=(previous.at(-1)?.version??0)+1;
  if(!Number.isSafeInteger(version))throw Error('Version invalide');
  row.versions=[...previous,{version,name:row.name,value:validateTrip(row.value)}].slice(-10);
 }
 return next;
}
export function versionedSession(store){
 let generation=0,handle=null;
 return {activate(owner){generation++;handle=store.activate(owner);},revoke(){generation++;handle=null;store.revoke();},async read(){const h=handle,g=generation;if(!h)throw Error('Session révoquée');const r=await h.read();if(g!==generation)throw Error('Session révoquée');return r;},async change(revision,action){const h=handle,g=generation;if(!h)throw Error('Session révoquée');const r=await h.read();if(g!==generation)throw Error('Session révoquée');if(r.revision!==revision)throw Error('Conflit de révision');const result=await h.save(revision,versionedChange(r.value,action));if(g!==generation)throw Error('Session révoquée');return result;}};
}
