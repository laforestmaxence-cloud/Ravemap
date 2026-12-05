// Isolated synthetic database transport; no remote URL or production credentials.
import {execFile,spawn} from 'node:child_process';
import {promisify} from 'node:util';
import {provisionPair708,pairedReview708} from './import-session-pair-v708.mjs';
const exec=promisify(execFile),hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(x);
export async function disposablePair709(name){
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
 const adminRole='b05_session_admin708',gate='b05_pair_gateway708';
 const admin={issue:p=>{if(!Number.isInteger(p.ttl)||p.ttl<1||p.ttl>900)throw Error('Invalid session request');return query(adminRole,`b05_stage.issue_pair708(${u(p.readId)}::uuid,${u(p.actionId)}::uuid,${literal(p.operator,x=>typeof x==='string'&&/^fixture-[a-z0-9-]{1,60}$/.test(x))},${h(p.readHash)},${h(p.actionHash)},${p.ttl})`);}};
 const port={status:r=>query(gate,`b05_stage.capacity709(${h(r)})`),check:(r,a)=>query(gate,`b05_stage.require_pair708(${h(r)},${a===null?'NULL':h(a)})`),snapshot:(r,a,t)=>query(gate,`b05_stage.pair_snapshot708(${h(r)},${h(a)},${h(t)})`),finish:(r,a,p)=>query(gate,`b05_stage.pair_finish708(${h(r)},${h(a)},${json(p)})`),close:r=>query(gate,`b05_stage.close_pair708(${h(r)})`)};
 return Object.freeze({provision:options=>provisionPair708(admin,options),review:pairedReview708(port),archive:()=>query('b05_archive_reader709','b05_stage.archive709()')});
}
