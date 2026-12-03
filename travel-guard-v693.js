(function(root){
'use strict';
function guard(api,state){
 let epoch=0,issued=null;
 const invalidate=()=>{epoch++;issued=null;};
 const snapshot=()=>{const s=state();return s&&s.ready&&Array.isArray(s.rows)?s.rows:null;};
 const failure=(reason)=>({reason,stages:[],destinations:[]});
 function run(name,args){issued=null;const rows=snapshot(),revision=epoch;if(!rows)return failure('catalog_unavailable');if(!rows.length)return failure('catalog_empty');const result=api[name](...args);if(revision!==epoch||snapshot()!==rows)return failure('session_or_catalog_changed');if(name==='plan'&&!result.reason)issued={rows,revision,events:new Set(result.stages.map(s=>s.choice?.event).filter(Boolean))};return result;}
 const eligible=e=>!!issued&&issued.revision===epoch&&issued.rows===snapshot()&&issued.events.has(e)&&issued.rows.includes(e);
 return {invalidate,plan:(...a)=>run('plan',a),destinations:(...a)=>run('destinations',a),calendar:(...a)=>run('calendar',a),valid(e,...a){const revision=epoch;if(!eligible(e))return false;const ok=api.valid(e,...a);return ok===true&&revision===epoch&&eligible(e);},open(e){if(!eligible(e))return false;invalidate();api.open(e);return true;}};
}
root.TodayTravelGuard692=Object.freeze({guard});
})(typeof window==='undefined'?globalThis:window);
