// Phase 3: offline, proposal-only boundary. Never executes model output.
const paths=Object.freeze({"geo-source-review":"automation/proposals/geo-source-review.md","offline-cache-review":"automation/proposals/offline-cache-review.md"});
const shaOK=s=>typeof s==="string"&&/^[a-f0-9]{40}$/.test(s);
const keys=(o,k)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).sort().join(",")===k.slice().sort().join(",");
export function request(task,base,state,now){
 if(!Object.hasOwn(paths,task)||!shaOK(base)||!Number.isFinite(now)||state?.version!==1||state.lease!==null||state.entries?.[task]?.status==="done")throw Error("not eligible");
 const deps=task==="geo-source-review"?["geo-baseline"]:["frontend-baseline"];
 if(!deps.every(d=>state.entries?.[d]?.status==="done"))throw Error("dependencies");
 return Object.freeze({task,base,path:paths[task],maxChars:8000});
}
export function validateProposal(req,raw,currentBase,state,now){
 if(typeof raw!=="string"||raw.length>12000)throw Error("size");
 const expected=request(req.task,currentBase,state,now);
 if(req.base!==expected.base||req.path!==expected.path)throw Error("stale request");
 const p=JSON.parse(raw);
 if(!keys(p,["task","base","path","text"])||p.task!==expected.task||p.base!==expected.base||p.path!==expected.path||typeof p.text!=="string"||!p.text.trim()||p.text.length>expected.maxChars||/[\u0000-\u0008\u000b-\u001f]/.test(p.text))throw Error("invalid proposal");
 return Object.freeze({task:p.task,base:p.base,path:p.path,text:p.text,status:"review_required"});
}
// Injectable offline transport; no provider credentials, network or filesystem in this module.
export async function propose(req,transport,{enabled=false}={}){
 if(enabled!==true)throw Error("agent disabled");
 if(typeof transport!=="function")throw Error("missing transport");
 return await transport(JSON.stringify(req));
}
