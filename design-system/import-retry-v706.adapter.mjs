// Fixture-only PostgreSQL transport: no external database address or credentials.
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {retry706} from './import-retry-v706.mjs';
const exec=promisify(execFile);
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
export async function disposableRetry706(name){
 if(!/^b05-v701-[0-9]+-[0-9]+$/.test(name||''))throw Error('Isolated container required');
 const isolated=async()=>{if((await exec('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',name],{timeout:5000})).stdout.trim()!=='none')throw Error('Isolated container required');};
 await isolated();
 const json=p=>`convert_from(decode('${Buffer.from(JSON.stringify(p)).toString('base64')}','base64'),'UTF8')::jsonb`;
 async function query(role,expression){
  await isolated();
  return new Promise((resolve,reject)=>{
   const p=spawn('docker',['exec','-i',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-U','postgres'],{stdio:['pipe','pipe','pipe']});
   let out='',overflow=false;const timer=setTimeout(()=>p.kill(),30000);
   p.stdout.setEncoding('utf8');p.stdout.on('data',d=>{out+=d;if(out.length>16*1024*1024){overflow=true;p.kill();}});p.stderr.resume();p.stdin.on('error',()=>{});
   p.on('error',()=>{clearTimeout(timer);reject(Error('Queue outcome unconfirmed'));});
   p.on('close',code=>{clearTimeout(timer);if(code!==0||overflow)return reject(Error('Queue outcome unconfirmed'));try{resolve(JSON.parse(out));}catch{reject(Error('Queue outcome unconfirmed'));}});
   p.stdin.end(`SET ROLE ${role}; SELECT ${expression};\n`);
  });
 }
 const worker='b05_queue_worker706',reader='b05_queue_reader706';
 const port={enqueue:p=>query(worker,`b05_stage.enqueue706(${json(p)})`),list:()=>query(reader,'b05_stage.list706()'),snapshot:t=>{if(!hex(t))throw Error('Invalid ticket');return query(worker,`b05_stage.snapshot706('${t}')`);},finish:p=>query(worker,`b05_stage.finish706(${json(p)})`)};
 return retry706(port);
}
