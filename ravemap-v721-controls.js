/* Stable category controls and radius synchronization for the isolated historical demo. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap721=api;})(globalThis,function(){
 'use strict';
 const radii=Object.freeze([10,25,50,100]);
 function radiusValue(value){if(typeof value!=='number'&&(typeof value!=='string'||!radii.some(n=>String(n)===value)))return null;const n=Number(value);return radii.includes(n)?n:null;}
 function centerValue(center){if(!center||typeof center.lat!=='number'||typeof center.lng!=='number'||!Number.isFinite(center.lat)||!Number.isFinite(center.lng)||Math.abs(center.lat)>90)return null;return {lat:center.lat,lng:((center.lng+180)%360+360)%360-180};}
 function categoryRows(categories,selected,counts){return Object.entries(categories).map(([id,cat])=>({id,label:cat.short,name:cat.label,icon:cat.icon,color:cat.color,selected:selected.has(id),count:Number.isSafeInteger(counts[id])&&counts[id]>=0?counts[id]:0}));}
 function summary(total,count){return count===0?'Aucune catégorie sélectionnée':count===total?'Toutes les catégories':count+' catégorie'+(count===1?' sélectionnée':'s sélectionnées');}
 function syncCategories(grid,categories,selected,counts,toggle){
  const rows=categoryRows(categories,selected,counts),doc=grid.ownerDocument,existing=new Map([...grid.children].map(b=>[b.dataset.category721,b]));
  for(const [i,row] of rows.entries()){
   let b=existing.get(row.id);if(!b){b=doc.createElement('button');b.type='button';b.className='categoryButton';b.dataset.category721=row.id;const icon=doc.createElement('span');icon.className='categoryIcon';icon.setAttribute('aria-hidden','true');const label=doc.createElement('span');const count=doc.createElement('span');count.className='categoryCount';b.append(icon,label,count);}
   existing.delete(row.id);b.classList.toggle('selected',row.selected);b.style.borderColor=row.selected?row.color:'';b.style.background=row.selected?row.color+'33':'';b.setAttribute('aria-pressed',String(row.selected));b.setAttribute('aria-label',row.name+' · '+row.count+' sortie(s)');
   b.children[0].textContent=row.icon;b.children[1].textContent=row.label;b.children[2].textContent=row.count+' sortie(s)';b.onclick=()=>toggle(row.id);
   if(grid.children[i]!==b)grid.insertBefore(b,grid.children[i]||null);
  }
  for(const b of existing.values())b.remove();
  return summary(rows.length,rows.filter(r=>r.selected).length);
 }
 return Object.freeze({radiusValue,centerValue,categoryRows,summary,syncCategories});
});
