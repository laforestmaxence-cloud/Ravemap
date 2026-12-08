import presentation from './ravemap-v760-catalog.js';
export function diagnoseCatalog(rows, {now, maxAgeDays=30}={}) {
  if (!Array.isArray(rows) || !Number.isFinite(Date.parse(now)) || !Number.isFinite(maxAgeDays) || maxAgeDays<0) throw new TypeError('Invalid diagnostic input');
  const regions=new Map(), sources=new Map(), issues={}, seen=new Set();
  let eligible=0;
  for(const row of rows){
    const r=row??{}, flags=[];
    const source=typeof r.source==='string'&&r.source.trim()?r.source.trim():null;
    const region=typeof r.region==='string'&&r.region.trim()?r.region.trim():null;
    const id=typeof r.occurrenceId==='string'&&r.occurrenceId.trim()?r.occurrenceId.trim():null;
    if(!source||!id||!r.provenanceRef||!r.licenseRef) flags.push('missingProvenance');
    if(!region) flags.push('missingRegion');
    if(!Number.isFinite(r.lat)||Math.abs(r.lat)>90||!Number.isFinite(r.lon)||Math.abs(r.lon)>180) flags.push('invalidCoordinates');
    const updated=Date.parse(r.updatedAt), start=Date.parse(r.startAt);
    if(!Number.isFinite(start)) flags.push('missingDate');
    if(!Number.isFinite(updated)||updated>Date.parse(now)) flags.push('unknownFreshness');
    else if(Date.parse(now)-updated>maxAgeDays*86400000) flags.push('stale');
    if(source&&id){const key=JSON.stringify([source,id]);if(seen.has(key))flags.push('duplicate');seen.add(key);}
    if(r.status!=='active')flags.push('notActive');
    for(const flag of flags)issues[flag]=(issues[flag]??0)+1;
    for(const [map,key] of [[regions,region],[sources,source]])if(key)map.set(key,(map.get(key)??0)+1);
    if(!flags.length)eligible++;
  }
  return {total:rows.length,eligibleForReview:eligible,issues,regions:Object.fromEntries(regions),sources:Object.fromEntries(sources),publicationAllowed:false};
}

// Review only: preserve every observation and never confer publication rights.
export function reviewCatalog(rows,options){
 const diagnostic=diagnoseCatalog(rows,options);
 return {...diagnostic,duplicates:presentation.reviewDuplicates(rows)};
}
