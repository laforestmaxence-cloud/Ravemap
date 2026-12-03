(function(root){
'use strict';
function attach({target,ui,doc,parent,api}){
 if(!target||!ui?.mount||!parent||!api)throw Error('Hôte Travel invalide');
 let active=true,revision=0;
 const mounted=ui.mount(doc,parent,api);
 const reset=()=>{if(!active)return;revision++;mounted.reset();};
 const names=['today-c06-identity','today-c06-erased'];
 for(const name of names)target.addEventListener(name,reset);
 return {lease(){const captured=revision;return ()=>active&&captured===revision;},reset,dispose(){if(!active)return;active=false;for(const name of names)target.removeEventListener(name,reset);reset();}};
}
root.TodayTravelBridge=Object.freeze({attach});
})(window);
