// Fixture-only POSIX directories owned by a trusted operator. Never unlink an existing pending file.
import {constants} from 'node:fs';
import {open,lstat} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {expected710,verifyCopy710} from './import-archive-manifest-v710.mjs';
import {saveArchive709} from './import-archive-store-v709.mjs';
const fail=()=>{throw Error('Archive reconciliation refused');};
const pendingName=x=>typeof x==='string'&&/^\.pending-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x);
async function directory(root){if(typeof root!=='string'||!root)fail();const d=resolve(root),s=await lstat(d);if(!s.isDirectory()||(s.mode&0o077)!==0)fail();return d;}
async function read(d,name,size){const f=await open(join(d,name),constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);try{const s=await f.stat();if(!s.isFile()||(s.mode&0o077)!==0||s.size!==size)fail();const b=Buffer.alloc(size+1);let n=0;while(n<b.length){const {bytesRead}=await f.read(b,n,b.length-n,n);if(!bytesRead)break;n+=bytesRead;}const after=await f.stat();if(n!==size||after.size!==s.size||after.mtimeMs!==s.mtimeMs||after.ctimeMs!==s.ctimeMs)fail();const bytes=b.subarray(0,n).toString('utf8');if(!Buffer.from(bytes,'utf8').equals(b.subarray(0,n)))fail();return bytes;}finally{await f.close();}}
async function inspect(d,name,m,record,identity){try{const bytes=await read(d,name,m.payloadBytes);verifyCopy710(bytes,record,identity);return {state:'verified',bytes};}catch(e){return {state:e.code==='ENOENT'?'missing':'conflict'};}}
export async function inspectCopy710(root,record,identity){const m=expected710(record,identity),d=await directory(root);return {state:(await inspect(d,m.payloadHash+'.json',m,record,identity)).state};}
async function promote(d,m,bytes,record,identity){const old=await inspect(d,m.payloadHash+'.json',m,record,identity);if(old.state==='verified')return {state:'already-verified'};if(old.state==='conflict')return {state:'conflict'};try{const result=await saveArchive709(d,{bytes,sha256:m.payloadHash});return {state:result.created?'restored':'already-verified'};}catch{return {state:'unconfirmed'};}}
export async function reconcilePending710(root,name,record,identity){if(!pendingName(name))fail();const m=expected710(record,identity),d=await directory(root),source=await inspect(d,name,m,record,identity);if(source.state!=='verified')return {state:source.state==='missing'?'pending-missing':'pending-conflict'};return promote(d,m,source.bytes,record,identity);}
export async function replicateCopy710(source,destination,record,identity){const m=expected710(record,identity),src=await directory(source),dst=await directory(destination),copy=await inspect(src,m.payloadHash+'.json',m,record,identity);if(copy.state!=='verified')return {state:copy.state==='missing'?'source-missing':'source-conflict'};return promote(dst,m,copy.bytes,record,identity);}
export async function inspectPending710(root,name,record,identity){if(!pendingName(name))fail();const m=expected710(record,identity),d=await directory(root);return {state:(await inspect(d,name,m,record,identity)).state};}
