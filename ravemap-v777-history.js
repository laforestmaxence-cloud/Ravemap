/* V77.7: local presentation of synthetic change history, no mutation or transport. */
(function(root){
'use strict';
const kinds=Object.freeze(['cancelled','postponed','rescheduled','time-changed']);
function priority(row){return row.kind==='cancelled'||row.kind==='postponed'?0:1;}
function select(rows,{favorites=new Set(),unread=new Set(),onlyFavorites=false,onlyUnread=false,kind='all'}={}){
 if(!Array.isArray(rows)||rows.length>100||!(favorites instanceof Set)||!(unread instanceof Set)||!['all',...kinds].includes(kind))throw Error('Invalid history filter');
 return rows.filter(row=>row&&kinds.includes(row.kind)&&(!onlyFavorites||favorites.has(row.id))&&(!onlyUnread||favorites.has(row.id)&&unread.has(row.revision))&&(kind==='all'||row.kind===kind)).sort((a,b)=>Number(unread.has(b.revision))-Number(unread.has(a.revision))||priority(a)-priority(b)||String(a.previousStart).localeCompare(String(b.previousStart))||String(a.id).localeCompare(String(b.id)));
}
function counts(rows,unread){return {total:rows.length,unread:rows.filter(row=>unread.has(row.revision)).length,unavailable:rows.filter(row=>priority(row)===0).length};}
const api=Object.freeze({kinds,select,counts});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap777=api;
})(globalThis);
