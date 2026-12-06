(function(root){
'use strict';
function gate(){let last=null;return {invalidate(){last=null;},run(bounds,center,work){const next=[bounds.getSouth(),bounds.getWest(),bounds.getNorth(),bounds.getEast(),center];if(last&&next.every((v,i)=>v===last[i]))return false;work();last=next;return true;}};}
const api={gate};if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap747=api;
})(globalThis);
