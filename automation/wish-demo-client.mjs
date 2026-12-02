import {bindWishPanel} from '../desire-wish-ui.mjs';
import {wishHttpStore} from '../desire-wish-http.mjs';
const main=document.querySelector('main');
try {
  const response=await fetch('/demo-session',{method:'POST',credentials:'omit'});
  if(!response.ok) throw Error();
  let {id,token,refresh}=await response.json();
  const identity=()=>({known:true,id,epoch:1});
  let pending;
  async function renew() {
    if (!pending) pending = fetch('/demo-renew',{method:'POST',credentials:'omit',redirect:'error',
      headers:{authorization:'Bearer '+refresh}}).then(async response=>{
      if (!response.ok) return null;
      const next = await response.json();
      if (next.id!==id || !/^[a-f0-9]{64}$/.test(next.token)) return null;
      token = next.token;
      return token;
    }).finally(()=>{pending=null;});
    return pending;
  }
  const panel=bindWishPanel(document,main,{identity,transport:wishHttpStore(identity,()=>token,renew),
    categories:[{id:'art',label:'Art'}],loadCommunes:async()=>(await import('../assets/ravewish-communes-fr.mjs')).default});
  panel.open();
  const end=document.createElement('button');
  end.type='button';
  end.textContent='Fermer la session fictive';
  main.append(end);
  end.onclick=async()=>{
    end.disabled=true;
    try {
      const result=await fetch('/demo-end',{method:'POST',credentials:'omit',redirect:'error',
        headers:{authorization:'Bearer '+refresh}});
      if (!result.ok && result.status!==401) throw Error();
      panel.close();
      id=null;token=null;refresh=null;
      main.textContent='Session fictive fermée.';
    } catch {end.disabled=false;end.textContent='Réessayer de fermer la session fictive';}
  };
} catch {main.textContent='Compte fictif indisponible. Recharge la démonstration.';}
