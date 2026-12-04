const travelHost=document.createElement('div');panel.before(travelHost);
function travelPlan(stages,mystery,budget){return budget===null?window.TodayTravelV2[mystery?'mystery':'plan'](events,stages,discoveryOptions()):window.TodayTripBudget.plan(events,stages,discoveryOptions(),budget);}
const travelGuard692=window.TodayTravelRules694.guard({
 plan:travelPlan,
 calendar:(stages,prefs,budget,locked)=>window.TodayTravelRules694.calendar(events,stages,discoveryOptions(),prefs,budget,locked),
 destinations:query=>window.TodayDestinations.destinations(events,query,discoveryOptions()),
 valid:(event,stage,stages,budget,i,mystery)=>{if(!window.TodayTravelV2.revalidate(event,events,stage,discoveryOptions()))return false;const fresh=travelPlan(stages,mystery,budget);return !fresh.reason&&fresh.stages[i]?.choice?.event===event;},
 open:openEvent
},()=>({ready:authKnown&&(!accountUser||accountReady)&&catalogComplete&&!loading&&!loadError,rows:events}));
const travelUI=window.TodayTravelUI.mount(document,travelHost,travelGuard692);
window.addEventListener('today-travel-context-changed',()=>travelGuard692.invalidate());
window.addEventListener('today-c06-identity',()=>{travelGuard692.invalidate();travelUI.reset();});
window.addEventListener('today-c06-erased',()=>{travelGuard692.invalidate();travelUI.reset();});
document.getElementById('resetButton').addEventListener('click',()=>{travelGuard692.invalidate();travelUI.reset();});
