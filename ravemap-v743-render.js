/* V74.3 — bounded cache of explicit-zone formatters; never cache event data. */
(function(root){
 'use strict';
 const options=Object.freeze({day:['sv-SE',{year:'numeric',month:'2-digit',day:'2-digit'}],clock:['en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}],calendar:['fr-FR',{weekday:'short',day:'numeric',month:'long',year:'numeric'}],event:['fr-FR',{weekday:'short',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',timeZoneName:'short'}]});
 function cache(limit=32){if(!Number.isSafeInteger(limit)||limit<1||limit>128)throw new RangeError('Invalid cache capacity');const entries=new Map();return Object.freeze({get(kind,zone){if(!Object.hasOwn(options,kind)||typeof zone!=='string'||!zone)throw new RangeError('Explicit timezone required');const key=JSON.stringify([kind,zone]);if(entries.has(key)){const hit=entries.get(key);entries.delete(key);entries.set(key,hit);return hit;}const [locale,opts]=options[kind];const formatter=new Intl.DateTimeFormat(locale,{...opts,timeZone:zone});entries.set(key,formatter);if(entries.size>limit)entries.delete(entries.keys().next().value);return formatter;},size:()=>entries.size});}
 const formatters=cache();
 function batch(parent){const fragment=parent.ownerDocument.createDocumentFragment();let first=null;return Object.freeze({append(card){if(!first)first=card;fragment.append(card);},commit(){parent.append(fragment);return first;}});}
 const api=Object.freeze({cache,formatters,batch});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap743=api;
})(globalThis);
