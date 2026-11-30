import { createClient } from "npm:@supabase/supabase-js@2";
const reply=(x:unknown,status=200)=>new Response(JSON.stringify(x),{status,headers:{"content-type":"application/json"}});
Deno.serve(async(req)=>{
 const secret=Deno.env.get("AUTO_SYNC_SECRET");
 if(req.method!=="POST")return reply({error:"method"},405);
 if(!secret||req.headers.get("x-sync-secret")!==secret)return reply({error:"unauthorized"},401);
 const key=Deno.env.get("OPENAGENDA_TRANSVERSE_API_KEY");
 if(!key)return reply({error:"missing_transverse_key"},503);
 const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
 const claim=await db.rpc("ravemap_transverse_claim_v400");
 if(claim.error)return reply({error:"claim_failed",code:claim.error.code},500);
 const job=claim.data;if(job?.status!=="claimed")return reply(job);
 let status=0,total=null,events=[],after=null,error=null;
 try{
 const u=new URL("https://api.openagenda.com/v2/events");
 u.searchParams.set("size","100");
 u.searchParams.set("detailed","1");
 u.searchParams.set("sort","updatedAt.asc");
 u.searchParams.set("updatedAt[lte]",job.window_end);
 if(job.window_start)u.searchParams.set("updatedAt[gte]",job.window_start);
 u.searchParams.append("relative[]","current");u.searchParams.append("relative[]","upcoming");
 u.searchParams.set("geo[northEast][lat]","51.2");u.searchParams.set("geo[northEast][lng]","9.7");
 u.searchParams.set("geo[southWest][lat]","41.2");u.searchParams.set("geo[southWest][lng]","-5.3");
 if(Array.isArray(job.cursor))for(const x of job.cursor)u.searchParams.append("after[]",String(x));
 const res=await fetch(u,{headers:{key,Accept:"application/json"},signal:AbortSignal.timeout(20000)});
 status=res.status;
 if(!res.ok){error="openagenda_http_"+status;}
 else{
 const data=await res.json();
 if(!Array.isArray(data.events)||data.events.length>100||!("after" in data)||(data.after!==null&&(!Array.isArray(data.after)||!data.after.length||data.after.length>10||!data.after.every((x:unknown)=>typeof x==="string"||typeof x==="number"))))throw Error("invalid_page");
 total=Number.isInteger(data.total)?data.total:null;events=data.events;after=data.after;
 }
 }catch{error="network_or_invalid_response";}
 if(status===200&&!error){const capture=await db.rpc("ravemap_transverse_capture_v402",{p_token:job.token,p_events:events});if(capture.error)error="capture_failed_"+capture.error.code;}
 const result=await db.rpc("ravemap_transverse_finish_v400",{p_token:job.token,p_http:status,p_total:total,p_events:events,p_after:after,p_error:error});
 if(result.error)return reply({error:"finish_failed",code:result.error.code},500);
 return reply({version:"40.0",http:status,total,...result.data},error?502:200);
});