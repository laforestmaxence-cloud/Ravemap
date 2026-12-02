(function(root){
'use strict';
// A destination is an explicitly documented venue city, not a guessed geocode.
function destinations(rows,query,options){
 const intent=root.TodayC04.parse(query),selected=root.TodayC04Catalog.select(intent,rows,options);
 if(selected.reason)return {reason:selected.reason,destinations:[]};
 const groups=new Map();for(const e of selected.rows){const city=e.venues?.city,country=e.venues?.country_code;if(typeof city!=='string'||!city.trim()||typeof country!=='string'||! /^[A-Z]{2}$/.test(country)||!options.coordinates(e))continue;const key=JSON.stringify([country,city.trim()]);if(!groups.has(key))groups.set(key,{city:city.trim(),country,events:[]});const g=groups.get(key);if(!g.events.some(x=>x.id===e.id))g.events.push(e);}
 return {reason:null,destinations:[...groups.values()].map(g=>({...g,events:root.TodayC05.rank(g.events).map(r=>r.event),reason:'Sorties compatibles documentées dans cette ville'})).sort((a,b)=>b.events.length-a.events.length||a.city.localeCompare(b.city,'fr'))};
}
root.TodayDestinations=Object.freeze({destinations});
})(typeof window==='undefined'?globalThis:window);
