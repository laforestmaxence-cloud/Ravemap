/* V73.2 — reversible map layout; filter values and existing nodes remain untouched. */
(function(root){
 'use strict';
 function layout(view,compact){const isMap=view==='map';return {toggleVisible:isMap,collapsed:isMap&&compact===true};}
 function snapshot(map){const c=map.getCenter(),zoom=map.getZoom();return {lat:c.lat,lng:c.lng,zoom};}
 function resize(map,prior,refresh){
  map.invalidateSize({pan:true,animate:false,debounceMoveend:false});
  const now=map.getCenter();
  if(Math.abs(now.lat-prior.lat)>1e-8||Math.abs(now.lng-prior.lng)>1e-8||map.getZoom()!==prior.zoom)map.setView([prior.lat,prior.lng],prior.zoom,{animate:false,reset:true});
  refresh();
 }
 function sheetInset(nav,preview){if(!nav||!preview)return false;const h=nav.getBoundingClientRect().height;if(!Number.isFinite(h)||h<=0)return false;const value=h+'px';if(preview.style.getPropertyValue('--rm-nav-height490')!==value)preview.style.setProperty('--rm-nav-height490',value);return true;}
 function bind(doc,{before,after,onCollapse}={}){
  const toggle=doc.getElementById('rmMapSearchToggle732'),panel=doc.getElementById('rmMapSearchPanel732'),quick=doc.getElementById('quickCats');
  if(!toggle||!panel||!quick)return null;
  let view='map',compact=false;
  function sync(){const s=layout(view,compact);const active=doc.activeElement;
   if(s.collapsed&&(panel.contains(active)||quick.contains(active)))toggle.focus({preventScroll:true});
   toggle.hidden=!s.toggleVisible;panel.hidden=s.collapsed;quick.hidden=s.collapsed;doc.body.classList.toggle('rmImmersive732',s.collapsed);
   toggle.setAttribute('aria-expanded',String(!s.collapsed));toggle.textContent=s.collapsed?'Recherche et catégories ▾':'Agrandir la carte ▴';
  }
  function setView(next){view=next;sync();}
  toggle.addEventListener('click',()=>{if(view!=='map')return;const prior=before?.();compact=!compact;if(compact)onCollapse?.();sync();after?.(prior);});
  const nav=doc.querySelector('nav[aria-label="Navigation principale"]'),preview=doc.getElementById('mapPreview');
  const measure=()=>sheetInset(nav,preview);measure();
  const Observer=doc.defaultView?.ResizeObserver;if(nav&&preview&&Observer){const observer=new Observer(measure);observer.observe(nav);}
  sync();return Object.freeze({setView,isCompact:()=>layout(view,compact).collapsed});
 }
 const api=Object.freeze({layout,snapshot,resize,sheetInset,bind});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap732=api;
})(globalThis);
