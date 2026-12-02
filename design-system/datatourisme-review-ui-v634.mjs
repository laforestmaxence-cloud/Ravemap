import {collectReview} from './datatourisme-review-client-v633.mjs';

// Isolated read-only panel. The host must call setContext on every identity/role change.
export function mountReview(parent, rpc, {limit=25}={}) {
  const doc=parent.ownerDocument;
  const node=(tag,text)=>{const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
  const title=node('h2','Revue géographique — prototype');
  const input=node('input');input.type='url';input.setAttribute('aria-label','URI du lieu');
  const button=node('button','Consulter');button.type='button';
  const status=node('p');status.setAttribute('role','status');
  const output=node('div');parent.replaceChildren(title,input,button,status,output);
  let context=null, generation=0, disposed=false;
  const clear=()=>{generation++;output.replaceChildren();};
  function setContext(next){
    if(disposed)return;
    clear();context=next?.admin===true&&typeof next.account==='string'&&next.account?{account:next.account}:null;
    input.value='';input.disabled=button.disabled=!context;
    status.textContent=context?'Sélectionnez un lieu.':'Accès administrateur requis.';
  }
  input.addEventListener('input',()=>{clear();button.disabled=!context;status.textContent=context?'Sélectionnez un lieu.':'Accès administrateur requis.';});
  button.onclick=async()=>{
    if(!context||disposed)return;
    clear();const ticket=generation, uri=input.value.trim();
    const active=()=>!disposed&&context!==null&&generation===ticket;
    try{const u=new URL(uri);if(u.protocol!=='https:'||u.hostname!=='data.datatourisme.fr'||u.username||u.password)throw Error();}
    catch{status.textContent='URI DATAtourisme invalide.';return;}
    button.disabled=true;status.textContent='Chargement des preuves…';
    try {
      const result=await collectReview({rpc,uri,active,limit});
      if(!active())return;
      if(!result.ok){status.textContent=result.reason==='changed'?'Les preuves ont changé. Relancez la consultation.':'Revue indisponible.';return;}
      const table=node('table'),header=node('thead'),head=node('tr'),body=node('tbody');
      for(const field of ['Début','Fin','Observation','Date source','Motif'])head.append(node('th',field));
      header.append(head);table.append(header,body);
      for(const row of result.rows){const tr=node('tr');for(const value of [row.period_start,row.period_end,row.observation_id,row.source_updated,row.reason==='period_location_differs_from_observation'?'Lieu différent':'Période absente de la source récente'])tr.append(node('td',value));body.append(tr);}
      output.replaceChildren(table);status.textContent=`${result.rows.length} période(s) à vérifier.`;
    } catch {if(active())status.textContent='Revue indisponible.';}
    finally {if(active())button.disabled=false;}
  };
  setContext(null);
  return Object.freeze({setContext,dispose(){clear();disposed=true;context=null;parent.replaceChildren();}});
}
