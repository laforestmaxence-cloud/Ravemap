import {groupPoll} from './desire-group-v636.mjs';
// Explicit numeric offset or Z; reject normalized calendar dates.
export function utcInstant(value) {
  const m=typeof value==='string'&&/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(Z|[+-]\d{2}:\d{2})$/.exec(value);
  if(!m)return NaN;
  const local=Date.parse(m[1]+'Z');
  if(!Number.isFinite(local)||new Date(local).toISOString()!==m[1]+'.000Z')return NaN;
  if(m[2]!=='Z'&&(Number(m[2].slice(1,3))>14||Number(m[2].slice(4))>59||(Number(m[2].slice(1,3))===14&&Number(m[2].slice(4))!==0)||m[2]==='-00:00'))return NaN;
  return Date.parse(value);
}
export function mountGroup(parent,events,members,options) {
  const doc=parent.ownerDocument;
  const el=(tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
  const form=el('form'),status=el('p'),output=el('section');status.setAttribute('role','status');
  const fields=[];let poll=null;
  let serial=0;
  function addMember(member){
    if(fields.length>=12)return;
    const id=member.id;
    const box=el('fieldset');box.append(el('legend',member.name||member.id));
    const add=(name,value)=>{const label=el('label',name+' '),input=el('input');input.value=value;label.append(input);box.append(label);return input;};
    const field={id,query:add('Envie',member.query),budget:add('Budget maximal EUR',String(member.budgetEUR)),windows:[]};
    function addWindow(start='',end=''){
      if(field.windows.length>=30)return;
      const wrapper=el('div');box.append(wrapper);
      const input=(name,value)=>{const label=el('label',name+' '),n=el('input');n.value=value;label.append(n);wrapper.append(label);return n;};
      const w={start:input('Début avec décalage UTC',start),end:input('Fin avec décalage UTC',end)};
      field.windows.push(w);const remove=el('button','Retirer ce créneau');remove.type='button';remove.onclick=()=>{field.windows.splice(field.windows.indexOf(w),1);wrapper.remove();invalidate();};wrapper.append(remove);
    }
    for(const w of member.windows||[[member.start,member.end]])addWindow(...w);
    const more=el('button','Ajouter un créneau');more.type='button';more.onclick=()=>{addWindow();invalidate();};box.append(more);
    const remove=el('button','Retirer '+id);remove.type='button';remove.onclick=()=>{fields.splice(fields.indexOf(field),1);box.remove();invalidate();};box.append(remove);
    fields.push(field);form.insertBefore(box,controls);
  }
  const controls=el('div'),plus=el('button','Ajouter un participant');plus.type='button';
  plus.onclick=()=>{let id;do{id='participant-'+(++serial);}while(fields.some(f=>f.id===id));addMember({id,query:'',budgetEUR:0,start:'',end:''});invalidate();};
  const submit=el('button','Calculer les sorties');submit.type='submit';controls.append(plus,submit);form.append(controls);parent.replaceChildren(form,status,output);
  for(const member of members)addMember(member);
  function invalidate(){poll=null;output.replaceChildren();status.textContent='Contraintes modifiées : recalculez les sorties. Votes effacés.';}
  form.addEventListener('input',invalidate);
  form.addEventListener('submit',e=>{
    e.preventDefault();invalidate();
    try{
      const normalized=fields.map(f=>({id:f.id,query:f.query.value,budgetEUR:/^\d+$/.test(f.budget.value)?Number(f.budget.value):NaN,windows:f.windows.map(w=>[utcInstant(w.start.value),utcInstant(w.end.value)])}));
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
