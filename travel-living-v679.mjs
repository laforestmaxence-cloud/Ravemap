// Replan from verified D01 matches; keep compatible previous choices before filling gaps.
export function livingPlan(rows,stages,options,total,previous=[],excluded=[]){
 const api=globalThis.TodayTravelV2,price=globalThis.TodayTripBudget.price;
 const check=api.plan([],stages,options);if(check.reason)return check;
 if(total!==null&&(!Number.isFinite(total)||total<0||total>1000000||Math.abs(total*100-Math.round(total*100))>1e-7))return {reason:'invalid_budget',stages:[]};
 const blocked=new Set(excluded),used=new Set(),out=stages.map(()=>({choice:null,reason:'no_verified_match'}));let remaining=total===null?null:Math.round(total*100);
 const available=e=>!blocked.has(e.id)&&!used.has(e.id)&&options.allowed(e)&&(remaining===null||(price(e)!==null&&Math.round(price(e)*100)<=remaining));
 function assign(i,pool){const r=api.plan(pool.filter(available),[stages[i]],options);if(r.reason)return r.reason;const pick=r.stages[0];if(pick.choice){const e=pick.choice.event;out[i]=pick;used.add(e.id);if(remaining!==null)remaining-=Math.round(price(e)*100);}return null;}
 for(let i=0;i<stages.length;i++){const id=previous[i]?.choice?.event?.id;if(id){const reason=assign(i,rows.filter(e=>e.id===id));if(reason)return {reason,stages:[]};}}
 for(let i=0;i<stages.length;i++)if(!out[i].choice){const reason=assign(i,rows);if(reason)return {reason,stages:[]};}
 return {reason:null,stages:out,activityCost:remaining===null?null:(Math.round(total*100)-remaining)/100,remaining:remaining===null?null:remaining/100,complete:out.every(s=>s.choice!==null),transportIncluded:false};
}
