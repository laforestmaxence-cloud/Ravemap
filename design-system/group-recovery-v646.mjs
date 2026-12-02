import {DatabaseSync} from 'node:sqlite';
import {statSync} from 'node:fs';
import {groupCheckpoint} from './group-backup-v642.mjs';
// Offline operator-only procedure. The checkpoint must be authenticated and
// independently known to be CURRENT, not reconstructed from the suspect DB.
// This does not provision that trust source; no HTTP route exposes recovery.
export function recoverCommittedGroup(live,witness,trusted){
 if(!Number.isSafeInteger(trusted?.version)||trusted.version<1||typeof trusted.digest!=='string'||!/^[a-f0-9]{64}$/.test(trusted.digest))throw Error('Independent current checkpoint required');
 const a=statSync(live),b=statSync(witness);
 if(!a.isFile()||!b.isFile()||(a.dev===b.dev&&a.ino===b.ino))throw Error('Separate existing databases required');
 const db=new DatabaseSync(witness);db.exec('PRAGMA busy_timeout=5000; PRAGMA synchronous=FULL');
 try{
  db.exec('BEGIN IMMEDIATE');
  try{
   const old=db.prepare('SELECT version,digest,pending FROM guard WHERE id=1').get();
   if(!old||old.pending!==1||trusted.version!==old.version+1)throw Error('Cannot prove a single committed mutation');
   const current=groupCheckpoint(live);
   if(current.version!==trusted.version||current.digest!==trusted.digest)throw Error('Live state differs from independent evidence');
   db.prepare('UPDATE guard SET version=?,digest=?,pending=0 WHERE id=1').run(current.version,current.digest);
   db.exec('COMMIT');return current;
  }catch(e){db.exec('ROLLBACK');throw e;}
 }finally{db.close();}
}
