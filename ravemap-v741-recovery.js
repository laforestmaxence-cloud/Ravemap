/* V74.1 — read recovery only; existing identity and epoch guards remain authoritative. */
(function(root){
 'use strict';
 function begin(host,active,retry,canRetry=()=>true){
  if(!host||typeof active!=='function'||typeof retry!=='function')return null;
  const note=host.querySelector('[data-rm-read-note741]'),button=host.querySelector('[data-rm-read-retry741]');if(!note||!button)return null;
  let phase='loading';
  function display(next,message){phase=next;host.hidden=next==='idle';host.dataset.state741=next;note.textContent=message;button.hidden=next!=='error';button.disabled=next!=='error';}
  display('loading','Chargement en cours…');
  button.onclick=()=>{if(phase!=='error'||!active()||!canRetry())return;display('loading','Nouvelle tentative…');retry();};
  return Object.freeze({done(){if(!active())return false;display('idle','');return true;},fail(message='Impossible de charger les données.'){if(!active())return false;display('error',message);if(!canRetry()){button.hidden=true;button.disabled=true;}return true;}});
 }
 function clear(host){if(!host)return;host.hidden=true;host.dataset.state741='idle';const note=host.querySelector('[data-rm-read-note741]'),button=host.querySelector('[data-rm-read-retry741]');if(note)note.textContent='';if(button){button.onclick=null;button.hidden=true;button.disabled=true;}}
 const api=Object.freeze({begin,clear});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap741=api;
})(globalThis);
