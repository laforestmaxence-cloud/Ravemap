/* V72.5 — selection follows the visible event, not a stale marker DOM node. */
(function(root){
 'use strict';
 const active=new WeakMap();
 const css=`#map .leaflet-marker-icon .rmEmojiPin473{box-sizing:border-box;width:44px;height:44px}#map .leaflet-marker-icon.rmSelected725 .rmEmojiPin473{outline:3px solid #fff2df;outline-offset:2px;box-shadow:0 0 0 7px #c87b50,0 5px 16px #000b}#map .leaflet-marker-icon:focus-visible .rmEmojiPin473{outline:3px dashed #fff2df;outline-offset:3px}#mapPreview.rmSheet724 .categoryBadge{max-width:100%;white-space:normal;overflow-wrap:anywhere;line-height:1.35;background:#30252d!important;color:#fff2e9;border-left:3px solid var(--category-accent,#ffd3b8);font-weight:700}#mapPreview.rmSheet724 .rmRailHead444 span{font-variant-numeric:tabular-nums}#mapPreview.rmSheet724 .rmRailHead444 button:disabled{opacity:.45}`;
 function install(doc){if(!doc||doc.getElementById('rmPinsStyle725'))return;const el=doc.createElement('style');el.id='rmPinsStyle725';el.textContent=css;doc.head.append(el);}
 function decorate(marker,selected){const el=marker?.getElement?.();if(!el)return;el.classList.toggle('rmSelected725',!!selected);if(el.getAttribute('role')==='button')el.setAttribute('aria-pressed',String(!!selected));}
 function sync(cache,id){const previous=active.get(cache),next=id==null?null:cache.get(String(id))?.marker||null;if(previous&&previous!==next)decorate(previous,false);if(next){decorate(next,true);active.set(cache,next);}else active.delete(cache);}
 function reconcile(items,fresh,id){const byId=new Map(fresh.map(e=>[String(e.id),e])),ordered=[];for(const e of items){const key=String(e.id);if(byId.has(key)){ordered.push(byId.get(key));byId.delete(key);}}ordered.push(...byId.values());return {items:ordered,index:id==null?-1:ordered.findIndex(e=>String(e.id)===String(id))};}
 function focusKind(card){const el=card.ownerDocument.activeElement;if(!card.contains(el))return null;if(el.matches('.eventDetailButton'))return '.eventDetailButton';if(el.matches('.favoriteHeart'))return '.favoriteHeart';return null;}
 function restoreFocus(card,kind){const el=kind&&card.querySelector(kind);if(el&&!el.disabled)el.focus({preventScroll:true});}
 const api=Object.freeze({install,decorate,sync,reconcile,focusKind,restoreFocus});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap725=api;
})(globalThis);
