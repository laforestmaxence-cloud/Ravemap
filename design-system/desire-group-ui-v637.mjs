import {groupPoll} from './desire-group-v636.mjs';
// UTC only: never let Date.parse silently normalize an invalid calendar date.
export function utcInstant(value) {
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value))return NaN;
  const n=Date.parse(value);
  return Number.isFinite(n)&&new Date(n).toISOString()===value.slice(0,-1)+'.000Z'?n:NaN;
}
export function mountGroup(parent,events,members,options) {
  const doc=parent.ownerDocument;
  const el=(tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
  const form=el('form'),status=el('p'),output=el('section');status.setAttribute('role','status');
  const fields=[];let poll=null;
  for(const member of members){
    const box=el('fieldset');box.append(el('legend',member.name||member.id));
    const add=(name,value)=>{const label=el('label',name+' '),input=el('input');input.value=value;label.append(input);box.append(label);return input;};
    fields.push({id:member.id,query:add('Envie',member.query),budget:add('Budget maximal EUR',String(member.budgetEUR)),start:add('Début UTC',member.start),end:add('Fin UTC',member.end)});
    form.append(box);
  }
  const submit=el('button','Calculer les sorties');submit.type='submit';form.append(submit);parent.replaceChildren(form,status,output);
  function invalidate(){poll=null;output.replaceChildren();status.textContent='Contraintes modifiées : recalculez les sorties. Votes effacés.';}
  form.addEventListener('input',invalidate);
  form.addEventListener('submit',e=>{
    e.preventDefault();invalidate();
    try{
      const normalized=fields.map(f=>({id:f.id,query:f.query.value,budgetEUR:/^\d+$/.test(f.budget.value)?Number(f.budget.value):NaN,windows:[[utcInstant(f.start.value),utcInstant(f.end.value)]]}));
      poll=groupPoll(events.filter(e=>Number.isFinite(utcInstant(e.start_at))&&Number.isFinite(utcInstant(e.end_at))),normalized,options);
      if(poll.reason){status.textContent='Contraintes non reconnues ou incomplètes.';return;}
      status.textContent=poll.choices().length+' sortie(s) compatible(s).';
      const current=poll,results=el('div');
      function refresh(){if(poll!==current)return;results.replaceChildren();for(const t of current.tally())results.append(el('p',(events.find(e=>e.id===t.eventId)?.title||t.eventId)+' : '+t.count+' vote(s)'));}
      for(const f of fields){const label=el('label',f.id+' — vote '),select=el('select');select.setAttribute('aria-label','Vote '+f.id);const empty=el('option','Aucun vote');empty.value='';select.append(empty);
        for(const id of current.choices()){const o=el('option',events.find(e=>e.id===id)?.title||id);o.value=id;select.append(o);}
        select.onchange=()=>{if(poll!==current)return;if(select.value)current.vote(f.id,select.value);else current.withdraw(f.id);refresh();};label.append(select);output.append(label);}
      output.append(results);refresh();
    }catch{poll=null;output.replaceChildren();status.textContent='Budget ou disponibilité invalide.';}
  });
  return Object.freeze({dispose(){invalidate();parent.replaceChildren();}});
}
