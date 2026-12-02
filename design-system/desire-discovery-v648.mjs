import {mountWishRequests} from './wish-discovery-v655.mjs';
import {entryPool,categoryLabel} from '../discovery-entry-v653.mjs';
import {surpriseCycle} from './desire-surprise-cycle-v636.mjs';
import {mountPreferences} from './desire-preferences-v647.mjs';
// Isolated panel: RaveWish is a confirmed, session-local draft, never a publication.
export function mountDiscovery(parent,events,options,prefs={}){
 const doc=parent.ownerDocument,node=(tag,text)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 const form=node('form'),query=node('input'),preferences=node('div'),status=node('p'),output=node('div'),wish=node('div');
 query.setAttribute('aria-label','Mon envie');query.maxLength=300;query.placeholder='J’ai envie de découvrir…';status.setAttribute('role','status');
 const group=node('textarea');group.setAttribute('aria-label','Envies des autres personnes');group.placeholder='Une envie par ligne (facultatif)';
 const intensity=node('select');intensity.setAttribute('aria-label','Intensité de surprise');['Douce','Curieuse','Audacieuse'].forEach((s,i)=>{const o=node('option',s);o.value=String(i);intensity.append(o);});
 const find=node('button','Trouver des sorties'),surprise=node('button','Surprends-moi');find.type='submit';surprise.type='button';form.append(query,group,intensity,find,surprise);
 const scopeBox=node('section');scopeBox.setAttribute('aria-label','Zone de découverte');
 const saved=node('section');saved.setAttribute('aria-label','Mon brouillon RaveWish');
 parent.replaceChildren(node('h2','Mes envies'),scopeBox,form,preferences,status,output,wish,saved);let current=prefs,draft=null,cycle=surpriseCycle(),scope=options.entryContext||null;
 function scopeText(c){const label=events.find(e=>e.cityKey===c.city)?.cityLabel||c.city;return label+(c.category?' · '+categoryLabel(c.category):'');}
 function setContext(c){scope=c;scopeBox.replaceChildren();if(scope){const reset=node('button','Élargir la recherche');reset.type='button';reset.onclick=()=>setContext(null);scopeBox.append(node('p','Zone sélectionnée : '+scopeText(scope)),reset);}clear();}
 setContext(scope);
 function renderDraft(){saved.replaceChildren();if(!draft)return;const remove=node('button','Supprimer mon brouillon');remove.type='button';remove.onclick=()=>{draft=null;renderDraft();};saved.append(node('h3','Mon brouillon privé'),node('p',draft.query),...(draft.context?[node('p',scopeText(draft.context))]:[]),remove);}
 function clear(){status.textContent='';output.replaceChildren();wish.replaceChildren();}
 mountPreferences(preferences,prefs,p=>{current=p;clear();});query.oninput=clear;group.oninput=clear;intensity.onchange=clear;
 function run(random){clear();const q=query.value.trim(),members=[q,...group.value.split('\n').map(s=>s.trim()).filter(Boolean)].filter(Boolean);if(members.length>12||members.some(s=>s.length>300)){status.textContent='Réduisez les envies.';return;}if(!members.length&&!random){status.textContent='Décrivez votre envie.';return;}
  try{const result=TodayC08.collective(entryPool(events,scope),(members.length?members:['']).map(query=>({query})),options);if(result.reason){status.textContent='Précisez les contraintes ou le point de départ.';return;}
  const pool=result.rows.map(r=>r.event);if(!pool.length){status.textContent='Aucune sortie compatible.';if(!q||members.length!==1)return;const prepare=node('button','Préparer une demande RaveWish');wish.append(prepare);prepare.onclick=()=>{wish.replaceChildren(node('p',q),node('p','Brouillon privé, sans publication.'),...(scope?[node('p',scopeText(scope))]:[]),...(draft?[node('p','La confirmation remplacera le brouillon précédent.')]:[]));const confirm=node('button','Confirmer le brouillon'),cancel=node('button','Annuler');wish.append(confirm,cancel);cancel.onclick=()=>wish.replaceChildren();confirm.onclick=()=>{draft=Object.freeze({query:q,state:'draft',...(scope?{context:Object.freeze({...scope})}:{})});renderDraft();wish.replaceChildren(node('p','Brouillon RaveWish confirmé pour cette session.'));};};return;}
  const rows=random?[cycle.next(pool,JSON.stringify([members,current,scope,Number(intensity.value)]),Number(intensity.value),current)].filter(Boolean):TodayC06.rank(pool,current);status.textContent=`${rows.length} sortie(s) compatible(s).`;for(const row of rows){const a=node('article');a.append(node('h3',row.event.title||'Titre non renseigné'));for(const reason of row.reasons)a.append(node('p',reason));output.append(a);}
  }catch{clear();status.textContent='Recherche indisponible.';}}
 const privatePanel=node('section');parent.append(privatePanel);
 const privateWish=options.wishStore?mountWishRequests(privatePanel,options.wishStore,options.wishTerritories||[],options.wishCategories||[],()=>draft):null;
 form.onsubmit=e=>{e.preventDefault();run(false);};surprise.onclick=()=>run(true);
 return Object.freeze({getDraft:()=>draft,setContext,dispose(){privateWish?.dispose();draft=null;parent.replaceChildren();}});
}
