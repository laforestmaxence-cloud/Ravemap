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
  bindWishPanel(document,main,{identity,transport:wishHttpStore(identity,()=>token,renew),
    categories:[{id:'art',label:'Art'}],loadCommunes:async()=>(await import('../assets/ravewish-communes-fr.mjs')).default}).open();
} catch {main.textContent='Compte fictif indisponible. Recharge la démonstration.';}
