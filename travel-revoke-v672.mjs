// A capability is usable only within the current UI generation.
export function recommendationScope(){
 let generation=0;
 return {revoke(){generation++;},guard(action){const issued=generation;return (...args)=>issued===generation?action(...args):undefined;}};
}
