import {createServer} from 'node:http';
import {inviteAuthority} from './group-invites-v638.mjs';
// Disposable loopback fixture. Credentials and eligible choices are supplied by test host.
export function groupHttp({owner,credentials,choices,now=Date.now}) {
 const authority=inviteAuthority(owner,{now}), votes=new Map(), eligible=new Set(choices);
 let version=0;
 const auth=new Map(credentials);
 return createServer(async(req,res)=>{
  const send=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(body));};
  const actor=auth.get(req.headers.authorization);
  if(!actor)return send(401,{ok:false});
  if(req.method==='GET'&&req.url==='/group'){
   const s=authority.snapshot(actor);if(!s.ok)return send(403,{ok:false});
   return send(200,{ok:true,version,members:s.members,votes:[...votes].filter(([id])=>s.members.includes(id))});
  }
  if(req.method!=='POST'||!['/issue','/accept','/revoke','/remove','/vote'].includes(req.url))return send(404,{ok:false});
  let body;try{let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>4096)return send(413,{ok:false});}body=JSON.parse(raw);if(!body||typeof body!=='object'||Array.isArray(body))throw Error();}catch{return send(400,{ok:false});}
  // No await between revision check and mutation: atomic within this single process.
  const path=req.url;
  if(path!=='/accept'&&!authority.snapshot(actor).ok)return send(403,{ok:false});
  if(path!=='/accept'&&body.version!==version)return send(409,{ok:false});
  let result;
  if(path==='/issue')result=authority.issue(actor,body.recipient,body.ttl);
  if(path==='/accept')result=authority.accept(actor,body.token);
  if(path==='/revoke')result=authority.revoke(actor,body.token);
  if(path==='/remove'){result=authority.remove(actor,body.recipient);if(result.ok)votes.delete(body.recipient);}
  if(path==='/vote'){
   if(body.eventId!==null&&!eligible.has(body.eventId))return send(400,{ok:false});
   if(body.eventId===null)votes.delete(actor);else votes.set(actor,body.eventId);
   result={ok:true};
  }
  if(!result?.ok)return send(403,{ok:false});
  version++;
  return send(200,{ok:true,version,...(path==='/issue'?{token:result.token}:{})});
 });
}
