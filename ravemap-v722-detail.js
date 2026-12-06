/* V72.2 — isolated Ember Noir event detail. No network or new event data. */
(function(root){
 'use strict';
 const css=`#eventDetail.rmDetail722{background:#151218;color:#f8f2ef;border-color:#51404a;scroll-padding-top:72px}#eventDetail.rmDetail722 .detailTop{background:#151218;color:#f8f2ef;border-color:#51404a;min-height:60px}#eventDetail.rmDetail722 #eventDetailBody{padding:0 16px 24px;min-width:0}#eventDetail.rmDetail722 .rmDetailHero462{display:flex;flex-direction:column;gap:0;overflow:hidden;border:1px solid #51404a;border-radius:20px;background:#211a22;margin:12px 0 16px}#eventDetail.rmDetail722 .rmDetailCover462{width:100%;height:clamp(170px,35vw,270px);overflow:hidden;border-radius:0}#eventDetail.rmDetail722 .rmDetailCover462 img{width:100%;height:100%;object-fit:cover}#eventDetail.rmDetail722 .rmDetailIntro462{padding:20px;min-width:0}#eventDetail.rmDetail722 .detailTitle{font-size:clamp(24px,6vw,34px);line-height:1.13;color:#fff4ec;overflow-wrap:anywhere;margin:10px 0 16px}#eventDetail.rmDetail722 .rmDetailHeadline462{display:grid;grid-template-columns:1fr;gap:8px;color:#f8e6d9}#eventDetail.rmDetail722 .rmDetailHeadline462>*{overflow-wrap:anywhere}#eventDetail.rmDetail722 .rmEventSocial513{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}#eventDetail.rmDetail722 .rmEventSocial513 button,#eventDetail.rmDetail722 .rmNav722 button{min-height:44px;background:#30232d;color:#fff0e5;border:1px solid #79584f;border-radius:12px}#eventDetail.rmDetail722 .rmNav722{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px}#eventDetail.rmDetail722 .rmNav722 button{flex:1 1 90px;padding:8px;font-size:13px}#eventDetail.rmDetail722 .rmDetailAbout462,#eventDetail.rmDetail722 .rmPractical462,#eventDetail.rmDetail722 .rmBooking443{background:#211a22;color:#f8f2ef;border:1px solid #51404a;border-radius:16px;padding:16px;margin:0 0 14px;scroll-margin-top:12px;overflow-wrap:anywhere}#eventDetail.rmDetail722 .rmDetailAbout462 h3,#eventDetail.rmDetail722 .rmPractical462 h3,#eventDetail.rmDetail722 .rmBooking443 h3{color:#ffd3b8}#eventDetail.rmDetail722 .detailText,#eventDetail.rmDetail722 .detailFact{color:#f8f2ef}#eventDetail.rmDetail722 button:focus-visible,#eventDetail.rmDetail722 a:focus-visible{outline:2px solid #ffc39f;outline-offset:2px}@media(max-width:600px){#eventDetail.rmDetail722{max-height:94dvh}#eventDetail.rmDetail722 .rmDetailIntro462{padding:16px}#eventDetail.rmDetail722 .detailFacts{grid-template-columns:1fr}}`;
 function enhance(dialog,body){
  if(!dialog||!body||!dialog.contains(body))return false;
  const hero=body.querySelector('.rmDetailHero462'),headline=body.querySelector('.rmDetailHeadline462'),social=body.querySelector('.rmEventSocial513');
  if(!hero||!headline||!social)return false;
  const doc=body.ownerDocument;
  if(!doc.getElementById('rmDetailStyle722')){const style=doc.createElement('style');style.id='rmDetailStyle722';style.textContent=css;doc.head.append(style);}
  dialog.classList.add('rmDetail722');
  headline.after(social);
  body.querySelector('.rmNav722')?.remove();
  const nav=doc.createElement('nav');nav.className='rmNav722';nav.setAttribute('aria-label','Sections de la fiche');
  for(const [selector,label] of [['.rmDetailAbout462','À propos'],['.rmPractical462','Infos pratiques'],['.rmBooking443','Réservation']]){
   const section=body.querySelector(selector);if(!section)continue;
   const button=doc.createElement('button');button.type='button';button.textContent=label;
   button.addEventListener('click',()=>{if(window.RaveMap723){RaveMap723.jump(dialog,section);}else{section.tabIndex=-1;section.focus({preventScroll:true});section.scrollIntoView({block:'start',behavior:'instant'});}});nav.append(button);
  }
  if(nav.childElementCount)hero.after(nav);
  return true;
 }
 const api=Object.freeze({enhance});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap722=api;
})(globalThis);
