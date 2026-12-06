/* V73.1 — presentation only: never assign image URLs or change image rights. */
(function(root){
 'use strict';
 function annotate(media){
  if(!media?.classList?.contains('rmMedia443'))return media;
  if(!media.querySelector('.rmIllustration731')){
   const note=media.ownerDocument.createElement('span');note.className='rmIllustration731';note.textContent='Illustration de catégorie';note.setAttribute('aria-hidden','true');media.append(note);
  }
  return media;
 }
 function jump(doc){
  const target=doc.getElementById('upcomingHeading');if(!target?.isConnected)return false;
  target.setAttribute('tabindex','-1');target.focus({preventScroll:true});
  const reduce=doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({block:'start',behavior:reduce?'auto':'smooth'});return true;
 }
 function shortcut(doc){const b=doc.createElement('button');b.type='button';b.className='rmAllShortcut731';b.textContent='Voir toutes les sorties ↓';b.addEventListener('click',()=>jump(doc));return b;}
 const api=Object.freeze({annotate,jump,shortcut});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap731=api;
})(globalThis);
