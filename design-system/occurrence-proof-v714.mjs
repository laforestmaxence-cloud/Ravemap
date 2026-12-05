// Normalized fixture contract only. Half-open overlap; explicit transitions, never inferred absence.
import {occurrenceWindow713} from './occurrence-window-v713.mjs';
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k;
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const id=x=>typeof x==='string'&&/^fixture-[a-z0-9-]{1,60}$/.test(x);
const fail=()=>{throw Error('Occurrence proof refused');};
function interval(window,x){
 if(!exact(x,'end,lastDay,start,startDay,zone'))fail();
 const r=occurrenceWindow713(window,{start:x.start,end:x.end,zone:x.zone});
 if(r.startDay!==x.startDay||r.lastDay!==x.lastDay)fail();return r;
}
export function occurrenceProof714(window,p){
 if(!exact(p,'current,evidence,identity,kind,previous')||!id(p.identity)||!hex(p.evidence)||!['observed','rescheduled','cancelled','withdrawn'].includes(p.kind))fail();
 let before=null,after=null;
 if(p.kind==='observed'){if(p.previous!==null||p.current===null)fail();after=interval(window,p.current);if(!after.overlaps)fail();}
 else {before=interval(window,p.previous);if(!before.overlaps)fail();if(p.kind==='rescheduled'){after=interval(window,p.current);if(p.current.start===p.previous.start&&p.current.end===p.previous.end&&p.current.zone===p.previous.zone)fail();}else if(p.current!==null)fail();}
 return {kind:p.kind,identity:p.identity,evidence:p.evidence,previousInWindow:before?.overlaps??false,currentInWindow:after?.overlaps??false,review:p.kind==='withdrawn'?'withdrawal-review':p.kind==='cancelled'?'cancellation-review':p.kind==='rescheduled'?'reschedule-review':'event-review',delete:false,publication:false,photoRights:false,providerSignature:false};
}
