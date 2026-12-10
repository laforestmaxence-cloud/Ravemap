/* V77.6: session-local acknowledgement of fictional changes; no transport or durable storage. */
(function(root){
'use strict';
function entries(rows,transitions){
 if(!Array.isArray(rows)||rows.length>100)throw Error('Invalid demo history');
 const found=new Map(),conflicts=new Set();
 for(const e of rows){const c=transitions.change(e);if(!c)continue;
  const revision=JSON.stringify([e.id,c.kind,c.previousStart,c.previousEnd,e.start_at,e.end_at]);
  const row=Object.freeze({id:e.id,revision,title:e.title,city:e.venues?.city||'',timezone:e.venues?.timezone||null,kind:c.kind,label:transitions.label(e),previousStart:c.previousStart,previousEnd:c.previousEnd,start:e.start_at,end:e.end_at});
  if(found.has(e.id)&&found.get(e.id).revision!==revision)conflicts.add(e.id);else found.set(e.id,row);
 }
 return [...found.values()].filter(e=>!conflicts.has(e.id)).sort((a,b)=>a.previousStart.localeCompare(b.previousStart)||a.id.localeCompare(b.id));
}
function create(){
 const readByScope=new Map();
 function isRead(scope,row){return readByScope.get(scope)?.has(row.revision)===true;}
 function unread(scope,rows,favorites){return rows.filter(row=>favorites.has(row.id)&&!isRead(scope,row));}
 function acknowledge(scope,rows,favorites){
  if(typeof scope!=='string'||!scope)throw Error('Invalid local scope');
  const next=readByScope.get(scope)||new Set();
  for(const row of rows)if(favorites.has(row.id))next.add(row.revision);
  readByScope.set(scope,next);
 }
 return Object.freeze({isRead,unread,acknowledge});
}
const api=Object.freeze({entries,create});
if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap776=api;
})(globalThis);
