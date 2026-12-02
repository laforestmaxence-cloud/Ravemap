import {versionedSession,validateTrip} from './travel-history-v682.mjs';
import {tripStore,openTripDB} from './travel-state-v682.mjs';
export function mountVersionLibrary(doc,host){
 const q=id=>host.querySelector('#'+id),list=q('library-list'),status=q('library-status');let session=null,epoch=0,revision=0,selected=null,db=null,rows=[];
 const versions=()=>{const v=q('library-version');v.replaceChildren();for(const item of rows.find(t=>t.id===selected)?.versions??[]){const o=doc.createElement('option');o.value=item.version;o.textContent='Version '+item.version;v.append(o);}};
 const render=r=>{rows=r.value?.trips??[];revision=r.revision;list.replaceChildren();for(const t of r.value?.trips??[]){const o=doc.createElement('option');o.value=t.id;o.textContent=t.name;list.append(o);}if([...list.options].some(o=>o.value===selected))list.value=selected;selected=list.value||null;versions();q('library-history').textContent=(r.value?.history??[]).map(h=>h.kind).join(' · ');};
 const reset=()=>{epoch++;session?.revoke();session=null;db?.close();db=null;revision=0;selected=null;rows=[];versions();list.replaceChildren();q('library-name').value='';q('library-history').textContent='';status.textContent='Session fermée';};
 async function activate(owner){reset();const g=epoch;try{const opened=await openTripDB(doc.defaultView.indexedDB);if(g!==epoch){opened.close();return;}db=opened;session=versionedSession(tripStore(db));session.activate('library:'+owner);const r=await session.read();if(g===epoch)render(r);if(g===epoch)status.textContent='Carnet disponible';}catch(e){if(g===epoch)status.textContent='Carnet indisponible : '+e.message;}}
 async function change(action){const g=epoch;try{if(!session)throw Error('Stockage indisponible');const r=await session.change(revision,action);if(g===epoch){render(r);status.textContent='Carnet actualisé';}}catch(e){if(g===epoch)status.textContent=e.message;}}
 list.onchange=()=>{selected=list.value;versions();};
 q('library-copy').onclick=()=>change({kind:'duplicate',id:doc.defaultView.crypto.randomUUID(),source:selected,name:q('library-name').value});
 q('library-delete').onclick=()=>{if(selected&&doc.defaultView.confirm('Supprimer ce voyage ?'))change({kind:'delete',id:selected});};
 q('library-restore').onclick=()=>{const version=Number(q('library-version').value);if(selected&&Number.isSafeInteger(version)&&doc.defaultView.confirm('Restaurer cette version ?'))change({kind:'restore',id:selected,version});};
 q('library-refresh').onclick=async()=>{const g=epoch;try{if(!session)throw Error('Stockage indisponible');const r=await session.read();if(g===epoch)render(r);}catch(e){if(g===epoch)status.textContent=e.message;}};
 return {activate,reset,save(value){return change({kind:'save',id:selected??doc.defaultView.crypto.randomUUID(),name:q('library-name').value,value});},newTrip(){selected=null;list.selectedIndex=-1;q('library-name').value='';},async load(){const g=epoch;if(!session)throw Error('Stockage indisponible');const r=await session.read();if(g!==epoch)throw Error('Session révoquée');const t=r.value?.trips.find(x=>x.id===selected);if(!t)throw Error('Voyage absent');return validateTrip(t.value);}};
}
