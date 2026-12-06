/* V73.0 — stable quick categories and responsive Ember Noir shell. */
(function(root){
 'use strict';
 function quickRows(categories,selected){const entries=Object.entries(categories);const all=entries.every(([id])=>selected.has(id));return [{id:'all',name:'Toutes les catégories',label:'Tous',icon:'🧭',active:all},...entries.map(([id,c])=>({id,name:c.label,label:c.short,icon:c.icon,active:!all&&selected.has(id)}))];}
 function syncQuick(host,categories,selected,iconFor,onChoose){const rows=quickRows(categories,selected),doc=host.ownerDocument,existing=new Map([...host.children].map(b=>[b.dataset.quickCategory482,b]));const left=host.scrollLeft;
  for(const [index,row] of rows.entries()){let b=existing.get(row.id);if(!b){b=doc.createElement('button');b.type='button';b.dataset.quickCategory482=row.id;const icon=doc.createElement('span');icon.className='rmQuickEmoji473';icon.setAttribute('aria-hidden','true');const label=doc.createElement('span');label.className='rmQuickLabel730';b.append(icon,label);}existing.delete(row.id);b.setAttribute('aria-pressed',String(row.active));b.setAttribute('aria-label',row.name);b.children[0].textContent=iconFor(row.id);b.children[1].textContent=row.label;b.onclick=()=>onChoose(row.id);if(host.children[index]!==b)host.insertBefore(b,host.children[index]||null);}
  for(const b of existing.values())b.remove();if(host.scrollLeft!==left)host.scrollLeft=left;
 }
 function initialTheme(value){return ['light','dark','sunset'].includes(value)?value:'dark';}
 const api=Object.freeze({quickRows,syncQuick,initialTheme});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap730=api;
})(globalThis);
