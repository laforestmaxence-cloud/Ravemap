import {createClient} from "npm:@supabase/supabase-js@2.89.0";
const allowed=new Set(["https://laforestmaxence-cloud.github.io","https://localhost","capacitor://localhost"]);
Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"";
 const headers={"Content-Type":"application/json","Cache-Control":"no-store","Access-Control-Allow-Origin":allowed.has(origin)?origin:"https://laforestmaxence-cloud.github.io","Access-Control-Allow-Headers":"authorization,apikey,content-type,x-client-info","Access-Control-Allow-Methods":"POST,OPTIONS","Vary":"Origin"};
 const respond=(status:number,data:object)=>new Response(JSON.stringify(data),{status,headers});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return respond(405,{error:"Method not allowed"});
 if(origin&&!allowed.has(origin))return respond(403,{error:"Origin refused"});
 const token=req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
 if(!token)return respond(401,{error:"Authentication required"});
 try{
 const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
 const options={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
 const admin=createClient(url,service,options),client=createClient(url,anon,options);
 const {data:{user},error}=await admin.auth.getUser(token);
 if(error||!user?.email)return respond(401,{error:"Authentication required"});
 const body=await req.json();
 if(body.confirm!=="SUPPRIMER"||typeof body.password!=="string"||body.password.length>1024)return respond(400,{error:"Confirmation required"});
 const fresh=await client.auth.signInWithPassword({email:user.email,password:body.password});
 if(fresh.error||fresh.data.user?.id!==user.id)return respond(403,{error:"Password verification failed"});
 const result=await admin.rpc("ravemap_v325_delete_verified_user",{p_user:user.id});
 if(result.error){await client.auth.signOut({scope:"local"});return respond(409,{error:"Deletion requires support review or retry"});}
 if(result.data!==true)return respond(409,{error:"Deletion not confirmed"});
 return respond(200,{deleted:true});
 }catch{return respond(500,{error:"Unable to complete deletion"});}
});