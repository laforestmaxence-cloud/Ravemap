import {spawn,execFile} from 'node:child_process';import {promisify} from 'node:util';
import {verifyTerminal704} from './import-terminal-v704.mjs';
const exec=promisify(execFile);
export async function disposableImport704(name,options){
 if(!/^b05-v701-[0-9]+-[0-9]+$/.test(name||'')||(await exec('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',name])).stdout.trim()!=='none')throw Error('Isolated container required');
 return async bundle=>{const verified=verifyTerminal704(bundle,options);const b64=Buffer.from(JSON.stringify(verified)).toString('base64');
 const q=`SET ROLE b05_import_verifier704; SELECT b05_stage.ingest704(convert_from(decode('${b64}','base64'),'UTF8')::jsonb);\n`;
 return new Promise((resolve,reject)=>{const p=spawn('docker',['exec','-i',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-U','postgres'],{stdio:['pipe','pipe','pipe']});let out='';let timer=setTimeout(()=>p.kill(),30000);p.stdout.on('data',d=>{out+=d;if(out.length>4096)p.kill();});p.stderr.resume();p.stdin.on('error',()=>{});p.on('error',e=>{clearTimeout(timer);reject(e);});p.on('close',code=>{clearTimeout(timer);if(code===0&&['t','f'].includes(out.trim()))resolve(out.trim());else reject(Error('Import not confirmed'));});p.stdin.end(q);});};
}
