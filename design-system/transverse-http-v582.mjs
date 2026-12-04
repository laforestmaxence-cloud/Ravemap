// Offline candidate: dependency injection only; no real fetch, env access or Deno.serve.
export const MAX_BODY = 10_000_000;
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const cursor = x => x === null || (Array.isArray(x) && x.length >= 1 && x.length <= 10 && x.every(v => (typeof v === 'string' && v.length >= 1 && v.length <= 1024) || (typeof v === 'number' && Number.isFinite(v))));
const count = x => Number.isSafeInteger(x) && x >= 0;
const uuid = x => typeof x === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
const date = x => typeof x === 'string' && Number.isFinite(Date.parse(x));
const response = (body,status=200) => new Response(JSON.stringify(body), {status,headers:{'content-type':'application/json','cache-control':'no-store'}});
function buildUrl(job) {
 const u = new URL('https://api.openagenda.com/v2/events');
 for (const [k,v] of Object.entries({size:'100',detailed:'1',sort:'updatedAt.asc','geo[northEast][lat]':'51.2','geo[northEast][lng]':'9.7','geo[southWest][lat]':'41.2','geo[southWest][lng]':'-5.3'})) u.searchParams.set(k,v);
 u.searchParams.set('updatedAt[lte]',job.window_end);
 if(job.window_start !== null) u.searchParams.set('updatedAt[gte]',job.window_start);
 for(const r of ['current','upcoming']) u.searchParams.append('relative[]',r);
 for(const v of job.cursor || []) u.searchParams.append('after[]',String(v));
 return u;
}
class PageError extends Error {}
async function discard(body) {
 try { await body?.cancel(); } catch { /* The response was already rejected. */ }
}
function decodePart(decoder, bytes, stream) {
 try { return decoder.decode(bytes,{stream}); }
 catch { throw new PageError('invalid_page'); }
}
async function boundedJSON(res) {
 const declared = res.headers.get('content-length');
 if(declared !== null && Number(declared)>MAX_BODY) { await discard(res.body); throw new PageError('response_too_large'); }
 if(!res.body) throw new PageError('invalid_page');
 const reader = res.body.getReader();
 let size=0; const decoder=new TextDecoder('utf-8',{fatal:true}); let text='';
 try {
  for(;;) {
   const {done,value}=await reader.read();
   if(done) break;
   size+=value.byteLength;
   if(size>MAX_BODY) { await discard(reader); throw new PageError('response_too_large'); }
   text+=decodePart(decoder,value,true);
  }
  text+=decodePart(decoder,undefined,false);
  try { return JSON.parse(text); } catch { throw new PageError('invalid_page'); }
 } finally { reader.releaseLock(); }
}
export function createTransverseHandler({secret,key,rpc,fetchPage,observe=()=>{}}) {
 if(typeof rpc!=='function'||typeof fetchPage!=='function') throw new TypeError('explicit offline dependencies required');
 if(typeof observe!=='function') throw new TypeError('invalid observer');
 const report=(stage,outcome)=>{try { Promise.resolve(observe(Object.freeze({stage,outcome}))).catch(()=>{}); } catch { /* diagnostics cannot change import state */ }};
 return async req => {
  if(req.method!=='POST') return response({error:'method'},405);
  if(!secret || req.headers.get('x-sync-secret')!==secret) return response({error:'unauthorized'},401);
  if(!key) return response({error:'missing_transverse_key'},503);
  let claim;
  try { claim=await rpc('ravemap_transverse_claim_v400'); }
  catch { report('claim','failed'); return response({error:'claim_failed'},500); }
  if(claim?.error || !object(claim?.data)) { report('claim','failed'); return response({error:'claim_failed'},500); }
  const job=claim.data;
  if(job.status==='busy') return response({status:'busy'});
  if(job.status==='quota') return response({status:'quota'},429);
  if(job.status!=='claimed'||!uuid(job.token)||!date(job.window_end)||(job.window_start!==null&&!date(job.window_start))||!cursor(job.cursor)) return response({error:'invalid_claim'},502);
  let http=0,total=null,events=[],after=null,error=null;
  try {
   const res=await fetchPage(buildUrl(job),{headers:{key,Accept:'application/json'},signal:AbortSignal.timeout(20000),redirect:'error'});
   http=res.status;
   if(http!==200) { await discard(res.body); error='provider_http'; }
   else {
    const data=await boundedJSON(res);
    if(!object(data)||!Array.isArray(data.events)||data.events.length>100||!data.events.every(object)||!Object.hasOwn(data,'after')) error='invalid_page';
    else if(!cursor(data.after)||(data.after!==null&&JSON.stringify(data.after)===JSON.stringify(job.cursor))) error='invalid_cursor';
    else {
     total=count(data.total)?data.total:null; events=data.events; after=data.after;
    }
   }
  } catch(e) { error=e instanceof PageError?e.message:'network_or_invalid_response'; }
  if(error) { report('provider',error); total=null; events=[]; after=null; }
  let finish;
  // Exactly one finish attempt. An ambiguous transport failure is never reported as success.
  try { finish=await rpc('ravemap_transverse_finish_v582',{p_token:job.token,p_http:http,p_total:total,p_events:events,p_after:after,p_error:error}); }
  catch { report('finish','failed'); return response({error:'finish_failed'},500); }
  if(finish?.error||!object(finish?.data)) { report('finish','failed'); return response({error:'finish_failed'},500); }
  const result=finish.data;
  if(result.status==='invalid_lease') return response({status:'invalid_lease'},409);
  if(result.status==='failed') return response({status:'failed',error:error||'import_rejected'},502);
  if(result.status!=='success'||error||http!==200||!count(result.saved)||!count(result.received)||result.received!==events.length||result.saved>result.received) return response({error:'invalid_finish'},502);
  report('finish','success');
  return response({version:'58.2-offline',status:'success',saved:result.saved,received:result.received,http});
 };
}
