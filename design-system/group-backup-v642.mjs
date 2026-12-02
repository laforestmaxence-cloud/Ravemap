import {DatabaseSync,backup} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {mkdtempSync,linkSync,rmSync,chmodSync,lstatSync} from 'node:fs';
import {dirname,join} from 'node:path';

// A restore requires a trusted, current checkpoint obtained independently of the
// backup. This fixture never rolls the live authority back or overwrites a file.
function snapshot(db){
 const row=db.prepare('SELECT body FROM state WHERE id=1').get();
 if(typeof row?.body!=='string')throw Error('Missing group state');
 const state=JSON.parse(row.body);
 if(!Number.isSafeInteger(state.version)||state.version<0)throw Error('Invalid group revision');
 return {body:row.body,checkpoint:{version:state.version,digest:createHash('sha256').update('today-group-v641\0').update(row.body).digest('hex')}};
}
function readSnapshot(path){
 const db=new DatabaseSync(path,{readOnly:true});
 try{return snapshot(db);}finally{db.close();}
}
export function groupCheckpoint(path){return readSnapshot(path).checkpoint;}
function ensureAbsent(path){
 try{lstatSync(path);}catch(e){if(e.code==='ENOENT')return;throw e;}
 throw Error('Destination or SQLite sidecar already exists');
}
async function stage(destination,prepare){
 const temp=mkdtempSync(join(dirname(destination),'.group-snapshot-'));
 const staged=join(temp,'snapshot.db');
 try{
  const actual=await prepare(staged);
  chmodSync(staged,0o600);
  // Offline destination must have no stale journal or concurrent writer.
  for(const suffix of ['-wal','-shm','-journal'])ensureAbsent(destination+suffix);
  linkSync(staged,destination); // atomic create-only publication
  return actual;
 }finally{rmSync(temp,{recursive:true,force:true});}
}
export function backupGroup(source,destination){
 return stage(destination,async staged=>{
  const db=new DatabaseSync(source,{readOnly:true});
  try{await backup(db,staged);}finally{db.close();}
  return groupCheckpoint(staged);
 });
}
export function restoreGroup(source,destination,trustedCheckpoint){
 if(!Number.isSafeInteger(trustedCheckpoint?.version)||trustedCheckpoint.version<0||typeof trustedCheckpoint.digest!=='string'||!/^[a-f0-9]{64}$/.test(trustedCheckpoint.digest))throw Error('Trusted current checkpoint required');
 const expected={...trustedCheckpoint};
 return stage(destination,async staged=>{
  const {body,checkpoint:actual}=readSnapshot(source);
  if(actual.version!==expected.version||actual.digest!==expected.digest)throw Error('Snapshot differs from trusted current checkpoint');
  // Rebuild only the verified state in a known schema; never transplant triggers.
  const db=new DatabaseSync(staged);
  try{
   db.exec('PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; BEGIN IMMEDIATE; CREATE TABLE state(id INTEGER PRIMARY KEY CHECK(id=1), body TEXT NOT NULL)');
   db.prepare('INSERT INTO state VALUES(1,?)').run(body);
   db.exec('COMMIT');
  }finally{db.close();}
  return groupCheckpoint(staged);
 });
}
