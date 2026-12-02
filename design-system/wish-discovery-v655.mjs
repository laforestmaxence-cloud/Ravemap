// Optional private service panel. The host supplies an authenticated wishHttpStore.
export function mountWishRequests(parent,store,territories,categories,getDraft){
 const d=parent.ownerDocument,node=(tag,text)=>{const e=d.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 const member=store.open();let closed=false,busy=false;
 const heading=node('h3','Mes demandes privées'),status=node('p'),rows=node('div'),form=node('form');status.setAttribute('role','status');
 const city=node('select'),category=node('select'),activity=node('input');activity.maxLength=80;activity.setAttribute('aria-label','Nom de l’activité');
 function fill(select,items,label){select.setAttribute('aria-label',label);const empty=node('option','Choisir');empty.value='';select.append(empty);for(const item of items){const o=node('option',item.label);o.value=item.id;select.append(o);}}
 fill(city,territories,'Commune');fill(category,categories,'Catégorie');
 const context=node('button','Reprendre le contexte du brouillon');context.type='button';context.onclick=()=>{const c=getDraft()?.context;if(c){city.value=c.city.toUpperCase();category.value=c.category||'';}status.textContent='Choisissez un nom d’activité, sans information personnelle.';};
 const consent=node('input');consent.type='checkbox';const label=node('label','Enregistrer cette demande privée (sans réservation) ');label.append(consent);
 const save=node('button','Enregistrer ma demande');save.type='submit';const refresh=node('button','Actualiser mes demandes');refresh.type='button';
 form.append(context,city,category,activity,label,save);parent.replaceChildren(heading,form,refresh,status,rows);
 async function execute(fn){if(closed||busy)return;busy=true;save.disabled=refresh.disabled=context.disabled=true;try{await fn();}catch{if(!closed)status.textContent='Service indisponible. Actualisez avant de réessayer.';}finally{busy=false;if(!closed)save.disabled=refresh.disabled=context.disabled=false;}}
 async function list(){const r=await member.list();if(closed)return;rows.replaceChildren();if(!r.ok||!Array.isArray(r.rows)){status.textContent='Impossible de charger les demandes.';return;}for(const item of r.rows){const box=node('article'),remove=node('button','Retirer cette demande');remove.type='button';box.append(node('p',item.activity||'Activité'),node('p',item.geoId+' · '+item.category),remove);remove.onclick=()=>execute(async()=>{if(!remove.dataset.confirm){remove.dataset.confirm='yes';remove.textContent='Confirmer le retrait';return;}const r=await member.withdraw(item.geoId,item.category,item.activity);if(!closed){await list();status.textContent=r.ok?'Demande retirée.':'Retrait non confirmé. Actualisez.';}});rows.append(box);} }
 form.onsubmit=e=>{e.preventDefault();execute(async()=>{const name=activity.value.trim();if(!consent.checked||!territories.some(x=>x.id===city.value)||!categories.some(x=>x.id===category.value)||!name||name.length>80||!/^\p{L}[\p{L}\p{M} ’'-]*$/u.test(name)){status.textContent='Choisissez une commune, une catégorie et un nom d’activité, puis confirmez.';return;}const r=await member.propose(city.value,category.value,true,name);if(closed)return;await list();if(closed)return;status.textContent=r.ok?'Demande privée enregistrée.':'Enregistrement non confirmé. Vérifiez la liste.';if(r.ok){consent.checked=false;activity.value='';}});};
 refresh.onclick=()=>execute(list);execute(list);
 return {dispose(){closed=true;member.close();parent.replaceChildren();}};
}
