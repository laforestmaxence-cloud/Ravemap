(function(root){
'use strict';
// No getSession fallback: the adapter must verify the user remotely.
async function verify(auth,scope,{timeout=5000}={}){
 if(scope?.ready!==true||typeof scope.id!=='string'||!scope.id||typeof auth?.getUser!=='function')return false;
 let timer;try{const result=await Promise.race([Promise.resolve().then(()=>auth.getUser()),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),timeout);})]);return !result?.error&&result?.data?.user?.id===scope.id;}catch{return false;}finally{clearTimeout(timer);}
}
function bind({book,identity,verify,capture,restore,status=()=>{}}){
 let revision=0;const same=(a,b)=>a?.ready===true&&b?.ready===true&&a.id===b.id&&a.epoch===b.epoch;
 function invalidate(){revision++;status('');}
 async function act(kind){const ticket=++revision,s=identity();const current=()=>ticket===revision&&same(s,identity());try{
  if(!s?.ready)throw Error();const draft=kind==='save'?capture():null;if(kind==='save'&&!draft)throw Error();
  if(!await verify(s)||!current())throw Error();await book.list();const f=book.fence();if(f===null||!current())throw Error();
  let value;if(kind==='save')value=await book.saveCheckpoint(draft);else if(kind==='load')value=await book.loadCheckpoint();else if(kind==='delete')value=await book.deleteCheckpoint();else throw Error();
  if(!current()||book.fence()!==f)throw Error();if(kind==='load'&&value){if(!await verify(s)||!current())throw Error();await book.list();if(!current()||book.fence()!==f)throw Error();restore(value);}
  status(kind==='save'?'Brouillon enregistré pour 7 jours.':kind==='delete'?'Brouillon supprimé.':value?'Brouillon restauré.':'Aucun brouillon valide.');return true;
 }catch{if(ticket===revision)status('Opération refusée : identité ou stockage non confirmé.');return false;}}
 return {save:()=>act('save'),load:()=>act('load'),remove:()=>act('delete'),invalidate};
}
root.TodayTravelIdentity699=Object.freeze({verify,bind});
})(typeof window==='undefined'?globalThis:window);
