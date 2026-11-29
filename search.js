
(() => {

const originalInput = document.getElementById('search');

if (!originalInput) return;

const input = originalInput.cloneNode(true);

input.id = 'smartSearch';
input.placeholder = '🔎 Artiste, événement, activité...';

originalInput.hidden = true;
originalInput.after(input);

const style = document.createElement('style');

style.textContent = `
.smartResults{
background:#21182d;
border:1px solid #382b48;
border-radius:12px;
margin:8px 0;
max-height:380px;
overflow-y:auto;
}

.smartHeading{
font-size:11px;
letter-spacing:1px;
color:#c084fc;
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
border-bottom:1px solid #382b48;
border-radius:0;
padding:13px;
background:transparent;
}

.smartItem:active{
background:#382b48;
}

.smartIcon{
display:flex;
align-items:center;
justify-content:center;
width:42px;
height:42px;
border-radius:10px;
background:#382b48;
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
color:white;
}

.smartInfo{
font-size:12px;
color:#aaa3b5;
margin-top:5px;
line-height:1.4;
}

.smartMessage{
padding:15px;
font-size:13px;
color:#aaa3b5;
}

.smartAction{
width:calc(100% - 20px);
margin:10px;
background:#9333ea;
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

function convertResult(result){

return {

...result,

venues:{

name:result.venue,
city:result.city,
latitude:result.latitude,
longitude:result.longitude

}

};

}

function openEvent(event){

closeResults();

input.value = event.title;
input.blur();

const coords = coordinates(event);

showView('map');

if(!coords){

alert('La position de cet événement est indisponible.');

return;

}

setTimeout(()=>{

map.invalidateSize();

map.setView(coords,15);

L.popup()

.setLatLng(coords)

.setContent(makePopup(event))

.openOn(map);

},150);

}

function showResultsOnMap(results){

closeResults();

input.blur();

if(!results.length) return;

showView('map');

const layers = [];
const bounds = [];

markers.clearLayers();

for(const event of results){

const coords = coordinates(event);

if(!coords) continue;

const cat = getCategory(event);

const icon = L.divIcon({

className:'',

html:
'<div class="markerIcon" style="background:'+
cat.color+'">'+cat.icon+'</div>',

iconSize:[36,36],
iconAnchor:[18,18],
popupAnchor:[0,-20]

});

const marker = L.marker(coords,{icon});

marker.bindPopup(()=>makePopup(event));

layers.push(marker);
bounds.push(coords);

}

markers.addLayers(layers);

visibleEvents = results;

document.getElementById('status').textContent =
results.length+
' résultat(s) de recherche • '+
layers.length+
' sur la carte';

setTimeout(()=>{

map.invalidateSize();

if(bounds.length){

map.fitBounds(bounds,{

padding:[30,30],
maxZoom:13

});

}

},150);

}

function renderSuggestions(query){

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

const request = ++requestNumber;

panel.textContent = '';

if(query.length<2){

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

const {data,error} = await db.rpc(

'search_events',

{

search_query:query,
result_limit:100

}

);

if(request!==requestNumber)return;

if(error)throw error;

lastResults = (data||[])
.map(convertResult);

panel.textContent = '';

renderSuggestions(query);

heading('ÉVÉNEMENTS TROUVÉS');

const results = lastResults.filter(event=>

matchesDate(event)

&& matchesArea(event)

&& selectedCategories.has(categoryId(event))

&& (

selectedPrice==='all'

|| getPrice(event).type===selectedPrice

)

);

if(!results.length){

message(
'Aucun événement publié ne correspond à cette recherche et aux filtres actifs.'
);

return;

}

for(const event of results.slice(0,10)){

const cat = getCategory(event);

createItem(

cat.icon,

event.title,

[
event.venues?.city,
formatDate(event.start_at),
cat.label

].filter(Boolean).join(' • '),

()=>openEvent(event)

);

}

const allButton = document.createElement('button');

allButton.type = 'button';

allButton.className = 'smartAction';

allButton.textContent =
'Voir les '+results.length+
' résultats sur la carte';

allButton.onclick = ()=>
showResultsOnMap(results);

panel.append(allButton);

const clearButton = document.createElement('button');

clearButton.type = 'button';
clearButton.className = 'smartAction';

clearButton.style.background = '#382b48';

clearButton.textContent =
'Quitter la recherche';

clearButton.onclick = ()=>{

input.value = '';

closeResults();

applyFilters();

};

panel.append(clearButton);

if(lastResults.length===100){

message(
'Les 100 résultats les plus pertinents ont été récupérés avant application des filtres.'
);

}

}catch(error){

if(request!==requestNumber)return;

panel.textContent = '';

renderSuggestions(query);

message(
'Erreur de recherche : '+error.message
);

}

}

input.addEventListener('input',()=>{

clearTimeout(timer);

requestNumber++;

const value = input.value.trim();

if(value.length<2){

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

if(input.value.trim().length>=2){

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

&& !panel.contains(event.target)

){

closeResults();

}

});

document.getElementById('resetButton')

.addEventListener('click',()=>{

input.value = '';

lastResults = [];

closeResults();

});

console.log(
'RaveMap V19.1 : moteur de recherche connecté'
);

})();
