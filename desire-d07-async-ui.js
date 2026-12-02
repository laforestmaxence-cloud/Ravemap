(function(root){
'use strict';
function mount(doc,parent,api,catalog,token){
 const d=doc.createElement('details'),head=doc.createElement('summary'),body=doc.createElement('div');head.textContent='Mes groupes — local';d.append(head,body);parent.append(d);let rev=0;
 function node(tag,text){const n=doc.createElement(tag);n.textContent=text;body.append(n);return n;}
 async function render(){const v=++rev;body.replaceChildren();const state=api.sync();if(!state.available){node('p','Compte indisponible');return;}const g=state.generation;const rows=await api.list(g);if(v!==rev||api.sync().generation!==g)return;if(!rows.ok){node('p','Stockage ou verrou indisponible');return;}
 const choices=[];for(const e of catalog().slice(0,30)){const l=node('label',e.title),c=doc.createElement('input');c.type='checkbox';l.append(c);choices.push([e.id,c]);}
 const selected=()=>choices.filter(x=>x[1].checked&&catalog().some(e=>e.id===x[0])).map(x=>x[0]);
 function button(label,fn,invite=false){const b=node('button',label);b.type='button';b.onclick=async()=>{if(v!==rev||api.sync().generation!==g)return;b.disabled=true;const r=await fn();if(v!==rev||api.sync().generation!==g)return;await render();if(api.sync().generation===g&&invite&&r.ok)node('p','Code local (24 h, aucun envoi) : '+r.token);else if(!r.ok)node('p','Action refusée');};}
 button('Créer un groupe',()=>{const ids=selected();return ids.length?api.create(g,token(),ids):Promise.resolve({ok:false});});
 for(const group of rows.groups){node('p','Groupe '+group.id);button('Remplacer les propositions par la sélection',()=>api.edit(g,group.id,selected()));button('Créer une invitation locale',()=>api.invite(g,group.id,Date.now()),true);if(api.consume){const code=node('input','');code.placeholder='Code local';const alias=node('input','');alias.placeholder='Alias participant simulé';button('Consommer le code (simulation locale)',()=>api.consume(g,group.id,code.value.trim(),alias.value.trim(),Date.now()));}for(const row of root.TodayD07.decide(group.events,group.members,group.votes)){const event=catalog().find(e=>e.id===row.id);node('p',(event?.title||'Sortie indisponible')+' : '+row.yes+' pour, '+row.no+' contre, '+row.pending+' en attente'+(row.unanimous?' — accord unanime':''));if(event){button('Pour',()=>api.vote(g,group.id,row.id,true));button('Contre',()=>api.vote(g,group.id,row.id,false));}}}
 }
 const ready=render();return {ready,error(message){node('p',message);},reset(){d.open=false;return render();}};
}
root.TodayD07AsyncUI=Object.freeze({mount});
})(typeof window==='undefined'?globalThis:window);
