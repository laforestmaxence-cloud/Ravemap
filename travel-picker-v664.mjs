import {communeChoices,localPeriod} from './travel-local-v663.mjs';
export function travelSelection(choices,codes,mode,first,last){
 if(!['destination','route'].includes(mode)||!Array.isArray(codes)||codes.length>(100)|| (mode==='destination'?codes.length!==1:codes.length<2))throw Error('Étapes invalides');
 const steps=codes.map(code=>{const matches=choices.filter(x=>x.code===code);if(matches.length!==1)throw Error('Commune inconnue');return matches[0];});
 const zones=[...new Set(steps.map(x=>x.timezone))];
 if(zones.length!==1)throw Error('Choisissez un itinéraire dans un seul fuseau pour ce prototype');
 return {points:steps.map(x=>x.point),timezone:zones[0],...localPeriod(first,last,zones[0])};
}
export function mountTravelPicker(doc,parent,{reference,positions,onChange=()=>{}}){
 const choices=communeChoices(reference,positions),codes=[];
 const el=(tag,label)=>{const n=doc.createElement(tag);if(label)n.textContent=label;return n;};
 const panel=el('section'), mode=el('select'), select=el('select'),list=el('ol'),map=doc.createElementNS('http://www.w3.org/2000/svg','svg'), status=el('p');
 mode.setAttribute('aria-label','Mode de voyage');select.setAttribute('aria-label','Commune');map.setAttribute('viewBox','0 0 320 220');map.setAttribute('aria-label','Schéma des étapes, sans fond géographique');map.setAttribute('width','100%');
 for(const [v,t] of [['destination','Destination'],['route','Itinéraire']]){const o=el('option',t);o.value=v;mode.append(o);}
 for(const c of choices){const o=el('option',c.label+' · '+c.code);o.value=c.code;select.append(o);}
 const button=(label,fn)=>{const b=el('button',label);b.type='button';b.onclick=fn;return b;};
 const add=button('Ajouter la commune',()=>{if(!select.value)return;if(mode.value==='destination')codes.splice(0,codes.length,select.value);else if(codes.length<100)codes.push(select.value);render();});
 const svg=(tag,attrs)=>{const n=doc.createElementNS(map.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
 function render(){list.replaceChildren();map.replaceChildren();const steps=codes.map(c=>choices.find(x=>x.code===c));
 const lats=choices.map(c=>c.point[0]),lons=choices.map(c=>c.point[1]);const project=([a,b])=>[24+272*(b-Math.min(...lons))/(Math.max(...lons)-Math.min(...lons)||1),196-172*(a-Math.min(...lats))/(Math.max(...lats)-Math.min(...lats)||1)];
 if(steps.length>1)map.append(svg('polyline',{points:steps.map(c=>project(c.point).join(',')).join(' '),fill:'none',stroke:'#d59970','stroke-width':3}));
 steps.forEach((c,i)=>{const li=el('li',c.label+' · '+c.timezone+' ');li.append(button('↑',()=>{if(i>0){[codes[i-1],codes[i]]=[codes[i],codes[i-1]];render();}}),button('Supprimer',()=>{codes.splice(i,1);render();}));list.append(li);});
 choices.forEach(c=>{const [cx,cy]=project(c.point);const marker=svg('circle',{cx,cy,r:12,fill:codes.includes(c.code)?'#d59970':'#777',tabindex:0,role:'button','aria-label':'Choisir '+c.label});const choose=()=>{select.value=c.code;add.click();};marker.addEventListener('click',choose);marker.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}});map.append(marker);});
 status.textContent=steps.length?steps.map(x=>x.label).join(' → '):'Aucune étape';onChange();}
 mode.onchange=()=>{if(mode.value==='destination')codes.splice(1);render();};panel.append(mode,select,add,map,list,status);parent.append(panel);render();
 return {selection(first,last){return travelSelection(choices,codes,mode.value,first,last);},reset(){codes.length=0;mode.value='destination';render();}};
}
