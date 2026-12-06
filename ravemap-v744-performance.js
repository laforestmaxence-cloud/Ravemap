/* V74.4 — synchronous filter-pass inputs and exact Leaflet viewport projection. */
(function(root){
 'use strict';
 function capture(read,rangeFor,normalize,now=Date.now()){
  const explore=Object.freeze(Object.fromEntries(['country','pets','access','setting'].map(k=>[k,read('v34_'+k)])));
  const search=normalize(read('search'));
  return Object.freeze({explore,search,words:Object.freeze(search?search.split(' '):[]),now,range:rangeFor(now)});
 }
 function viewport(bounds,center){
  const south=bounds.getSouth(),north=bounds.getNorth(),west=bounds.getWest(),east=bounds.getEast();
  return Object.freeze({project(coords){if(!coords||!(coords[0]>=south&&coords[0]<=north))return null;const lng=coords[1]+360*Math.round((center-coords[1])/360);return lng>=west&&lng<=east?lng:null;}});
 }
 const api=Object.freeze({capture,viewport});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap744=api;
})(globalThis);
