// Fixture-only: explicit UTC instants and IANA civil-date projection; no provider admission.
const fail=()=>{throw Error('Occurrence window refused');};
const stamp=x=>Number.isSafeInteger(x)&&x>=0&&x<=8640000000000000;
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k;
export function occurrenceWindow713(window,occurrence){
 if(!exact(window,'from,until')||!stamp(window.from)||!stamp(window.until)||window.from>=window.until||!exact(occurrence,'end,start,zone')||!stamp(occurrence.start)||!stamp(occurrence.end)||occurrence.start>=occurrence.end||typeof occurrence.zone!=='string'||! /^(?:UTC|[A-Za-z_]+(?:\/[A-Za-z_+-]+)+)$/.test(occurrence.zone)||occurrence.zone.length>100)fail();
 let f;try{f=new Intl.DateTimeFormat('en-CA',{timeZone:occurrence.zone,calendar:'iso8601',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit'});}catch{fail();}
 const day=t=>{const p=Object.fromEntries(f.formatToParts(t).map(x=>[x.type,x.value]));if(!/^\d{4}$/.test(p.year))fail();return `${p.year}-${p.month}-${p.day}`;};
 return {overlaps:occurrence.start<window.until&&occurrence.end>window.from,contained:occurrence.start>=window.from&&occurrence.end<=window.until,startDay:day(occurrence.start),lastDay:day(occurrence.end-1),zone:f.resolvedOptions().timeZone,publication:false,photoRights:false,providerSignature:false};
}
