(function(root){
'use strict';
function cents(v){if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>1000000||Math.abs(v*100-Math.round(v*100))>1e-7)return null;return Math.round(v*100);}
function price(e){const parse=v=>typeof v==='string'&&v.trim()!==''?Number(v):v;const lo=cents(parse(e.price_min)),hi=cents(parse(e.price_max));return lo!==null&&hi!==null&&hi>=lo&&(hi===0||e.currency_code==='EUR')?hi:null;}
function plan(rows,stages,options,budget){const cap=cents(budget);if(cap===null)return {reason:'invalid_budget',stages:[]};let remaining=cap;const used=new Set(),out=[];const validation=root.TodayTravelV2.plan([],stages,options);if(validation.reason)return validation;for(const stage of stages){const result=root.TodayTravelV2.plan(rows.filter(e=>!used.has(e.id)&&price(e)!==null&&price(e)<=remaining),[stage],options);if(result.reason)return result;const pick=result.stages[0];if(pick.choice){const e=pick.choice.event;remaining-=price(e);used.add(e.id);}out.push(pick);}return {reason:null,stages:out,activityCost:(cap-remaining)/100,remaining:remaining/100,complete:out.every(s=>s.choice!==null),transportIncluded:false};}
root.TodayTripBudget=Object.freeze({plan,price});
})(typeof window==='undefined'?globalThis:window);
