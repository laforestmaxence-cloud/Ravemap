/* V73.4 — ephemeral view context; never owns catalogue, filters or map selection. */
(function(root){
 'use strict';
 const views=new Set(['map','agenda','favorites']);
 const position=n=>Number.isFinite(n)?Math.max(0,n):0;
 function captureRails(section){
  const rows=new Map(),duplicate=new Set();
  for(const rail of section?.querySelectorAll('.rmDiscoveryRail445,.rmUniverseRail461')||[]){
   const label=rail.getAttribute('aria-label');if(!label)continue;
   if(rows.has(label)){duplicate.add(label);continue;}rows.set(label,position(rail.scrollLeft));
  }
  for(const label of duplicate)rows.delete(label);return rows;
 }
 function restoreRails(section,rows){
  if(!rows)return;
  const rails=[...(section?.querySelectorAll('.rmDiscoveryRail445,.rmUniverseRail461')||[])];
  for(const rail of rails){const label=rail.getAttribute('aria-label');if(rows.has(label)&&rails.filter(x=>x.getAttribute('aria-label')===label).length===1)rail.scrollLeft=Math.min(position(rows.get(label)),position(rail.scrollWidth-rail.clientWidth));}
 }
 function create(win,section){
  const saved=new Map();
  function capture(view,preview=null){if(!views.has(view))return; saved.set(view,{y:position(win.scrollY),rails:captureRails(section(view)),preview:view==='map'&&typeof preview==='string'?preview:null});}
  function restore(view,{preview=()=>{},scroll=true}={}){if(!views.has(view))return false;const state=saved.get(view);if(state?.preview&&view==='map')preview(state.preview);restoreRails(section(view),state?.rails);if(scroll)win.scrollTo({top:state?.y||0,left:0,behavior:'instant'});return !!state;}
  return Object.freeze({capture,restore});
 }
 function tag(button,event){if(button&&event?.id!=null)button.dataset.rmDetailKey734=String(event.id);return button;}
 function locate(section,opener){
  const id=opener?.dataset?.rmDetailKey734;if(!section||!id)return null;
  const label=opener.closest('.rmDiscoveryRail445')?.getAttribute('aria-label')||null;
  const cls=opener.className;
  const matches=[...section.querySelectorAll('[data-rm-detail-key734]')].filter(el=>el.dataset.rmDetailKey734===id&&el.className===cls&&(el.closest('.rmDiscoveryRail445')?.getAttribute('aria-label')||null)===label&&!el.disabled&&!el.closest('[hidden],[inert]')&&el.getClientRects().length);
  return matches.length===1?matches[0]:null;
 }
 const api=Object.freeze({captureRails,restoreRails,create,tag,locate});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap734=api;
})(globalThis);
