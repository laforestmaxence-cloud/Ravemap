(function(root){
'use strict';
function declarations(data,year,now){
 if(!Array.isArray(data?.entries)||!Number.isInteger(year)||!Number.isFinite(now))return null;
 const ids=new Set();for(const e of data.entries){const t=typeof e?.created_at==='string'?Date.parse(e.created_at):NaN;if(typeof e?.event_id==='string'&&e.event_id&&Number.isFinite(t)&&t<=now&&new Date(t).getUTCFullYear()===year)ids.add(e.event_id);}
 return {year,count:ids.size,partial:data.entries.length>=100||!Number.isSafeInteger(data.visits)||data.visits!==data.entries.length};
}
function mount(doc,parent,data,active,share,now=Date.now()){
 const s=declarations(data,new Date(now).getUTCFullYear(),now);if(!s||!active())return;
 const section=doc.createElement('section'),h=doc.createElement('h3'),p=doc.createElement('p'),note=doc.createElement('p');h.textContent='Mon année avec Today — carnet privé';p.textContent=(s.partial?'Au moins ':'')+s.count+' déclaration(s) enregistrée(s) en '+s.year+' (UTC).';note.textContent='La date de déclaration ne prouve pas la date de participation. Défi des 30 expériences : progression non calculable avec ces données.';section.append(h,p,note);
 if(typeof share==='function'){const button=doc.createElement('button');button.type='button';button.textContent='Partager volontairement mon nombre de déclarations';button.onclick=()=>{if(active())share(p.textContent);};section.append(button);}parent.append(section);
}
root.TodayMemoriesUI=Object.freeze({declarations,mount});
})(typeof window==='undefined'?globalThis:window);
