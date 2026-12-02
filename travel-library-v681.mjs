// One revisioned library per host account; history contains metadata, not deleted itineraries.
export function libraryChange(old,action){
 const state=structuredClone(old??{trips:[],history:[]});
 const {kind,id,name,value}=action;const index=state.trips.findIndex(t=>t.id===id);
 if(kind==='delete'){if(index<0)throw Error('Voyage absent');state.trips.splice(index,1);}
 else if(kind==='save'||kind==='duplicate'){
  if(typeof name!=='string'||!name.trim()||name.length>80||typeof id!=='string'||!id||id.length>100)throw Error('Voyage invalide');
  if(kind==='duplicate'&&index>=0)throw Error('Identifiant déjà utilisé');
  if(index<0&&state.trips.length>=50)throw Error('Limite de voyages');
  const data=kind==='duplicate'?state.trips.find(t=>t.id===action.source)?.value:value;
  if(!data||!Array.isArray(data.codes)||!Array.isArray(data.choices))throw Error('Programme invalide');
  const row={id,name:name.trim(),value:structuredClone(data)};
  if(index<0)state.trips.push(row);else state.trips[index]=row;
 }else throw Error('Action inconnue');
 state.history.push({kind});state.history=state.history.slice(-100);return state;
}
export function librarySession(store){
 let generation=0,handle=null;
 return {activate(owner){generation++;handle=store.activate(owner);},revoke(){generation++;handle=null;store.revoke();},async read(){const h=handle,g=generation;if(!h)throw Error('Session révoquée');const r=await h.read();if(g!==generation)throw Error('Session révoquée');return r;},async change(revision,action){const h=handle,g=generation;if(!h)throw Error('Session révoquée');const r=await h.read();if(g!==generation)throw Error('Session révoquée');if(r.revision!==revision)throw Error('Conflit de révision');const result=await h.save(revision,libraryChange(r.value,action));if(g!==generation)throw Error('Session révoquée');return result;}};
}
