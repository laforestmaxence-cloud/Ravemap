/* V73.3: presentation only; existing event, media, navigation and action owners remain authoritative. */
(function(root){
 'use strict';
 const originLabel=view=>({map:'Carte',agenda:'Découvrir',favorites:'Favoris'}[view]||'Sorties');
 function enhance(dialog,body,view){
  if(!dialog||!body||!dialog.contains(body))return false;
  const hero=body.querySelector('.rmDetailHero462'),cover=body.querySelector('.rmDetailCover462'),social=body.querySelector('.rmEventSocial513');
  if(!hero||!cover||!social)return false;
  const doc=body.ownerDocument;
  dialog.classList.add('rmDetail733');
  const header=dialog.querySelector('.detailTop span');if(header)header.textContent='Retour · '+originLabel(view);
  const media=cover.querySelector('.rmMedia443');
  if(media&&!media.querySelector('.rmIllustration733')){
   const note=doc.createElement('span');note.className='rmIllustration733';note.textContent='Illustration de catégorie · IA';media.append(note);
  }
  const fav=social.querySelector('[data-favorite-id]');if(fav)fav.classList.add('rmFavorite733');
  const nav=body.querySelector('.rmNav722'),actions=body.querySelector('.rmDetailActions462');
  if(actions&&nav)nav.after(actions);
  const practical=body.querySelector('.rmPractical462'),about=body.querySelector('.rmDetailAbout462');
  if(practical&&about)about.before(practical);
  return true;
 }
 const api=Object.freeze({originLabel,enhance});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap733=api;
})(globalThis);
