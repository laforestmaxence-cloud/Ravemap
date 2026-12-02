import {DatabaseSync} from 'node:sqlite';
import {randomBytes,createHash} from 'node:crypto';
const hash=t=>createHash('sha256').update(t).digest('hex');
export function groupStore(path,{owner,choices,now=Date.now}) {
 const db=new DatabaseSync(path);db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;');
 db.exec('CREATE TABLE IF NOT EXISTS state(id INTEGER PRIMARY KEY CHECK(id=1), body TEXT NOT NULL)');
 const read=db.prepare('SELECT body FROM state WHERE id=1'),write=db.prepare('UPDATE state SET body=? WHERE id=1');
 const initial={owner,choices:[...new Set(choices)].sort(),version:0,members:[owner],invites:[],votes:[]};
 db.prepare('INSERT OR IGNORE INTO state VALUES(1,?)').run(JSON.stringify(initial));
 const get=()=>JSON.parse(read.get().body);
 if(get().owner!==owner||JSON.stringify(get().choices)!==JSON.stringify(initial.choices)){db.close();throw Error('fixture mismatch');}
 const deny=(status=403)=>({status,ok:false});
 return Object.freeze({close(){db.close();},snapshot(actor){const s=get();if(!s.members.includes(actor))return deny();return {status:200,ok:true,version:s.version,members:s.members,ownVote:s.votes.find(([id])=>id===actor)?.[1]??null,tally:s.choices.map(eventId=>({eventId,count:s.votes.filter(([,v])=>v===eventId).length}))};},
 mutate(actor,op,b){db.exec('BEGIN IMMEDIATE');try{
 const s=get();let token;
 if(op!=='accept'&&!s.members.includes(actor)){db.exec('ROLLBACK');return deny();}
 if(op!=='accept'&&b.version!==s.version){db.exec('ROLLBACK');return deny(409);}
 let ok=false;
 if(op==='issue'&&actor===owner&&typeof b.recipient==='string'&&b.recipient.trim()&&!s.members.includes(b.recipient)){
 const ttl=b.ttl??3600000;if(Number.isSafeInteger(ttl)&&ttl>=1000&&ttl<=86400000){token=randomBytes(32).toString('base64url');s.invites.push({hash:hash(token),recipient:b.recipient,expires:now()+ttl,state:'pending'});ok=true;}}
 if((op==='accept'||op==='revoke')&&typeof b.token==='string'&&/^[A-Za-z0-9_-]{43}$/.test(b.token)){
 const i=s.invites.find(i=>i.hash===hash(b.token));if(i?.state==='pending'){
 if(op==='revoke'&&actor===owner){i.state='revoked';ok=true;}
 if(op==='accept'&&i.recipient===actor&&now()<i.expires&&!s.members.includes(actor)){i.state='used';s.members.push(actor);ok=true;}}}
 if(op==='remove'&&actor===owner&&b.recipient!==owner&&s.members.includes(b.recipient)){s.members=s.members.filter(x=>x!==b.recipient);s.votes=s.votes.filter(([x])=>x!==b.recipient);for(const i of s.invites)if(i.recipient===b.recipient&&i.state==='pending')i.state='revoked';ok=true;}
 if(op==='vote'&&(b.eventId===null||s.choices.includes(b.eventId))){s.votes=s.votes.filter(([id])=>id!==actor);if(b.eventId!==null)s.votes.push([actor,b.eventId]);ok=true;}
 if(!ok){db.exec('ROLLBACK');return deny();}s.version++;write.run(JSON.stringify(s));db.exec('COMMIT');return {status:200,ok:true,version:s.version,...(token?{token}:{})};
 }catch(e){db.exec('ROLLBACK');throw e;}}});
}
