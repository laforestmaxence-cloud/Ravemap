// A suspended view stays hidden until its existing leases and revisions are verified.
export function resumeGuard({hide,show,verify,clear}){
 let epoch=0,closed=false;
 return {suspend(){if(!closed){epoch++;hide();}},async resume(){if(closed)return false;const token=++epoch;hide();try{await verify();if(closed||token!==epoch)return false;show();return true;}catch{if(!closed&&token===epoch){clear();show();}return false;}},dispose(){closed=true;epoch++;hide();}};
}
// Dates are chronological slots; only the destinations and candidate choices move.
export function reorderSlots(codes,dates,choices,from,to){
 if(!Array.isArray(codes)||!Array.isArray(dates)||!Array.isArray(choices)||codes.length!==dates.length||codes.length!==choices.length||new Set(codes).size!==codes.length||![from,to].every(i=>Number.isInteger(i)&&i>=0&&i<codes.length))throw Error('Étapes invalides');
 const order=codes.map((_,i)=>i);const [moved]=order.splice(from,1);order.splice(to,0,moved);
 return {codes:order.map(i=>codes[i]),dates:structuredClone(dates),choices:order.map(i=>structuredClone(choices[i]))};
}
export function localActivityDay(event){const date=new Date(event.start_at);if(!Number.isFinite(date.getTime())||!event.venues?.timezone)throw Error('Date locale inconnue');const parts=new Intl.DateTimeFormat('fr-FR',{timeZone:event.venues.timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);const get=t=>parts.find(p=>p.type===t).value;return get('year')+'-'+get('month')+'-'+get('day');}
