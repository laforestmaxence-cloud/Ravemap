/* V73.7 — presentation only; existing category and location engines own all values. */
(function(root){
 'use strict';
 const svgNS='http://www.w3.org/2000/svg';
 function catalogueCount(place){const n=place?.count;return place?.type==='catalogue-city'&&Number.isSafeInteger(n)&&n>0?n+' '+(n===1?'sortie localisée':'sorties localisées')+' dans le catalogue chargé':null;}
 function safeColor(value){return typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value:null;}
 function decorateGrid(grid,categories,paths){
  if(!grid)return false;
  for(const b of grid.children){const id=b.dataset.category721;if(!Object.hasOwn(categories,id))continue;const cat=categories[id],color=safeColor(cat.color),icon=b.children[0],label=b.children[1];
   if(color)b.style.setProperty('--rm-category737',color);else b.style.removeProperty('--rm-category737');
   if(label&&typeof cat.label==='string')label.textContent=cat.label;
   if(!icon||!Object.hasOwn(paths,id)||typeof paths[id]!=='string')continue;
   const doc=b.ownerDocument,svg=doc.createElementNS(svgNS,'svg'),path=doc.createElementNS(svgNS,'path');
   for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'}))svg.setAttribute(k,v);
   path.setAttribute('d',paths[id]);svg.append(path);icon.replaceChildren(svg);
  }
  return true;
 }
 function decoratePlace(button,place){if(!button)return false;const label=catalogueCount(place),old=button.querySelector('.rmGeoCount737');if(!label){old?.remove();return false;}const line=old||button.ownerDocument.createElement('span');line.className='rmGeoCount737';line.textContent=label;if(!old)button.append(line);return true;}
 const api=Object.freeze({catalogueCount,safeColor,decorateGrid,decoratePlace});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap737=api;
})(globalThis);
