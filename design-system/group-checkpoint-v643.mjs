import {DatabaseSync} from 'node:sqlite';
import {groupCheckpoint,restoreGroup} from './group-backup-v642.mjs';
// Independent monotonic witness. Keep this database outside the backup set.
export function checkpointWitness(path,groupId){
 if(typeof groupId!=='string'||!groupId.trim())throw Error('Group required');
 const db=new DatabaseSync(path);db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS witness(group_id TEXT PRIMARY KEY, version INTEGER NOT NULL, digest TEXT NOT NULL)');
 const read=db.prepare('SELECT version,digest FROM witness WHERE group_id=?');
 const put=db.prepare('INSERT INTO witness VALUES(?,?,?) ON CONFLICT(group_id) DO UPDATE SET version=excluded.version,digest=excluded.digest');
 const current=()=>{const r=read.get(groupId);return r?{version:r.version,digest:r.digest}:null;};
 return Object.freeze({current,close:()=>db.close(),record(c){
 if(!Number.isSafeInteger(c?.version)||c.version<0||typeof c.digest!=='string'||!/^[a-f0-9]{64}$/.test(c.digest))throw Error('Invalid checkpoint');
 db.exec('BEGIN IMMEDIATE');try{const old=current();if(old&&(c.version<old.version||(c.version===old.version&&c.digest!==old.digest)))throw Error('Checkpoint regression or fork');put.run(groupId,c.version,c.digest);db.exec('COMMIT');return current();}catch(e){db.exec('ROLLBACK');throw e;}
 },verify(source){const c=current(),actual=groupCheckpoint(source);return !!c&&c.version===actual.version&&c.digest===actual.digest;},restore(source,destination){const c=current();if(!c)throw Error('Witness missing');return restoreGroup(source,destination,c);}});
}
