// Test-only, network-none Docker transport. SQL parameters via base64 text and stdin.
import {execFile,spawn} from 'node:child_process';
import {promisify} from 'node:util';
import {worker712} from './provider-resume-v712.mjs';
const exec=promisify(execFile),hex=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x),id=x=>typeof x==='string'&&/^fixture-[a-z0-9-]{1,60}$/.test(x);
export async function disposablePages712(name){
 if(!/^b05-v701-[0-9]+-[0-9]+$/.test(name||''))throw Error('Isolated container required');
 const isolated=async()=>{if((await exec('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',name],{timeout:5000})).stdout.trim()!=='none')throw Error('Isolated container required');};
 await isolated();
 const quote=x=>"'"+Buffer.from(x).toString('base64')+"'",str=x=>"convert_from(decode("+quote(x)+",'base64'),'UTF8')",json=x=>str(JSON.stringify(x))+'::jsonb';
 async function query(role,expression){
  await isolated();return new Promise((resolve,reject)=>{
   const p=spawn('docker',['exec','-i',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-U','postgres'],{stdio:['pipe','pipe','pipe']});
   let out='',overflow=false;const timer=setTimeout(()=>p.kill(),30000);
   p.stdout.setEncoding('utf8');p.stdout.on('data',d=>{out+=d;if(out.length>16*1024*1024){overflow=true;p.kill();}});p.stderr.resume();p.stdin.on('error',()=>{});
   p.on('error',()=>{clearTimeout(timer);reject(Error('Page outcome unconfirmed'));});
   p.on('close',code=>{clearTimeout(timer);if(code!==0||overflow)return reject(Error('Page outcome unconfirmed'));try{resolve(JSON.parse(out));}catch{reject(Error('Page outcome unconfirmed'));}});
   p.stdin.end('SET ROLE '+role+'; SELECT to_jsonb('+expression+');\n');
  });
 }
 const port={snapshot:(h,b)=>{if(!hex(h)||!id(b))throw Error('Invalid scope');return query('b05_page_worker712','b05_stage.snapshot712('+str(h)+','+str(b)+')');},append:p=>{if(!Number.isInteger(p.expected)||p.expected<0||p.expected>31)throw Error('Invalid revision');return query('b05_page_worker712','b05_stage.append712('+[json(p.scope),str(p.scopeHash),str(p.raw),json(p.envelope),json(p.verified),p.expected].join(',')+')');}};
 return Object.freeze({worker:worker712(port),snapshot:port.snapshot,register:(p,expected,revoke)=>{if(![0,1].includes(expected)||typeof revoke!=='boolean')throw Error('Invalid anchor revision');return query('b05_anchor_admin712','b05_stage.register_anchor712('+json(p)+','+expected+','+revoke+')');}});
}
