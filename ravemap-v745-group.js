(function(root){
'use strict';
function group(pool,key){const rows=pool.map(e=>({e,time:Date.parse(e.start_at),id:String(e.id)}));rows.sort((a,b)=>a.time-b.time||a.id.localeCompare(b.id));const groups=new Map();for(const {e} of rows){const k=key(e);let g=groups.get(k);if(!g){g=[];groups.set(k,g);}g.push(e);}return [...groups.values()];}
const api={group};if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap745=api;
})(globalThis);
