import {createServer} from 'node:http';
export function persistentGroupHttp(store,credentials){
 const auth=new Map(credentials);
 return createServer(async(req,res)=>{
  const send=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(body));};
  const actor=auth.get(req.headers.authorization);if(!actor)return send(401,{ok:false});
  try{
   if(req.method==='GET'&&req.url==='/group'){const r=store.snapshot(actor);return send(r.status,r);}
   if(req.method!=='POST'||!['/issue','/accept','/revoke','/remove','/vote'].includes(req.url))return send(404,{ok:false});
   let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>4096)return send(413,{ok:false});}
   let b;try{b=JSON.parse(raw);if(!b||typeof b!=='object'||Array.isArray(b))throw Error();}catch{return send(400,{ok:false});}
   const r=store.mutate(actor,req.url.slice(1),b);return send(r.status,r);
  }catch{return send(503,{ok:false});}
 });
}
