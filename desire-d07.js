(function(root){
'use strict';
function decide(events,members,votes){
 const eligible=new Set(events),people=new Set(members),latest=new Map();
 for(const v of votes){if(eligible.has(v.event)&&people.has(v.member)&&typeof v.value==='boolean')latest.set(JSON.stringify([v.event,v.member]),v);}
 return [...eligible].map(id=>{const ballots=[...latest.values()].filter(v=>v.event===id),yes=ballots.filter(v=>v.value).length,no=ballots.length-yes;return {id,yes,no,pending:people.size-ballots.length,unanimous:people.size>0&&yes===people.size};});
}
function mount(doc,parent,api,catalog,token){
 const d=doc.createElement('details'),summary=doc.createElement('summary'),body=doc.createElement('div');summary.textContent='Mes groupes — prototype local';d.append(summary,body);parent.append(d);
 function render(){body.replaceChildren();const state=api.sync(),g=state.generation;const note=doc.createElement('p');note.textContent='Groupes sur cet appareil uniquement. Aucun envoi d’invitation.';body.append(note);if(!state.available)return;
 const list=api.list(g);if(!list.ok){note.textContent='Stockage indisponible';return;}
 const choices=[];for(const e of catalog().slice(0,30)){const label=doc.createElement('label'),c=doc.createElement('input');c.type='checkbox';label.append(c,doc.createTextNode(e.title));body.append(label);choices.push([e.id,c]);}
 function button(label,fn){const b=doc.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;body.append(b);}
 button('Créer un groupe local',()=>{const ids=choices.filter(x=>x[1].checked).map(x=>x[0]);if(ids.length&&api.create(g,token(),ids).ok)render();});
 for(const group of list.groups){const p=doc.createElement('p');p.textContent='Groupe '+group.id;body.append(p);for(const row of decide(group.events,group.members,group.votes)){const event=catalog().find(e=>e.id===row.id);const status=doc.createElement('p');status.textContent=(event?.title||'Sortie indisponible')+' : '+row.yes+' pour, '+row.no+' contre, '+row.pending+' en attente'+(row.unanimous?' — accord unanime':'');body.append(status);if(event){button('Pour',()=>{if(api.vote(g,group.id,row.id,true).ok)render();});button('Contre',()=>{if(api.vote(g,group.id,row.id,false).ok)render();});}}}
 }
 render();return {reset(){d.open=false;render();}};
}
root.TodayD07=Object.freeze({decide,mount});
})(typeof window==='undefined'?globalThis:window);
