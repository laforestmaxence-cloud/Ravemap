(function(root){
'use strict';
const stageKeys=['budget','from','lat','lng','query','timezone','to'];
function text(v,n){if(typeof v!=='string'||v.length>n)throw Error('Brouillon temporaire invalide');return v;}
function validate(d){
 if(!d||Object.keys(d).sort().join(',')!=='budget,destination,editor,name,prefs,stages'||!Array.isArray(d.stages)||d.stages.length>12)throw Error('Brouillon temporaire invalide');
 const stages=d.stages.map(s=>{if(!s||Object.keys(s).sort().join(',')!==stageKeys.join(','))throw Error('Étape temporaire invalide');return Object.fromEntries(stageKeys.map(k=>[k,text(s[k],k==='query'?500:100)]));});
 const prefs=root.TodayCalendarEngine693.validatePreferences(d.prefs),e=d.editor;
 if(!e||Object.keys(e).sort().join(',')!=='day,extras,fields,meal'||typeof e.meal!=='boolean'||!e.fields||Object.keys(e.fields).sort().join(',')!=='end,pause,rest,start,wake'||!Array.isArray(e.extras)||e.extras.length>12)throw Error('Éditeur temporaire invalide');
 const editor={day:text(e.day,10),meal:e.meal,fields:Object.fromEntries(Object.entries(e.fields).map(([k,v])=>[k,text(v,16)])),extras:e.extras.map(b=>{if(!b||Object.keys(b).sort().join(',')!=='end,kind,start'||!['meal','rest'].includes(b.kind))throw Error('Pause temporaire invalide');return {kind:b.kind,start:text(b.start,5),end:text(b.end,5)};})};
 const out={name:text(d.name,80),budget:text(d.budget,16),destination:text(d.destination,500),stages,prefs,editor};if(new TextEncoder().encode(JSON.stringify(out)).length>65536)throw Error('Brouillon temporaire trop grand');return structuredClone(out);
}
root.TodayTravelCheckpoint698=Object.freeze({validate});
})(typeof window==='undefined'?globalThis:window);
