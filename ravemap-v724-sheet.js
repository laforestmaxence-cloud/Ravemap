/* V72.4 — two-state map preview sheet, local and independent of map geometry. */
(function(root){
 'use strict';
 const css=`html[data-rm-theme] .mapMode #mapPreview.rmRail444.rmSheet724:not([hidden]){--sheet-bg:#1c171d;--sheet-text:#fff2e9;--sheet-muted:#d8c6c6;background:var(--sheet-bg);color:var(--sheet-text);border-color:#624b50;max-height:34vh;max-height:34dvh;padding:0 10px 10px;overflow-y:auto;overscroll-behavior:contain;scroll-padding-top:56px;scrollbar-width:thin}html[data-rm-theme] .mapMode #mapPreview.rmSheet724[data-expanded724=true]:not([hidden]){max-height:58vh;max-height:58dvh}#mapPreview.rmSheet724 .rmRailHead444{position:sticky;top:0;z-index:2;background:#1c171d;color:#d8c6c6;padding:6px 0;gap:3px;box-shadow:0 1px #624b50;flex-shrink:0}#mapPreview.rmSheet724 .rmRailHead444 span{min-width:0;overflow-wrap:anywhere;line-height:1.15}#mapPreview.rmSheet724 .rmRailHead444 button{flex:0 0 44px;width:44px;min-width:44px;min-height:44px;background:#30252d;color:#fff2e9;border:1px solid #624b50}#mapPreview.rmSheet724 .rmSheetGrip724{touch-action:none;font-size:20px;user-select:none}#mapPreview.rmSheet724 .previewCopy strong{color:#fff2e9}#mapPreview.rmSheet724 .previewCopy small{color:#d8c6c6}#mapPreview.rmSheet724 .rmPreviewPrice442{color:#ffd3b8}#mapPreview.rmSheet724 .eventDetailButton{min-height:44px;background:#ffd3b8;color:#211a22;border:0;border-radius:12px;white-space:normal}#mapPreview.rmSheet724 button:focus-visible{outline:2px solid #ffc39f;outline-offset:-2px}#mapPreview.rmSheet724[data-expanded724=true] .rmRailCard444{display:grid;grid-template-columns:minmax(0,1fr) 44px;align-items:start;gap:10px}#mapPreview.rmSheet724[data-expanded724=true] .rmPreviewArt442{grid-column:1/-1;width:100%;height:clamp(110px,22vh,200px);min-height:0}#mapPreview.rmSheet724[data-expanded724=true] .previewCopy strong{display:block;-webkit-line-clamp:unset;font-size:18px}#mapPreview.rmSheet724[data-expanded724=true] .previewCopy .eventDetailButton{width:100%;margin-top:8px}#mapPreview.rmSheet724[data-expanded724=true] .favoriteHeart{grid-column:2;grid-row:2}#mapPreview.rmSheet724 .rmRailCard444{min-width:0;overflow-wrap:anywhere}`;
 function install(doc){if(!doc||doc.getElementById('rmSheetStyle724'))return;const el=doc.createElement('style');el.id='rmSheetStyle724';el.textContent=css;doc.head.append(el);}
 function dragIntent(start,end){if(!start||!end||start.id!==end.id||![start.x,start.y,end.x,end.y].every(Number.isFinite))return null;const dy=end.y-start.y,dx=end.x-start.x;return Math.abs(dy)>=36&&Math.abs(dy)>Math.abs(dx)*1.5?dy<0:null;}
 function attach(panel,head,card){
  if(!panel||!head||!card)return null;
  install(panel.ownerDocument);panel.classList.add('rmSheet724');
  const grip=panel.ownerDocument.createElement('button');grip.type='button';grip.className='rmSheetGrip724';
  card.id='rmSheetContent724';grip.setAttribute('aria-controls',card.id);
  let expanded=false,start=null,skipClick=false;
  function setExpanded(value){expanded=!!value;panel.dataset.expanded724=String(expanded);grip.setAttribute('aria-expanded',String(expanded));grip.setAttribute('aria-label',expanded?'Réduire le panneau':'Agrandir le panneau');grip.title=expanded?'Réduire le panneau':'Agrandir le panneau';grip.textContent=expanded?'⌄':'⌃';if(!expanded)panel.scrollTop=0;}
  grip.addEventListener('pointerdown',e=>{skipClick=false;if(e.isPrimary===false||e.button!==0){start=null;skipClick=true;return;}start={id:e.pointerId,x:e.clientX,y:e.clientY};try{grip.setPointerCapture(e.pointerId);}catch{}});
  grip.addEventListener('pointercancel',()=>{start=null;skipClick=false;});
  grip.addEventListener('pointerup',e=>{const end={id:e.pointerId,x:e.clientX,y:e.clientY},intent=dragIntent(start,end);if(start&&(start.id!==end.id||Math.hypot(end.x-start.x,end.y-start.y)>12))skipClick=true;start=null;if(intent!==null){skipClick=true;setExpanded(intent);}});
  grip.addEventListener('click',e=>{if(skipClick&&e.detail!==0){skipClick=false;return;}skipClick=false;setExpanded(!expanded);});
  head.insertBefore(grip,head.lastElementChild);setExpanded(false);
  return Object.freeze({setExpanded});
 }
 const api=Object.freeze({install,dragIntent,attach});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap724=api;
})(globalThis);
