// Offline adapter only. No credentials, network or production data.
export function mockSocialApi({viewer,records,relationship}){
 if(typeof viewer!=='string'||!viewer||typeof relationship!=='function')throw Error('Missing mock identity');
 const visible=r=>{if(r.owner===viewer)return true;const rel=relationship(viewer,r.owner);return !!rel&&!rel.blocked&&(r.visibility==='public'||r.visibility==='friends'&&rel.accepted===true)};
 return Object.freeze({async list(kind){if(!['publications','memories','visited_places','participations'].includes(kind))throw Error('Unsupported resource');return structuredClone((records[kind]??[]).filter(visible))}});
}
