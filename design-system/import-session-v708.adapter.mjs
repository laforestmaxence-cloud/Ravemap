// Isolated synthetic database transport; no remote URL or production credentials.
import {execFile,spawn} from 'node:child_process';
import {promisify} from 'node:util';
import {provision708,session708} from './import-session-v708.mjs';
const exec=promisify(execFile),hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(x);
export async function disposableSession708(name){
 if(!/^b05-v701-[0-9]+-[0-9]+$/.test(name||''))throw Error('Isolated container required');
 const isolated=async()=>{if((await exec('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',name],{timeout:5000})).stdout.trim()!=='none')throw Error('Isolated container required');};
 await isolated();
 const literal=(x,valid)=>{if(!valid(x))throw Error('Invalid session request');return "'"+x+"'";};
 const h=x=>literal(x,hex),u=x=>literal(x,uuid),json=x=>`convert_from(decode('${Buffer.from(JSON.stringify(x)).toString('base64')}','base64'),'UTF8')::jsonb`;
 async function query(role,expression){
  await isolated();
  return new Promise((resolve,reject)=>{
   const p=spawn('docker',['exec','-i',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-U','postgres'],{stdio:['pipe','pipe','pipe']});
   let out='',overflow=false;const timer=setTimeout(()=>p.kill(),30000);
   p.stdout.setEncoding('utf8');p.stdout.on('data',d=>{out+=d;if(out.length>16*1024*1024){overflow=true;p.kill();}});p.stderr.resume();p.stdin.on('error',()=>{});
   p.on('error',()=>{clearTimeout(timer);reject(Error('Session operation unconfirmed'));});
   p.on('close',code=>{clearTimeout(timer);if(code!==0||overflow)return reject(Error('Session operation unconfirmed'));try{resolve(JSON.parse(out));}catch{reject(Error('Session operation unconfirmed'));}});
   p.stdin.end(`SET ROLE ${role}; SELECT to_jsonb(${expression});\n`);
  });
 }
 const adminRole='b05_session_admin708',gate='b05_session_gateway708';
 const admin={issue:p=>{if(!Number.isInteger(p.ttl)||p.ttl<1||p.ttl>900)throw Error('Invalid session request');return query(adminRole,`b05_stage.issue708(${u(p.sessionId)}::uuid,${literal(p.operator,x=>typeof x==='string'&&/^fixture-[a-z0-9-]{1,60}$/.test(x))},${h(p.hash)},${literal(p.scope,x=>['read','action'].includes(x))},${p.ttl})`);}};
 const port={status:hash=>query(gate,`b05_stage.status708(${h(hash)})`),snapshot:(hash,t)=>query(gate,`b05_stage.snapshot708(${h(hash)},${h(t)})`),finish:(hash,p)=>query(gate,`b05_stage.finish708(${h(hash)},${json(p)})`),close:hash=>query(gate,`b05_stage.close708(${h(hash)})`)};
 return Object.freeze({provision:options=>provision708(admin,options),revoke:id=>query(adminRole,`b05_stage.revoke708(${u(id)}::uuid)`),session:token=>session708(port,token)});
}
