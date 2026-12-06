(function(root){
'use strict';
function snapshot(rows,o){
 const visible=[],genres=new Map(),categories={};let total=0;
 for(const e of rows){
  if(!o.matches(e))continue;
  const sub=o.subgenres(e),themes=o.themes(e,sub),cat=themes.some(k=>o.categories.has(k)),genreOK=!o.genres.size||sub.some(g=>o.genres.has(g.slug));
  if(cat)for(const g of sub)genres.set(g.slug,(genres.get(g.slug)||0)+1);
  if(!genreOK)continue;
  for(const id of themes)categories[id]=(categories[id]||0)+1;
  if(cat){total++;if(o.view!=='map'||!o.online(e))visible.push(e);}
 }
 return {visible,genres,categories,total};
}
function planMarkers(rows,cache,o){
 const wanted=new Map(),add=[],remove=[];
 for(const event of rows){
  const coords=o.coordinates(event);if(!coords)continue;
  const lng=o.project(coords);if(lng===null)continue;
  const id=String(event.id);if(wanted.has(id))continue;
  const catId=o.category(event),old=cache.get(id);
  if(old&&old.event===event&&old.catId===catId&&old.coords[0]===coords[0]&&old.coords[1]===coords[1]&&old.lng===lng){wanted.set(id,old);continue;}
  const marker=o.create(event,catId,coords,lng);
  wanted.set(id,{marker,event,catId,coords,lng});add.push(marker);
 }
 for(const [id,old] of cache)if(wanted.get(id)!==old)remove.push(old.marker);
 return {wanted,add,remove};
}
function mappedCount(rows,coordinates){let n=0;for(const e of rows)if(coordinates(e)!==null)n++;return n;}
const api={snapshot,planMarkers,mappedCount};if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap746=api;
})(globalThis);
