// Pure simulation only. Never use client-side decisions as server authorization.
export function canView({owner,viewer,visibility,friendship='none',blocked=false}={}){
 if(typeof owner!=='string'||!owner||typeof viewer!=='string'||!viewer)return false;
 if(owner===viewer)return true;
 if(blocked)return false;
 return visibility==='public'||(visibility==='friends'&&friendship==='accepted');
}
export function visibleParticipants(records,viewer,relationship){
 return records.filter(r=>canView({owner:r.owner,viewer,visibility:r.visibility,...relationship(r.owner,viewer)}));
}
