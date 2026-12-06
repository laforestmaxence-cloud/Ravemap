/* V73.6 — shortcuts reflect and delegate to existing filter owners. */
(function(root){
 'use strict';
 const periods=new Set(['all','today','tomorrow','weekend','week','month']);
 function nextPeriod(current,requested){return periods.has(requested)?(current===requested?'all':requested):null;}
 function canFocus(el){return !!(el&&el.isConnected&&!el.disabled&&!el.closest('[hidden],[inert]')&&el.getClientRects().length);}
 function returnFocus(){let opener=null;return Object.freeze({remember(el){opener=el;},close(fallback,restore){const prior=opener;opener=null;if(!restore)return false;const target=canFocus(prior)?prior:canFocus(fallback)?fallback:null;if(!target)return false;target.focus({preventScroll:true});return true;}});}
 function bind(doc,{getPeriod,getPrice,setPeriod,setPrice}={}){
  const panel=doc.getElementById('rmQuick736'),clear=doc.getElementById('rmClearSearch736');
  let input=doc.getElementById('search');
  if(!panel||!input||!clear)return null;
  const dates=[...panel.querySelectorAll('[data-rm-period736]')],free=panel.querySelector('[data-rm-free736]');
  function sync(){for(const b of dates)b.setAttribute('aria-pressed',String(b.dataset.rmPeriod736===getPeriod()));if(free)free.setAttribute('aria-pressed',String(getPrice()==='free'));clear.disabled=input.value.length===0;}
  for(const b of dates)b.addEventListener('click',()=>{const next=nextPeriod(getPeriod(),b.dataset.rmPeriod736);if(next!==null){setPeriod(next);sync();}});
  free?.addEventListener('click',()=>{setPrice(getPrice()==='free'?'all':'free');sync();});
  function attachInput(next){if(!next||next.ownerDocument!==doc||next.tagName!=='INPUT'||next.hidden)return false;input.removeEventListener('input',sync);input=next;input.addEventListener('input',sync);sync();return true;}
  input.addEventListener('input',sync);
  clear.addEventListener('click',()=>{if(!input.value)return;input.value='';input.dispatchEvent(new doc.defaultView.Event('input',{bubbles:true}));input.focus({preventScroll:true});sync();});
  sync();return Object.freeze({sync,attachInput});
 }
 const api=Object.freeze({nextPeriod,returnFocus,bind});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap736=api;
})(globalThis);
