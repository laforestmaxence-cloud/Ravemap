// Counts only, no session/operator identifiers or credentials.
export function capacity709({sessions,journal}={}){
 const meter=(used,max,unit)=>{if(!Number.isInteger(used)||used<0||used>max)throw Error('Invalid capacity');const remaining=max-used;return {used,max,remaining,level:remaining<unit?'full':used>=Math.ceil(max*0.8)?'warning':'normal'};};
 return {sessions:meter(sessions,128,2),journal:meter(journal,4096,1)};
}
