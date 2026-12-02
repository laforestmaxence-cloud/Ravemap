(function(root){
'use strict';
function mount(doc,parent,api){
 const details=doc.createElement('details'),summary=doc.createElement('summary');summary.textContent='Découvrir ensemble ou se laisser surprendre';details.append(summary);
 const make=(tag,label)=>{const n=doc.createElement(tag);if(label)n.textContent=label;details.append(n);return n;};
 const label=make('label','Une envie par personne (une ligne chacune)');const field=doc.createElement('textarea');field.rows=3;field.placeholder='Gratuit demain\nActivité créative';label.append(field);
 const collective=make('button','Trouver une sortie ensemble');collective.type='button';
 const intensityLabel=make('label','Intensité de découverte');const intensity=doc.createElement('select');for(const [v,t] of [['0','Habituelle'],['1','Explorer'],['2','Très curieuse']]){const o=doc.createElement('option');o.value=v;o.textContent=t;intensity.append(o);}intensityLabel.append(intensity);
 const surprise=make('button','Surprends-moi parmi les résultats compatibles');surprise.type='button';
 const status=make('p');status.setAttribute('role','status');const results=make('div');let revision=0;
 function reset(){revision++;field.value='';status.textContent='';results.replaceChildren();details.open=false;}
 function render(response){results.replaceChildren();status.textContent=response.message||'';const version=++revision;for(const row of response.rows||[]){const button=doc.createElement('button');button.type='button';button.textContent=[row.event.title,...row.reasons].join(' · ');button.onclick=()=>{if(version===revision)api.open(row.event);};results.append(button);}}
 collective.onclick=()=>{const queries=field.value.split('\n').map(s=>s.trim()).filter(Boolean);if(queries.length<2||queries.length>12||queries.some(q=>q.length>300)){render({message:'Saisis entre 2 et 12 envies de 300 caractères maximum.'});return;}render(api.collective(queries));};
 surprise.onclick=()=>render(api.surprise(Number(intensity.value)));
 parent.append(details);return {reset,details};
}
root.TodayDiscoveryUI=Object.freeze({mount});
})(typeof window==='undefined'?globalThis:window);
