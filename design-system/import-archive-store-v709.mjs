// Fixture-only POSIX file store. Caller owns a private, trusted directory.
import {constants} from 'node:fs';
import {open,lstat,link,unlink} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {restore709} from './import-archive-v709.mjs';
const limit=4*1024*1024;
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const fail=()=>{throw Error('Archive file refused');};
async function directory(root){if(typeof root!=='string'||!root)fail();const d=resolve(root),s=await lstat(d);if(!s.isDirectory()||(s.mode&0o077)!==0)fail();return d;}
async function syncDir(d){const f=await open(d,constants.O_RDONLY|constants.O_DIRECTORY|constants.O_NOFOLLOW);try{await f.sync();}finally{await f.close();}}
export async function readArchive709(root,expected){
 if(!hex(expected))fail();const d=await directory(root),f=await open(join(d,expected+'.json'),constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{const s=await f.stat();if(!s.isFile()||s.size>limit||(s.mode&0o077)!==0)fail();const buffer=Buffer.alloc(s.size+1);let offset=0;while(offset<buffer.length){const {bytesRead}=await f.read(buffer,offset,buffer.length-offset,offset);if(!bytesRead)break;offset+=bytesRead;}if(offset!==s.size)fail();const bytes=buffer.subarray(0,offset).toString('utf8');if(!Buffer.from(bytes,'utf8').equals(buffer.subarray(0,offset)))fail();return restore709(bytes,expected);}finally{await f.close();}
}
export async function saveArchive709(root,{bytes,sha256}={}){
 // A trusted digest must be retained separately by the caller; a filename is not a signature.
 restore709(bytes,sha256);const d=await directory(root),dest=join(d,sha256+'.json'),pending=join(d,'.pending-'+randomUUID());
 const f=await open(pending,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);
 try{await f.writeFile(bytes,'utf8');await f.sync();}finally{await f.close();}
 let created=true;try{await link(pending,dest);}catch(e){if(e.code!=='EEXIST')throw e;created=false;}
 // Existing evidence is never overwritten. On failure the pending copy is retained for review.
 await readArchive709(d,sha256);await syncDir(d);await unlink(pending);await syncDir(d);
 return {sha256,created};
}
