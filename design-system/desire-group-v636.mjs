// Local-only group poll; member identities are supplied by the isolated fixture host.
export function groupPoll(events,members,options) {
  const invalid=()=>{throw new TypeError('Invalid member or availability');};
  if(!Array.isArray(members)||!members.length||members.length>12)invalid();
  const ids=new Set();
  const normalized=members.map(m=>{
    if(!m||typeof m.id!=='string'||!m.id.trim()||ids.has(m.id)||typeof m.query!=='string'||m.query.length>300)invalid();
    ids.add(m.id);
    if(!Number.isSafeInteger(m.budgetEUR)||m.budgetEUR<0||m.budgetEUR>100000||!Array.isArray(m.windows)||!m.windows.length||m.windows.length>30)invalid();
    if(m.windows.some(w=>!Array.isArray(w)||w.length!==2||!w.every(Number.isSafeInteger)||w[0]>=w[1]))invalid();
    return {query:m.query,budget:m.budgetEUR,windows:m.windows.map(w=>[...w])};
  });
  const compatible=events.filter(e=>{
    if(!e?.end_at||typeof e.id!=='string'||!e.id.trim()||options.unknownTime(e))return false;
    const start=Date.parse(e.start_at),end=Date.parse(e.end_at);
    if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||start<options.now.getTime())return false;
    return normalized.every(m=>m.windows.some(([a,b])=>start>=a&&end<=b));
  });
  const result=globalThis.TodayC08.collective(compatible,normalized.map(m=>({query:`${m.query} maximum ${m.budget} euros`})),options);
  const candidates=new Map(result.rows.map(r=>[r.event.id,r]));
  const votes=new Map();
  return Object.freeze({reason:result.reason,choices(){return [...candidates.keys()];},vote(member,event){
    if(!ids.has(member)||!candidates.has(event))return false;
    votes.set(member,event);return true;
  },withdraw(member){return votes.delete(member);},tally(){
    const counts=new Map([...candidates.keys()].map(id=>[id,0]));
    for(const id of votes.values())counts.set(id,counts.get(id)+1);
    return [...counts].map(([eventId,count])=>({eventId,count}));
  }});
}
