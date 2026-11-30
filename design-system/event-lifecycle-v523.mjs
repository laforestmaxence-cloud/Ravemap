// Offline, non-destructive lifecycle decision; never deletes an event.
export function lifecycle(event,now=Date.now()){
 if(!event||!Number.isFinite(now))return 'review';
 const start=Date.parse(event.start_at),end=Date.parse(event.end_at);
 if(event.event_status==='cancelled')return 'cancelled';
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<start)return 'review';
 if(now>=end)return 'archived';
 return now<start?'upcoming':'ongoing';
}
export function partitionEvents(events,now=Date.now()){
 const result={discovery:[],history:[],review:[]};
 for(const event of events){const state=lifecycle(event,now);if(state==='upcoming'||state==='ongoing')result.discovery.push(event);else if(state==='archived'||state==='cancelled')result.history.push(event);else result.review.push(event)}
 return result;
}
