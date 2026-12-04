// RaveMap autonomy phase 2. Pure deterministic state machine; no network or credentials.
export const emptyState=()=>({version:1,lease:null,entries:{}});
const idOK=x=>typeof x==='string'&&/^[a-z][a-z0-9-]{0,63}$/.test(x);
const kinds=new Set(['check','agent','approval']);
const checks=new Set(['frontend','geo','media']);
const statuses=new Set(['pending','running','done','failed']);
const own=(o,k)=>Object.hasOwn(o,k);
const copy=o=>JSON.parse(JSON.stringify(o));
export function validate(tasks,state){
 if(!Array.isArray(tasks)||!tasks.length||tasks.length>200)throw Error('invalid task list');
 const map=new Map();
 for(const t of tasks){
  if(!t||!idOK(t.id)||map.has(t.id)||!kinds.has(t.kind)||!Number.isInteger(t.priority)||!Number.isInteger(t.maxAttempts)||t.maxAttempts<1||t.maxAttempts>5||!Array.isArray(t.deps)||new Set(t.deps).size!==t.deps.length||!t.deps.every(idOK)||t.kind==='check'&&!checks.has(t.check))throw Error('invalid task');
  map.set(t.id,t);
 }
 const visiting=new Set(),visited=new Set();
 function visit(id){if(visiting.has(id))throw Error('dependency cycle');if(visited.has(id))return;const t=map.get(id);if(!t)throw Error('unknown dependency');visiting.add(id);for(const d of t.deps)visit(d);visiting.delete(id);visited.add(id);}
 for(const id of map.keys())visit(id);
 if(!state||state.version!==1||!state.entries||typeof state.entries!=='object'||Array.isArray(state.entries))throw Error('invalid state');
 if(own(state,'paused')&&typeof state.paused!=='boolean')throw Error('invalid pause');
 for(const [id,e] of Object.entries(state.entries)){
  if(!map.has(id)||!e||!statuses.has(e.status)||!Number.isInteger(e.attempts)||e.attempts<0||e.attempts>map.get(id).maxAttempts||!Number.isFinite(e.notBefore)||e.notBefore<0)throw Error('invalid state entry');
 }
 const running=Object.entries(state.entries).filter(([,e])=>e.status==='running');
 if(state.lease!==null){const l=state.lease;if(!l||!map.has(l.id)||typeof l.owner!=='string'||!l.owner||!Number.isFinite(l.until)||running.length!==1||running[0][0]!==l.id)throw Error('invalid lease');}
 else if(running.length)throw Error('orphan running entry');
 return map;
}
const entry=(s,id)=>own(s.entries,id)?s.entries[id]:{status:'pending',attempts:0,notBefore:0};
export function claim(tasks,state,{owner,now,leaseMs=900000}){
 const map=validate(tasks,state),s=copy(state);
 if(typeof owner!=='string'||!owner||!Number.isFinite(now)||!Number.isFinite(leaseMs)||leaseMs<=0)throw Error('invalid clock or owner');
 let recovered=null;
 if(s.lease){
  if(s.lease.until>now)return {state:s,status:s.lease.owner===owner?'claimed':'busy',task:s.lease.owner===owner?map.get(s.lease.id):null,recovered};
  const id=s.lease.id,e=entry(s,id);s.entries[id]={...e,status:e.attempts>=map.get(id).maxAttempts?'failed':'pending',notBefore:now,lastResult:'lease_expired'};s.lease=null;recovered=id;
 }
 if(s.paused===true)return {state:s,status:'paused',task:null,recovered};
 const ready=tasks.filter(t=>{const e=entry(s,t.id);return t.kind==='check'&&e.status==='pending'&&e.attempts<t.maxAttempts&&e.notBefore<=now&&t.deps.every(d=>entry(s,d).status==='done');}).sort((a,b)=>a.priority-b.priority||a.id.localeCompare(b.id));
 if(!ready.length)return {state:s,status:'idle',task:null,recovered};
 const t=ready[0],e=entry(s,t.id);s.entries[t.id]={...e,status:'running',attempts:e.attempts+1};s.lease={id:t.id,owner,until:now+leaseMs};return {state:s,status:'claimed',task:t,recovered};
}
export function finish(tasks,state,{owner,id,ok,now}){
 const map=validate(tasks,state),s=copy(state);
 if(!s.lease||s.lease.owner!==owner||s.lease.id!==id||typeof ok!=='boolean'||!Number.isFinite(now)||now>=s.lease.until)throw Error('stale or foreign completion');
 const e=entry(s,id),status=ok?'done':e.attempts>=map.get(id).maxAttempts?'failed':'pending';
 s.entries[id]={...e,status,notBefore:status==='pending'?now+Math.min(3600000,300000*e.attempts):0,lastResult:ok?'passed':'failed'};s.lease=null;return s;
}
export function overview(tasks,state,now) {
 const taskById=validate(tasks,state);
 const activeLease=state.lease?.until>now;
 const blocked=new Map();
 function hasFailedDependency(id) {
  if(!blocked.has(id)) {
   const hasFailure=taskById.get(id).deps.some(dep =>
    entry(state,dep).status==='failed'||hasFailedDependency(dep));
   blocked.set(id,hasFailure);
  }
  return blocked.get(id);
 }
 return tasks.map(task=>{
  const e=entry(state,task.id);
  let reason=e.status;
  if(e.status==='running'&&!activeLease) reason='lease_expired';
  if(e.status==='pending') {
   if(hasFailedDependency(task.id)) reason='failed_dependency';
   else if(task.kind==='agent') reason='awaiting_agent';
   else if(task.kind==='approval') reason='awaiting_approval';
   else if(task.deps.some(dep=>entry(state,dep).status!=='done')) reason='awaiting_dependency';
   else if(e.notBefore>now) reason='backoff';
   else if(state.paused===true) reason='paused';
   else reason=activeLease?'awaiting_lease':'ready';
  }
  return {id:task.id,kind:task.kind,status:e.status,attempts:e.attempts,reason};
 });
}
