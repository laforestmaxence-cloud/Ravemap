/* V72.3 — historical demo: bounded sheet, deliberate swipes and focus recovery. */
(function(root){
 'use strict';
 const css=`#eventDetail.rmDetail722{--rm-bg:#151218;--rm-card:#211a22;--rm-text:#f8f2ef;--rm-muted:#cfbfc4;--rm-border:#51404a;--rm-accent:#ffd3b8;--rm-on:#211a22;box-sizing:border-box;overscroll-behavior:contain;touch-action:pan-y pinch-zoom}#eventDetail.rmDetail722 #eventDetailBody{box-sizing:border-box;width:100%;min-width:0;grid-template-columns:minmax(0,1fr);padding-inline:16px;overflow-wrap:anywhere}#eventDetail.rmDetail722 #eventDetailBody>*{min-width:0;max-width:100%;box-sizing:border-box}#eventDetail.rmDetail722 .rmDetailHero462{margin:12px 0 16px!important;width:100%;min-width:0;max-width:100%;background:#211a22!important;border:1px solid #51404a!important}#eventDetail.rmDetail722 .rmDetailCover462,#eventDetail.rmDetail722 .rmDetailIntro462,#eventDetail.rmDetail722 .rmEventSocial513,#eventDetail.rmDetail722 .detailFacts,#eventDetail.rmDetail722 .detailFact{min-width:0;max-width:100%;box-sizing:border-box}#eventDetail.rmDetail722 .rmEventSocial513 button,#eventDetail.rmDetail722 .rmNav722 button,#eventDetail.rmDetail722 a.detailLink,#eventDetail.rmDetail722 #rmGallery497{min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere}#eventDetail.rmDetail722 .rmDetailCover462 .rmMedia443{height:100%}#eventDetail.rmDetail722 .rmDetailCover462 .rmPhoto443{height:100%;max-height:none;object-fit:cover}#eventDetail.rmDetail722 .rmDetailCategory462{color:#ffd3b8}#eventDetail.rmDetail722 .rmNav722 button{flex:1 1 88px}#eventDetail.rmDetail722 .detailTop{position:sticky;top:0;z-index:9}#eventDetail.rmDetail722 #rmGallery497{margin:0 16px 16px;width:calc(100% - 32px);min-height:44px}#mapPreview.rmRail444:not([hidden]){overscroll-behavior:contain;touch-action:pan-y pinch-zoom;max-height:42vh;max-height:42dvh;overflow-y:auto;box-sizing:border-box}#mapPreview.rmRail444 .rmRailCard444{flex-shrink:0;min-width:0;touch-action:pan-y pinch-zoom}#mapPreview.rmRail444 .rmRailHead444{flex-shrink:0;min-width:0}#mapPreview.rmRail444 .previewCopy{min-width:0;overflow-wrap:anywhere}#mapPreview.rmRail444 button{min-height:44px}#filterPanel:not([hidden]){overscroll-behavior:contain} @media(max-width:600px){html[data-rm-theme] #eventDetail.rmDetail722{inset:0;width:100%;height:100vh;height:100dvh;max-height:100vh;max-height:100dvh;border:0;border-radius:0}#eventDetail.rmDetail722 #eventDetailBody{padding-bottom:calc(24px + env(safe-area-inset-bottom))}}`;
 const openings=new WeakMap();
 function install(doc){if(!doc||doc.getElementById('rmMobileStyle723'))return;const el=doc.createElement('style');el.id='rmMobileStyle723';el.textContent=css;doc.head.append(el);}
 function canFocus(el){return !!(el&&el.isConnected&&typeof el.focus==='function'&&!el.disabled&&!el.closest('[hidden],[inert]')&&el.getClientRects().length);}
 function remember(dialog,opener,fallback){
  if(!dialog||dialog.open)return;
  if(!openings.has(dialog))dialog.addEventListener('close',()=>{
   const state=openings.get(dialog);if(!state)return;
   const doc=dialog.ownerDocument;
   doc.defaultView.requestAnimationFrame(()=>{
    if(dialog.open||openings.get(dialog)!==state||doc.querySelector('dialog[open]'))return;
    const active=doc.activeElement;
    if(active!==state.previous&&active!==doc.body&&active!==doc.documentElement&&!dialog.contains(active)&&canFocus(active))return;
    const target=canFocus(state.opener)?state.opener:state.fallback?.();if(canFocus(target))target.focus({preventScroll:true});
   });
  });
  openings.set(dialog,{opener,fallback,previous:dialog.ownerDocument.activeElement});
 }
 function jump(dialog,section){
  if(!dialog?.open||!dialog.contains(section))return false;
  section.tabIndex=-1;section.focus({preventScroll:true});
  const header=dialog.querySelector('.detailTop');
  const offset=section.getBoundingClientRect().top-dialog.getBoundingClientRect().top-dialog.clientTop;
  dialog.scrollTop=Math.max(0,dialog.scrollTop+offset-(header?.getBoundingClientRect().height||0)-12);
  return true;
 }
 function bindRail(card,step,advance){
  let start=null;
  card.addEventListener('touchstart',e=>{start=null;if(e.touches.length!==1||e.target.closest('button,a,input,select,textarea'))return;const t=e.touches[0];start={id:t.identifier,x:t.clientX,y:t.clientY};},{passive:true});
  card.addEventListener('touchmove',e=>{if(!start)return;if(e.touches.length!==1){start=null;return;}const t=e.touches[0],dx=Math.abs(t.clientX-start.x),dy=Math.abs(t.clientY-start.y);if(t.identifier!==start.id||(dy>=12&&dy>dx))start=null;},{passive:true});
  card.addEventListener('touchcancel',()=>{start=null;},{passive:true});
  card.addEventListener('touchend',e=>{const t=e.changedTouches[0];const n=e.touches.length===0&&start&&t?step(start,{id:t.identifier,x:t.clientX,y:t.clientY}):0;start=null;if(n)advance(n);},{passive:true});
 }
 const api=Object.freeze({install,remember,jump,bindRail});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap723=api;
})(globalThis);
