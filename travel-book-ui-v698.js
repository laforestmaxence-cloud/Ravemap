(function(root){
'use strict';
function mount(doc,parent,book,{capture,restore}){
 const host=doc.createElement('section');host.className='travel-book696';parent.append(host);
 const make=(tag,text,p=host)=>{const e=doc.createElement(tag);e.textContent=text;p.append(e);return e;};
 make('h3','Mon carnet de voyages');make('p','Privé sur cet appareil · 24 voyages · 5 anciennes versions par voyage · quota 1 Mio. Les activités seront recalculées.');
 const select=make('select','',make('label','Voyages enregistrés')),name=make('input','',make('label','Nom du voyage'));name.maxLength=80;
 const versions=make('select','',make('label','Anciennes versions'));
 const status=make('p','');status.className='travel-book-status';status.setAttribute('role','status');
 let rev=0,items=[];const option=(el,label,value)=>{const o=make('option',label,el);o.value=value;};
 function fill(rows,id=''){items=rows;select.replaceChildren();option(select,'Choisir un voyage','');for(const t of rows)option(select,t.name,t.id);select.value=id;}
 function clearVersions(){versions.replaceChildren();option(versions,'Choisir une version','');}
 function clear(){fill([]);clearVersions();name.value='';}clear();
 select.onchange=()=>{rev++;name.value=items.find(t=>t.id===select.value)?.name||'';clearVersions();status.textContent='';};
 parent.addEventListener('input',()=>{rev++;});parent.addEventListener('change',()=>{rev++;});parent.addEventListener('click',e=>{if(!host.contains(e.target))rev++;},true);
 function button(label,fn){const b=make('button',label);b.type='button';b.onclick=fn;return b;}
 async function act(kind){const token=++rev,id=select.value,label=name.value,selectedVersion=Number(versions.value),expected=items.find(t=>t.id===id)?.revision;status.textContent='Opération locale…';try{
  if(!['list','create'].includes(kind)&&!id)throw Error('Choisir un voyage');
  if(kind==='remove'&&!root.confirm('Supprimer ce voyage et son historique ?')){status.textContent='Suppression annulée.';return;}
  if(kind==='restore'&&(!selectedVersion||!root.confirm('Restaurer cette ancienne version ? La version actuelle sera conservée.'))){status.textContent='Restauration annulée.';return;}
  let selected=id,restored=null;
  if(kind==='create')selected=await book.create(label,capture());
  else if(kind==='update')await book.update(id,label,capture(),expected);
  else if(kind==='duplicate')selected=await book.duplicate(id,label===items.find(t=>t.id===id)?.name?label.slice(0,72)+' (copie)':label,expected);
  else if(kind==='load'){restored=await book.load(id);if(!restored)throw Error('Voyage absent');}
  else if(kind==='remove'){await book.remove(id,expected);selected='';}
  else if(kind==='restore'){await book.restore(id,selectedVersion,expected);restored=await book.load(id);if(!restored)throw Error('Voyage absent');}
  else if(kind==='history'){const rows=await book.history(id);if(token!==rev)return;clearVersions();for(const h of rows)option(versions,'Version '+h.revision+' · '+h.name,String(h.revision));status.textContent=rows.length+' ancienne(s) version(s).';return;}
  if(token!==rev)return;const rows=await book.list();if(token!==rev)return;
  fill(rows,selected);clearVersions();name.value=rows.find(t=>t.id===selected)?.name||'';
  if(restored)restore(restored);status.textContent={list:rows.length+' voyage(s) enregistré(s).',create:'Voyage enregistré.',update:'Voyage mis à jour.',duplicate:'Voyage dupliqué.',load:'Voyage restauré : recalcule les activités.',restore:'Version restaurée : recalcule les activités.',remove:'Voyage supprimé.'}[kind];
 }catch(e){if(token===rev){clear();status.textContent=e?.name==='QuotaExceededError'||e?.message==='Quota carnet atteint'?'Quota de stockage atteint. Aucun changement confirmé.':'Opération refusée : compte, voyage ou stockage indisponibles.';}}}
 button('Afficher mes voyages',()=>act('list'));button('Enregistrer un nouveau voyage',()=>act('create'));button('Mettre à jour le voyage choisi',()=>act('update'));button('Restaurer le voyage choisi',()=>act('load'));button('Dupliquer le voyage choisi',()=>act('duplicate'));button('Afficher les anciennes versions',()=>act('history'));button('Restaurer cette version',()=>act('restore'));button('Supprimer le voyage choisi',()=>act('remove'));
 return {nameValue:()=>name.value,restoreName(value){clear();name.value=value;},reset(){rev++;clear();status.textContent='';}};
}
root.TodayTravelBookUI698=Object.freeze({mount});
})(typeof window==='undefined'?globalThis:window);
