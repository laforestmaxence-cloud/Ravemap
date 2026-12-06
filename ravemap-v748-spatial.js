(function(root){
'use strict';
function build(rows,coordinates){
 const buckets=Array.from({length:181},()=>[]);
 for(let i=0;i<rows.length;i++){const c=coordinates(rows[i]);if(c&&Number.isFinite(c[0])&&c[0]>=-90&&c[0]<=90)buckets[Math.floor(c[0])+90].push(i);}
 return {query(bounds){const s=bounds.getSouth(),n=bounds.getNorth();if(!Number.isFinite(s)||!Number.isFinite(n))return rows;const a=Math.max(0,Math.floor(s)+90),b=Math.min(180,Math.floor(n)+90);if(a===0&&b===180)return rows;const ids=[];for(let j=a;j<=b;j++)for(const i of buckets[j])ids.push(i);ids.sort((x,y)=>x-y);return ids.map(i=>rows[i]);}};
}
const api={build};if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap748=api;
})(globalThis);
