// Test-only subprocess: real SQLite service, synthetic accounts, no listener.
import {DatabaseSync} from 'node:sqlite';
import {createInterface} from 'node:readline';
import {wishLedger} from '../desire-wish-ledger.mjs';
import {wishService} from '../desire-wish-service.mjs';
const db=new DatabaseSync(process.argv[2]);
const now=()=>1000;
const service=wishService(wishLedger(db,{territories:['FR-69123'],categories:['art'],now}),db,{now});
const tokens=['00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002'].map(id=>service.issue(id,2000));
try{for await(const line of createInterface({input:process.stdin})){
 try{const {account,body}=JSON.parse(line);const response=await service.handle(new Request('https://fixture.invalid/private/wishes',{method:'POST',headers:{authorization:'Bearer '+tokens[account],'content-type':'application/json'},body:JSON.stringify(body)}));console.log(JSON.stringify(await response.json()));}
 catch{console.log(JSON.stringify({ok:false,reason:'fixture'}));}
}}finally{db.close();}
