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
const travelBook696=window.TodayTravelBook699.store(travelDB696,()=>({ready:authKnown&&!!accountUser&&accountReady,id:accountUser?.id??null,epoch:accountEpoch}));
let travelResume698,travelExplicit699;
const travelUI=window.TodayTravelUI.mount(document,travelHost,{...travelGuard692,book:travelBook696,onEdit:()=>{travelResume698?.discard();travelExplicit699?.invalidate();}});
const travelLocalWarning696=document.createElement('p');travelLocalWarning696.setAttribute('role','status');travelHost.append(travelLocalWarning696);
function travelStorageFailure696(){travelLocalWarning696.textContent='Carnet : révocation ou effacement local non confirmé. Ne réutilise pas cette session.';}
travelBook696.onRevoke(()=>{travelResume698?.discard();travelExplicit699?.invalidate();travelGuard692.invalidate();travelUI.reset();});
window.addEventListener('today-travel-context-changed',()=>travelGuard692.invalidate());
const travelIdentity697=()=>({ready:authKnown&&!!accountUser&&accountReady,id:accountUser?.id??null,epoch:accountEpoch});
const travelRecover698=document.createElement('button');travelRecover698.type='button';travelRecover698.textContent='Reprendre ma saisie non enregistrée';travelRecover698.hidden=true;travelHost.append(travelRecover698);
travelResume698=window.TodayTravelResume698.bind({capture:travelUI.checkpoint,restore:travelUI.restoreCheckpoint,offer:visible=>{travelRecover698.hidden=!visible;},book:travelBook696,identity:travelIdentity697,verify:s=>window.TodayTravelIdentity699.verify(db.auth,s),reset:()=>{travelGuard692.invalidate();travelUI.reset();},report:message=>{travelLocalWarning696.textContent=message||'Session voyage non confirmée : saisie temporaire écartée.';}});
const travelSavedStatus699=document.createElement('p');travelSavedStatus699.className='travel-saved-status699';travelSavedStatus699.setAttribute('role','status');travelHost.append(travelSavedStatus699);
travelExplicit699=window.TodayTravelIdentity699.bind({book:travelBook696,identity:travelIdentity697,verify:s=>window.TodayTravelIdentity699.verify(db.auth,s),capture:travelUI.checkpoint,restore:d=>{travelResume698.discard();travelUI.restoreCheckpoint(d);},status:t=>{travelSavedStatus699.textContent=t;}});
for(const [label,action] of [['Sauvegarder mon brouillon (7 jours)',travelExplicit699.save],['Restaurer mon brouillon sauvegardé',travelExplicit699.load],['Effacer mon brouillon sauvegardé',travelExplicit699.remove]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>void action();travelHost.append(b);}
travelRecover698.onclick=()=>void travelResume698.recover();
const travelRetry697=document.createElement('button');travelRetry697.type='button';travelRetry697.textContent='Revérifier ma session voyage';travelRetry697.onclick=()=>void travelResume698.resume();travelHost.append(travelRetry697);
document.addEventListener('visibilitychange',()=>{if(document.hidden){travelExplicit699.invalidate();travelResume698.suspend();}else void travelResume698.resume();});
window.addEventListener('pagehide',()=>{travelExplicit699.invalidate();travelResume698.suspend();});
window.addEventListener('focus',()=>{if(!document.hidden)void travelResume698.resume();});
window.addEventListener('pageshow',()=>{if(!document.hidden)void travelResume698.resume();});
window.addEventListener('today-c06-identity',()=>{travelExplicit699.invalidate();travelResume698.identityChanged();const previous=!authKnown?accountUser?.id:null;travelGuard692.invalidate();travelUI.reset();if(previous)travelBook696.revokeAccount(previous).catch(travelStorageFailure696);});
window.addEventListener('today-c06-erased',e=>{travelExplicit699.invalidate();travelResume698.discard();travelGuard692.invalidate();travelUI.reset();travelBook696.revokeAccount(e.detail,{erase:true}).catch(travelStorageFailure696);});
document.getElementById('resetButton').addEventListener('click',()=>{travelExplicit699.invalidate();travelResume698.discard();travelGuard692.invalidate();travelUI.reset();});
