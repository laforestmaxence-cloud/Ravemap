(function(root){
'use strict';
const validTime=n=>Number.isSafeInteger(n)&&n>=0;
function match(viewer,profiles,events,now){
 if(!validTime(now)||!Array.isArray(profiles)||!Array.isArray(events))return [];
 const active=p=>p&&typeof p.id==='string'&&p.id&&p.consent===true&&p.revoked!==true&&validTime(p.expires)&&p.expires>now&&Array.isArray(p.interests)&&Array.isArray(p.availability)&&Array.isArray(p.eventIds);
 if(!active(viewer))return [];
 const covers=(p,e)=>p.availability.some(w=>w&&validTime(w.from)&&validTime(w.to)&&w.from<=e.start&&w.to>=e.end);
 const unique=new Set(),out=[];
 for(const p of profiles){if(!active(p)||p.id===viewer.id||unique.has(p.id))continue;
 const common=[...new Set(viewer.interests.filter(i=>typeof i==='string'&&i&&p.interests.includes(i)))];if(!common.length)continue;
 const ids=[...new Set(events.filter(e=>e&&typeof e.id==='string'&&e.public===true&&e.cancelled!==true&&validTime(e.start)&&validTime(e.end)&&e.start>=now&&e.end>e.start&&viewer.eventIds.includes(e.id)&&p.eventIds.includes(e.id)&&covers(viewer,e)&&covers(p,e)).map(e=>e.id))];
 if(!ids.length)continue;unique.add(p.id);out.push({participantId:p.id,eventIds:ids,commonInterests:common});}
 return out;
}
root.TodayD06=Object.freeze({match});
})(typeof window==='undefined'?globalThis:window);
