// Synthetic Docker-only transport. Read uses the SQL diagnostic role, retry the V706 worker.
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {disposableRetry706} from './import-retry-v706.adapter.mjs';
const exec=promisify(execFile);
export async function disposableReview707(name){
 const worker=await disposableRetry706(name);
 return Object.freeze({async status(){
  try{
   if((await exec('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',name],{timeout:5000})).stdout.trim()!=='none')throw Error();
   const {stdout}=await exec('docker',['exec',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-U','postgres','-c','SET ROLE b05_queue_reader706; SELECT b05_stage.status707()'],{timeout:30000,maxBuffer:65536});
   return JSON.parse(stdout);
  }catch{throw Error('Diagnostics unavailable');}
 },retry:ticket=>worker.retry(ticket)});
}
