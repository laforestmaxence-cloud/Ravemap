/* V72.9 — distinguish available postal data from geographic coverage. */
(function(root){
 'use strict';
 function describe(place){if(!place||place.type!=='directory-city')return null;const p=place.anchor;return p?{label:'Point de mairie disponible',state:'ready'}:place.postal?.length?{label:'Codes postaux disponibles · pas de point vérifié',state:'postal'}:{label:'Identité INSEE uniquement',state:'identity'};}
 function decorate(button,place){const status=describe(place);if(!status)return;const doc=button.ownerDocument;const old=button.querySelector('.rmGeoCoverage729');if(old)old.remove();const line=doc.createElement('span');line.className='rmGeoCoverage729';line.dataset.state=status.state;line.textContent=status.label;button.append(line);}
 function install(doc){if(doc.getElementById('rmGeoStyle729'))return;const s=doc.createElement('style');s.id='rmGeoStyle729';s.textContent='#suggestions .rmGeoCoverage729{display:block;width:fit-content;max-width:100%;margin-top:5px;padding:4px 8px;border:1px solid #79584f;border-radius:8px;font-size:12px;line-height:1.35;color:#e5d7d1;overflow-wrap:anywhere}#suggestions .rmGeoCoverage729[data-state=ready]{border-color:#a88b70;color:#ffd3b8}';doc.head.append(s);}
 const api=Object.freeze({describe,decorate,install});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap729=api;
})(globalThis);
