// V49.3 — conservative geographic review, never modifies source records.
export function normalizeCity(s) {
 return String(s??'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
}
export function reviewVenue(v) {
 const flags=[];
 if(!normalizeCity(v.city))flags.push('city_missing');
 const number=x=>(typeof x==='number'||typeof x==='string'&&x.trim()!=='')?Number(x):NaN;
 const lat=number(v.latitude),lng=number(v.longitude);
 if(!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180||(lat===0&&lng===0))flags.push('gps_invalid_or_missing');
 if(v.country_code==='FR'){
  const m=String(v.address??'').match(/(?:^|[^0-9])([0-9]{5})\s+([^,;]+)\s*$/);
  if(m){const addressCity=normalizeCity(m[2]).replace(/\s+cedex(?:\s+\d+)?$/,'');if(addressCity&&normalizeCity(v.city)&&addressCity!==normalizeCity(v.city))flags.push('city_address_review');}
 }
 return {flags,requiresReview:flags.length>0,automaticCorrection:false};
}
