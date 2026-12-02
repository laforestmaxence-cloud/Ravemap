// Civil days in an explicitly supplied IANA zone; no device-zone assumption.
function civilDay(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error('Invalid date');
 const t=Date.parse(value+'T00:00:00Z');
 if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==value||t<Date.UTC(1900,0,1)||t>=Date.UTC(2100,0,1))throw Error('Invalid date');
 return t;
}
function midnight(day,zone){
 const t=civilDay(day);
 if(typeof zone!=='string'||!zone)throw Error('Missing timezone');
 const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:zone,calendar:'iso8601',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit'});
 const key=x=>{const p=Object.fromEntries(fmt.formatToParts(x).map(({type,value})=>[type,value]));return p.year+'-'+p.month+'-'+p.day;};
 let lo=t-172800000,hi=t+172800000;
 while(hi-lo>1){const mid=Math.floor((lo+hi)/2);if(key(mid)<day)lo=mid;else hi=mid;}
 if(key(hi)!==day)throw Error('Nonexistent civil day');
 return hi;
}
export function localPeriod(first,last,zone){
 const a=civilDay(first),b=civilDay(last);if(a>b)throw Error('Reversed dates');
 const from=midnight(first,zone),to=midnight(new Date(b+86400000).toISOString().slice(0,10),zone);
 if(to<=from)throw Error('Invalid period');return {from,to};
}
// Only host-supplied documented positions, joined to unique reference codes.
export function communeChoices(reference,positions){
 const count=(rows,key)=>{const m=new Map();for(const r of rows){const k=key(r);m.set(k,(m.get(k)||0)+1);}return m;};
 const a=count(reference,r=>r?.code),b=count(positions,r=>r?.code),byCode=new Map(reference.map(r=>[r?.code,r]));
 return positions.flatMap(p=>{const r=byCode.get(p?.code);if(!r||a.get(p.code)!==1||b.get(p.code)!==1||r.country!=='FR'||!/^(?:\d{5}|2[AB]\d{3})$/.test(p.code)||typeof r.label!=='string'||!r.label.trim()||typeof p.source!=='string'||!p.source.trim()||!Number.isFinite(p.latitude)||!Number.isFinite(p.longitude)||Math.abs(p.latitude)>90||Math.abs(p.longitude)>180)return [];
 try{localPeriod('2027-01-01','2027-01-01',p.timezone);}catch{return [];}
 return [{code:p.code,label:r.label,point:[p.latitude,p.longitude],timezone:p.timezone,source:p.source}];}).sort((x,y)=>x.label.localeCompare(y.label,'fr')||x.code.localeCompare(y.code));
}
