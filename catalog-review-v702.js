(function(root){
'use strict';
// Adapter is intentionally injected; the real SQL registry is not exposed to the browser.
function mount(doc,host,{read,decide}){
 let epoch=0;const make=(tag,text,p=host)=>{const e=doc.createElement(tag);e.textContent=text;p.append(e);return e;};
 async function refresh(){const ticket=++epoch;host.replaceChildren();make('h2','Revue humaine des doublons');const info=make('p','Chargement…');info.setAttribute('role','status');try{const snap=await read();if(ticket!==epoch)return;if(!/^[a-f0-9]{64}$/.test(snap.version)||!Array.isArray(snap.pairs))throw Error();info.textContent='Les occurrences restent distinctes.';for(const p of snap.pairs){const card=make('article','');make('h3',p.title,card);make('p',p.leftLabel,card);make('p',p.rightLabel,card);make('small','Révision '+p.revision,card);const buttons=[];for(const [label,decision] of [['Conserver séparément','separate'],['Demander une vérification','verify']]){const b=make('button',label,card);buttons.push(b);b.type='button';b.onclick=async()=>{if(ticket!==epoch)return;buttons.forEach(x=>x.disabled=true);try{const result=await decide({snapshot:snap.version,leftProof:p.leftProof,rightProof:p.rightProof,expectedRevision:p.revision,decision});if(ticket!==epoch)return;if(!result?.ok)throw Error();await refresh();}catch{if(ticket===epoch){info.textContent='Décision non confirmée. Actualise la revue avant de réessayer.';}}};}}}catch{if(ticket===epoch)info.textContent='Revue indisponible.';}if(ticket===epoch){const b=make('button','Actualiser la revue');b.type='button';b.onclick=refresh;}}
 return {refresh};
}
root.TodayCatalogReview702=Object.freeze({mount});
})(typeof window==='undefined'?globalThis:window);
