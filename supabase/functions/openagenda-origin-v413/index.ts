import { createClient } from "npm:@supabase/supabase-js@2";
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json"}});
Deno.serve(async(req)=>{
const secret=Deno.env.get("AUTO_SYNC_SECRET");
if(req.method!=="POST")return reply({error:"method"},405);
if(!secret||req.headers.get("x-sync-secret")!==secret)return reply({error:"unauthorized"},401);
const key=Deno.env.get("OPENAGENDA_TRANSVERSE_API_KEY");
if(!key)return reply({error:"missing_key"},503);
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
const c=await db.rpc("ravemap_origin_claim_v413");
if(c.error)return reply({version:"41.3",error:"claim_failed",code:c.error.code},500);
const j=c.data;if(!j)return reply({version:"41.3",status:"idle"});
let http=0,event=null;
try{
if(!/^\d+$/.test(j.uid)||!/^\d+$/.test(j.agenda))throw Error("invalid_id");
const u=new URL("https://api.openagenda.com/v2/agendas/"+j.agenda+"/events/"+j.uid);
u.searchParams.set("detailed","1");
const r=await fetch(u,{headers:{key,Accept:"application/json"},signal:AbortSignal.timeout(20000),redirect:"error"});
http=r.status;if(r.ok){const x=await r.json();event=x.event??x;if(JSON.stringify(event).length>1000000)event=null;}
}catch{}
const f=await db.rpc("ravemap_origin_finish_v413",{p_token:j.token,p_http:http,p_event:event});
if(f.error)return reply({version:"41.3",error:"finish_failed",code:f.error.code},500);
return reply({version:"41.3",http,verified:f.data===true});
});