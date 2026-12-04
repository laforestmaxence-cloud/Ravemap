
(() => {

const originalInput = document.getElementById('search');

if (!originalInput) return;

const input = originalInput.cloneNode(true);

input.id = 'smartSearch';
input.placeholder = 'Artiste, événement, activité…';

originalInput.hidden = true;
originalInput.after(input);

const style = document.createElement('style');

style.textContent = `
.smartResults{
background:var(--rm-card);
border:1px solid var(--rm-border);
border-radius:12px;
margin:8px 0;
max-height:380px;
overflow-y:auto;
}

.smartHeading{
font-size:11px;
letter-spacing:1px;
color:var(--rm-accent);
padding:12px;
font-weight:bold;
}

.smartItem{
display:flex;
align-items:center;
gap:12px;
width:100%;
text-align:left;
border:0;
border-bottom:1px solid var(--rm-border);
border-radius:0;
padding:13px;
background:transparent;
}

.smartItem:active{
background:var(--rm-border);
}

.smartIcon{
display:flex;
align-items:center;
justify-content:center;
width:42px;
height:42px;
border-radius:10px;
background:var(--rm-border);
font-size:22px;
flex-shrink:0;
}

.smartContent{
flex:1;
min-width:0;
}

.smartTitle{
font-size:14px;
font-weight:bold;
color:var(--rm-text);
}

.smartInfo{
font-size:12px;
color:var(--rm-muted);
margin-top:5px;
line-height:1.4;
}

.smartMessage{
padding:15px;
font-size:13px;
color:var(--rm-muted);
}

.smartAction{
width:calc(100% - 20px);
margin:10px;
background:var(--rm-accent);color:var(--rm-on);
font-size:13px;
}
`;

document.head.append(style);

const panel = document.createElement('div');

panel.className = 'smartResults';
panel.hidden = true;

input.parentElement.after(panel);

const ACTIVITIES = [

['Reggae','🎵','reggae dub sound system'],
['Dub & Sound System','🔊','dub reggae'],
['Techno','🎧','techno rave'],
['Psytrance','🌀','psytrance trance'],
['Rock','🎸','rock metal'],
['Jazz','🎷','jazz blues'],
['Rap et Hip-hop','🎤','rap hip hop'],
['Concerts','🎵','concert musique'],
['Festivals','🎪','festival'],
['Free Party','🔊','free party rave'],
['Brocantes','🛍️','brocante vide grenier'],
['Vide-greniers','🛍️','vide grenier brocante'],
['Marchés artisanaux','🧺','marche artisanat'],
['Travail du bois','🪵','bois menuiserie sculpture tournage'],
['Poterie et céramique','🏺','poterie ceramique'],
['Création de bijoux','💎','bijoux artisanat'],
['Peinture et dessin','🎨','peinture dessin'],
['Randonnées','🥾','randonnee balade'],
['Astronomie','🔭','astronomie etoiles'],
['Sorties nature','🌳','nature biodiversite'],
['Méditation','🧘','meditation relaxation'],
['Yoga','🧘','yoga bien etre'],
['Spiritualité','✨','spiritualite'],
['Théâtre','🎭','theatre spectacle'],
['Cinéma','🎬','cinema projection'],
['Expositions','🖼️','exposition art'],
['Gastronomie','🍴','gastronomie cuisine'],
['Fêtes médiévales','🏰','medieval patrimoine'],
['Fêtes de village','🎉','fete village'],
['Ateliers créatifs','🛠️','atelier creation'],
['Activités pour enfants','👪','enfants famille'],
['VTT','🚲','vtt cyclisme'],
['Permaculture','🌱','permaculture jardinage'],
['Repair Café','🔧','repair cafe'],
['Cirque','🎪','cirque spectacle']

];

let timer;
let requestNumber = 0;
let lastResults = [];

function heading(label){

const element = document.createElement('div');

element.className = 'smartHeading';
element.textContent = label;

panel.append(element);

}

function message(label){

const element = document.createElement('div');

element.className = 'smartMessage';
element.textContent = label;

panel.append(element);

}

function closeResults(){

clearTimeout(timer);
requestNumber++;

panel.hidden = true;
panel.textContent = '';

}

function createItem(icon,title,info,action){

const button = document.createElement('button');

button.type = 'button';
button.className = 'smartItem';

const symbol = document.createElement('span');

symbol.className = 'smartIcon';
symbol.textContent = icon;

const content = document.createElement('div');

content.className = 'smartContent';

const name = document.createElement('div');

name.className = 'smartTitle';
name.textContent = title;

const details = document.createElement('div');

details.className = 'smartInfo';
details.textContent = info;

content.append(name,details);
button.append(symbol,content);

button.onclick = action;

panel.append(button);

}

const discoveryStorage=typeof demoStorage475!=='undefined'?demoStorage475:{
 getItem:k=>window.localStorage.getItem(k),
 setItem:(k,v)=>window.localStorage.setItem(k,v),
 removeItem:k=>window.localStorage.removeItem(k)
};
const c06Store=window.TodayC06Store.store(discoveryStorage);
const c06Controls=document.createElement('details');
const c06Summary=document.createElement('summary');
c06Summary.textContent='Mes préférences de découverte';
c06Controls.append(c06Summary);
const c06Body=document.createElement('div');c06Controls.append(c06Body);
panel.before(c06Controls);
function c06Sync(){return c06Store.activate(authKnown,accountUser?.id??null);}
function c06Render(){
 const state=c06Sync();c06Body.replaceChildren();
 const note=document.createElement('p');
 note.textContent=!state.available?'Identification en cours.':state.persistent?'Préférences locales à ce compte sur cet appareil.':'Stockage indisponible : préférences temporaires.';
 c06Body.append(note);
 function toggle(label,checked,disabled,patch){
  const wrap=document.createElement('label'),box=document.createElement('input');
  box.type='checkbox';box.checked=checked;box.disabled=disabled;
  wrap.append(box,document.createTextNode(label));c06Body.append(wrap);
  box.onchange=()=>{c06Sync();if(c06Store.update(state.generation,patch(box.checked))){c06Render();if(!panel.hidden&&searchableQuery(input.value))search(input.value);}};
 }
 toggle('Personnaliser les recommandations',state.prefs.enabled,!state.available,v=>({enabled:v}));
 for(const [id,cat] of Object.entries(CATEGORIES)){
  toggle(cat.label,state.prefs.categories.includes(id),!state.available||!state.prefs.enabled,v=>({categories:v?[...state.prefs.categories,id]:state.prefs.categories.filter(k=>k!==id)}));
 }
 toggle('Diversifier les catégories',state.prefs.diversity,!state.available||!state.prefs.enabled,v=>({diversity:v}));
 const reset=document.createElement('button');reset.type='button';reset.textContent='Réinitialiser mes préférences';reset.disabled=!state.available;
 reset.onclick=()=>{c06Sync();if(c06Store.reset(state.generation)){c06Render();if(!panel.hidden&&searchableQuery(input.value))search(input.value);}};
 c06Body.append(reset);
}
window.addEventListener('today-c06-identity',()=>{c06Sync();closeResults();input.value='';lastResults=[];activeSearchResults=null;c06Render();});
window.addEventListener('storage',e=>{c06Sync();if(c06Store.external(e.key)){closeResults();lastResults=[];activeSearchResults=null;c06Render();applyFilters();}});
window.addEventListener('today-c06-erased',e=>{c06Store.eraseAccount(e.detail);closeResults();lastResults=[];activeSearchResults=null;c06Body.replaceChildren();});
c06Render();

const discoveryHost=document.createElement('div');panel.before(discoveryHost);
function discoveryOptions(){
 return {origin:area?.type==='radius'?[area.lat,area.lng]:null,coordinates,categories:allThemes373,
 text:e=>[e.title,eventPresentation(e).detail,e.venues?.city,e.venues?.name,...verifiedTags372(e)].join(' '),
 unknownTime:e=>Boolean(formatDateWithoutTime(e)),
 allowed:e=>matchesOtherFilters(e)&&categoryMatches373(e,selectedCategories)&&genreMatches375(e),
 distanceKm:(a,b)=>map.distance(a,b)/1000};
}
function discoveryMessage(reason,count){
 if(reason==='origin_required')return 'Choisis un centre géographique.';
 if(reason)return 'Précise les contraintes de recherche.';
 return (count?'Résultats compatibles dans le catalogue chargé.':'Aucune sortie compatible dans le catalogue chargé.')+((!catalogComplete||capped||loading)?' Catalogue incomplet.':'');
}
const discoveryUI=window.TodayDiscoveryUI.mount(document,discoveryHost,{
 collective:queries=>{const current=input.value.trim();const members=[...queries,...(current?[current]:[])].map(query=>({query}));const r=window.TodayC08.collective(events,members,discoveryOptions());return {rows:r.rows.slice(0,10),message:discoveryMessage(r.reason,r.rows.length)};},
 surprise:intensity=>{const intent=window.TodayC04.parse(input.value);const r=window.TodayC04Catalog.select(intent,events,discoveryOptions());const choice=r.reason?null:window.TodayC09.surprise(r.rows,intensity,c06Sync().prefs);return {rows:choice?[choice]:[],message:discoveryMessage(r.reason,choice?1:0)};},
 open:event=>{if(events.includes(event)&&discoveryOptions().allowed(event))openEvent(event);else discoveryUI.reset();}
});
window.addEventListener('today-c06-identity',()=>discoveryUI.reset());
window.addEventListener('today-c06-erased',()=>discoveryUI.reset());
input.addEventListener('input',()=>discoveryUI.reset());
document.getElementById('resetButton').addEventListener('click',()=>discoveryUI.reset());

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
const groupStorage=discoveryStorage;
const groupAuth=()=>({known:authKnown,id:accountUser?.id??null,epoch:accountEpoch});
const groupIdentity=window.TodayD07Guard.bind(window.TodayGroupStore.store(groupStorage,()=>crypto.randomUUID()),groupAuth,groupStorage,navigator.locks);
const safety=window.TodayD06Safety.bind(groupStorage,groupAuth);
const d06Host=document.createElement('div');panel.before(d06Host);
const d06Session=window.TodayD06Private.session();
function d06Identity(){d06Session.activate(safety.state().available?accountUser?.id:null);}
d06Identity();
const d06API={state:d06Session.state,allow:d06Session.allow,match:(g,viewer,profiles,rows,now)=>window.TodayD07Guard.match(d06Session,safety,g,viewer,profiles,rows,now)};
const d06UI=window.TodayD06Private.mount(document,d06Host,d06API);
const safetyHost=document.createElement('div');panel.before(safetyHost);
const safetyUI=window.TodayD06Safety.mount(document,safetyHost,safety);
const groupHost=document.createElement('div');panel.before(groupHost);
const groupUI=window.TodayD07AsyncUI.mount(document,groupHost,groupIdentity,()=>events.filter(e=>typeof e.id==='string'&&discoveryOptions().allowed(e)),()=>crypto.randomUUID());
window.addEventListener('today-c06-identity',()=>{groupIdentity.sync();d06Identity();d06UI.reset();safetyUI.reset();groupUI.reset();});
window.addEventListener('today-c06-erased',async e=>{d06Session.activate(null);d06UI.reset();safetyUI.reset();groupUI.reset();const erased=await groupIdentity.erase(e.detail);safetyUI.reset();await groupUI.reset();if(!erased)groupUI.error('Effacement local non confirmé : réessaie sur cet appareil.');});
const wishHost=document.createElement('div');
panel.before(wishHost);
let wishUI=null;
wishHost.textContent='Chargement de RaveWish…';
import('./desire-wish-ui.mjs').then(({bindWishPanel})=>{
 wishHost.replaceChildren();
 wishUI=bindWishPanel(document,wishHost,{
  identity:groupAuth,storage:groupStorage,locks:navigator.locks,
  categories:Object.entries(CATEGORIES).map(([id,entry])=>({id,label:entry.label})),
  async loadCommunes(){
   const directory=await import('./assets/ravewish-communes-fr.mjs');
   return directory.default;
  }
 });
 window.addEventListener('today-c06-identity',()=>wishUI.refresh());
 window.addEventListener('today-c06-erased',e=>wishUI.erase(e.detail));
 window.addEventListener('storage',e=>{
  const id=groupAuth().id;
  if(!e.key||id&&(e.key==='today:wish:v1:'+id||e.key==='today:c06:retired:'+id))wishUI.refresh();
 });
}).catch(()=>{wishHost.textContent='RaveWish indisponible. Recharge la page pour réessayer.';});
function convertResult(result,lookup){
const full=lookup.get(String(result.id));if(full)return {...result,...full};

return {

...result,

venues:result.venues||{

name:result.venue,
city:result.city,
latitude:result.latitude,
longitude:result.longitude

}

};

}

function openEvent(event){
closeResults();input.value=event.title;input.blur();openEventDetail(event);
}

function showResultsOnMap(results){
closeResults();input.blur();const mapped=results.filter(e=>coordinates(e)!==null);if(!mapped.length)return;
activeSearchResults=mapped.slice();showView('map');
const bounds=visibleEvents.map(coordinates).filter(Boolean);map.invalidateSize();if(bounds.length)map.fitBounds(bounds,{padding:[30,30],maxZoom:13});
}

function searchableQuery(value){
 const query=String(value ?? '').trim();
 return query.length>=2 && /[\p{L}\p{N}]/u.test(normalize(query));
}

function renderSuggestions(query){
if(!searchableQuery(query))return;

const normalized = normalize(query);

const suggestions = ACTIVITIES.filter(activity=>{

const text = normalize(
activity[0]+' '+activity[2]
);

return text.includes(normalized);

}).slice(0,5);

if(!suggestions.length)return;

heading('ACTIVITÉS SUGGÉRÉES');

for(const activity of suggestions){

createItem(

activity[1],

activity[0],

'Rechercher cette activité',

()=>{

input.value = activity[0];

search(activity[0]);

}

);

}

}

async function search(value){

clearTimeout(timer);

const query = value.trim();
activeSearchResults=null;
applyFilters();

const request = ++requestNumber;

panel.textContent = '';

if(!searchableQuery(query)){

panel.hidden = true;

return;

}

panel.hidden = false;

renderSuggestions(query);

const loadingMessage = document.createElement('div');

loadingMessage.className = 'smartMessage';

loadingMessage.textContent =
'Recherche dans les événements...';

panel.append(loadingMessage);

try{

const intent=window.TodayC04?.parse(query);
const structured=Boolean(intent?.structured);
let data,error;
if(structured){
 const result=window.TodayC04Catalog.select(intent,events,{
  origin:area?.type==='radius'?[area.lat,area.lng]:null,
  coordinates,categories:allThemes373,
  text:e=>[e.title,eventPresentation(e).detail,e.venues?.city,e.venues?.name,...verifiedTags372(e)].join(' '),
  unknownTime:e=>Boolean(formatDateWithoutTime(e)),
  allowed:e=>matchesOtherFilters(e)&&categoryMatches373(e,selectedCategories)&&genreMatches375(e),
  distanceKm:(a,b)=>map.distance(a,b)/1000
 });
 panel.textContent='';
 if(result.reason){message(result.reason==='origin_required'?'Choisis un centre géographique pour appliquer la distance.':'Certaines contraintes ne sont pas reconnues. Précise ta recherche.');return;}
 data=result.rows;
}else{
 ({data,error}=await db.rpc(

'ravemap_v290_search',

{

search_query:query,
result_limit:100

}

));
}

if(request!==requestNumber)return;

if(error || !Array.isArray(data))throw Error('search_unavailable');

const lookup=new Map();for(const e of events){const key=String(e.id);if(!lookup.has(key))lookup.set(key,e);}
const seen = new Set();
lastResults = data.filter(row=>{
 if(!row||row.id==null||String(row.id).trim()==='')return false;
 const id=String(row.id);
 if(seen.has(id))return false;
 seen.add(id);return true;
}).map(row=>convertResult(row,lookup));

panel.textContent = '';

if(!structured)renderSuggestions(query);
else message('Recherche par contraintes dans le catalogue chargé. Les informations inconnues sont exclues.');

heading('ÉVÉNEMENTS TROUVÉS');

const festivalOnly=/^festivals?$/.test(normalize(query));
let results = lastResults.filter(event=>
matchesOtherFilters(event)&&categoryMatches373(event,selectedCategories)&&genreMatches375(event)&&(!festivalOnly||RaveMap472.classify(event).include)
);

const ranked=structured&&window.TodayC05?window.TodayC06.rank(results,c06Sync().prefs):null;
const reasons=new Map(ranked?.map(x=>[x.event,x])||[]);
if(ranked)results=ranked.map(x=>x.event);
if(structured&&(!catalogComplete||capped||loading))message('Catalogue incomplet ou en cours de chargement : d’autres sorties peuvent exister.');
if(!results.length){

message(structured?'Aucun résultat correspondant dans le catalogue actuellement chargé.':'Aucun événement publié ne correspond à cette recherche et aux filtres actifs.');
if(structured&&window.TodayC05)for(const alternative of window.TodayC05.alternatives(intent))message(alternative);
if(wishUI)createItem('','Demander cette activité avec RaveWish','Enregistrer une envie privée sur cet appareil',()=>{
 closeResults();wishUI.open(query);
});

return;

}

for(const event of results.slice(0,10)){

const cat = getCategory(event);

createItem(

cat.icon,

event.title,

[
event.venues?.city,
formatEventDate(event),
cat.label,
...(reasons.get(event)?.reasons||[]),
reasons.get(event)?.rare?'Catégorie peu représentée dans ces résultats (fréquentation inconnue)':null

].filter(Boolean).join(' • '),

()=>openEvent(event)

);

}

const allButton = document.createElement('button');

allButton.type = 'button';

allButton.className = 'smartAction';

const mappedResults=results.filter(e=>coordinates(e)!==null);
allButton.textContent = 'Voir les '+mappedResults.length+' résultat(s) sur la carte';
allButton.disabled = mappedResults.length===0;

allButton.onclick = ()=>
showResultsOnMap(mappedResults);

if(mappedResults.length)panel.append(allButton);

const clearButton = document.createElement('button');

clearButton.type = 'button';
clearButton.className = 'smartAction';

clearButton.style.background = 'var(--rm-border)';

clearButton.textContent =
'Quitter la recherche';

clearButton.onclick = ()=>{

input.value = '';
activeSearchResults=null;
closeResults();
applyFilters();

};

panel.append(clearButton);

if(!structured&&Array.isArray(data)&&data.length>=100){

message(
'Les 100 résultats les plus pertinents ont été récupérés avant application des filtres.'
);

}

}catch{

if(request!==requestNumber)return;

panel.textContent = '';

renderSuggestions(query);

message('La recherche est momentanément indisponible.');
const retry = document.createElement('button');
retry.type = 'button';
retry.className = 'smartAction';
retry.textContent = 'Réessayer';
retry.onclick = ()=>search(input.value);
panel.append(retry);

}

}

input.addEventListener('input',()=>{

clearTimeout(timer);

requestNumber++;

const value = input.value.trim();
const hadResults=activeSearchResults!==null;
activeSearchResults=null;
if(hadResults&&searchableQuery(value))applyFilters();

if(!searchableQuery(value)){

closeResults();

applyFilters();

return;

}

panel.textContent = '';

panel.hidden = false;

renderSuggestions(value);

timer = setTimeout(
()=>search(value),
350
);

});

input.addEventListener('focus',()=>{

if(searchableQuery(input.value)){

search(input.value);

}

});

input.addEventListener('keydown',event=>{

if(event.key==='Enter'){

event.preventDefault();

search(input.value);

}

if(event.key==='Escape'){

closeResults();

}

});

document.addEventListener('click',event=>{

if(

event.target!==input

&& !event.composedPath().includes(panel)

){

closeResults();

}

});

document.getElementById('resetButton')

.addEventListener('click',()=>{

input.value = '';

lastResults = [];
activeSearchResults=null;
closeResults();
applyFilters();

});

console.log(
'RaveMap V29.0 : recherche et fiches connectées'
);

})();
