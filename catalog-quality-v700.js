(function(root){
'use strict';
// Input is a trusted staging adapter's normalized observations, never raw provider data.
const day=86400000, id=x=>typeof x==='string'&&/^[A-Za-z0-9._:-]{1,160}$/.test(x),
 text=(x,n)=>typeof x==='string'&&x.trim().length>0&&x.length<=n,
 stamp=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x,
 status=new Set(['scheduled','cancelled','postponed']), key=o=>JSON.stringify([o.source,o.occurrence]),
 norm=x=>x.normalize('NFC').trim().replace(/\s+/gu,' ').toLowerCase();
function validate(o,now){
 if(!o||!id(o.source)||!id(o.occurrence)||!stamp(o.updated)||!stamp(o.observed)||Date.parse(o.updated)>Date.parse(o.observed)||Date.parse(o.observed)>now||!status.has(o.status)||!text(o.title,250)||!stamp(o.start)||!stamp(o.end)||o.end<=o.start||!id(o.venue)||!text(o.department,8)||typeof o.verified!=='boolean'||typeof o.url!=='string'||o.url.length>2048)return null;
 let u;try{u=new URL(o.url);}catch{return null;}if(u.protocol!=='https:'||u.username||u.password)return null;
 // Strict projection: no raw payload, personal fields or untrusted HTML.
 return {source:o.source,occurrence:o.occurrence,updated:o.updated,observed:o.observed,status:o.status,title:o.title,start:o.start,end:o.end,venue:o.venue,department:o.department,verified:o.verified,url:o.url};
}
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const semantic=o=>JSON.stringify([o.status,o.title,o.start,o.end,o.venue,o.department,o.verified,o.url]);
function analyze(input,{now,staleMs=2*day}={}){
 if(!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(staleMs)||staleMs<=0||!Array.isArray(input)||input.length>100000)throw Error('Invalid audit input');
 const groups=new Map(), counts={invalid:0,unverified:0,replays:0,conflicts:0,stale:0};
 for(const row of input){const o=validate(row,now);if(!o){counts.invalid++;continue;}if(!o.verified){counts.unverified++;continue;}const k=key(o);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o);}
 const records=[], candidates=new Map(), departments=new Map();
 for(const k of [...groups.keys()].sort()){
  const observations=groups.get(k).sort((a,b)=>cmp(a.updated,b.updated)||cmp(a.observed,b.observed)||cmp(semantic(a),semantic(b)));
  const unique=[];const seen=new Set();for(const o of observations){const fingerprint=JSON.stringify(o);if(seen.has(fingerprint)){counts.replays++;continue;}seen.add(fingerprint);unique.push(o);}
  const latest=unique.at(-1), versions=unique.filter(o=>o.updated===latest.updated), conflict=new Set(versions.map(semantic)).size>1;
  // Only latest source revision establishes freshness; an older late observation cannot refresh it.
  const freshness=now-Date.parse(latest.observed)>staleMs?'stale':'fresh';if(freshness==='stale')counts.stale++;
  if(conflict)counts.conflicts++;
  const state=conflict?'review':latest.status;
  const r={key:k,state,freshness,current:conflict?null:latest,history:unique};records.push(r);
  if(conflict)continue;
  const d=departments.get(latest.department)||{department:latest.department,scheduled:0,cancelled:0,postponed:0,stale:0,upcomingFresh:0};d[state]++;if(freshness==='stale')d.stale++;if(state==='scheduled'&&freshness==='fresh'&&Date.parse(latest.end)>now)d.upcomingFresh++;departments.set(latest.department,d);
  if(state==='scheduled'&&Date.parse(latest.end)>now){const f=JSON.stringify([norm(latest.title),latest.venue,latest.start,latest.end]);if(!candidates.has(f))candidates.set(f,[]);candidates.get(f).push(k);}
 }
 // A match is a review candidate, never a merge. No absence-derived cancellation or deletion.
 return {records,review:[...candidates.values()].filter(a=>a.length>1).map(keys=>({reason:'similar_occurrence',keys})),departments:[...departments.values()].sort((a,b)=>cmp(a.department,b.department)),counts};
}
root.TodayCatalogQuality700=Object.freeze({analyze});
})(typeof window==='undefined'?globalThis:window);
