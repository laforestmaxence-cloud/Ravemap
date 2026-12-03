// Isolated host adapter. No credentials, catalogue copies or network requests.
export function attachTravelHost({target,ui,doc,parent,api,mountSpatial}){
 if(!target||!ui?.mount||!parent||typeof mountSpatial!=='function')throw Error('Hôte Travel invalide');
 let active=true,revision=0,spatial=null;
 const mounted=ui.mount(doc,parent,{...api,mountSpatial(d,p){if(!active||spatial)throw Error('Montage Travel répété');spatial=mountSpatial(d,p);return spatial;}});
 const reset=()=>{revision++;mounted.reset();};
 const names=['today-c06-identity','today-c06-erased'];
 for(const name of names)target.addEventListener(name,reset);
 return {lease(){const captured=revision;return ()=>active&&captured===revision;},reset,dispose(){if(!active)return;active=false;for(const name of names)target.removeEventListener(name,reset);reset();spatial?.dispose?.();}};
}
