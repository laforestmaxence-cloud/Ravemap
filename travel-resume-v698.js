(function(root){
'use strict';
// Volatile recovery only. No storage, no recommendations, no cross-session transfer.
function bind({book,reset,capture,restore,identity,verify,report=()=>{},offer=()=>{}}){
 let serial=0,paused=false,pending=null,available=false;
 const same=(a,b)=>a?.ready===true&&b?.ready===true&&a.id===b.id&&a.epoch===b.epoch;
 function discard(){pending=null;available=false;offer(false);}
 function suspend(){serial++;if(!paused){const s=identity(),f=book.fence();if(!(pending&&same(pending.scope,s)&&pending.f===f))discard();if(!pending){try{const draft=capture();if(draft){if(s?.ready&&f!==null)pending={scope:{id:s.id,epoch:s.epoch,ready:true},f,draft:structuredClone(draft)};else report('Saisie non conservée : compte ou carnet non confirmé.');}}catch{report('Saisie temporaire trop grande ou invalide.');}}}paused=true;available=false;offer(false);book.suspend();reset();}
 async function resume(){if(!paused)return false;const ticket=++serial,s=identity();book.suspend();try{if(!s?.ready||!await verify(s)||ticket!==serial||!same(s,identity()))throw Error('Session non confirmée');await book.resume();if(ticket!==serial||!same(s,identity())){if(paused)book.suspend();return false;}paused=false;if(pending&&same(pending.scope,s)&&pending.f===book.fence()){available=true;offer(true);}else discard();return true;}catch{if(ticket===serial){discard();book.suspend();reset();report();}return false;}}
 async function recover(){if(paused||!available||!pending)return false;const ticket=++serial,p=pending;available=false;offer(false);try{const s=identity();if(!same(s,p.scope)||!await verify(s)||ticket!==serial||!same(s,identity()))throw Error('Session changée');await book.list();if(ticket!==serial||!same(s,identity())||p.f!==book.fence())throw Error('Session changée');discard();restore(structuredClone(p.draft));return true;}catch{if(ticket===serial){discard();reset();report();}return false;}}
 function identityChanged(){serial++;discard();if(paused)book.suspend();}
 return {suspend,resume,recover,discard(){serial++;discard();},identityChanged};
}
root.TodayTravelResume698=Object.freeze({bind});
})(typeof window==='undefined'?globalThis:window);
