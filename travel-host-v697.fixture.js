const travelHost=document.createElement('div');panel.before(travelHost);
function travelPlan(stages,mystery,budget){return budget===null?window.TodayTravelV2[mystery?'mystery':'plan'](events,stages,discoveryOptions()):window.TodayTripBudget.plan(events,stages,discoveryOptions(),budget);}
const travelGuard692=window.TodayTravelRules694.guard({
 plan:travelPlan,
 calendar:(stages,prefs,budget,locked)=>window.TodayTravelRules694.calendar(events,stages,discoveryOptions(),prefs,budget,locked),
 destinations:query=>window.TodayDestinations.destinations(events,query,discoveryOptions()),
 valid:(event,stage,stages,budget,i,mystery)=>{if(!window.TodayTravelV2.revalidate(event,events,stage,discoveryOptions()))return false;const fresh=travelPlan(stages,mystery,budget);return !fresh.reason&&fresh.stages[i]?.choice?.event===event;},
 open:openEvent
},()=>({ready:authKnown&&(!accountUser||accountReady)&&catalogComplete&&!loading&&!loadError,rows:events}));
let travelDB696=null;try{travelDB696=window.indexedDB;}catch{}
const travelBook696=window.TodayTravelBook697.store(travelDB696,()=>({ready:authKnown&&!!accountUser&&accountReady,id:accountUser?.id??null,epoch:accountEpoch}));
const travelUI=window.TodayTravelUI.mount(document,travelHost,{...travelGuard692,book:travelBook696});
const travelLocalWarning696=document.createElement('p');travelLocalWarning696.setAttribute('role','status');travelHost.append(travelLocalWarning696);
function travelStorageFailure696(){travelLocalWarning696.textContent='Carnet : révocation ou effacement local non confirmé. Ne réutilise pas cette session.';}
travelBook696.onRevoke(()=>{travelGuard692.invalidate();travelUI.reset();});
window.addEventListener('today-travel-context-changed',()=>travelGuard692.invalidate());
const travelIdentity697=()=>({ready:authKnown&&!!accountUser&&accountReady,id:accountUser?.id??null,epoch:accountEpoch});
const travelResume697=window.TodayTravelResume697.bind({book:travelBook696,identity:travelIdentity697,verify:async s=>{const r=await db.auth.getSession();return !r.error&&r.data?.session?.user?.id===s.id;},reset:()=>{travelGuard692.invalidate();travelUI.reset();},report:travelStorageFailure696});
const travelRetry697=document.createElement('button');travelRetry697.type='button';travelRetry697.textContent='Revérifier ma session voyage';travelRetry697.onclick=()=>void travelResume697.resume();travelHost.append(travelRetry697);
document.addEventListener('visibilitychange',()=>{if(document.hidden)travelResume697.suspend();else void travelResume697.resume();});
window.addEventListener('pagehide',()=>travelResume697.suspend());
window.addEventListener('focus',()=>{if(!document.hidden)void travelResume697.resume();});
window.addEventListener('pageshow',()=>{if(!document.hidden)void travelResume697.resume();});
window.addEventListener('today-c06-identity',()=>{travelResume697.identityChanged();const previous=!authKnown?accountUser?.id:null;travelGuard692.invalidate();travelUI.reset();if(previous)travelBook696.revokeAccount(previous).catch(travelStorageFailure696);});
window.addEventListener('today-c06-erased',e=>{travelGuard692.invalidate();travelUI.reset();travelBook696.revokeAccount(e.detail,{erase:true}).catch(travelStorageFailure696);});
document.getElementById('resetButton').addEventListener('click',()=>{travelGuard692.invalidate();travelUI.reset();});
