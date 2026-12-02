export function mount(doc,parent,api,territories,categories){
 const d=doc.createElement('details'),head=doc.createElement('summary'),body=doc.createElement('div');head.textContent='RaveWish — mes envies privées';d.append(head,body);parent.append(d);let rev=0;
 function render(){const v=++rev;body.replaceChildren();const p=doc.createElement('p');p.textContent='Prototype temporaire sur cet appareil, sans envoi ni réservation.';body.append(p);
 function select(items,label){const s=doc.createElement('select');s.setAttribute('aria-label',label);for(const item of items){const o=doc.createElement('option');o.value=item.id;o.textContent=item.label;s.append(o);}body.append(s);return s;}
 const geo=select(territories,'Territoire'),cat=select(categories,'Envie');const consent=doc.createElement('input'),l=doc.createElement('label');consent.type='checkbox';l.append(consent,doc.createTextNode('Je souhaite enregistrer cette envie pendant 30 jours'));body.append(l);
 function button(label,fn){const b=doc.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{if(v===rev)fn();};body.append(b);}
 button('Ajouter mon envie',()=>{if(territories.some(t=>t.id===geo.value)&&categories.some(c=>c.id===cat.value)&&api.vote(geo.value,cat.value,consent.checked))render();else p.textContent='Envie non ajoutée : vérifie ton consentement et ta sélection.';});
 for(const row of api.list()){const n=doc.createElement('p');n.textContent=(territories.find(t=>t.id===row.geoId)?.label||row.geoId)+' — '+(categories.find(c=>c.id===row.category)?.label||row.category);body.append(n);button('Retirer cette envie',()=>{api.withdraw(row.geoId,row.category);render();});}}
 render();return {close(){api.close();rev++;body.replaceChildren();d.open=false;}};
}
