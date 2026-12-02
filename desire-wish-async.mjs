import {bindStore} from './desire-wish-store.mjs';
export function bind(doc,host,identity,storage,locks,territories,categories,now=Date.now){
 const store=bindStore(storage,identity,locks,now);let session=null,rev=0;
 function node(tag,text){const n=doc.createElement(tag);n.textContent=text;host.append(n);return n;}
 async function refresh(){session?.close();session=null;const v=++rev;host.replaceChildren();const i=identity();if(i?.known!==true||!i.id){node('p','Connexion requise.');return;}
 const s=store.open();session=s;const valid=()=>v===rev&&identity()?.known===true&&identity()?.id===i.id&&identity()?.epoch===i.epoch;
 const result=await s.list();if(!valid())return;const status=node('p','Envies privées sur cet appareil.');if(!result.ok){status.textContent='Stockage privé indisponible.';return;}
 function button(label,fn){const b=node('button',label);b.type='button';b.onclick=async()=>{if(!valid())return;b.disabled=true;const r=await fn();if(!valid())return;if(!r.ok){status.textContent='Action refusée ou stockage indisponible.';b.disabled=false;return;}await refresh();};}
 if(territories.length&&categories.length){function select(items,label){const el=node('select','');el.setAttribute('aria-label',label);for(const item of items){const o=doc.createElement('option');o.value=item.id;o.textContent=item.label;el.append(o);}return el;}const g=select(territories,'Territoire'),c=select(categories,'Envie'),l=node('label','Consentement (30 jours)'),check=doc.createElement('input');check.type='checkbox';l.append(check);button('Ajouter',()=>territories.some(t=>t.id===g.value)&&categories.some(t=>t.id===c.value)?s.vote(g.value,c.value,check.checked):Promise.resolve({ok:false}));}else node('p','Territoires vérifiés indisponibles.');
 for(const row of result.rows){node('p',row.geoId+' — '+row.category);button('Retirer',()=>s.withdraw(row.geoId,row.category));}button('Révoquer toutes mes envies',()=>s.revoke());
 }
 function close(){rev++;session?.close();session=null;host.replaceChildren();}
 return {ready:refresh(),refresh,close,async erase(id){close();const ok=await store.erase(id);if(!ok)node('p','Effacement local non confirmé.');return ok;}};
}
