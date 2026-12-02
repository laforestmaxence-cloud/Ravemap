import {bindWishPanel} from '../desire-wish-ui.mjs';
import {wishHttpStore} from '../desire-wish-http.mjs';
const main=document.querySelector('main');
try {
  const response=await fetch('/demo-session',{method:'POST',credentials:'omit'});
  if(!response.ok) throw Error();
  const {id,token}=await response.json();
  const identity=()=>({known:true,id,epoch:1});
  bindWishPanel(document,main,{identity,transport:wishHttpStore(identity,()=>token),
    categories:[{id:'art',label:'Art'}],loadCommunes:async()=>(await import('../assets/ravewish-communes-fr.mjs')).default}).open();
} catch {main.textContent='Compte fictif indisponible. Recharge la démonstration.';}
