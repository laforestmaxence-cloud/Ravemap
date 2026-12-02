// B02 candidate: consume the administrator-only review RPC without publishing partial evidence.
const reasonCodes = new Set(['period_location_differs_from_observation','period_missing_from_newer_observation']);
const invalid = () => ({ok:false,reason:'invalid_response'});
const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
export async function collectReview({rpc,uri,active=()=>true,limit=25,maxPages=100}) {
  if(typeof rpc!=='function'||typeof uri!=='string'||!uri.trim()||!Number.isSafeInteger(limit)||limit<1||limit>100||!Number.isSafeInteger(maxPages)||maxPages<1||maxPages>1000)throw new TypeError('Invalid review configuration');
  const rows=[]; let offset=0, revision=null, previous=null;
  for(let page=0;page<maxPages;page++) {
    if(!active())return {ok:false,reason:'inactive'};
    let response;
    try {response=await rpc('ravemap_datatourisme_review_page_v628',{p_uri:uri,p_offset:offset,p_revision:revision,p_limit:limit});}
    catch {return active()?{ok:false,reason:'unavailable'}:{ok:false,reason:'inactive'};}
    if(!active())return {ok:false,reason:'inactive'};
    if(response?.error)return {ok:false,reason:response.error.code==='PT409'?'changed':'unavailable'};
    const data=response?.data;
    if(!data||typeof data.revision!=='string'||!/^[a-f0-9]{64}$/.test(data.revision)||!Array.isArray(data.rows)||data.rows.length>limit)return invalid();
    if(revision!==null&&data.revision!==revision)return {ok:false,reason:'changed'};
    revision=data.revision;
    for(const row of data.rows) {
      if(!row||row.source_uri!==uri||!date(row.period_start)||!date(row.period_end)||row.period_end<row.period_start||typeof row.observation_id!=='string'||!/^\d+$/.test(row.observation_id)||!date(row.source_updated)||!reasonCodes.has(row.reason))return invalid();
      const key=row.period_start+'/'+row.period_end;
      if(previous!==null&&key<=previous)return invalid();
      previous=key;
      rows.push({...row});
    }
    if(data.next===null)return {ok:true,revision,rows};
    if(data.rows.length!==limit||data.next!==offset+limit)return invalid();
    offset=data.next;
  }
  return {ok:false,reason:'page_limit'};
}
