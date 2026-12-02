import {surpriseCycle} from './desire-surprise-cycle-v636.mjs';
// Isolated discovery panel: no account, invitation, storage or network side effects.
export function mountDiscovery(parent, events, options, prefs={}) {
  const doc=parent.ownerDocument;
  const node=(tag,text)=>{const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
  const heading=node('h2','Mes envies');
  const form=node('form'),query=node('input');query.setAttribute('aria-label','Mon envie');query.placeholder='Une activité créative demain';
  const group=node('textarea');group.setAttribute('aria-label','Envies des autres personnes');group.placeholder='Une envie par ligne (facultatif)';
  const intensity=node('select');intensity.setAttribute('aria-label','Intensité de surprise');
  ['Douce','Curieuse','Audacieuse'].forEach((label,i)=>{const opt=node('option',label);opt.value=String(i);intensity.append(opt);});
  const find=node('button','Trouver des sorties');find.type='submit';
  const surprise=node('button','Surprends-moi');surprise.type='button';
  const status=node('p');status.setAttribute('role','status');const output=node('div');output.setAttribute('aria-live','polite');
  form.append(query,group,intensity,find,surprise);parent.replaceChildren(heading,form,status,output);
  const cycle=surpriseCycle();
  function clear(){output.replaceChildren();status.textContent='';}
  for(const field of [query,group,intensity])field.addEventListener('input',clear);
  function run(random){
    clear();
    const members=[query.value.trim(),...group.value.split('\n').map(s=>s.trim()).filter(Boolean)];
    if(members.length>12||members.some(s=>s.length>300)){status.textContent='Réduisez le nombre ou la longueur des envies.';return;}
    if(!members.some(Boolean)&&!random){status.textContent='Décrivez votre envie.';return;}
    try {
      const result=globalThis.TodayC08.collective(events,members.filter(Boolean).concat(members.some(Boolean)?[]:['']).map(query=>({query})),options);
      if(result.reason){status.textContent=result.reason==='unsupported'?'Précisez les contraintes non reconnues.':result.reason==='origin_required'?'Choisissez un point de départ pour la distance.':'Recherche indisponible.';return;}
      let rows=result.rows;
      if(random){const choice=cycle.next(rows.map(r=>r.event),JSON.stringify(members),Number(intensity.value),prefs);rows=choice?[choice]:[];}
      if(!rows.length){status.textContent='Aucune sortie compatible. Vos contraintes sont conservées.';return;}
      status.textContent=random?'Une suggestion compatible.':`${rows.length} sortie(s) compatible(s).`;
      for(const row of rows){const article=node('article');article.append(node('h3',row.event.title||'Titre non renseigné'));const reasons=node('ul');for(const reason of row.reasons)reasons.append(node('li',reason));article.append(reasons);output.append(article);}
    } catch {clear();status.textContent='Recherche indisponible.';}
  }
  form.addEventListener('submit',e=>{e.preventDefault();run(false);});surprise.onclick=()=>run(true);
  return Object.freeze({dispose(){parent.replaceChildren();}});
}
