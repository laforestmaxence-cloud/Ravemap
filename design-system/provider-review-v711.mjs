// Offline fixture projections only. These are review hints, not B05 observations.
const result=(reason,rows=[])=>({state:'review',reason,rows,publication:false,photoRights:false,providerSignature:false});
const text=x=>typeof x==='string'&&x.trim().length>0&&x.length<=512;
const uid=x=>(typeof x==='number'&&Number.isSafeInteger(x)&&x>0)||(typeof x==='string'&&/^[1-9][0-9]{0,15}$/.test(x));
function civil(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;}
function instant(s,zone){
 if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:?\d{2})$/.test(s)||!civil(s.slice(0,10))||!text(zone)||!(/^(?:UTC|[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)+)$/.test(zone)))return null;
 const n=Date.parse(s);if(!Number.isFinite(n))return null;
 try{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(n).map(x=>[x.type,x.value]));if(p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute+':'+p.second!==s.slice(0,19))return null;return new Date(n).toISOString();}catch{return null;}
}
export function reviewOpenAgenda711(input){
 if(input?.fixture!==true||!['event','removed-record'].includes(input.kind))return result('FIXTURE_REQUIRED');
 if(input.kind==='removed-record')return result('WITHDRAWAL_NOT_CANCELLATION');
 return inspectOpenAgendaShape711(input.record);
}
// Pure shape inspection only. Never certifies rights, provider admission or publication.
export function inspectOpenAgendaShape711(e){
 if(!uid(e?.uid)||!uid(e.originAgenda?.uid)||e.state!==2)return result('ORIGIN_OR_VISIBILITY');
 if(e.rights?.license?.id!=='etalab-2.0'||!text(e.rights?.licensor?.name)||!uid(e.rights?.publisher?.agendaUid))return result('RIGHTS_UNCONFIRMED');
 if(![1,2,3,4,5,6].includes(e.status))return result('STATUS_UNKNOWN');
 if(e.status===4)return result('POSTPONED_WITHOUT_DATE');
 if(!Array.isArray(e.timings)||!e.timings.length||e.timings.length>366)return result('TIMINGS_UNCONFIRMED');
 const ids=new Set(),rows=[];for(const t of e.timings){if(typeof t?.id!=='string'||!/^[0-9ABCDEFGHJKMNPQRSTVWXYZ]{6}$/.test(t.id)||ids.has(t.id))return result('OCCURRENCE_UNCONFIRMED');ids.add(t.id);const start=instant(t.begin,e.timezone),end=instant(t.end,e.timezone);if(!start||!end||end<=start)return result('TIME_UNCONFIRMED');rows.push({eventUid:String(e.uid),originAgenda:String(e.originAgenda.uid),timingId:t.id,timezone:e.timezone,start,end,eventStatus:e.status});}
 return result(e.status===1?'DOCUMENTED_SHAPE_ONLY':'EVENT_STATUS_NOT_OCCURRENCE_PROOF',rows);
}
export function reviewDataTourisme711(input){
 if(input?.fixture!==true)return result('FIXTURE_REQUIRED');const p=input.record;if(typeof p?.uuid!=='string'||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(p.uuid)||!Array.isArray(p.takesPlaceAt)||!p.takesPlaceAt.length||p.takesPlaceAt.length>366)return result('PERIOD_UNCONFIRMED');
 const rows=[];for(const t of p.takesPlaceAt){if(!civil(t?.startDate)||!civil(t.endDate)||t.endDate<t.startDate)return result('PERIOD_UNCONFIRMED');rows.push({poiUuid:p.uuid,startDate:t.startDate,endDate:t.endDate,precision:'civil-date',timezone:null,occurrenceId:null});}
 return result('POI_NOT_STABLE_OCCURRENCE',rows);
}
