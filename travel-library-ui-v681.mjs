import {librarySession} from './travel-library-v681.mjs';
import {tripStore,openTripDB} from './travel-state-v680.mjs';
export function mountLibrary(doc,host){
 const q=id=>host.querySelector('#'+id),list=q('library-list'),status=q('library-status');let session=null,epoch=0,revision=0,selected=null;
 const render=r=>{revision=r.revision;list.replaceChildren();for(const t of r.value?.trips??[]){const o=doc.createElement('option');o.value=t.id;o.textContent=t.name;list.append(o);}selected=list.value||null;q('library-history').textContent=(r.value?.history??[]).map(h=>h.kind).join(' · ');};
 const reset=()=>{epoch++;session?.revoke();session=null;revision=0;selected=null;list.replaceChildren();q('library-name').value='';q('library-history').textContent='';status.textContent='Session fermée';};
 async function activate(owner){reset();const g=epoch;try{const db=await openTripDB(doc.defaultView.indexedDB);if(g!==epoch){db.close();return;}session=librarySession(tripStore(db));session.activate('library:'+owner);render(await session.read());if(g===epoch)status.textContent='Carnet disponible';}catch(e){if(g===epoch)status.textContent='Carnet indisponible : '+e.message;}}
 async function change(action){const g=epoch;try{if(!session)throw Error('Stockage indisponible');const r=await session.change(revision,action);if(g===epoch){render(r);status.textContent='Carnet actualisé';}}catch(e){if(g===epoch)status.textContent=e.message;}}
 list.onchange=()=>{selected=list.value;};
 q('library-copy').onclick=()=>change({kind:'duplicate',id:doc.defaultView.crypto.randomUUID(),source:selected,name:q('library-name').value});
 q('library-delete').onclick=()=>{if(selected&&doc.defaultView.confirm('Supprimer ce voyage ?'))change({kind:'delete',id:selected});};
 q('library-refresh').onclick=async()=>{const g=epoch;try{if(!session)throw Error('Stockage indisponible');const r=await session.read();if(g===epoch)render(r);}catch(e){if(g===epoch)status.textContent=e.message;}};
 return {activate,reset,save(value){return change({kind:'save',id:selected??doc.defaultView.crypto.randomUUID(),name:q('library-name').value,value});},newTrip(){selected=null;list.selectedIndex=-1;q('library-name').value='';},async load(){const g=epoch;if(!session)throw Error('Stockage indisponible');const r=await session.read();if(g!==epoch)throw Error('Session révoquée');const t=r.value?.trips.find(x=>x.id===selected);if(!t)throw Error('Voyage absent');return t.value;}};
}
