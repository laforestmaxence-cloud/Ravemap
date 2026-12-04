(function(root){
'use strict';
function bind({book,reset,identity,verify,report=()=>{}}){
 let serial=0,paused=false;
 function suspend(){serial++;paused=true;book.suspend();reset();}
 async function resume(){if(!paused)return false;const ticket=++serial,s=identity();book.suspend();try{if(!s?.ready||!await verify(s)||ticket!==serial)throw Error('Session non confirmée');const n=identity();if(n.id!==s.id||n.epoch!==s.epoch||!n.ready)throw Error('Session changée');await book.resume();if(ticket!==serial)return false;paused=false;return true;}catch{if(ticket===serial){book.suspend();reset();report();}return false;}}
 return {suspend,resume,identityChanged(){serial++;if(paused)book.suspend();}};
}
root.TodayTravelResume697=Object.freeze({bind});
})(typeof window==='undefined'?globalThis:window);
