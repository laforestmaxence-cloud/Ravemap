import {bindWishPanel} from '../desire-wish-ui.mjs';
import {wishHttpStore} from '../desire-wish-http.mjs';
const main=document.querySelector('main');
try {
  const response=await fetch('/demo-session',{method:'POST',credentials:'omit'});
  if(!response.ok) throw Error();
  let {id,token,refresh}=await response.json();
  let closing=false;
  const identity=()=>({known:!closing,id,epoch:1});
  let pending;
  async function renew() {
    if (closing) return null;
    if (!pending) pending = fetch('/demo-renew',{method:'POST',credentials:'omit',redirect:'error',
      headers:{authorization:'Bearer '+refresh}}).then(async response=>{
      if (!response.ok) return null;
      const next = await response.json();
      if (closing || next.id!==id || !/^[a-f0-9]{64}$/.test(next.token)) return null;
      token = next.token;
      return token;
    }).finally(()=>{pending=null;});
    return pending;
  }
  const transport=wishHttpStore(identity,()=>token,renew);
  const panel=bindWishPanel(document,main,{identity,transport,
    categories:[{id:'art',label:'Art'}],loadCommunes:async()=>(await import('../assets/ravewish-communes-fr.mjs')).default});
  panel.open();
  const end=document.createElement('button');
  end.type='button';
  end.textContent='Fermer la session fictive';
  main.append(end);
  const erase=document.createElement('button');
  erase.type='button';
  erase.textContent='Supprimer le compte fictif';
  main.append(erase);
  erase.onclick=async()=>{
    if (!confirm('Supprimer définitivement ce compte fictif et toutes ses demandes ?')) return;
    erase.disabled=true;
    end.disabled=true;
    try {
      const removed=await transport.erase(id);
      if (!removed) {
        const proof=await fetch('/demo-erased',{method:'POST',credentials:'omit',redirect:'error',
          headers:{authorization:'Bearer '+refresh}});
        if (!proof.ok) throw Error();
      }
      closing=true;panel.close();id=null;token=null;refresh=null;
      main.textContent='Compte fictif supprimé.';
    } catch {
      erase.disabled=false;end.disabled=false;
      erase.textContent='Suppression non confirmée. Réessayer';
    }
  };
  end.onclick=async()=>{
    end.disabled=true;
    erase.disabled=true;
    if (!closing) {
      closing=true;
      panel.close();
      token=null;
      id=null;
    }
    try {
      const result=await fetch('/demo-end',{method:'POST',credentials:'omit',redirect:'error',
        headers:{authorization:'Bearer '+refresh}});
      if (!result.ok && result.status!==401) throw Error();
      refresh=null;
      main.textContent='Session fictive fermée.';
    } catch {end.disabled=false;end.textContent='Réessayer de fermer la session fictive';}
  };
} catch {main.textContent='Compte fictif indisponible. Recharge la démonstration.';}
