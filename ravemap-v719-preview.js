/* Preview reconciliation shared by the isolated historical map and tests. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap719=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 function current(cache,bounds,id){
  if(id===null||id===undefined)return null;
  const item=cache.get(String(id));
  return item&&item.event&&String(item.event.id)===String(id)&&bounds.contains([item.coords[0],item.lng])?item.event:null;
 }
 function sameMembers(a,b){return a.length===b.length&&a.every(x=>b.includes(x));}
 function swipeStep(start,end){
  if(!start||!end||start.id!==end.id||![start.x,start.y,end.x,end.y].every(Number.isFinite))return 0;
  const dx=end.x-start.x,dy=end.y-start.y;
  return Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5?(dx<0?1:-1):0;
 }
 return Object.freeze({current,sameMembers,swipeStep});
});
