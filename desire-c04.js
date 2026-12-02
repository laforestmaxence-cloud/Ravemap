(function(root){
'use strict';
const fold=s=>String(s??'').normalize('NFD').toLowerCase().replace(/(\p{Script=Latin})\p{M}+/gu,'$1').normalize('NFC').replace(/[’‘]/g,"'");
const number=s=>Number(s.replace(',','.'));
function parse(input){
 let q=fold(input), budget=null, distance=null, day=null, slot=null;
 // Strip only explicit introductory phrases; preserve every remaining constraint.
 q=q.replace(/^\s*(?:j'ai envie de|j'aimerais|je cherche|je recherche|je voudrais|on aimerait|nous aimerions)\s+(?:(?:sortir|faire|trouver|decouvrir)\s+)?/,'');
 q=q.replace(/^\s*(?:j'ai envie d'|j'aimerais d')(?=\p{L})/u,'');
 const issues=[];
 let budgetStrict=false,distanceStrict=false;
 if(/\b(?:apres-demain|pas|sauf|hors|ou|jamais|ni|non)\b/.test(q))issues.push('contrainte non reconnue');
 const take=(re,fn)=>{q=q.replace(re,(...a)=>{fn(...a);return ' ';});};
 const set=(key,v,strict=false)=>{if(key==='budget'){if(budget===null||v<budget){budget=v;budgetStrict=strict;}else if(v===budget)budgetStrict||=strict;}else if(key==='distance'){if(distance===null||v<distance){distance=v;distanceStrict=strict;}else if(v===distance)distanceStrict||=strict;}else if(key==='day'){if(day&&day!==v)issues.push('dates contradictoires');day=v;}else{if(slot&&slot!==v)issues.push('horaires contradictoires');slot=v;}};
 take(/\b(?:gratuit(?:e|es|s)?|sans payer|sans frais)\b/g,()=>set('budget',0));
 take(/(?:\b(moins de|maximum|max|au plus|budget(?: de)?|jusqu'a)\s*)(\d+(?:[.,]\d+)?)\s*(?:€|euros?\b)/g,(_,op,n)=>set('budget',number(n),op==='moins de'));
 take(/\b(moins de|dans un rayon de|a maximum|maximum|au plus|jusqu'a)\s*(\d+(?:[.,]\d+)?)\s*km\b/g,(_,op,n)=>set('distance',number(n),op==='moins de'));
 take(/\b(aujourd'hui|demain|ce week-end|ce weekend|ce week end)\b/g,(_,d)=>set('day',d==='demain'?'tomorrow':d.startsWith('ce')?'weekend':'today'));
 // A soirée is an event type, not a time unless explicitly introduced by "en".
 take(/\b(ce matin|cet apres-midi|ce soir|en matinee|en apres-midi|en soiree|le matin|le soir)\b/g,(_,s)=>set('slot',s.includes('matin')?'morning':s.includes('apres-midi')?'afternoon':'evening'));
 if(day)take(/\b(matin|apres-midi|soir)\b/g,(_,s)=>set('slot',s==='matin'?'morning':s==='apres-midi'?'afternoon':'evening'));
 if(/\b(?:ce matin|cet apres-midi|ce soir)\b/.test(fold(input))&&day&&day!=='today')issues.push('dates contradictoires');
 if(/\d\s*(?:€|km\b|euros?\b)|\b(?:pas|sans|sauf|hors|ou|apres-demain|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\b/.test(q))issues.push('contrainte non reconnue');
 q=q.replace(/\b(?:je|voudrais|aimerais|veux|faire|une?|des|du|de|la|le|les|activites?|sorties?|a|dans|pour|et)\b/g,' ').replace(/[^\p{L}\p{N}\p{M}]+/gu,' ').trim().replace(/\s+/g,' ');
 const terms=q.split(' ').filter(Boolean);
 if(!Number.isFinite(budget??0)||!Number.isFinite(distance??0))issues.push('nombre invalide');
 return {budget,distance,day,slot,terms,issues,structured:issues.length>0||budget!==null||distance!==null||day!==null||slot!==null,budgetStrict,distanceStrict};
}
function match(intent,event,ctx){
 if(intent.issues.length)return false;
 const numeric=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
 if(intent.budget!==null){const p=event.priceMax;if(!numeric(p)||(intent.budgetStrict?p>=intent.budget:p>intent.budget)||(p!==0&&event.currency!=='EUR'))return false;}
 if(intent.distance!==null&&(!numeric(event.distanceKm)||(intent.distanceStrict?event.distanceKm>=intent.distance:event.distanceKm>intent.distance)))return false;
 if(intent.day&&!ctx.inDay(event,intent.day))return false;
 if(intent.slot&&!ctx.inSlot(event,intent.slot))return false;
 const hay=' '+fold(event.text).replace(/[^\p{L}\p{N}\p{M}]+/gu,' ').trim()+' ';
 const creative=['creatif','creative','creatives','creatifs'];
 return intent.terms.every(t=>creative.includes(t)?event.categories?.includes('art')||event.categories?.includes('workshop'):hay.includes(' '+t+' '));
}
root.TodayC04=Object.freeze({parse,match});
})(typeof window==='undefined'?globalThis:window);
