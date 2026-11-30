import {normalizeCity,reviewVenue} from './geo-review-v493.mjs';
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const coord=x=>typeof x==='number'||typeof x==='string'&&x.trim()!==''?Number(x):NaN;
export function reviewOpenAgendaLocation(event){
 const l=obj(event)?event.location:null;
 if(!obj(l)||l.deleted===true)return {decision:'hold',flags:['location_missing'],automaticCorrection:false};
 const flags=[];
 const city=typeof l.city==='string'?l.city:'';
 const address=typeof l.address==='string'?l.address:'';
 const country=typeof (l.countryCode??l.country)==='string'?(l.countryCode??l.country).trim().toUpperCase():'';
 const lat=coord(l.latitude),lng=coord(l.longitude);
 if(!city.trim()||!normalizeCity(city))flags.push('city_missing');
 if(!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180||(lat===0&&lng===0))flags.push('gps_invalid_or_missing');
 if(!country)flags.push('country_unverified');
 const france=['FR','FRA','FRANCE'].includes(country);
 const review=reviewVenue({city,address,latitude:lat,longitude:lng,country_code:france?'FR':country});
 if(review.flags.includes('city_address_review'))flags.push('city_address_review');
 if(!address.trim())flags.push('address_missing');
 const hard=flags.some(x=>['city_missing','gps_invalid_or_missing'].includes(x));
 return {decision:hard?'hold':flags.length?'review':'pass_geo_screen',flags,automaticCorrection:false};
}
// A passed screen does not imply confirmed coordinates, licensing, or publication eligibility.
