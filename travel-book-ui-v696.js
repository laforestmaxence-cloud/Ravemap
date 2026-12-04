(function(root){
'use strict';
function mount(doc,parent,book,{capture,restore}){
 const host=doc.createElement('section');host.className='travel-book696';parent.append(host);
 const make=(tag,text,p=host)=>{const e=doc.createElement(tag);e.textContent=text;p.append(e);return e;};
 make('h3','Mon carnet de voyages');make('p','Privé sur cet appareil · connexion requise · 24 voyages maximum. Les activités seront recalculées.');
 const l=make('label','Voyages enregistrés'),select=make('select','',l);
 const n=make('label','Nom du voyage'),name=make('input','',n);name.maxLength=80;
 const status=make('p','');status.className='travel-book-status';status.setAttribute('role','status');
 let rev=0,items=[];function clear(){items=[];select.replaceChildren();const o=make('option','Choisir un voyage',select);o.value='';name.value='';}
 clear();function fill(rows,id=''){items=rows;select.replaceChildren();const o=make('option','Choisir un voyage',select);o.value='';for(const t of rows){const o=make('option',t.name,select);o.value=t.id;}select.value=id;}
 select.onchange=()=>{rev++;name.value=items.find(t=>t.id===select.value)?.name||'';status.textContent='';};
 parent.addEventListener('input',()=>{rev++;});parent.addEventListener('change',()=>{rev++;});parent.addEventListener('click',e=>{if(!host.contains(e.target))rev++;},true);
 function button(label,fn){const b=make('button',label);b.type='button';b.onclick=fn;return b;}
 async function act(kind){const token=++rev,id=select.value,label=name.value;status.textContent='Opération locale…';try{
  if(kind==='remove'&&!id)throw Error('Choisir un voyage');
  if(kind==='remove'&&!root.confirm('Supprimer ce voyage de cet appareil ?')){status.textContent='Suppression annulée.';return;}
  let selected=id,restored=null;
  if(kind==='create')selected=await book.create(label,capture());
  else if(kind==='update'){if(!id)throw Error('Choisir un voyage');await book.update(id,label,capture());}
  else if(kind==='load'){if(!id)throw Error('Choisir un voyage');restored=await book.load(id);if(!restored)throw Error('Voyage absent');}
  else if(kind==='remove'){await book.remove(id);selected='';}
  if(token!==rev)return;const rows=await book.list();if(token!==rev)return;
  fill(rows,selected);name.value=rows.find(t=>t.id===selected)?.name||'';
  if(restored)restore(restored);status.textContent={list:rows.length+' voyage(s) enregistré(s).',create:'Voyage enregistré.',update:'Voyage mis à jour.',load:'Voyage restauré : recalcule les activités.',remove:'Voyage supprimé.'}[kind];
 }catch{if(token===rev){clear();status.textContent='Opération refusée : compte, voyage ou stockage indisponibles.';}}}
 button('Afficher mes voyages',()=>act('list'));button('Enregistrer un nouveau voyage',()=>act('create'));button('Mettre à jour le voyage choisi',()=>act('update'));button('Restaurer le voyage choisi',()=>act('load'));button('Supprimer le voyage choisi',()=>act('remove'));
 return {reset(){rev++;clear();status.textContent='';}};
}
root.TodayTravelBookUI696=Object.freeze({mount});
})(typeof window==='undefined'?globalThis:window);
