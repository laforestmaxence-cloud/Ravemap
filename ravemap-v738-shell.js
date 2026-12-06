/* V73.8 — visual shell and focus recovery, no ownership of saved events. */
(function(root){
 'use strict';
 function navHeight(value){return Number.isFinite(value)&&value>0?Math.ceil(value):null;}
 function bindNav(doc){
  const nav=doc.querySelector('nav[aria-label="Navigation principale"]');if(!nav)return null;
  const win=doc.defaultView;
  function sync(){const height=navHeight(nav.getBoundingClientRect().height);if(height===null)return false;const px=height+'px';doc.documentElement.style.setProperty('--rm-nav-height738',px);doc.getElementById('mapPreview')?.style.setProperty('--rm-nav-height490',px);return true;}
  sync();const observer=win.ResizeObserver?new win.ResizeObserver(sync):null;observer?.observe(nav);win.addEventListener('resize',sync);
  return Object.freeze({sync,disconnect(){observer?.disconnect();win.removeEventListener('resize',sync);}});
 }
 function capture(root){const focused=root.ownerDocument.activeElement,buttons=[...root.querySelectorAll('button[data-favorite-id]')];const index=buttons.indexOf(focused);return index<0?null:{id:focused.dataset.favoriteId,index};}
 function restore(root,state,fallback){if(!state)return false;const buttons=[...root.querySelectorAll('button[data-favorite-id]')].filter(b=>!b.disabled&&!b.closest('[hidden],[inert]')&&b.getClientRects().length);const exact=buttons.filter(b=>b.dataset.favoriteId===state.id);const target=exact.length===1?exact[0]:buttons[Math.min(state.index,buttons.length-1)]||root.querySelector('.rmEmptyAction446')||fallback;if(!target||target.disabled||target.closest('[hidden],[inert]')||!target.getClientRects().length)return false;target.focus({preventScroll:true});return true;}
 const api=Object.freeze({navHeight,bindNav,capture,restore});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap738=api;
})(globalThis);
