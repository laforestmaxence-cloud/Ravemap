// Public catalogue context only. No account data or free-text query in links.
const cityPattern=/^[a-z]{2}-[a-z0-9-]{1,80}$/;
const categories=new Set(['festival','party','music','culture','art','market','nature','associative','workshop','wellness','food','sport','family','heritage']);
export function readEntry(hash){
 const p=new URLSearchParams(String(hash).replace(/^#/,''));
 if([...p.keys()].some(k=>!['city','category'].includes(k))||p.getAll('city').length!==1||p.getAll('category').length>1)return null;
 const city=p.get('city'),category=p.get('category');
 return cityPattern.test(city)&&(!p.has('category')||categories.has(category)||category==='creatif')?{city,category}:null;
}
export function entryLink(base,context){
 const u=new URL(base);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error('Invalid discovery URL');
 const p=new URLSearchParams({city:context.city});if(context.category)p.set('category',context.category);
 if(!readEntry(p.toString()))throw Error('Invalid discovery context');u.hash=p.toString();return u.href;
}
export function entryPool(events,context){
 if(!context)return events.slice();
 return events.filter(e=>e.cityKey===context.city&&(!context.category||(context.category==='creatif'?['art','workshop'].includes(e.category_id):e.category_id===context.category)));
}

const frenchLabels=Object.freeze({festival:'Festivals',party:'Soirées',music:'Musique',culture:'Culture',art:'Art',market:'Marchés',nature:'Nature',associative:'Associations',workshop:'Ateliers',wellness:'Bien-être',food:'Gastronomie',sport:'Sport',family:'Famille',heritage:'Patrimoine',creatif:'Activités créatives'});
export function categoryLabel(key){return Object.hasOwn(frenchLabels,key)?frenchLabels[key]:'Catégorie non renseignée';}
